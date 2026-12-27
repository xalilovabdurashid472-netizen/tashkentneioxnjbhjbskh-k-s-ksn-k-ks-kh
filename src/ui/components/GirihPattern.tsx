/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

/**
 * Subtle geometric girih divider inspired by Samarkand tilework.
 * Used strictly as an accent line — never placed behind body copy.
 */
export const GirihDivider: React.FC<{className?: string}> = ({className = ''}) => (
  <svg
    viewBox="0 0 360 14"
    fill="none"
    preserveAspectRatio="xMidYMid meet"
    className={`w-full h-3.5 ${className}`}
    aria-hidden="true">
    <line x1="0" y1="7" x2="148" y2="7" stroke="rgba(233,180,76,0.38)" strokeWidth="1" />
    <path
      d="M164 7 L170 2 L176 7 L170 12 Z"
      stroke="#E9B44C"
      strokeWidth="1.2"
      fill="none"
    />
    <path
      d="M180 1 L186 7 L180 13 L174 7 Z"
      stroke="#1FC7B6"
      strokeWidth="1.2"
      fill="rgba(31,199,182,0.16)"
    />
    <path
      d="M196 7 L190 2 L184 7 L190 12 Z"
      stroke="#E9B44C"
      strokeWidth="1.2"
      fill="none"
    />
    <line x1="212" y1="7" x2="360" y2="7" stroke="rgba(233,180,76,0.38)" strokeWidth="1" />
  </svg>
);

/**
 * Stylized architectural silhouette of Samarkand's Registan square for the loading screen.
 */
export const RegistonSilhouette: React.FC<{className?: string}> = ({className = ''}) => (
  <svg
    viewBox="0 0 640 200"
    fill="none"
    className={`w-full max-w-[640px] ${className}`}
    aria-hidden="true">
    {/* Ground horizon */}
    <line x1="0" y1="184" x2="640" y2="184" stroke="rgba(233,180,76,0.35)" strokeWidth="1.5" />

    {/* Left Madrasah — Ulug'bek */}
    <rect x="44" y="84" width="14" height="100" fill="#141E30" stroke="rgba(31,199,182,0.32)" />
    <path d="M40 84 L51 64 L62 84 Z" fill="#141E30" stroke="#E9B44C" strokeWidth="1" />
    <path
      d="M66 184 L66 104 L196 104 L196 184 Z"
      fill="#111A2B"
      stroke="rgba(244,241,232,0.18)"
    />
    <path
      d="M96 184 L96 128 C96 112 166 112 166 128 L166 184"
      fill="#0B1220"
      stroke="#1FC7B6"
      strokeWidth="1.2"
    />
    <path d="M138 104 C138 78 176 78 176 104" fill="#16304B" stroke="#1FC7B6" strokeWidth="1.2" />

    {/* Center Madrasah — Tillakori */}
    <path
      d="M212 184 L212 110 L428 110 L428 184 Z"
      fill="#141E30"
      stroke="rgba(244,241,232,0.2)"
    />
    <path
      d="M250 110 C250 56 320 42 320 42 C320 42 390 56 390 110"
      fill="#123A5A"
      stroke="#1FC7B6"
      strokeWidth="1.8"
    />
    <path
      d="M276 184 L276 126 C276 108 364 108 364 126 L364 184"
      fill="#0B1220"
      stroke="#E9B44C"
      strokeWidth="1.4"
    />
    {/* Gold finial */}
    <line x1="320" y1="26" x2="320" y2="42" stroke="#E9B44C" strokeWidth="2" />
    <circle cx="320" cy="24" r="3.5" fill="#E9B44C" />
    {/* Flanking side arches */}
    <path d="M226 184 L226 150 C226 140 258 140 258 150 L258 184" fill="#0B1220" stroke="rgba(31,199,182,0.4)" />
    <path d="M382 184 L382 150 C382 140 414 140 414 150 L414 184" fill="#0B1220" stroke="rgba(31,199,182,0.4)" />

    {/* Right Madrasah — Sherdor */}
    <path
      d="M444 184 L444 104 L574 104 L574 184 Z"
      fill="#111A2B"
      stroke="rgba(244,241,232,0.18)"
    />
    <path
      d="M474 184 L474 128 C474 112 544 112 544 128 L544 184"
      fill="#0B1220"
      stroke="#1FC7B6"
      strokeWidth="1.2"
    />
    <path d="M464 104 C464 78 502 78 502 104" fill="#16304B" stroke="#1FC7B6" strokeWidth="1.2" />
    <rect x="582" y="84" width="14" height="100" fill="#141E30" stroke="rgba(31,199,182,0.32)" />
    <path d="M578 84 L589 64 L600 84 Z" fill="#141E30" stroke="#E9B44C" strokeWidth="1" />
  </svg>
);

/**
 * Compact geometric brand emblem for O'zbekiston Drive (8-point Uzbek star frame + road lines).
 */
export const BrandEmblem: React.FC<{size?: number}> = ({size = 36}) => (
  <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <rect x="7" y="7" width="26" height="26" rx="4" stroke="#E9B44C" strokeWidth="1.6" />
    <rect
      x="7"
      y="7"
      width="26"
      height="26"
      rx="4"
      transform="rotate(45 20 20)"
      stroke="#1FC7B6"
      strokeWidth="1.6"
    />
    <path
      d="M15 26 L18.5 14 H21.5 L25 26"
      stroke="#F4F1E8"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <line x1="20" y1="17" x2="20" y2="19.5" stroke="#E9B44C" strokeWidth="1.6" strokeLinecap="round" />
    <line x1="20" y1="22" x2="20" y2="25" stroke="#E9B44C" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);
