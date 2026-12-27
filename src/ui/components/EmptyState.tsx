/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

export interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
}) => {
  return (
    <div className="flex flex-col items-center justify-center text-center py-10 px-6 rounded-[14px] border border-[rgba(244,241,232,0.1)] bg-[#0B1220]/50">
      <div className="w-12 h-12 rounded-[14px] bg-[#1B2840] text-[#1FC7B6] flex items-center justify-center mb-4">
        {icon}
      </div>
      <h3 className="uz-display text-[16px] font-semibold text-[#F4F1E8]">
        {title}
      </h3>
      <p className="mt-1.5 max-w-sm text-[13px] text-[#9AA8BD] leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
};
