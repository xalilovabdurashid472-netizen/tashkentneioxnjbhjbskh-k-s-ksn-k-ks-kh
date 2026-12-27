/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

export interface SkeletonProps {
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({className = 'h-4 w-full'}) => {
  return <div className={`uz-skeleton rounded-[8px] ${className}`} aria-hidden="true" />;
};
