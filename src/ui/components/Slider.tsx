/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

export interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  formatValue?: (val: number) => string;
  onChange: (value: number) => void;
  disabled?: boolean;
}

export const Slider: React.FC<SliderProps> = ({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  formatValue,
  onChange,
  disabled = false,
}) => {
  const display = formatValue ? formatValue(value) : `${value}${unit}`;
  return (
    <label
      className={[
        'flex flex-col gap-2 w-full',
        disabled ? 'opacity-50 pointer-events-none' : '',
      ].join(' ')}>
      <div className="flex items-center justify-between text-[13px]">
        <span className="font-medium text-[#F4F1E8]">{label}</span>
        <span className="uz-tabular text-[#1FC7B6] font-semibold">{display}</span>
      </div>
      <input
        type="range"
        className="uz-slider uz-focus-ring"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
};
