/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {useRef, useState} from 'react';
import {Flame, Pause} from 'lucide-react';
import {UI_COPY} from '../../shared/constants/design';
import type {MobileInputState} from '../../shared/types/game';
import {useGameStore} from '../../store/useGameStore';

interface MobileControlsProps {
  onInput: (partial: Partial<MobileInputState>) => void;
}

export const MobileControls: React.FC<MobileControlsProps> = ({onInput}) => {
  const settings = useGameStore((s) => s.settings);
  const copy = UI_COPY[settings.language];
  const opacity = settings.mobileHudOpacity;

  const [wheelAngle, setWheelAngle] = useState(0);
  const [joyX, setJoyX] = useState(0);
  const steerRef = useRef<HTMLDivElement | null>(null);
  const activePointer = useRef<number | null>(null);
  const startX = useRef(0);

  const handleSteerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointer.current = e.pointerId;
    startX.current = e.clientX;
  };

  const handleSteerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointer.current !== e.pointerId) return;
    const dx = e.clientX - startX.current;
    const maxPx = 56;
    const norm = Math.max(-1, Math.min(1, dx / maxPx));
    setWheelAngle(norm * 85);
    setJoyX(norm * 36);
    onInput({steer: norm});
  };

  const handleSteerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointer.current !== e.pointerId) return;
    activePointer.current = null;
    setWheelAngle(0);
    setJoyX(0);
    onInput({steer: 0});
  };

  const pedalClass =
    'flex flex-col items-center justify-center rounded-[16px] border border-[rgba(244,241,232,0.22)] bg-[rgba(20,30,48,0.85)] text-[#F4F1E8] font-semibold select-none touch-none active:scale-95 uz-transition-btn';

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-20 flex items-end justify-between uz-safe-area pointer-events-none"
      style={{opacity}}>
      {/* Left: Steering Wheel OR Joystick */}
      <div
        ref={steerRef}
        onPointerDown={handleSteerDown}
        onPointerMove={handleSteerMove}
        onPointerUp={handleSteerUp}
        onPointerCancel={handleSteerUp}
        className="pointer-events-auto touch-none select-none cursor-grab active:cursor-grabbing flex items-center justify-center"
        style={{width: 132, height: 132}}
        aria-label="Rul boshqaruvi">
        {settings.mobileControlStyle === 'wheel' ? (
          <div
            className="w-[116px] h-[116px] rounded-full border-[8px] border-[rgba(244,241,232,0.72)] bg-[rgba(20,30,48,0.75)] relative flex items-center justify-center"
            style={{transform: `rotate(${wheelAngle}deg)`}}>
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-2.5 h-3.5 bg-[#1FC7B6] rounded-b" />
            <div className="w-full h-2.5 bg-[rgba(244,241,232,0.45)]" />
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-2.5 h-10 bg-[rgba(244,241,232,0.45)] rounded" />
            <div className="w-8 h-8 rounded-full bg-[#0B1220] border-2 border-[#E9B44C] absolute" />
          </div>
        ) : (
          <div className="w-[118px] h-[64px] rounded-full border border-[rgba(244,241,232,0.24)] bg-[rgba(20,30,48,0.78)] flex items-center justify-center relative">
            <div
              className="w-[52px] h-[52px] rounded-full bg-[#1FC7B6] border-2 border-[#0B1220]"
              style={{transform: `translateX(${joyX}px)`}}
            />
          </div>
        )}
      </div>

      {/* Right: Handbrake/Nitro (≥48px) + Brake/Gas (≥72px) */}
      <div className="pointer-events-auto flex items-end gap-3">
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            className="w-12 h-12 rounded-[14px] bg-[#1FC7B6]/20 border border-[#1FC7B6]/60 text-[#1FC7B6] flex items-center justify-center touch-none active:scale-95"
            aria-label={copy.nitro}
            onPointerDown={() => onInput({nitro: true})}
            onPointerUp={() => onInput({nitro: false})}
            onPointerCancel={() => onInput({nitro: false})}>
            <Flame className="w-5 h-5" />
          </button>
          <button
            type="button"
            className="w-12 h-12 rounded-[14px] bg-[#FF6B6B]/20 border border-[#FF6B6B]/55 text-[#FF8A8A] flex items-center justify-center touch-none active:scale-95"
            aria-label={copy.handbrake}
            onPointerDown={() => onInput({handbrake: true})}
            onPointerUp={() => onInput({handbrake: false})}
            onPointerCancel={() => onInput({handbrake: false})}>
            <Pause className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          className={`${pedalClass} w-[74px] h-[84px] text-[12px] text-[#FF8A8A] border-[#FF6B6B]/50`}
          aria-label={copy.brake}
          onPointerDown={() => onInput({brake: 1})}
          onPointerUp={() => onInput({brake: 0})}
          onPointerCancel={() => onInput({brake: 0})}>
          {copy.brake}
        </button>

        <button
          type="button"
          className={`${pedalClass} w-[80px] h-[108px] text-[13px] text-[#4CD98A] border-[#4CD98A]/55`}
          aria-label={copy.gas}
          onPointerDown={() => onInput({throttle: 1})}
          onPointerUp={() => onInput({throttle: 0})}
          onPointerCancel={() => onInput({throttle: 0})}>
          {copy.gas}
        </button>
      </div>
    </div>
  );
};
