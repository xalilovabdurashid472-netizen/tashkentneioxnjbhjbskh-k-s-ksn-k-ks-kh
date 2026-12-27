/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  surface?: 'panel' | 'hud' | 'elevated';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  interactive?: boolean;
}

const SURFACE_CLASSES: Record<NonNullable<CardProps['surface']>, string> = {
  panel: 'bg-[#141E30] border border-[rgba(244,241,232,0.12)]',
  hud: 'bg-[rgba(20,30,48,0.85)] border border-[rgba(244,241,232,0.14)]',
  elevated: 'bg-[#1B2840] border border-[rgba(244,241,232,0.16)]',
};

const PAD_CLASSES: Record<NonNullable<CardProps['padding']>, string> = {
  none: 'p-0',
  sm: 'p-3',
  md: 'p-4',
  lg: 'p-6',
};

export const Card: React.FC<CardProps> = ({
  surface = 'panel',
  padding = 'md',
  interactive = false,
  className = '',
  children,
  ...rest
}) => {
  return (
    <div
      className={[
        'rounded-[14px]',
        SURFACE_CLASSES[surface],
        PAD_CLASSES[padding],
        interactive
          ? 'uz-transition-btn hover:border-[rgba(244,241,232,0.28)] cursor-pointer'
          : '',
        className,
      ].join(' ')}
      {...rest}>
      {children}
    </div>
  );
};
