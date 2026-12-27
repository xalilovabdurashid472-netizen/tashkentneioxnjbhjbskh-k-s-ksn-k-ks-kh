/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {Loader2} from 'lucide-react';

export interface IconButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  active?: boolean;
  variant?: 'surface' | 'ghost' | 'primary' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<IconButtonProps['size']>, string> = {
  sm: 'w-9 h-9 rounded-[8px]',
  md: 'w-11 h-11 rounded-[14px]',
  lg: 'w-12 h-12 rounded-[14px]',
};

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  (
    {
      label,
      active = false,
      variant = 'surface',
      size = 'md',
      loading = false,
      disabled,
      className = '',
      children,
      type = 'button',
      ...rest
    },
    ref,
  ) => {
    const isDisabled = disabled || loading;
    const toneClass = active
      ? 'bg-[#1FC7B6]/18 text-[#1FC7B6] border border-[#1FC7B6]/50'
      : variant === 'primary'
        ? 'bg-[#2456D6] text-white border border-transparent hover:bg-[#2F64EA]'
        : variant === 'danger'
          ? 'bg-[#FF6B6B]/16 text-[#FF8A8A] border border-[#FF6B6B]/40 hover:bg-[#FF6B6B]/26'
          : variant === 'ghost'
            ? 'bg-transparent text-[#F4F1E8] border border-transparent hover:bg-[rgba(244,241,232,0.1)]'
            : 'bg-[rgba(20,30,48,0.85)] text-[#F4F1E8] border border-[rgba(244,241,232,0.14)] hover:bg-[#1E2E4A] hover:border-[rgba(244,241,232,0.28)]';

    return (
      <button
        ref={ref}
        type={type}
        aria-label={label}
        aria-pressed={active || undefined}
        title={label}
        disabled={isDisabled}
        className={[
          'inline-flex items-center justify-center shrink-0 cursor-pointer active:scale-[0.96]',
          'uz-transition-btn uz-focus-ring',
          SIZE_CLASSES[size],
          toneClass,
          isDisabled ? 'opacity-50 cursor-not-allowed pointer-events-none' : '',
          className,
        ].join(' ')}
        {...rest}>
        {loading ? (
          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
        ) : (
          children
        )}
      </button>
    );
  },
);
IconButton.displayName = 'IconButton';
