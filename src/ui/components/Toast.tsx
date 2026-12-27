/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {AlertTriangle, CheckCircle2, Info, X, XCircle} from 'lucide-react';
import type {ToastItem} from '../../shared/types/game';

interface ToastStackProps {
  items: ToastItem[];
  onDismiss: (id: string) => void;
}

const TONE_META: Record<
  ToastItem['tone'],
  {icon: React.ReactNode; border: string; color: string}
> = {
  info: {
    icon: <Info className="w-4 h-4 shrink-0" />,
    border: 'border-[#1FC7B6]/45',
    color: 'text-[#1FC7B6]',
  },
  success: {
    icon: <CheckCircle2 className="w-4 h-4 shrink-0" />,
    border: 'border-[#4CD98A]/45',
    color: 'text-[#4CD98A]',
  },
  warning: {
    icon: <AlertTriangle className="w-4 h-4 shrink-0" />,
    border: 'border-[#E9B44C]/45',
    color: 'text-[#E9B44C]',
  },
  danger: {
    icon: <XCircle className="w-4 h-4 shrink-0" />,
    border: 'border-[#FF6B6B]/45',
    color: 'text-[#FF6B6B]',
  },
};

export const ToastStack: React.FC<ToastStackProps> = ({items, onDismiss}) => {
  if (items.length === 0) return null;

  return (
    <div
      className="fixed top-20 left-1/2 -translate-x-1/2 z-[60] flex flex-col gap-2 pointer-events-none max-w-[92vw]"
      aria-live="polite">
      {items.map((item) => {
        const meta = TONE_META[item.tone];
        return (
          <div
            key={item.id}
            className={[
              'pointer-events-auto flex items-center gap-3 px-4 py-2.5 rounded-[14px] bg-[#141E30] border shadow-lg uz-animate-in',
              meta.border,
            ].join(' ')}>
            <span className={meta.color}>{meta.icon}</span>
            <span className="text-[13px] font-medium text-[#F4F1E8]">
              {item.message}
            </span>
            <button
              type="button"
              onClick={() => onDismiss(item.id)}
              aria-label="Yopish"
              className="ml-1 text-[#9AA8BD] hover:text-[#F4F1E8] cursor-pointer uz-focus-ring rounded">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
