/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ScreenMode = 'loading' | 'auth' | 'character' | 'menu' | 'playing';

export type CameraMode = 'chase' | 'far' | 'hood' | 'salon' | 'free';

export type TransmissionMode = 'auto' | 'manual';

export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';

export type MobileControlStyle = 'wheel' | 'joystick';

export type TimeOfDay = 'morning' | 'day' | 'evening' | 'night';

export type WeatherKind = 'clear' | 'cloudy' | 'rain' | 'snow' | 'fog';

export type LanguageCode = 'uz' | 'ru' | 'en';

export type TurnSignal = 'off' | 'left' | 'right' | 'hazard';

export interface GameSettings {
  graphics: GraphicsQuality;
  transmission: TransmissionMode;
  mobileControlStyle: MobileControlStyle;
  mobileHudOpacity: number;
  absEnabled: boolean;
  espEnabled: boolean;
  steerSensitivity: number; // 0.6..1.5
  cameraSensitivity: number; // 0.6..1.5
  policeEnabled: boolean;
  trafficEnabled: boolean;
  pedestriansEnabled: boolean;
  sirenEnabled: boolean;
  audioMaster: number;
  audioEngine: number;
  audioSfx: number;
  audioMuted: boolean;
  language: LanguageCode;
  textScale: number;
  hudScale: number;
  reducedMotion: boolean;
  timeOfDay: TimeOfDay;
  weather: WeatherKind;
}

export interface MinimapBlip {
  x: number;
  z: number;
  kind: 'traffic' | 'police';
  alert?: boolean;
}

export interface VehicleTelemetry {
  speedKmh: number;
  rpm: number;
  maxRpm: number;
  gear: number; // -1 = R, 0 = N, 1..6
  fuel: number; // 0..100
  nitro: number; // 0..100
  damage: number; // 0..100
  engineOn: boolean;
  headlightsOn: boolean;
  handbrakeOn: boolean;
  absActive: boolean;
  espActive: boolean;
  turboBoost: number; // 0..1
  nitroActive: boolean;
  turnSignal: TurnSignal;
  isDrifting: boolean;
  wantedLevel: number; // 0..3
  policeDistanceM: number; // nearest YPX distance
  policeArrestProgress: number; // 0..1
  policeEscapeProgress: number; // 0..1
  isOnFoot: boolean;
  nearCar: boolean;
  activeBlips: MinimapBlip[];
  x: number;
  z: number;
  heading: number;
  steerAngle: number;
  districtLabel: string;
  streetLabel: string;
  fps: number;
}

export interface VehicleSpec {
  id: string;
  name: string;
  classLabel: string;
  category: 'daily' | 'sport' | 'suv' | 'electric' | 'commercial';
  year: number;
  priceUzs: number;
  bodyColor: string;
  accentColor: string;
  plateNumber: string;
  maxSpeedKmh: number;
  accelerationForce: number;
  brakeForce: number;
  massKg: number;
  horsePower: number;
  gearRatios: number[];
  finalDrive: number;
  redlineRpm: number;
  fuelCapacityLiters: number;
  stats: {
    speed: number;
    acceleration: number;
    braking: number;
    handling: number;
  };
}

export type SpoilerStyle = 'none' | 'lip' | 'gt';

export interface OwnedVehicle {
  instanceId: string;
  specId: string;
  color: string;
  accentColor: string;
  rimStyle: 'standard' | 'sport' | 'gold';
  spoilerStyle?: SpoilerStyle;
  lowered?: number; // 0 = stock, 1 = sport (-1 step), 2 = stance (-2 step)
  plateNumber: string;
  engineLevel: number; // 0..3
  turboInstalled: boolean;
  nitroInstalled: boolean;
  damage: number;
  fuel: number;
  washLevel: number; // 0..100
}

export interface CharacterAppearance {
  skinTone: string;
  hairStyle: 'short' | 'fade' | 'classic' | 'cap';
  hairColor: string;
  outfit: 'casual' | 'business' | 'sport' | 'silk';
  topColor: string;
  pantsColor: string;
  shoesColor: string;
  accessory: 'none' | 'glasses' | 'watch' | 'scarf';
}

export interface BankTransaction {
  id: string;
  kind: 'income' | 'expense' | 'transfer';
  amount: number;
  label: string;
  createdAt: string;
}

