/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

export interface TabItem<T extends string> {
  id: T;
  label: string;
  icon?: React.ReactNode;
}

export interface TabsProps<T extends string> {
  items: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

export function Tabs<T extends string>({
  items,
  value,
  onChange,
  className = '',
}: TabsProps<T>) {
  return (
    <div
      role="tablist"
      className={[
        'inline-flex flex-wrap items-center gap-1 p-1 rounded-[12px] bg-[#0B1220] border border-[rgba(244,241,232,0.1)]',
        className,
      ].join(' ')}>
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={[
              'inline-flex items-center gap-2 h-9 px-3.5 rounded-[8px] text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer',
              'uz-transition-btn uz-focus-ring',
              active
                ? 'bg-[#2456D6] text-white'
                : 'bg-transparent text-[#9AA8BD] hover:text-[#F4F1E8] hover:bg-[rgba(244,241,232,0.06)]',
            ].join(' ')}>
            {item.icon && <span className="shrink-0">{item.icon}</span>}
            <span>{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}
