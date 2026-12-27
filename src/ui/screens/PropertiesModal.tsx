/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {useState} from 'react';
import {Home, Sofa} from 'lucide-react';
import {apiRequest} from '../../services/api';
import {FURNITURE_CATALOG, PROPERTIES_CATALOG} from '../../shared/constants/catalog';
import type {UserProfile} from '../../shared/types/game';
import {useGameStore} from '../../store/useGameStore';
import {Button, Modal} from '../components';

export const PropertiesModal: React.FC = () => {
  const activeOverlay = useGameStore((s) => s.activeOverlay);
  const setActiveOverlay = useGameStore((s) => s.setActiveOverlay);
  const user = useGameStore((s) => s.user);
  const setUser = useGameStore((s) => s.setUser);
  const pushToast = useGameStore((s) => s.pushToast);

  const [busy, setBusy] = useState(false);

  if (activeOverlay !== 'properties') return null;

  const buyProp = async (propertyId: string) => {
    if (!user) {
      pushToast('Uy sotib olish uchun hisobga kiring.', 'warning');
      return;
    }
    setBusy(true);
    try {
      const res = await apiRequest<{user: UserProfile}>('/api/properties/buy', {
        method: 'POST',
        body: JSON.stringify({propertyId}),
      });
      setUser(res.user);
      pushToast('Uy muvaffaqiyatli sotib olindi!', 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Xatolik', 'danger');
    } finally {
      setBusy(false);
    }
  };

  const buyFurniture = async (propertyId: string, furnitureId: string) => {
    setBusy(true);
    try {
      const res = await apiRequest<{user: UserProfile}>('/api/properties/furniture', {
        method: 'POST',
        body: JSON.stringify({propertyId, furnitureId}),
      });
      setUser(res.user);
      pushToast('Mebel uyga joylashtirildi!', 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Xatolik', 'danger');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      title="Uy va Ko‘chmas Mulk"
      subtitle={`Balans: ${(user?.balanceUzs ?? 1_000_000).toLocaleString('uz-UZ')} so‘m`}
      onClose={() => setActiveOverlay(null)}
      maxWidth="max-w-3xl">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {PROPERTIES_CATALOG.map((p) => {
          const owned = user?.ownedPropertyIds.includes(p.id) || false;
          const furn = user?.homeFurniture[p.id] || [];
          return (
            <div
              key={p.id}
              className="p-4 rounded-[14px] bg-[#0B1220] border border-[rgba(244,241,232,0.12)] flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="flex items-center gap-2 text-[15px] font-semibold text-[#F4F1E8]">
                    <Home className="w-4 h-4 text-[#1FC7B6]" />
                    <span>{p.name}</span>
                  </h3>
                  <div className="text-[12px] text-[#9AA8BD] mt-0.5">
                    {p.rooms} xona · {p.areaSqm} m² · Garaj: {p.garageSlots} joy
                  </div>
                </div>
                {owned && (
                  <span className="text-[12px] font-semibold text-[#4CD98A]">Sizniki</span>
                )}
              </div>

              {owned ? (
                <div className="flex flex-col gap-2 pt-2 border-t border-[rgba(244,241,232,0.08)]">
                  <div className="text-[12px] font-semibold text-[#9AA8BD] flex items-center gap-1.5">
                    <Sofa className="w-3.5 h-3.5 text-[#E9B44C]" />
                    <span>Interyer jihozlari</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {FURNITURE_CATALOG.map((f) => {
                      const has = furn.includes(f.id);
                      return (
                        <button
                          key={f.id}
                          type="button"
                          disabled={busy || has}
                          onClick={() => buyFurniture(p.id, f.id)}
                          className={`px-2.5 py-1 rounded-[8px] text-[11px] font-semibold border cursor-pointer ${
                            has
                              ? 'bg-[#4CD98A]/18 text-[#4CD98A] border-[#4CD98A]/40'
                              : 'bg-[#141E30] text-[#F4F1E8] border-[rgba(244,241,232,0.16)] hover:border-[#1FC7B6]'
                          }`}>
                          {has ? `✓ ${f.label}` : `+ ${f.label}`}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between pt-2 border-t border-[rgba(244,241,232,0.08)]">
                  <span className="uz-tabular text-[14px] font-bold text-[#E9B44C]">
                    {p.priceUzs.toLocaleString('uz-UZ')} so‘m
                  </span>
                  <Button size="sm" variant="primary" disabled={busy} onClick={() => buyProp(p.id)}>
                    Sotib olish
                  </Button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Modal>
  );
};
