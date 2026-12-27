/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

export interface ToggleProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

export const Toggle: React.FC<ToggleProps> = ({
  label,
  description,
  checked,
  onChange,
  disabled = false,
}) => {
  return (
    <div
      className={[
        'flex items-center justify-between gap-4 py-2',
        disabled ? 'opacity-50 pointer-events-none' : '',
      ].join(' ')}>
      <div className="min-w-0">
        <div className="text-[14px] font-medium text-[#F4F1E8]">{label}</div>
        {description && (
          <div className="text-[12px] text-[#9AA8BD] mt-0.5">{description}</div>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={[
          'relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border cursor-pointer',
          'uz-transition-btn uz-focus-ring',
          checked
            ? 'bg-[#1FC7B6] border-[#1FC7B6]'
            : 'bg-[#0B1220] border-[rgba(244,241,232,0.22)]',
        ].join(' ')}>
        <span
          className={[
            'inline-block h-5 w-5 rounded-full bg-[#F4F1E8] transition-transform duration-150 ease-out',
            checked ? 'translate-x-6' : 'translate-x-1',
          ].join(' ')}
        />
      </button>
    </div>
  );
};
