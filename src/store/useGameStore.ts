/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {create} from 'zustand';
import {VEHICLE_CATALOG} from '../shared/constants/catalog';
import {INITIAL_VIRTUAL_BALANCE_UZS} from '../shared/constants/vehicle';
import type {
  ActiveJob,
  ActiveRace,
  AppOverlay,
  CameraMode,
  ChatMessage,
  GameSettings,
  RemotePlayer,
  ScreenMode,
  ToastItem,
  UserProfile,
  VehicleSpec,
  VehicleTelemetry,
} from '../shared/types/game';

const DEFAULT_TELEMETRY: VehicleTelemetry = {
  speedKmh: 0,
  rpm: 850,
  maxRpm: 6800,
  gear: 1,
  fuel: 86,
  nitro: 100,
  damage: 0,
  engineOn: true,
  headlightsOn: true,
  handbrakeOn: false,
  absActive: false,
  espActive: false,
  turboBoost: 0,
  nitroActive: false,
  turnSignal: 'off',
  isDrifting: false,
  wantedLevel: 0,
  policeDistanceM: 999,
  policeArrestProgress: 0,
  policeEscapeProgress: 0,
  isOnFoot: false,
  nearCar: true,
  activeBlips: [],
  x: 5.2,
  z: 74,
  heading: 0,
  steerAngle: 0,
  districtLabel: 'Toshkent markazi',
  streetLabel: 'Amir Temur shoh ko‘chasi',
  fps: 60,
};

const DEFAULT_SETTINGS: GameSettings = {
  graphics: 'high',
  transmission: 'auto',
  mobileControlStyle: 'wheel',
  mobileHudOpacity: 0.9,
  absEnabled: true,
  espEnabled: true,
  steerSensitivity: 1.0,
  cameraSensitivity: 1.0,
  policeEnabled: true,
  trafficEnabled: true,
  pedestriansEnabled: true,
  sirenEnabled: true,
  audioMaster: 0.75,
  audioEngine: 0.7,
  audioSfx: 0.8,
  audioMuted: false,
  language: 'uz',
  textScale: 1,
  hudScale: 1,
  reducedMotion: false,
  timeOfDay: 'evening',
  weather: 'clear',
};

function loadInitialSettings(): GameSettings {
  try {
    const raw = window.localStorage.getItem('uzdrive_settings_v1');
    if (!raw) return DEFAULT_SETTINGS;
    return {...DEFAULT_SETTINGS, ...JSON.parse(raw)};
  } catch {
    return DEFAULT_SETTINGS;
  }
}

interface GameStoreState {
  screen: ScreenMode;
  loadingProgress: number;
  loadingStage: string;
  cameraMode: CameraMode;
  balanceUzs: number;
  user: UserProfile | null;
  activeRegionId: string;
  activeOverlay: AppOverlay;
  activeJob: ActiveJob | null;
  activeRace: ActiveRace | null;
  mpConnected: boolean;
  remotePlayers: RemotePlayer[];
  chatMessages: ChatMessage[];
  settings: GameSettings;
  telemetry: VehicleTelemetry;
  hasStartedDrive: boolean;
  isSettingsOpen: boolean;
  upcomingModal: {feature: string; phase: number; summary: string} | null;
  toasts: ToastItem[];
  isTouchDevice: boolean;
  webglError: string | null;

