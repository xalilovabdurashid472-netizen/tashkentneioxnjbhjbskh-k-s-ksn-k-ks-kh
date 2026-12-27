/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {useEffect, useState} from 'react';
import {
  Camera,
  Car,
  CloudRain,
  CloudSun,
  Footprints,
  Lightbulb,
  Menu,
  Moon,
  Power,
  RotateCcw,
  ShieldAlert,
  Smartphone,
  Snowflake,
  Star,
  Sun,
  Sunrise,
  Sunset,
  Wallet,
} from 'lucide-react';
import {
  CAMERA_LABELS,
  TIME_LABELS,
  UI_COPY,
  WEATHER_LABELS,
} from '../../shared/constants/design';
import type {MobileInputState, TimeOfDay, WeatherKind} from '../../shared/types/game';
import {useGameStore} from '../../store/useGameStore';
import {IconButton} from '../components';
import {MiniMap} from './MiniMap';
import {MobileControls} from './MobileControls';
import {Speedometer} from './Speedometer';

interface GameHUDProps {
  onCycleCamera: () => void;
  onToggleEngine: () => void;
  onToggleLights: () => void;
  onHonk: () => void;
  onResetCar: () => void;
  onShiftUp: () => void;
  onShiftDown: () => void;
  onStopForPolice: () => void;
  onToggleOnFoot: () => void;
  onMobileInput: (partial: Partial<MobileInputState>) => void;
}

const TIME_ORDER: TimeOfDay[] = ['morning', 'day', 'evening', 'night'];
const WEATHER_ORDER: WeatherKind[] = ['clear', 'cloudy', 'rain', 'snow', 'fog'];

