/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {useMemo} from 'react';
import {LOADING_TIPS} from '../../shared/constants/design';
import {useGameStore} from '../../store/useGameStore';
import {BrandEmblem, GirihDivider, ProgressBar, RegistonSilhouette} from '../components';

export const LoadingScreen: React.FC = () => {
  const progress = useGameStore((s) => s.loadingProgress);
  const stage = useGameStore((s) => s.loadingStage);
  const language = useGameStore((s) => s.settings.language);
  const webglError = useGameStore((s) => s.webglError);

  const tip = useMemo(() => {
    const list = LOADING_TIPS[language];
    return list[Math.floor(Math.random() * list.length)];
  }, [language]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0B1220] px-6 text-center">
      <div className="w-full max-w-[680px] flex flex-col items-center">
        <div className="flex items-center gap-3.5 mb-3">
          <BrandEmblem size={44} />
          <div className="text-left">
            <h1 className="uz-display text-[28px] sm:text-[36px] font-bold tracking-tight text-[#F4F1E8] leading-none">
              O‘zbekiston Drive
            </h1>
            <p className="mt-1.5 text-[12px] text-[#1FC7B6] font-semibold tracking-wide">
              Toshkent · 3D ochiq dunyo haydash simulyatori
            </p>
          </div>
        </div>

        <RegistonSilhouette className="my-5 opacity-95" />

        <GirihDivider className="max-w-[360px] mb-6" />

        {webglError ? (
          <div className="rounded-[14px] bg-[#FF6B6B]/14 border border-[#FF6B6B]/45 px-5 py-4 text-[14px] text-[#F4F1E8]">
            {webglError}
          </div>
        ) : (
          <div className="w-full max-w-[440px]">
            <div className="flex items-center justify-between text-[13px] mb-2">
              <span className="text-[#9AA8BD] font-medium">{stage}</span>
              <span className="uz-display uz-tabular text-[#E9B44C] font-semibold">
                {Math.round(progress)}%
              </span>
            </div>
            <ProgressBar value={progress} color="turquoise" height="md" label={stage} />
            <p className="mt-5 text-[13px] text-[#9AA8BD] leading-relaxed max-w-[420px] mx-auto">
              {tip}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