  setScreen: (screen: ScreenMode) => void;
  setLoading: (progress: number, stage: string) => void;
  setCameraMode: (mode: CameraMode) => void;
  cycleCameraMode: () => void;
  setUser: (user: UserProfile | null) => void;
  setActiveRegionId: (id: string) => void;
  setActiveOverlay: (overlay: AppOverlay) => void;
  setActiveJob: (job: ActiveJob | null) => void;
  setActiveRace: (race: ActiveRace | null) => void;
  setMpConnected: (connected: boolean) => void;
  setRemotePlayers: (players: RemotePlayer[]) => void;
  upsertRemotePlayer: (player: RemotePlayer) => void;
  removeRemotePlayer: (id: string) => void;
  setChatMessages: (messages: ChatMessage[]) => void;
  appendChatMessage: (message: ChatMessage) => void;
  updateSettings: (partial: Partial<GameSettings>) => void;
  setTelemetry: (telemetry: VehicleTelemetry) => void;
  setHasStartedDrive: (started: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
  openUpcomingModal: (feature: string, phase: number, summary: string) => void;
  closeUpcomingModal: () => void;
  pushToast: (message: string, tone?: ToastItem['tone'], durationMs?: number) => void;
  dismissToast: (id: string) => void;
  setWebglError: (err: string | null) => void;
  getActiveVehicleSpec: () => VehicleSpec;
}

const CAMERA_ORDER: CameraMode[] = ['chase', 'far', 'hood', 'salon', 'free'];

export const useGameStore = create<GameStoreState>((set, get) => ({
  screen: 'loading',
  loadingProgress: 0,
  loadingStage: 'Muhit tayyorlanmoqda',
  cameraMode: 'chase',
  balanceUzs: INITIAL_VIRTUAL_BALANCE_UZS,
  user: null,
  activeRegionId: 'toshkent',
  activeOverlay: null,
  activeJob: null,
  activeRace: null,
  mpConnected: false,
  remotePlayers: [],
  chatMessages: [],
  settings: typeof window !== 'undefined' ? loadInitialSettings() : DEFAULT_SETTINGS,
  telemetry: DEFAULT_TELEMETRY,
  hasStartedDrive: false,
  isSettingsOpen: false,
  upcomingModal: null,
  toasts: [],
  isTouchDevice:
    typeof window !== 'undefined'
      ? window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window
      : false,
  webglError: null,

  setScreen: (screen) => set({screen}),
  setLoading: (loadingProgress, loadingStage) => set({loadingProgress, loadingStage}),
  setCameraMode: (cameraMode) => set({cameraMode}),
  cycleCameraMode: () => {
    const current = get().cameraMode;
    const idx = CAMERA_ORDER.indexOf(current);
    set({cameraMode: CAMERA_ORDER[(idx + 1) % CAMERA_ORDER.length]});
  },
  setUser: (user) =>
    set((state) => ({
      user,
      balanceUzs: user ? user.balanceUzs : state.balanceUzs,
      activeRegionId: user ? user.activeRegionId : state.activeRegionId,
    })),
  setActiveRegionId: (activeRegionId) => set({activeRegionId}),
  setActiveOverlay: (activeOverlay) =>
    set({
      activeOverlay,
      isSettingsOpen: activeOverlay === 'settings',
    }),
  setActiveJob: (activeJob) => set({activeJob}),
  setActiveRace: (activeRace) => set({activeRace}),
  setMpConnected: (mpConnected) => set({mpConnected}),
  setRemotePlayers: (remotePlayers) => set({remotePlayers}),
  upsertRemotePlayer: (player) =>
    set((state) => {
      const idx = state.remotePlayers.findIndex((p) => p.id === player.id);
      if (idx === -1) return {remotePlayers: [...state.remotePlayers, player]};
      const copy = state.remotePlayers.slice();
      copy[idx] = player;
      return {remotePlayers: copy};
    }),
  removeRemotePlayer: (id) =>
    set((state) => ({
      remotePlayers: state.remotePlayers.filter((p) => p.id !== id),
    })),
  setChatMessages: (chatMessages) => set({chatMessages}),
  appendChatMessage: (message) =>
    set((state) => {
      if (state.chatMessages.some((m) => m.id === message.id)) return state;
      return {chatMessages: [...state.chatMessages.slice(-79), message]};
    }),
  updateSettings: (partial) =>
    set((state) => {
      const next = {...state.settings, ...partial};
      try {
        window.localStorage.setItem('uzdrive_settings_v1', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return {settings: next};
    }),
  setTelemetry: (telemetry) => set({telemetry}),
  setHasStartedDrive: (hasStartedDrive) => set({hasStartedDrive}),
  setSettingsOpen: (isSettingsOpen) =>
    set((state) => ({
      isSettingsOpen,
      activeOverlay: isSettingsOpen ? 'settings' : state.activeOverlay === 'settings' ? null : state.activeOverlay,
    })),
  openUpcomingModal: (feature, phase, summary) =>
    set({upcomingModal: {feature, phase, summary}}),
  closeUpcomingModal: () => set({upcomingModal: null}),
  pushToast: (message, tone = 'info', durationMs = 2800) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((state) => ({
      toasts: [...state.toasts.slice(-2), {id, message, tone, durationMs}],
    }));
    window.setTimeout(() => {
      get().dismissToast(id);
    }, durationMs);
  },
  dismissToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
  setWebglError: (webglError) => set({webglError}),
  getActiveVehicleSpec: () => {
    const user = get().user;
    const active = user?.vehicles.find((v) => v.instanceId === user.activeVehicleId);
    const base =
      VEHICLE_CATALOG.find((v) => v.id === active?.specId) || VEHICLE_CATALOG[0];
    if (!active) return base;
    const lvlMult = 1 + active.engineLevel * 0.1 + (active.turboInstalled ? 0.12 : 0);
    return {
      ...base,
      bodyColor: active.color,
      accentColor: active.accentColor,
      maxSpeedKmh: Math.round(base.maxSpeedKmh * (1 + active.engineLevel * 0.06 + (active.turboInstalled ? 0.08 : 0))),
      accelerationForce: base.accelerationForce * lvlMult,
      horsePower: Math.round(base.horsePower * lvlMult),
    };
  },
}));
