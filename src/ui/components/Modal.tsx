/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {useEffect} from 'react';
import {X} from 'lucide-react';
import {IconButton} from './IconButton';

export interface ModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  maxWidth?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  title,
  subtitle,
  onClose,
  maxWidth = 'max-w-2xl',
  children,
  footer,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1220]/78"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}>
      <div
        className={[
          'w-full max-h-[88vh] flex flex-col rounded-[20px] bg-[#141E30] border border-[rgba(244,241,232,0.16)] shadow-2xl uz-animate-in',
          maxWidth,
        ].join(' ')}>
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[rgba(244,241,232,0.1)]">
          <div className="min-w-0">
            <h2 className="uz-display text-[20px] font-semibold text-[#F4F1E8] leading-snug">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-1 text-[13px] text-[#9AA8BD]">{subtitle}</p>
            )}
          </div>
          <IconButton label="Yopish" variant="ghost" size="sm" onClick={onClose}>
            <X className="w-4 h-4" />
          </IconButton>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>

        {footer && (
          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[rgba(244,241,232,0.1)]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