export const GameHUD: React.FC<GameHUDProps> = ({
  onCycleCamera,
  onToggleEngine,
  onToggleLights,
  onHonk,
  onResetCar,
  onShiftUp,
  onShiftDown,
  onStopForPolice,
  onToggleOnFoot,
  onMobileInput,
}) => {
  const settings = useGameStore((s) => s.settings);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const telemetry = useGameStore((s) => s.telemetry);
  const cameraMode = useGameStore((s) => s.cameraMode);
  const balanceUzs = useGameStore((s) => s.balanceUzs);
  const activeJob = useGameStore((s) => s.activeJob);
  const activeRace = useGameStore((s) => s.activeRace);
  const setScreen = useGameStore((s) => s.setScreen);
  const setActiveOverlay = useGameStore((s) => s.setActiveOverlay);
  const isTouchDevice = useGameStore((s) => s.isTouchDevice);

  const copy = UI_COPY[settings.language];
  const formattedBalance = `${new Intl.NumberFormat('uz-UZ').format(balanceUzs).replace(/,/g, ' ')} ${copy.uzs}`;

  const cycleTime = () => {
    const idx = TIME_ORDER.indexOf(settings.timeOfDay);
    updateSettings({timeOfDay: TIME_ORDER[(idx + 1) % TIME_ORDER.length]});
  };

  const cycleWeather = () => {
    const idx = WEATHER_ORDER.indexOf(settings.weather);
    updateSettings({weather: WEATHER_ORDER[(idx + 1) % WEATHER_ORDER.length]});
  };

  const TimeIcon =
    settings.timeOfDay === 'morning'
      ? Sunrise
      : settings.timeOfDay === 'day'
        ? Sun
        : settings.timeOfDay === 'evening'
          ? Sunset
          : Moon;

  const WeatherIcon =
    settings.weather === 'rain' ? CloudRain : settings.weather === 'snow' ? Snowflake : CloudSun;

  const [raceElapsed, setRaceElapsed] = useState(0);
  useEffect(() => {
    if (!activeRace) {
      setRaceElapsed(0);
      return;
    }
    const id = window.setInterval(() => {
      setRaceElapsed((Date.now() - activeRace.startedAtMs) / 1000);
    }, 100);
    return () => window.clearInterval(id);
  }, [activeRace]);

  const taskTitle = activeRace
    ? `${activeRace.title} · ${raceElapsed.toFixed(1)}s`
    : activeJob
      ? activeJob.title
      : telemetry.districtLabel;
  const taskDesc = activeRace
    ? `Nazorat nuqtasi ${activeRace.nextIndex + 1}/${activeRace.checkpoints.length} · Drift: ${activeRace.driftScore}`
    : activeJob
      ? activeJob.stage === 'to_pickup'
        ? `Olib ketish: ${activeJob.pickupLabel}`
        : `Yetkazish: ${activeJob.dropoffLabel}`
      : 'Smartfon (P) orqali taksi, garaj, bank yoki poygani oching.';

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between uz-safe-area">
      {/* TOP BAR */}
      <div className="flex items-start justify-between gap-4">
        <div className="pointer-events-auto flex flex-col items-start gap-2">
          <div className="flex items-start gap-3">
            {isTouchDevice ? (
              <MiniMap size={112} />
            ) : (
              <div className="max-w-[300px] px-4 py-3 rounded-[14px] uz-surface-hud">
                <div className="text-[12px] font-semibold text-[#1FC7B6]">
                  {taskTitle}
                </div>
                <div className="mt-0.5 text-[13px] text-[#F4F1E8] leading-snug">
                  {taskDesc}
                </div>
              </div>
            )}
          </div>

          {telemetry.wantedLevel > 0 && (
            <div className="px-3 py-1.5 rounded-[12px] border border-[#FF6B6B]/60 bg-[#1B1222]/90 flex items-center gap-2.5">
              <ShieldAlert className="w-3.5 h-3.5 text-[#FF6B6B] shrink-0" />
              <div className="flex flex-col gap-0.5 min-w-[92px]">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={`w-3 h-3 ${
                          s <= telemetry.wantedLevel
                            ? 'text-[#E9B44C] fill-[#E9B44C]'
                            : 'text-[#4B5870]'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[10px] text-[#F4F1E8]/85 uz-tabular">
                    {telemetry.policeDistanceM < 500 ? `${telemetry.policeDistanceM} m` : '—'}
                  </span>
                </div>
                {(telemetry.policeArrestProgress > 0.05 || telemetry.policeEscapeProgress > 0.05) && (
                  <div className="h-1 rounded-full bg-[#2B1F2E] overflow-hidden">
                    <div
                      className={`h-full ${telemetry.policeArrestProgress > 0.05 ? 'bg-[#FF6B6B]' : 'bg-[#4CD98A]'}`}
                      style={{
                        width: `${Math.round(
                          Math.max(telemetry.policeArrestProgress, telemetry.policeEscapeProgress) * 100,
                        )}%`,
                      }}
                    />
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={onStopForPolice}
                className="h-6 px-2 rounded-[7px] bg-[#E9B44C]/18 border border-[#E9B44C]/55 text-[10px] font-semibold text-[#E9B44C] hover:bg-[#E9B44C]/28 cursor-pointer whitespace-nowrap">
                To‘xtash
              </button>
            </div>
          )}
        </div>

        <div className="pointer-events-auto flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setActiveOverlay('bank')}
            className="h-10 px-3.5 rounded-[12px] uz-surface-hud flex items-center gap-2 cursor-pointer hover:border-[#E9B44C]/50">
            <Wallet className="w-4 h-4 text-[#E9B44C] shrink-0" aria-hidden="true" />
            <span className="uz-tabular text-[13px] font-semibold text-[#E9B44C] whitespace-nowrap">
              {formattedBalance}
            </span>
          </button>

          <div className="h-10 rounded-[12px] uz-surface-hud flex items-center overflow-hidden">
            <button
              type="button"
              onClick={cycleTime}
              title={TIME_LABELS[settings.language][settings.timeOfDay]}
              className="h-full px-2.5 text-[12px] font-semibold text-[#F4F1E8] flex items-center gap-1.5 hover:bg-[#1E2E4A] uz-transition-btn cursor-pointer whitespace-nowrap">
              <TimeIcon className="w-4 h-4 text-[#E9B44C]" aria-hidden="true" />
              <span className="hidden sm:inline">{TIME_LABELS[settings.language][settings.timeOfDay]}</span>
            </button>
            <div className="w-px h-5 bg-[rgba(244,241,232,0.14)]" />
            <button
              type="button"
              onClick={cycleWeather}
              title={WEATHER_LABELS[settings.language][settings.weather]}
              className="h-full px-2.5 text-[12px] font-semibold text-[#F4F1E8] flex items-center gap-1.5 hover:bg-[#1E2E4A] uz-transition-btn cursor-pointer whitespace-nowrap">
              <WeatherIcon className="w-4 h-4 text-[#1FC7B6]" aria-hidden="true" />
              <span className="hidden sm:inline">{WEATHER_LABELS[settings.language][settings.weather]}</span>
            </button>
          </div>

          <IconButton
            size="sm"
            label="Smartfon (P)"
            onClick={() => setActiveOverlay('phone')}
            className="h-10 w-10">
            <Smartphone className="w-4 h-4 text-[#1FC7B6]" />
          </IconButton>

          <IconButton
            size="sm"
            label={copy.pauseMenu}
            onClick={() => setScreen('menu')}
            className="h-10 w-10">
            <Menu className="w-4 h-4" />
          </IconButton>
        </div>
      </div>

      {/* BOTTOM BAR */}
      {isTouchDevice ? (
        <>
          <div className="pointer-events-none flex items-center justify-center gap-2 mb-1">
            <Speedometer compact />
            <button
              type="button"
              onClick={onToggleOnFoot}
              className={`pointer-events-auto h-9 px-3 rounded-[12px] uz-surface-hud text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                telemetry.isOnFoot
                  ? telemetry.nearCar
                    ? 'text-[#4CD98A] border-[#4CD98A]/50'
                    : 'text-[#9AA8BD]'
                  : 'text-[#E9B44C]'
              }`}>
              {telemetry.isOnFoot ? (
                <>
                  <Car className="w-3.5 h-3.5" />
                  <span>{telemetry.nearCar ? 'Kirish' : 'Mashina uzoq'}</span>
                </>
              ) : (
                <>
                  <Footprints className="w-3.5 h-3.5" />
                  <span>Tushish</span>
                </>
              )}
            </button>
          </div>
          <MobileControls onInput={onMobileInput} />
        </>
      ) : (
        <div className="flex items-end justify-between gap-4">
          <div className="pointer-events-auto">
            <MiniMap size={160} />
          </div>

          <div className="pointer-events-auto hidden lg:flex items-center gap-1.5 px-2 py-1.5 rounded-[14px] uz-surface-hud">
            <button
              type="button"
              onClick={onToggleOnFoot}
              className={`h-9 px-3 rounded-[10px] text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap hover:bg-[rgba(244,241,232,0.08)] ${
                telemetry.isOnFoot
                  ? telemetry.nearCar
                    ? 'text-[#4CD98A]'
                    : 'text-[#9AA8BD]'
                  : 'text-[#E9B44C]'
              }`}>
              {telemetry.isOnFoot ? (
                <>
                  <Car className="w-3.5 h-3.5" />
                  <span>Kirish (F)</span>
                </>
              ) : (
                <>
                  <Footprints className="w-3.5 h-3.5" />
                  <span>Tushish (F)</span>
                </>
              )}
            </button>
            <div className="w-px h-5 bg-[rgba(244,241,232,0.14)]" />
            <button
              type="button"
              onClick={onCycleCamera}
              className="h-9 px-3 rounded-[10px] text-[12px] font-semibold text-[#F4F1E8] hover:bg-[rgba(244,241,232,0.08)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
              <Camera className="w-3.5 h-3.5 text-[#1FC7B6]" />
              <span>{CAMERA_LABELS[settings.language][cameraMode]}</span>
            </button>
            <div className="w-px h-5 bg-[rgba(244,241,232,0.14)]" />
            <button
              type="button"
              onClick={onToggleEngine}
              className={`h-9 px-2.5 rounded-[10px] text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer ${
                telemetry.engineOn ? 'text-[#4CD98A]' : 'text-[#9AA8BD]'
              } hover:bg-[rgba(244,241,232,0.08)]`}>
              <Power className="w-3.5 h-3.5" />
              <span>E</span>
            </button>
            <button
              type="button"
              onClick={onToggleLights}
              className={`h-9 px-2.5 rounded-[10px] text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer ${
                telemetry.headlightsOn ? 'text-[#E9B44C]' : 'text-[#9AA8BD]'
              } hover:bg-[rgba(244,241,232,0.08)]`}>
              <Lightbulb className="w-3.5 h-3.5" />
              <span>L</span>
            </button>
            <button
              type="button"
              onClick={onHonk}
              className="h-9 px-2.5 rounded-[10px] text-[12px] font-semibold text-[#F4F1E8] hover:bg-[rgba(244,241,232,0.08)] cursor-pointer whitespace-nowrap">
              {copy.horn}
            </button>
            <button
              type="button"
              onClick={onResetCar}
              className="h-9 px-2.5 rounded-[10px] text-[12px] font-semibold text-[#9AA8BD] hover:text-[#F4F1E8] hover:bg-[rgba(244,241,232,0.08)] flex items-center gap-1 cursor-pointer">
              <RotateCcw className="w-3.5 h-3.5" />
              <span>R</span>
            </button>
          </div>

          <div className="pointer-events-auto">
            <Speedometer onShiftDown={onShiftDown} onShiftUp={onShiftUp} />
          </div>
        </div>
      )}
    </div>
  );
};
