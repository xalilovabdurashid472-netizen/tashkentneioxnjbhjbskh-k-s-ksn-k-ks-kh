/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {ProgressBar} from './ProgressBar';

export interface StatBarProps {
  label: string;
  value: number;
  compareValue?: number;
  unit?: string;
  color?: 'primary' | 'turquoise' | 'gold' | 'success' | 'danger';
}

export const StatBar: React.FC<StatBarProps> = ({
  label,
  value,
  compareValue,
  unit = '',
  color = 'turquoise',
}) => {
  const delta =
    compareValue !== undefined ? Math.round(compareValue - value) : 0;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-[12px]">
        <span className="text-[#9AA8BD] font-medium">{label}</span>
        <span className="uz-tabular text-[#F4F1E8] font-semibold">
          {Math.round(value)}
          {unit}
          {compareValue !== undefined && delta !== 0 && (
            <span
              className={
                delta > 0 ? 'ml-1.5 text-[#4CD98A]' : 'ml-1.5 text-[#FF6B6B]'
              }>
              {delta > 0 ? `+${delta}` : delta}
            </span>
          )}
        </span>
      </div>
      <ProgressBar value={value} color={color} height="sm" label={label} />
    </div>
  );
};
