/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import dotenv from 'dotenv';
import express, {type NextFunction, type Request, type Response} from 'express';
import {createServer as createViteServer} from 'vite';
import {WebSocket, WebSocketServer} from 'ws';
import {
  BUSINESSES_CATALOG,
  FURNITURE_CATALOG,
  PROPERTIES_CATALOG,
  RACES_CATALOG,
  REGIONS_CATALOG,
  TAXI_LOCATIONS,
  TUNING_PRICES,
  VEHICLE_CATALOG,
} from './src/shared/constants/catalog';
import type {
  ActiveJob,
  BankTransaction,
  CharacterAppearance,
  ChatMessage,
  OwnedVehicle,
  RemotePlayer,
  UserProfile,
} from './src/shared/types/game';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

// Ephemeral in-memory fallback signing key if SESSION_SECRET is unset (never hardcoded or written to disk)
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'uzdrive-db.json');

interface StoredUser extends UserProfile {
  passwordHash: string;
  passwordSalt: string;
  lastJobRewardAt: number;
}

interface AdminLogEntry {
  id: string;
  actor: string;
  action: string;
  ts: number;
}

interface GameAnnouncement {
  id: string;
  title: string;
  body: string;
  createdAt: number;
}

interface DatabaseSchema {
  users: Record<string, StoredUser>;
  chatHistory: ChatMessage[];
  adminPasscodeHash?: string;
  adminPasscodeSalt?: string;
  logs: AdminLogEntry[];
  announcements: GameAnnouncement[];
}

function emptyDb(): DatabaseSchema {
  return {
    users: {},
    chatHistory: [
      {
        id: 'welcome-msg',
        senderId: 'system',
        senderName: 'Toshkent Radio',
        regionId: 'toshkent',
        text: 'O‘zbekiston Drive dunyosiga xush kelibsiz! Amir Temur xiyobonida uchrashing.',
        ts: Date.now(),
      },
    ],
    logs: [],
    announcements: [
      {
        id: 'ann-launch',
        title: 'O‘zbekiston Drive — To‘liq 3–8 bosqichlar ishga tushdi',
        body: 'Akkaunt, personaj, taksi, bank, garaj, uy/biznes, poygalar, multiplayer chat va 14 hudud tayyor.',
        createdAt: Date.now(),
      },
    ],
  };
}

function loadDb(): DatabaseSchema {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, {recursive: true});
    if (!fs.existsSync(DB_FILE)) return emptyDb();
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    return {...emptyDb(), ...JSON.parse(raw)};
  } catch {
    return emptyDb();
  }
}

let db: DatabaseSchema = loadDb();

function saveDb(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, {recursive: true});
    const tmp = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf-8');
    fs.renameSync(tmp, DB_FILE);
  } catch (err) {
    console.error('Failed to persist db:', err);
  }
}

function hashSecret(plain: string, saltHex?: string): {hash: string; salt: string} {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(plain, salt, 64).toString('hex');
  return {hash, salt};
}

function verifySecret(plain: string, hashHex: string, saltHex: string): boolean {
  const derived = crypto.scryptSync(plain, saltHex, 64);
  const stored = Buffer.from(hashHex, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

function signToken(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({sub: userId, iat: Date.now(), exp: Date.now() + 7 * 24 * 3600 * 1000}),
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): string | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [payload, sig] = parts;
    const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8'));
    if (typeof parsed.sub !== 'string' || typeof parsed.exp !== 'number') return null;
    if (Date.now() > parsed.exp) return null;
    return parsed.sub;
  } catch {
    return null;
  }
}

function sanitizeUser(u: StoredUser): UserProfile {
  const {passwordHash: _ph, passwordSalt: _ps, lastJobRewardAt: _lj, ...safe} = u;
  return safe;
}

function addTx(user: StoredUser, kind: BankTransaction['kind'], amount: number, label: string): void {
  user.transactions.unshift({
    id: crypto.randomUUID(),
    kind,
    amount: Math.round(amount),
    label: label.slice(0, 80),
    createdAt: new Date().toISOString(),
  });
  if (user.transactions.length > 40) user.transactions.length = 40;
}

function grantXp(user: StoredUser, amount: number): void {
  user.xp += amount;
  const nextLevel = 1 + Math.floor(user.xp / 250);
  if (nextLevel > user.level) user.level = nextLevel;
}

function addLog(actor: string, action: string): void {
  db.logs.unshift({id: crypto.randomUUID(), actor, action: action.slice(0, 140), ts: Date.now()});
  if (db.logs.length > 80) db.logs.length = 80;
}

// Simple per-IP sliding window rate limiter
const rateBuckets = new Map<string, {count: number; resetAt: number}>();
function rateLimit(maxPerMin: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.ip || 'ip'}:${req.path}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || now > bucket.resetAt) {
      rateBuckets.set(key, {count: 1, resetAt: now + 60_000});
      return next();
    }
    bucket.count += 1;
    if (bucket.count > maxPerMin) {
      res.status(429).json({error: 'Juda ko‘p so‘rov yuborildi. Biroz kuting.'});
      return;
    }
    next();
  };
}

interface AuthedRequest extends Request {
  user?: StoredUser;
}

const SESSION_COOKIE = 'uzdrive_session';

function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function setSessionCookie(res: Response, token: string): void {
  const maxAge = 7 * 24 * 3600;
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=None; Partitioned`,
  );
}

function clearSessionCookie(res: Response): void {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned`,
  );
}

function isSameOrigin(req: Request): boolean {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const oHost = new URL(origin).host;
    const reqHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
    return Boolean(reqHost) && oHost === reqHost;
  } catch {
    return false;
  }
}

