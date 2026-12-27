/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {Loader2} from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'gold';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:
    'bg-[#2456D6] text-white border border-transparent hover:bg-[#2F64EA] active:scale-[0.98]',
  secondary:
    'bg-[#1B2840] text-[#F4F1E8] border border-[rgba(244,241,232,0.16)] hover:bg-[#233352] hover:border-[rgba(244,241,232,0.28)] active:scale-[0.98]',
  ghost:
    'bg-transparent text-[#F4F1E8] border border-transparent hover:bg-[rgba(244,241,232,0.08)] active:scale-[0.98]',
  danger:
    'bg-[#FF6B6B]/18 text-[#FF8A8A] border border-[#FF6B6B]/40 hover:bg-[#FF6B6B]/28 active:scale-[0.98]',
  gold:
    'bg-[#E9B44C] text-[#0B1220] border border-transparent hover:bg-[#F2C361] active:scale-[0.98]',
};

const SIZE_CLASSES: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'h-9 px-3.5 text-[13px] rounded-[8px] gap-2',
  md: 'h-11 px-5 text-[14px] rounded-[14px] gap-2.5',
  lg: 'h-14 px-7 text-[16px] rounded-[14px] gap-3',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      loading = false,
      disabled,
      leftIcon,
      rightIcon,
      className = '',
      children,
      type = 'button',
      ...rest
    },
    ref,
  ) => {
    const isDisabled = disabled || loading;
    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        className={[
          'inline-flex items-center justify-center font-semibold whitespace-nowrap shrink-0 cursor-pointer',
          'uz-transition-btn uz-focus-ring select-none',
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          isDisabled ? 'opacity-50 cursor-not-allowed pointer-events-none' : '',
          className,
        ].join(' ')}
        {...rest}>
        {loading ? (
          <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
        ) : (
          leftIcon && <span className="shrink-0 flex items-center">{leftIcon}</span>
        )}
        <span>{children}</span>
        {!loading && rightIcon && (
          <span className="shrink-0 flex items-center">{rightIcon}</span>
        )}
      </button>
    );
  },
);
Button.displayName = 'Button';