export interface ActiveJob {
  id: string;
  kind: 'taxi' | 'courier' | 'cargo' | 'bus';
  title: string;
  passengerName?: string;
  rating?: number;
  pickupX: number;
  pickupZ: number;
  pickupLabel: string;
  dropoffX: number;
  dropoffZ: number;
  dropoffLabel: string;
  distanceM: number;
  rewardUzs: number;
  stage: 'to_pickup' | 'to_dropoff';
}

export interface ActiveRace {
  id: string;
  raceId: string;
  title: string;
  mode: 'drag' | 'drift' | 'street' | 'time_trial';
  checkpoints: Array<{x: number; z: number}>;
  nextIndex: number;
  startedAtMs: number;
  rewardUzs: number;
  driftScore: number;
}

export interface OwnedBusiness {
  businessId: string;
  employees: number;
  priceMultiplier: number; // 0.8..1.5
  level: number; // 1..5
  lastCollectedAt: number;
}

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  isAdmin: boolean;
  banned: boolean;
  balanceUzs: number;
  level: number;
  xp: number;
  rating: number;
  completedJobs: number;
  activeRegionId: string;
  activeVehicleId: string;
  appearance: CharacterAppearance;
  vehicles: OwnedVehicle[];
  ownedPropertyIds: string[];
  homeFurniture: Record<string, string[]>;
  businesses: OwnedBusiness[];
  transactions: BankTransaction[];
  achievements: string[];
  friends: string[];
}

export interface PropertyListing {
  id: string;
  name: string;
  type: 'apartment_sm' | 'apartment_md' | 'apartment_lg' | 'courtyard' | 'villa' | 'premium';
  regionId: string;
  priceUzs: number;
  garageSlots: number;
  rooms: number;
  areaSqm: number;
  x: number;
  z: number;
}

export interface BusinessListing {
  id: string;
  name: string;
  category:
    | 'showroom'
    | 'service'
    | 'carwash'
    | 'restaurant'
    | 'cafe'
    | 'hotel'
    | 'fuel'
    | 'taxi_co'
    | 'logistics'
    | 'shop';
  priceUzs: number;
  baseIncomePerMin: number;
  maxLevel: number;
  description: string;
}

export interface RaceDefinition {
  id: string;
  name: string;
  mode: 'drag' | 'drift' | 'street' | 'time_trial';
  rewardUzs: number;
  entryFeeUzs: number;
  targetSeconds?: number;
  checkpoints: Array<{x: number; z: number}>;
}

export interface RegionDef {
  id: string;
  name: string;
  subtitle: string;
  skyColorDay: number;
  fogColorEvening: number;
  accentHex: string;
  landmarkTitle: string;
  weatherBias: WeatherKind;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  regionId: string;
  text: string;
  ts: number;
}

export interface RemotePlayer {
  id: string;
  displayName: string;
  regionId: string;
  x: number;
  z: number;
  heading: number;
  speedKmh: number;
  color: string;
  vehicleName: string;
  specId?: string;
  rimStyle?: 'standard' | 'sport' | 'gold';
  spoilerStyle?: SpoilerStyle;
  lowered?: number;
  turboInstalled?: boolean;
  updatedAt: number;
}

export interface WorldRoadSegment {
  id: string;
  name: string;
  x: number;
  z: number;
  width: number;
  length: number;
  orientation: 'ns' | 'ew';
  lanes: number;
}

export interface WorldCollider {
  id: string;
  kind: 'box' | 'circle';
  x: number;
  z: number;
  halfW?: number;
  halfD?: number;
  radius?: number;
  height: number;
  label?: string;
}

export interface WorldPoi {
  id: string;
  label: Record<LanguageCode, string>;
  kind: 'landmark' | 'fuel' | 'service' | 'plaza' | 'spawn';
  x: number;
  z: number;
  color: string;
}

export interface ToastItem {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'warning' | 'danger';
  durationMs?: number;
}

export interface MobileInputState {
  throttle: number;
  brake: number;
  steer: number;
  handbrake: boolean;
  nitro: boolean;
}

export type AppOverlay =
  | null
  | 'phone'
  | 'garage'
  | 'market'
  | 'bank'
  | 'jobs'
  | 'properties'
  | 'businesses'
  | 'races'
  | 'regions'
  | 'map'
  | 'profile'
  | 'chat'
  | 'admin'
  | 'settings';