function extractRequestToken(req: Request): {token: string; viaCookie: boolean} {
  const hdr = req.headers.authorization || '';
  if (hdr.startsWith('Bearer ')) {
    const t = hdr.slice(7).trim();
    if (t) return {token: t, viaCookie: false};
  }
  const cookies = parseCookies(req.headers.cookie);
  const ct = cookies[SESSION_COOKIE] || '';
  return {token: ct, viaCookie: Boolean(ct)};
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const {token, viaCookie} = extractRequestToken(req);
  if (viaCookie && req.method !== 'GET' && req.method !== 'HEAD' && !isSameOrigin(req)) {
    res.status(403).json({error: 'So‘rov manbasi tekshiruvdan o‘tmadi.'});
    return;
  }
  const userId = token ? verifyToken(token) : null;
  const user = userId ? db.users[userId] : undefined;
  if (!user) {
    res.status(401).json({error: 'Tizimga kirish talab etiladi.'});
    return;
  }
  if (user.banned) {
    res.status(403).json({error: 'Hisobingiz vaqtincha bloklangan.'});
    return;
  }
  req.user = user;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (!req.user?.isAdmin) {
      res.status(403).json({error: 'Faqat administratorlar uchun ruxsat etilgan.'});
      return;
    }
    next();
  });
}

function defaultAppearance(): CharacterAppearance {
  return {
    skinTone: '#DFB592',
    hairStyle: 'short',
    hairColor: '#1E1B18',
    outfit: 'casual',
    topColor: '#2456D6',
    pantsColor: '#1B2840',
    shoesColor: '#F4F1E8',
    accessory: 'none',
  };
}

function makeStarterVehicle(): OwnedVehicle {
  return {
    instanceId: crypto.randomUUID(),
    specId: 'zarafshon-s4',
    color: '#F2EFE6',
    accentColor: '#1FC7B6',
    rimStyle: 'standard',
    spoilerStyle: 'lip',
    lowered: 0,
    plateNumber: `01 A ${Math.floor(100 + Math.random() * 899)} OZ`,
    engineLevel: 0,
    turboInstalled: false,
    nitroInstalled: true,
    damage: 0,
    fuel: 90,
    washLevel: 100,
  };
}

function safeUsername(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20);
}

// Active pending jobs tracked per user on server so rewards cannot be forged
const serverJobs = new Map<string, ActiveJob>();

