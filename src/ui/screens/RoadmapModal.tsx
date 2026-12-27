/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {CheckCircle2, Clock} from 'lucide-react';
import {UI_COPY} from '../../shared/constants/design';
import {useGameStore} from '../../store/useGameStore';
import {Button, Modal} from '../components';

export const RoadmapModal: React.FC = () => {
  const modal = useGameStore((s) => s.upcomingModal);
  const close = useGameStore((s) => s.closeUpcomingModal);
  const language = useGameStore((s) => s.settings.language);
  const copy = UI_COPY[language];

  if (!modal) return null;

  return (
    <Modal
      open={!!modal}
      title={modal.feature}
      subtitle={`${copy.upcomingTitle} · ${modal.phase}-${copy.phaseLabel.toLowerCase()}`}
      onClose={close}
      maxWidth="max-w-lg"
      footer={
        <Button variant="primary" size="sm" onClick={close}>
          {copy.close}
        </Button>
      }>
      <div className="flex flex-col gap-4">
        <p className="text-[14px] text-[#F4F1E8] leading-relaxed">{modal.summary}</p>
        <div className="border-t border-[rgba(244,241,232,0.1)] pt-4 flex flex-col gap-2.5 text-[13px]">
          <div className="flex items-start gap-2.5 text-[#4CD98A]">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>1-bosqich tayyor: Zamonaviy Ipak yo‘li tokenlari, 13 UI komponent, menyu, HUD va mobil boshqaruv.</span>
          </div>
          <div className="flex items-start gap-2.5 text-[#4CD98A]">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>2-bosqich tayyor: Toshkent markazi, Zarafshon S4, fizika, to‘qnashuvlar, ob-havo, audio va 5 ta kamera.</span>
          </div>
          <div className="flex items-start gap-2.5 text-[#9AA8BD]">
            <Clock className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{copy.upcomingSubtitle}</span>
          </div>
        </div>
      </div>
    </Modal>
  );
};
