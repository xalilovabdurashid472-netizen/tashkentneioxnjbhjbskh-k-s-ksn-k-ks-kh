/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {Flame, Fuel, ShieldAlert} from 'lucide-react';
import {UI_COPY} from '../../shared/constants/design';
import {useGameStore} from '../../store/useGameStore';
import {ProgressBar} from '../components';

interface SpeedometerProps {
  compact?: boolean;
  onShiftDown?: () => void;
  onShiftUp?: () => void;
}

export const Speedometer: React.FC<SpeedometerProps> = ({
  compact = false,
  onShiftDown,
  onShiftUp,
}) => {
  const t = useGameStore((s) => s.telemetry);
  const settings = useGameStore((s) => s.settings);
  const copy = UI_COPY[settings.language];

  const rpmRatio = Math.max(0, Math.min(1, t.rpm / t.maxRpm));
  const gearLabel = t.gear === -1 ? 'R' : t.gear === 0 ? 'N' : String(t.gear);

  if (compact) {
    return (
      <div className="px-4 py-2 rounded-[14px] uz-surface-hud flex items-center gap-4">
        <div className="flex items-baseline gap-1.5">
          <span className="uz-display uz-tabular text-[26px] font-bold text-[#F4F1E8] leading-none">
            {t.speedKmh}
          </span>
          <span className="text-[11px] text-[#9AA8BD] font-semibold">{copy.kmh}</span>
        </div>
        <div className="h-7 w-px bg-[rgba(244,241,232,0.14)]" />
        <div className="flex items-center gap-2">
          <span className="uz-display uz-tabular text-[18px] font-bold text-[#1FC7B6]">
            {gearLabel}
          </span>
          <span className="text-[11px] text-[#9AA8BD] font-semibold">
            {settings.transmission === 'auto' ? copy.transmissionAuto : copy.transmissionManual}
          </span>
        </div>
      </div>
    );
  }

  const arcRadius = 38;
  const arcCirc = 2 * Math.PI * arcRadius;
  const arcLen = arcCirc * 0.72;
  const arcDash = arcLen * rpmRatio;
  const rpmStroke = rpmRatio > 0.86 ? '#FF6B6B' : rpmRatio > 0.65 ? '#E9B44C' : '#1FC7B6';

  return (
    <div className="w-[252px] p-4 rounded-[18px] uz-surface-hud flex flex-col gap-3">
      {/* Main Radial RPM Gauge + Speed + Gear Row */}
      <div className="flex items-center justify-between gap-3">
        <div className="relative w-[92px] h-[92px] shrink-0 flex items-center justify-center">
          <svg viewBox="0 0 96 96" className="w-full h-full -rotate-[220deg]" aria-hidden="true">
            <circle
              cx="48"
              cy="48"
              r={arcRadius}
              fill="none"
              stroke="rgba(244,241,232,0.12)"
              strokeWidth="7"
              strokeDasharray={`${arcLen} ${arcCirc}`}
              strokeLinecap="round"
            />
            <circle
              cx="48"
              cy="48"
              r={arcRadius}
              fill="none"
              stroke={rpmStroke}
              strokeWidth="7"
              strokeDasharray={`${arcDash} ${arcCirc}`}
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="uz-display uz-tabular text-[30px] font-bold text-[#F4F1E8] leading-none">
              {t.speedKmh}
            </span>
            <span className="mt-0.5 text-[10px] font-semibold text-[#9AA8BD]">{copy.kmh}</span>
          </div>
        </div>

        <div className="flex flex-col items-end gap-1.5 flex-1">
          <div className="flex items-center gap-1">
            {settings.transmission === 'manual' && onShiftDown && (
              <button
                type="button"
                onClick={onShiftDown}
                aria-label="Pastga uzatma"
                className="w-6 h-6 rounded bg-[#1B2840] border border-[rgba(244,241,232,0.16)] text-[12px] text-[#F4F1E8] cursor-pointer">
                -
              </button>
            )}
            <div className="w-11 h-11 rounded-[12px] bg-[#0B1220] border border-[#1FC7B6]/45 flex items-center justify-center uz-display uz-tabular text-[22px] font-bold text-[#1FC7B6]">
              {gearLabel}
            </div>
            {settings.transmission === 'manual' && onShiftUp && (
              <button
                type="button"
                onClick={onShiftUp}
                aria-label="Yuqoriga uzatma"
                className="w-6 h-6 rounded bg-[#1B2840] border border-[rgba(244,241,232,0.16)] text-[12px] text-[#F4F1E8] cursor-pointer">
                +
              </button>
            )}
          </div>
          <div className="text-[11px] font-semibold text-[#F4F1E8]/85 uz-tabular">
            {Math.round(t.rpm)} RPM
          </div>
          <span className="text-[10px] text-[#9AA8BD] font-semibold">
            {settings.transmission === 'auto' ? copy.transmissionAuto : copy.transmissionManual}
          </span>
        </div>
      </div>

      {/* Fuel & Nitro horizontal bars */}
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-1 text-[#9AA8BD]">
              <Fuel className="w-3 h-3 text-[#E9B44C]" aria-hidden="true" />
              {copy.fuel}
            </span>
            <span className="uz-tabular font-semibold text-[#F4F1E8]">{t.fuel}%</span>
          </div>
          <ProgressBar
            value={t.fuel}
            color={t.fuel < 20 ? 'danger' : 'gold'}
            height="sm"
            label={copy.fuel}
          />
        </div>

        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-1 text-[#9AA8BD]">
              <Flame className="w-3 h-3 text-[#1FC7B6]" aria-hidden="true" />
              {copy.nitro}
            </span>
            <span className="uz-tabular font-semibold text-[#F4F1E8]">{t.nitro}%</span>
          </div>
          <ProgressBar value={t.nitro} color="turquoise" height="sm" label={copy.nitro} />
        </div>
      </div>

      {/* System state text labels (never color alone!) */}
      <div className="flex items-center justify-between pt-1 border-t border-[rgba(244,241,232,0.1)] text-[11px] font-semibold">
        <div className="flex items-center gap-2.5">
          <span className={t.absActive ? 'text-[#E9B44C]' : 'text-[#9AA8BD]/60'}>
            ABS
          </span>
          <span className={t.espActive ? 'text-[#1FC7B6]' : 'text-[#9AA8BD]/60'}>
            ESP
          </span>
          {t.isDrifting && <span className="text-[#E9B44C]">DRIFT</span>}
          {t.handbrakeOn && <span className="text-[#FF6B6B]">PARK</span>}
        </div>
        {t.damage > 0 ? (
          <span className="flex items-center gap-1 text-[#FF6B6B] uz-tabular">
            <ShieldAlert className="w-3 h-3" aria-hidden="true" />
            {100 - t.damage}%
          </span>
        ) : (
          <span className="text-[#4CD98A]">100%</span>
        )}
      </div>
    </div>
  );
};