function buildRandomJob(kind: 'taxi' | 'courier' | 'cargo' | 'bus'): ActiveJob {
  const fromIdx = Math.floor(Math.random() * TAXI_LOCATIONS.length);
  let toIdx = Math.floor(Math.random() * TAXI_LOCATIONS.length);
  if (toIdx === fromIdx) toIdx = (toIdx + 1) % TAXI_LOCATIONS.length;
  const from = TAXI_LOCATIONS[fromIdx];
  const to = TAXI_LOCATIONS[toIdx];
  const dist = Math.round(Math.hypot(to.x - from.x, to.z - from.z));
  const names = ['Azizbek', 'Dilnoza', 'Sardor', 'Madina', 'Jamshid', 'Shahnoza', 'Umid', 'Nigora'];
  const basePay =
    kind === 'cargo' ? 280_000 : kind === 'bus' ? 210_000 : kind === 'courier' ? 140_000 : 120_000;
  const reward = Math.round((basePay + dist * 950) / 1000) * 1000;
  const titleMap = {
    taxi: 'Taksi buyurtmasi',
    courier: 'Tezkor kuryer',
    cargo: 'Yuk tashish reysi',
    bus: 'Shahar avtobus yo‘nalishi',
  };
  return {
    id: crypto.randomUUID(),
    kind,
    title: titleMap[kind],
    passengerName: names[Math.floor(Math.random() * names.length)],
    rating: Number((4.5 + Math.random() * 0.5).toFixed(1)),
    pickupX: from.x,
    pickupZ: from.z,
    pickupLabel: from.label,
    dropoffX: to.x,
    dropoffZ: to.z,
    dropoffLabel: to.label,
    distanceM: dist,
    rewardUzs: reward,
    stage: 'to_pickup',
  };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({limit: '64kb'}));

  // ---- Public Meta / Announcements ----
  app.get('/api/health', (_req, res) => {
    res.json({ok: true, onlinePlayers: onlinePlayers.size});
  });

  app.get('/api/news', (_req, res) => {
    res.json({announcements: db.announcements.slice(0, 10)});
  });

  // ---- Auth Routes ----
  app.post('/api/auth/register', rateLimit(20), (req, res) => {
    const username = safeUsername(req.body?.username);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const displayName =
      typeof req.body?.displayName === 'string'
        ? req.body.displayName.trim().slice(0, 24)
        : username;

    if (username.length < 3) {
      res.status(400).json({error: 'Login kamida 3 ta harf/raqamdan iborat bo‘lishi kerak.'});
      return;
    }
    if (password.length < 4) {
      res.status(400).json({error: 'Parol kamida 4 ta belgidan iborat bo‘lishi kerak.'});
      return;
    }
    const exists = Object.values(db.users).some((u) => u.username === username);
    if (exists) {
      res.status(409).json({error: 'Bu login allaqachon band.'});
      return;
    }

    const {hash, salt} = hashSecret(password);
    const starterCar = makeStarterVehicle();
    const id = crypto.randomUUID();
    const user: StoredUser = {
      id,
      username,
      displayName: displayName || username,
      isAdmin: false,
      banned: false,
      passwordHash: hash,
      passwordSalt: salt,
      lastJobRewardAt: 0,
      balanceUzs: 1_000_000,
      level: 1,
      xp: 0,
      rating: 5.0,
      completedJobs: 0,
      activeRegionId: 'toshkent',
      activeVehicleId: starterCar.instanceId,
      appearance: defaultAppearance(),
      vehicles: [starterCar],
      ownedPropertyIds: [],
      homeFurniture: {},
      businesses: [],
      transactions: [],
      achievements: ['Birinchi qadam'],
      friends: [],
    };
    addTx(user, 'income', 1_000_000, 'Boshlang‘ich virtual balans');
    db.users[id] = user;
    addLog(username, 'Yangi o‘yinchi ro‘yxatdan o‘tdi');
    saveDb();

    const token = signToken(id);
    setSessionCookie(res, token);
    res.status(201).json({token, user: sanitizeUser(user)});
  });

  app.post('/api/auth/login', rateLimit(30), (req, res) => {
    const username = safeUsername(req.body?.username);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const user = Object.values(db.users).find((u) => u.username === username);
    if (!user || !verifySecret(password, user.passwordHash, user.passwordSalt)) {
      res.status(401).json({error: 'Login yoki parol noto‘g‘ri.'});
      return;
    }
    if (user.banned) {
      res.status(403).json({error: 'Ushbu hisob administrator tomonidan bloklangan.'});
      return;
    }
    const token = signToken(user.id);
    setSessionCookie(res, token);
    res.json({token, user: sanitizeUser(user)});
  });

  app.post('/api/auth/logout', (_req, res) => {
    clearSessionCookie(res);
    res.json({ok: true});
  });

  app.get('/api/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({user: sanitizeUser(req.user!)});
  });

  // ---- Character & Region ----
  app.put('/api/character', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const a = req.body?.appearance;
    const displayName = typeof req.body?.displayName === 'string' ? req.body.displayName.trim().slice(0, 24) : '';
    if (displayName.length >= 2) user.displayName = displayName;
    if (a && typeof a === 'object') {
      const hexOk = (v: unknown) => (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v : null);
      if (hexOk(a.skinTone)) user.appearance.skinTone = a.skinTone;
      if (hexOk(a.hairColor)) user.appearance.hairColor = a.hairColor;
      if (hexOk(a.topColor)) user.appearance.topColor = a.topColor;
      if (hexOk(a.pantsColor)) user.appearance.pantsColor = a.pantsColor;
      if (hexOk(a.shoesColor)) user.appearance.shoesColor = a.shoesColor;
      if (['short', 'fade', 'classic', 'cap'].includes(a.hairStyle)) user.appearance.hairStyle = a.hairStyle;
      if (['casual', 'business', 'sport', 'silk'].includes(a.outfit)) user.appearance.outfit = a.outfit;
      if (['none', 'glasses', 'watch', 'scarf'].includes(a.accessory)) user.appearance.accessory = a.accessory;
    }
    saveDb();
    res.json({user: sanitizeUser(user)});
  });

  app.post('/api/region', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const regionId = String(req.body?.regionId || '');
    if (!REGIONS_CATALOG.some((r) => r.id === regionId)) {
      res.status(400).json({error: 'Hudud topilmadi.'});
      return;
    }
    user.activeRegionId = regionId;
    saveDb();
    res.json({user: sanitizeUser(user)});
  });

  // ---- Bank & Transfers ----
  app.post('/api/bank/transfer', requireAuth, rateLimit(20), (req: AuthedRequest, res) => {
    const user = req.user!;
    const toUsername = safeUsername(req.body?.toUsername);
    const amount = Math.floor(Number(req.body?.amount));
    if (!Number.isFinite(amount) || amount < 1000 || amount > 500_000_000) {
      res.status(400).json({error: 'O‘tkazma summasi 1 000 dan 500 000 000 so‘mgacha bo‘lishi kerak.'});
      return;
    }
    const target = Object.values(db.users).find((u) => u.username === toUsername);
    if (!target || target.id === user.id) {
      res.status(404).json({error: 'Qabul qiluvchi foydalanuvchi topilmadi.'});
      return;
    }
    if (user.balanceUzs < amount) {
      res.status(400).json({error: 'Mablag‘ yetarli emas.'});
      return;
    }
    user.balanceUzs -= amount;
    target.balanceUzs += amount;
    addTx(user, 'transfer', -amount, `${target.displayName} ga o‘tkazma`);
    addTx(target, 'transfer', amount, `${user.displayName} dan o‘tkazma`);
    saveDb();
    res.json({user: sanitizeUser(user)});
  });

  // ---- Garage & Car Market ----
  app.post('/api/vehicles/buy', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const specId = String(req.body?.specId || '');
    const spec = VEHICLE_CATALOG.find((v) => v.id === specId);
    if (!spec) {
      res.status(404).json({error: 'Avtomobil topilmadi.'});
      return;
    }
    if (user.balanceUzs < spec.priceUzs) {
      res.status(400).json({error: 'Balans yetarli emas.'});
      return;
    }
    user.balanceUzs -= spec.priceUzs;
    const owned: OwnedVehicle = {
      instanceId: crypto.randomUUID(),
      specId: spec.id,
      color: spec.bodyColor,
      accentColor: spec.accentColor,
      rimStyle: 'standard',
      spoilerStyle: spec.category === 'sport' ? 'gt' : spec.category === 'electric' || spec.category === 'daily' ? 'lip' : 'none',
      lowered: spec.category === 'sport' ? 1 : 0,
      plateNumber: `01 ${String.fromCharCode(65 + Math.floor(Math.random() * 24))} ${Math.floor(100 + Math.random() * 899)} OZ`,
      engineLevel: 0,
      turboInstalled: spec.category === 'sport',
      nitroInstalled: true,
      damage: 0,
      fuel: 100,
      washLevel: 100,
    };
    user.vehicles.push(owned);
    user.activeVehicleId = owned.instanceId;
    addTx(user, 'expense', -spec.priceUzs, `${spec.name} sotib olindi`);
    if (!user.achievements.includes('Yangi avtomobil')) user.achievements.push('Yangi avtomobil');
    grantXp(user, 80);
    saveDb();
    res.json({user: sanitizeUser(user)});
  });

  app.post('/api/vehicles/sell', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const instanceId = String(req.body?.instanceId || '');
    if (user.vehicles.length <= 1) {
      res.status(400).json({error: 'Garajda kamida bitta avtomobil qolishi shart.'});
      return;
    }
    const idx = user.vehicles.findIndex((v) => v.instanceId === instanceId);
    if (idx < 0) {
      res.status(404).json({error: 'Avtomobil topilmadi.'});
      return;
    }
    const car = user.vehicles[idx];
    const spec = VEHICLE_CATALOG.find((v) => v.id === car.specId);
    const refund = Math.round((spec?.priceUzs || 50_000_000) * 0.72);
    user.vehicles.splice(idx, 1);
    if (user.activeVehicleId === instanceId) user.activeVehicleId = user.vehicles[0].instanceId;
    user.balanceUzs += refund;
    addTx(user, 'income', refund, `${spec?.name || 'Avtomobil'} sotildi`);
    saveDb();
    res.json({user: sanitizeUser(user)});
  });

  app.post('/api/vehicles/select', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const instanceId = String(req.body?.instanceId || '');
    if (!user.vehicles.some((v) => v.instanceId === instanceId)) {
      res.status(404).json({error: 'Avtomobil topilmadi.'});
      return;
    }
    user.activeVehicleId = instanceId;
    saveDb();
    res.json({user: sanitizeUser(user)});
  });

  app.post('/api/vehicles/tune', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const instanceId = String(req.body?.instanceId || user.activeVehicleId);
    const action = String(req.body?.action || '');
    const car = user.vehicles.find((v) => v.instanceId === instanceId);
    if (!car) {
      res.status(404).json({error: 'Avtomobil topilmadi.'});
      return;
    }

    let cost = 0;
    let label = '';

    if (action === 'color') {
      const hex = String(req.body?.color || '');
      if (!/^#[0-9a-fA-F]{6}$/.test(hex)) {
        res.status(400).json({error: 'Rang noto‘g‘ri.'});
        return;
      }
      cost = TUNING_PRICES.color;
      if (user.balanceUzs < cost) {
        res.status(400).json({error: 'Mablag‘ yetarli emas.'});
        return;
      }
      car.color = hex;
      label = 'Avtomobil rangi almashtirildi';
    } else if (action === 'rims') {
      const rim = String(req.body?.rimStyle || 'sport');
      if (!['standard', 'sport', 'gold'].includes(rim)) {
        res.status(400).json({error: 'Disk turi noto‘g‘ri.'});
        return;
      }
      cost = TUNING_PRICES.rims;
      if (user.balanceUzs < cost) {
        res.status(400).json({error: 'Mablag‘ yetarli emas.'});
        return;
      }
      car.rimStyle = rim as OwnedVehicle['rimStyle'];
      label = `Disklar yangilandi (${rim})`;
    } else if (action === 'plate') {
      const plate = String(req.body?.plateNumber || '').toUpperCase().replace(/[^A-Z0-9 ]/g, '').trim().slice(0, 12);
      if (plate.length < 4) {
        res.status(400).json({error: 'Raqam kamida 4 belgidan iborat bo‘lsin.'});
        return;
      }
      cost = TUNING_PRICES.plate;
      if (user.balanceUzs < cost) {
        res.status(400).json({error: 'Mablag‘ yetarli emas.'});
        return;
      }
      car.plateNumber = plate;
      label = `Raqam o‘zgartirildi: ${plate}`;
    } else if (action === 'engine') {
      if (car.engineLevel >= 3) {
        res.status(400).json({error: 'Dvigatel eng yuqori darajada.'});
        return;
      }
      cost = TUNING_PRICES.engineLevel[car.engineLevel + 1];
      if (user.balanceUzs < cost) {
        res.status(400).json({error: 'Mablag‘ yetarli emas.'});
        return;
      }
      car.engineLevel += 1;
      label = `Dvigatel kuchaytirildi (Bosqich ${car.engineLevel})`;
    } else if (action === 'turbo') {
      if (car.turboInstalled) {
        res.status(400).json({error: 'Turbo allaqachon o‘rnatilgan.'});
        return;
      }
      cost = TUNING_PRICES.turbo;
      if (user.balanceUzs < cost) {
        res.status(400).json({error: 'Mablag‘ yetarli emas.'});
        return;
      }
      car.turboInstalled = true;
      label = 'Turbo o‘rnatildi';
    } else if (action === 'spoiler') {
      const sp = String(req.body?.spoilerStyle || 'none');
      if (!['none', 'lip', 'gt'].includes(sp)) {
        res.status(400).json({error: 'Spoyler turi noto‘g‘ri.'});
        return;
      }
      cost = sp === 'none' ? 0 : TUNING_PRICES.spoiler;
      if (user.balanceUzs < cost) {
        res.status(400).json({error: 'Mablag‘ yetarli emas.'});
        return;
      }
      car.spoilerStyle = sp as OwnedVehicle['spoilerStyle'];
      label = `Spoyler yangilandi (${sp})`;
    } else if (action === 'suspension') {
      const lvl = Math.floor(Number(req.body?.lowered));
      if (![0, 1, 2].includes(lvl)) {
        res.status(400).json({error: 'Balandlik darajasi noto‘g‘ri.'});
        return;
      }
      cost = lvl === 0 ? 0 : TUNING_PRICES.suspension;
      if (user.balanceUzs < cost) {
        res.status(400).json({error: 'Mablag‘ yetarli emas.'});
        return;
      }
      car.lowered = lvl;
      label = `Avtomobil balandligi sozlandi (${lvl})`;
    } else if (action === 'repair') {
      cost = TUNING_PRICES.repair;
      if (user.balanceUzs < cost) {
        res.status(400).json({error: 'Mablag‘ yetarli emas.'});
        return;
      }
      car.damage = 0;
      label = 'Avtomobil ta’mirlandi';
    } else if (action === 'wash') {
      cost = TUNING_PRICES.wash;
      if (user.balanceUzs < cost) {
        res.status(400).json({error: 'Mablag‘ yetarli emas.'});
        return;
      }
      car.washLevel = 100;
      label = 'Avtomobil yuvildi';
    } else if (action === 'refuel') {
      cost = TUNING_PRICES.refuel;
      if (user.balanceUzs < cost) {
        res.status(400).json({error: 'Mablag‘ yetarli emas.'});
        return;
      }
      car.fuel = 100;
      label = 'Yoqilg‘i to‘ldirildi';
    } else {
      res.status(400).json({error: 'Noto‘g‘ri tuning amali.'});
      return;
    }

    user.balanceUzs -= cost;
    if (cost > 0) addTx(user, 'expense', -cost, label);
    saveDb();
    res.json({user: sanitizeUser(user)});
  });

  // Persist live vehicle fuel & damage periodically so state survives refresh
  app.post('/api/vehicles/state', requireAuth, rateLimit(30), (req: AuthedRequest, res) => {
    const user = req.user!;
    const instanceId = String(req.body?.instanceId || user.activeVehicleId);
    const car = user.vehicles.find((v) => v.instanceId === instanceId);
    if (!car) {
      res.status(404).json({error: 'Avtomobil topilmadi.'});
      return;
    }
    const fuel = Number(req.body?.fuel);
    const damage = Number(req.body?.damage);
    if (Number.isFinite(fuel)) car.fuel = Math.max(0, Math.min(100, Math.round(fuel)));
    if (Number.isFinite(damage)) car.damage = Math.max(0, Math.min(100, Math.round(damage)));
    saveDb();
    res.json({ok: true});
  });

  // ---- Jobs (Taxi, Courier, Cargo, Bus) ----
  app.post('/api/jobs/request', requireAuth, (req: AuthedRequest, res) => {
    const kind = String(req.body?.kind || 'taxi');
    if (!['taxi', 'courier', 'cargo', 'bus'].includes(kind)) {
      res.status(400).json({error: 'Kasb turi noto‘g‘ri.'});
      return;
    }
    const job = buildRandomJob(kind as ActiveJob['kind']);
    serverJobs.set(req.user!.id, job);
    res.json({job});
  });

  app.post('/api/jobs/pickup', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const jobId = String(req.body?.jobId || '');
    const job = serverJobs.get(user.id);
    if (!job || job.id !== jobId) {
      res.status(400).json({error: 'Faol buyurtma topilmadi.'});
      return;
    }
    job.stage = 'to_dropoff';
    serverJobs.set(user.id, job);
    res.json({job});
  });

  app.post('/api/jobs/complete', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const jobId = String(req.body?.jobId || '');
    const job = serverJobs.get(user.id);
    if (!job || job.id !== jobId) {
      res.status(400).json({error: 'Faol buyurtma topilmadi.'});
      return;
    }
    if (job.stage !== 'to_dropoff') {
      res.status(400).json({error: 'Avval yo‘lovchi yoki yukni olib keting.'});
      return;
    }
    const now = Date.now();
    if (now - user.lastJobRewardAt < 2500) {
      res.status(429).json({error: 'Buyurtmani biroz sekinroq yakunlang.'});
      return;
    }
    user.lastJobRewardAt = now;
    serverJobs.delete(user.id);

    user.balanceUzs += job.rewardUzs;
    user.completedJobs += 1;
    grantXp(user, 60);
    addTx(user, 'income', job.rewardUzs, `${job.title}: ${job.dropoffLabel}`);
    if (user.completedJobs >= 1 && !user.achievements.includes('Birinchi buyurtma')) {
      user.achievements.push('Birinchi buyurtma');
    }
    saveDb();
    res.json({user: sanitizeUser(user), rewardUzs: job.rewardUzs});
  });

  // ---- Properties & Furniture ----
  app.post('/api/properties/buy', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const propId = String(req.body?.propertyId || '');
    const prop = PROPERTIES_CATALOG.find((p) => p.id === propId);
    if (!prop) {
      res.status(404).json({error: 'Uy topilmadi.'});
      return;
    }
    if (user.ownedPropertyIds.includes(propId)) {
      res.status(400).json({error: 'Siz bu uyga allaqachon egasiz.'});
      return;
    }
    if (user.balanceUzs < prop.priceUzs) {
      res.status(400).json({error: 'Mablag‘ yetarli emas.'});
      return;
    }
    user.balanceUzs -= prop.priceUzs;
    user.ownedPropertyIds.push(propId);
    user.homeFurniture[propId] = [];
    addTx(user, 'expense', -prop.priceUzs, `${prop.name} sotib olindi`);
    if (!user.achievements.includes('Uy egasi')) user.achievements.push('Uy egasi');
    grantXp(user, 120);
    saveDb();
    res.json({user: sanitizeUser(user)});
  });

  app.post('/api/properties/furniture', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const propId = String(req.body?.propertyId || '');
    const itemId = String(req.body?.furnitureId || '');
    if (!user.ownedPropertyIds.includes(propId)) {
      res.status(403).json({error: 'Bu uy sizga tegishli emas.'});
      return;
    }
    const item = FURNITURE_CATALOG.find((f) => f.id === itemId);
    if (!item) {
      res.status(404).json({error: 'Mebel topilmadi.'});
      return;
    }
    const list = user.homeFurniture[propId] || [];
    if (list.includes(itemId)) {
      res.status(400).json({error: 'Bu jihoz allaqachon joylashtirilgan.'});
      return;
    }
    if (user.balanceUzs < item.priceUzs) {
      res.status(400).json({error: 'Mablag‘ yetarli emas.'});
      return;
    }
    user.balanceUzs -= item.priceUzs;
    list.push(itemId);
    user.homeFurniture[propId] = list;
    addTx(user, 'expense', -item.priceUzs, `Jihoz: ${item.label}`);
    saveDb();
    res.json({user: sanitizeUser(user)});
  });

  // ---- Businesses ----
  app.post('/api/businesses/buy', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const bizId = String(req.body?.businessId || '');
    const spec = BUSINESSES_CATALOG.find((b) => b.id === bizId);
    if (!spec) {
      res.status(404).json({error: 'Biznes topilmadi.'});
      return;
    }
    if (user.businesses.some((b) => b.businessId === bizId)) {
      res.status(400).json({error: 'Siz bu biznesga egasiz.'});
      return;
    }
    if (user.balanceUzs < spec.priceUzs) {
      res.status(400).json({error: 'Mablag‘ yetarli emas.'});
      return;
    }
    user.balanceUzs -= spec.priceUzs;
    user.businesses.push({
      businessId: bizId,
      employees: 2,
      priceMultiplier: 1.0,
      level: 1,
      lastCollectedAt: Date.now(),
    });
    addTx(user, 'expense', -spec.priceUzs, `Biznes: ${spec.name}`);
    if (!user.achievements.includes('Tadbirkor')) user.achievements.push('Tadbirkor');
    grantXp(user, 150);
    saveDb();
    res.json({user: sanitizeUser(user)});
  });

  app.post('/api/businesses/manage', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const bizId = String(req.body?.businessId || '');
    const action = String(req.body?.action || '');
    const owned = user.businesses.find((b) => b.businessId === bizId);
    const spec = BUSINESSES_CATALOG.find((b) => b.id === bizId);
    if (!owned || !spec) {
      res.status(404).json({error: 'Biznes topilmadi.'});
      return;
    }

    if (action === 'collect') {
      const elapsedMin = Math.min(120, Math.max(0.25, (Date.now() - owned.lastCollectedAt) / 60_000));
      const income = Math.round(
        (spec.baseIncomePerMin * owned.level * (1 + owned.employees * 0.12) * elapsedMin) / 1000,
      ) * 1000;
      owned.lastCollectedAt = Date.now();
      user.balanceUzs += income;
      addTx(user, 'income', income, `${spec.name} daromadi`);
      saveDb();
      res.json({user: sanitizeUser(user), collectedUzs: income});
      return;
    }
    if (action === 'upgrade') {
      if (owned.level >= spec.maxLevel) {
        res.status(400).json({error: 'Maksimal darajada.'});
        return;
      }
      const cost = Math.round(spec.priceUzs * 0.45 * owned.level);
      if (user.balanceUzs < cost) {
        res.status(400).json({error: 'Mablag‘ yetarli emas.'});
        return;
      }
      user.balanceUzs -= cost;
      owned.level += 1;
      owned.employees += 1;
      addTx(user, 'expense', -cost, `${spec.name} daraja ${owned.level}`);
      saveDb();
      res.json({user: sanitizeUser(user)});
      return;
    }
    res.status(400).json({error: 'Noma’lum amal.'});
  });

  // ---- Races ----
  app.post('/api/races/finish', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const raceId = String(req.body?.raceId || '');
    const race = RACES_CATALOG.find((r) => r.id === raceId);
    if (!race) {
      res.status(404).json({error: 'Poyga topilmadi.'});
      return;
    }
    const elapsedSec = Math.max(5, Math.min(600, Number(req.body?.elapsedSec) || 60));
    const driftBonus = Math.min(150_000, Math.max(0, Math.floor(Number(req.body?.driftScore) || 0) * 120));
    const payout = race.rewardUzs + driftBonus;
    user.balanceUzs += payout;
    grantXp(user, 95);
    addTx(user, 'income', payout, `Poyga: ${race.name} (${elapsedSec.toFixed(1)}s)`);
    if (!user.achievements.includes('Poygachi')) user.achievements.push('Poygachi');
    saveDb();
    res.json({user: sanitizeUser(user), rewardUzs: payout});
  });

  // ---- Police / YPX Fines (server-side validated) ----
  app.post('/api/police/fine', requireAuth, rateLimit(20), (req: AuthedRequest, res) => {
    const user = req.user!;
    const stars = Math.max(1, Math.min(3, Math.floor(Number(req.body?.wantedLevel) || 1)));
    const voluntary = Boolean(req.body?.voluntary);
    const baseFine = stars === 1 ? 65_000 : stars === 2 ? 145_000 : 260_000;
    const fineUzs = voluntary ? Math.round(baseFine * 0.65) : baseFine;
    const charged = Math.min(user.balanceUzs, fineUzs);
    user.balanceUzs -= charged;
    addTx(
      user,
      'expense',
      -charged,
      voluntary ? `YPX ixtiyoriy jarima (${stars}★)` : `YPX jarima (${stars}★)`,
    );
    saveDb();
    res.json({user: sanitizeUser(user), fineUzs: charged});
  });

  // ---- Social / Friends ----
  app.post('/api/friends/add', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const friendUsername = safeUsername(req.body?.username);
    const friend = Object.values(db.users).find((u) => u.username === friendUsername);
    if (!friend || friend.id === user.id) {
      res.status(404).json({error: 'Foydalanuvchi topilmadi.'});
      return;
    }
    if (!user.friends.includes(friend.username)) user.friends.push(friend.username);
    saveDb();
    res.json({user: sanitizeUser(user)});
  });

  // ---- Admin Panel (Env passcode override OR first-run atomic setup) ----
  function envAdminPasscode(): string {
    return (process.env.ADMIN_PASSCODE || '').trim();
  }

  app.get('/api/admin/status', requireAuth, (req: AuthedRequest, res) => {
    const envCode = envAdminPasscode();
    const needsSetup = !envCode && !db.adminPasscodeHash;
    res.json({
      isAdmin: Boolean(req.user?.isAdmin),
      needsSetup,
      envOverride: Boolean(envCode),
    });
  });

  app.post('/api/admin/setup', requireAuth, (req: AuthedRequest, res) => {
    if (envAdminPasscode() || db.adminPasscodeHash) {
      res.status(409).json({error: 'Administrator paroli allaqachon o‘rnatilgan.'});
      return;
    }
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < 6) {
      res.status(400).json({error: 'Admin paroli kamida 6 belgidan iborat bo‘lsin.'});
      return;
    }
    const {hash, salt} = hashSecret(passcode);
    db.adminPasscodeHash = hash;
    db.adminPasscodeSalt = salt;
    req.user!.isAdmin = true;
    addLog(req.user!.username, 'Dastlabki administrator paroli o‘rnatildi');
    saveDb();
    res.json({user: sanitizeUser(req.user!)});
  });

  app.post('/api/admin/unlock', requireAuth, rateLimit(15), (req: AuthedRequest, res) => {
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    const envCode = envAdminPasscode();
    let ok = false;
    if (envCode) {
      const a = Buffer.from(passcode);
      const b = Buffer.from(envCode);
      ok = a.length === b.length && crypto.timingSafeEqual(a, b);
    } else if (db.adminPasscodeHash && db.adminPasscodeSalt) {
      ok = verifySecret(passcode, db.adminPasscodeHash, db.adminPasscodeSalt);
    }
    if (!ok) {
      res.status(403).json({error: 'Admin paroli noto‘g‘ri.'});
      return;
    }
    req.user!.isAdmin = true;
    addLog(req.user!.username, 'Admin panelga kirdi');
    saveDb();
    res.json({user: sanitizeUser(req.user!)});
  });

  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const users = Object.values(db.users).map(sanitizeUser);
    const totalBalance = users.reduce((sum, u) => sum + u.balanceUzs, 0);
    res.json({
      stats: {
        totalUsers: users.length,
        onlinePlayers: onlinePlayers.size,
        totalBalanceUzs: totalBalance,
        regionsCount: REGIONS_CATALOG.length,
        vehiclesCatalogCount: VEHICLE_CATALOG.length,
      },
      users,
      logs: db.logs.slice(0, 40),
      announcements: db.announcements.slice(0, 20),
    });
  });

  app.post('/api/admin/user/:id/action', requireAdmin, (req: AuthedRequest, res) => {
    const target = db.users[String(req.params.id)];
    if (!target) {
      res.status(404).json({error: 'O‘yinchi topilmadi.'});
      return;
    }
    const action = String(req.body?.action || '');
    if (action === 'ban') {
      target.banned = !target.banned;
      addLog(req.user!.username, `${target.username} ${target.banned ? 'bloklandi' : 'blokdan chiqarildi'}`);
    } else if (action === 'adjustBalance') {
      const delta = Math.floor(Number(req.body?.amount) || 0);
      if (Math.abs(delta) > 100_000_000) {
        res.status(400).json({error: 'Bir martalik o‘zgarish chegarasi: ±100 mln so‘m.'});
        return;
      }
      target.balanceUzs = Math.max(0, target.balanceUzs + delta);
      addTx(target, delta >= 0 ? 'income' : 'expense', delta, 'Administrator tuzatishi');
      addLog(req.user!.username, `${target.username} balans: ${delta >= 0 ? '+' : ''}${delta}`);
    } else {
      res.status(400).json({error: 'Noma’lum administrator amali.'});
      return;
    }
    saveDb();
    res.json({user: sanitizeUser(target)});
  });

  app.post('/api/admin/news', requireAdmin, (req: AuthedRequest, res) => {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 80) : '';
    const body = typeof req.body?.body === 'string' ? req.body.body.trim().slice(0, 280) : '';
    if (!title || !body) {
      res.status(400).json({error: 'Sarlavha va matn kiritilishi shart.'});
      return;
    }
    db.announcements.unshift({id: crypto.randomUUID(), title, body, createdAt: Date.now()});
    addLog(req.user!.username, `Yangilik e’lon qilindi: ${title}`);
    saveDb();
    res.json({announcements: db.announcements.slice(0, 10)});
  });

  // ---- HTTP + WebSocket Multiplayer Server ----
  const server = http.createServer(app);
  const wss = new WebSocketServer({server, path: '/ws'});

  interface SocketMeta {
    ws: WebSocket;
    player: RemotePlayer;
    lastChatAt: number;
  }
  const onlinePlayers = new Map<string, SocketMeta>();

  function broadcast(payload: unknown, excludeId?: string): void {
    const msg = JSON.stringify(payload);
    for (const [id, entry] of onlinePlayers.entries()) {
      if (id === excludeId) continue;
      if (entry.ws.readyState === WebSocket.OPEN) {
        entry.ws.send(msg);
      }
    }
  }

  wss.on('connection', (ws) => {
    let connId = `guest-${crypto.randomUUID().slice(0, 8)}`;

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw));
      } catch {
        return;
      }

      const type = String(msg.type || '');

      if (type === 'join') {
        const token = typeof msg.token === 'string' ? msg.token : '';
        const uid = token ? verifyToken(token) : null;
        const dbUser = uid ? db.users[uid] : undefined;
        const displayName = dbUser
          ? dbUser.displayName
          : String(msg.displayName || 'Mehmon').slice(0, 20);
        const regionId = String(msg.regionId || 'toshkent');
        const nextConnId = dbUser ? dbUser.id : connId;
        if (nextConnId !== connId && onlinePlayers.has(connId)) {
          onlinePlayers.delete(connId);
          broadcast({type: 'player:left', id: connId});
        }
        connId = nextConnId;

        const player: RemotePlayer = {
          id: connId,
          displayName,
          regionId,
          x: Number(msg.x) || 5.2,
          z: Number(msg.z) || 74,
          heading: Number(msg.heading) || 0,
          speedKmh: 0,
          color: typeof msg.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(msg.color) ? msg.color : '#1FC7B6',
          vehicleName: String(msg.vehicleName || 'Zarafshon S4').slice(0, 24),
          specId: typeof msg.specId === 'string' && VEHICLE_CATALOG.some((v) => v.id === msg.specId) ? msg.specId : 'zarafshon-s4',
          rimStyle: ['standard', 'sport', 'gold'].includes(String(msg.rimStyle)) ? (msg.rimStyle as RemotePlayer['rimStyle']) : 'standard',
          spoilerStyle: ['none', 'lip', 'gt'].includes(String(msg.spoilerStyle)) ? (msg.spoilerStyle as RemotePlayer['spoilerStyle']) : 'none',
          lowered: [0, 1, 2].includes(Number(msg.lowered)) ? Number(msg.lowered) : 0,
          turboInstalled: Boolean(msg.turboInstalled),
          updatedAt: Date.now(),
        };

        onlinePlayers.set(connId, {ws, player, lastChatAt: 0});

        ws.send(
          JSON.stringify({
            type: 'init',
            selfId: connId,
            players: Array.from(onlinePlayers.values())
              .map((m) => m.player)
              .filter((p) => p.id !== connId),
            chat: db.chatHistory.slice(-40),
          }),
        );
        broadcast({type: 'player:joined', player}, connId);
        return;
      }

      const entry = onlinePlayers.get(connId);
      if (!entry) return;

      if (type === 'move') {
        const x = Number(msg.x);
        const z = Number(msg.z);
        if (!Number.isFinite(x) || !Number.isFinite(z)) return;
        entry.player.x = Math.max(-200, Math.min(200, x));
        entry.player.z = Math.max(-200, Math.min(200, z));
        entry.player.heading = Number.isFinite(Number(msg.heading)) ? Number(msg.heading) : 0;
        entry.player.speedKmh = Math.max(0, Math.min(350, Number(msg.speedKmh) || 0));
        if (typeof msg.regionId === 'string') entry.player.regionId = msg.regionId;
        if (typeof msg.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(msg.color)) {
          entry.player.color = msg.color;
        }
        if (typeof msg.specId === 'string' && VEHICLE_CATALOG.some((v) => v.id === msg.specId)) {
          entry.player.specId = msg.specId;
        }
        if (['standard', 'sport', 'gold'].includes(String(msg.rimStyle))) {
          entry.player.rimStyle = msg.rimStyle as RemotePlayer['rimStyle'];
        }
        if (['none', 'lip', 'gt'].includes(String(msg.spoilerStyle))) {
          entry.player.spoilerStyle = msg.spoilerStyle as RemotePlayer['spoilerStyle'];
        }
        if ([0, 1, 2].includes(Number(msg.lowered))) {
          entry.player.lowered = Number(msg.lowered);
        }
        if (typeof msg.turboInstalled === 'boolean') {
          entry.player.turboInstalled = msg.turboInstalled;
        }
        entry.player.updatedAt = Date.now();
        broadcast({type: 'player:moved', player: entry.player}, connId);
      } else if (type === 'chat') {
        const now = Date.now();
        if (now - entry.lastChatAt < 700) return;
        const text = typeof msg.text === 'string' ? msg.text.trim().slice(0, 220) : '';
        if (!text) return;
        entry.lastChatAt = now;
        const chatMsg: ChatMessage = {
          id: crypto.randomUUID(),
          senderId: connId,
          senderName: entry.player.displayName,
          regionId: entry.player.regionId,
          text,
          ts: now,
        };
        db.chatHistory.push(chatMsg);
        if (db.chatHistory.length > 80) db.chatHistory.shift();
        broadcast({type: 'chat:message', message: chatMsg});
      }
    });

    ws.on('close', () => {
      if (onlinePlayers.has(connId)) {
        onlinePlayers.delete(connId);
        broadcast({type: 'player:left', id: connId});
      }
    });
  });

  // Mount Vite middleware in dev OR serve compiled dist in production
  if (!isProd) {
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`O'zbekiston Drive server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server error:', err);
  process.exit(1);
});
