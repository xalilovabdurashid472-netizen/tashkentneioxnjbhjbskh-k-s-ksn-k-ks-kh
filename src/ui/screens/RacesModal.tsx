/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {Flag, Trophy} from 'lucide-react';
import {RACES_CATALOG} from '../../shared/constants/catalog';
import {useGameStore} from '../../store/useGameStore';
import {Button, Modal} from '../components';

export const RacesModal: React.FC = () => {
  const activeOverlay = useGameStore((s) => s.activeOverlay);
  const setActiveOverlay = useGameStore((s) => s.setActiveOverlay);
  const activeRace = useGameStore((s) => s.activeRace);
  const setActiveRace = useGameStore((s) => s.setActiveRace);
  const user = useGameStore((s) => s.user);
  const pushToast = useGameStore((s) => s.pushToast);

  if (activeOverlay !== 'races') return null;

  const startRace = (race: (typeof RACES_CATALOG)[number]) => {
    if (!user) {
      pushToast('Poygada mukofot olish uchun hisobga kiring.', 'warning');
    }
    setActiveRace({
      id: `${Date.now()}`,
      raceId: race.id,
      title: race.name,
      mode: race.mode,
      checkpoints: race.checkpoints,
      nextIndex: 0,
      startedAtMs: Date.now(),
      rewardUzs: race.rewardUzs,
      driftScore: 0,
    });
    setActiveOverlay(null);
    pushToast(`${race.name} boshlandi! Oltin ustunlardan o‘ting.`, 'success', 3200);
  };

  return (
    <Modal
      open
      title="Poygalar va Musobaqalar"
      subtitle="Oltin 3D nazorat nuqtalaridan o‘tib virtual so‘m va tajriba yuting."
      onClose={() => setActiveOverlay(null)}
      maxWidth="max-w-2xl">
      <div className="flex flex-col gap-3">
        {activeRace && (
          <div className="p-3.5 rounded-[12px] bg-[#E9B44C]/12 border border-[#E9B44C]/45 flex items-center justify-between">
            <span className="text-[13px] font-semibold text-[#E9B44C]">
              Faol: {activeRace.title} ({activeRace.nextIndex + 1}/{activeRace.checkpoints.length})
            </span>
            <Button size="sm" variant="danger" onClick={() => setActiveRace(null)}>
              To‘xtatish
            </Button>
          </div>
        )}

        {RACES_CATALOG.map((r) => (
          <div
            key={r.id}
            className="p-4 rounded-[14px] bg-[#0B1220] border border-[rgba(244,241,232,0.12)] flex items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-[15px] font-semibold text-[#F4F1E8]">
                <Flag className="w-4 h-4 text-[#E9B44C]" />
                <span>{r.name}</span>
              </div>
              <div className="text-[12px] text-[#9AA8BD] mt-0.5">
                Turi: {r.mode.toUpperCase()} · {r.checkpoints.length} nazorat nuqtasi
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <div className="text-right">
                <div className="flex items-center gap-1 text-[13px] font-bold text-[#E9B44C] uz-tabular">
                  <Trophy className="w-3.5 h-3.5" />
                  <span>{r.rewardUzs.toLocaleString('uz-UZ')}</span>
                </div>
                <div className="text-[11px] text-[#9AA8BD]">so‘m sovrin</div>
              </div>
              <Button size="sm" variant="primary" onClick={() => startRace(r)}>
                Boshlash
              </Button>
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
};
