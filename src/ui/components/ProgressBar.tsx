/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

export interface ProgressBarProps {
  value: number; // 0..100
  color?: 'primary' | 'turquoise' | 'gold' | 'success' | 'danger';
  height?: 'sm' | 'md';
  label?: string;
}

const COLOR_MAP: Record<NonNullable<ProgressBarProps['color']>, string> = {
  primary: 'bg-[#2456D6]',
  turquoise: 'bg-[#1FC7B6]',
  gold: 'bg-[#E9B44C]',
  success: 'bg-[#4CD98A]',
  danger: 'bg-[#FF6B6B]',
};

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  color = 'turquoise',
  height = 'md',
  label,
}) => {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      className={[
        'w-full overflow-hidden rounded-full bg-[rgba(244,241,232,0.12)]',
        height === 'sm' ? 'h-1.5' : 'h-2.5',
      ].join(' ')}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}>
      <div
        className={[
          'h-full rounded-full transition-[width] duration-150 ease-out',
          COLOR_MAP[color],
        ].join(' ')}
        style={{width: `${clamped}%`}}
      />
    </div>
  );
};
