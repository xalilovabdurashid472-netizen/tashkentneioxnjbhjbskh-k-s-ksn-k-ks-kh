/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {useState} from 'react';
import {MapPin} from 'lucide-react';
import {apiRequest} from '../../services/api';
import {REGIONS_CATALOG} from '../../shared/constants/catalog';
import type {UserProfile, WeatherKind} from '../../shared/types/game';
import {useGameStore} from '../../store/useGameStore';
import {Button, Modal} from '../components';

export const RegionsModal: React.FC = () => {
  const activeOverlay = useGameStore((s) => s.activeOverlay);
  const setActiveOverlay = useGameStore((s) => s.setActiveOverlay);
  const activeRegionId = useGameStore((s) => s.activeRegionId);
  const setActiveRegionId = useGameStore((s) => s.setActiveRegionId);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const user = useGameStore((s) => s.user);
  const setUser = useGameStore((s) => s.setUser);
  const pushToast = useGameStore((s) => s.pushToast);

  const [busy, setBusy] = useState(false);

  if (activeOverlay !== 'regions' && activeOverlay !== 'map') return null;

  const selectRegion = async (id: string, name: string, weatherBias: WeatherKind) => {
    setBusy(true);
    setActiveRegionId(id);
    updateSettings({weather: weatherBias});
    try {
      if (user) {
        const res = await apiRequest<{user: UserProfile}>('/api/region', {
          method: 'POST',
          body: JSON.stringify({regionId: id}),
        });
        setUser(res.user);
      }
      pushToast(`Hudud o‘zgardi: ${name}`, 'success');
      setActiveOverlay(null);
    } catch {
      pushToast(`Hudud: ${name} (mahalliy)`, 'info');
      setActiveOverlay(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      title="O‘zbekiston Hududlari (14 ta)"
      subtitle="Tanlangan hudud osmon rangi, ob-havo muhiti va multiplayer kanaliga ta’sir qiladi."
      onClose={() => setActiveOverlay(null)}
      maxWidth="max-w-3xl">
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
        {REGIONS_CATALOG.map((r) => {
          const active = activeRegionId === r.id;
          return (
            <button
              key={r.id}
              type="button"
              disabled={busy}
              onClick={() => selectRegion(r.id, r.name, r.weatherBias)}
              className={`p-3.5 rounded-[14px] text-left border cursor-pointer uz-transition-btn ${
                active
                  ? 'bg-[#1FC7B6]/14 border-[#1FC7B6]'
                  : 'bg-[#0B1220] border-[rgba(244,241,232,0.12)] hover:border-[rgba(244,241,232,0.3)]'
              }`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[14px] font-semibold text-[#F4F1E8]">{r.name}</span>
                <MapPin
                  className="w-4 h-4 shrink-0"
                  style={{color: active ? '#1FC7B6' : r.accentHex}}
                />
              </div>
              <div className="mt-1 text-[12px] text-[#9AA8BD]">{r.subtitle}</div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-[11px] text-[#E9B44C]">{r.landmarkTitle}</span>
                {active && (
                  <span className="text-[11px] font-semibold text-[#4CD98A]">Shu yerdasiz</span>
                )}
              </div>
            </button>
          );
        })}
      </div>
      <div className="mt-4 flex justify-end">
        <Button variant="secondary" size="sm" onClick={() => setActiveOverlay(null)}>
          Yopish
        </Button>
      </div>
    </Modal>
  );
};
