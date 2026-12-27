/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {useState} from 'react';
import {Briefcase, TrendingUp} from 'lucide-react';
import {apiRequest} from '../../services/api';
import {BUSINESSES_CATALOG} from '../../shared/constants/catalog';
import type {UserProfile} from '../../shared/types/game';
import {useGameStore} from '../../store/useGameStore';
import {Button, Modal} from '../components';

export const BusinessesModal: React.FC = () => {
  const activeOverlay = useGameStore((s) => s.activeOverlay);
  const setActiveOverlay = useGameStore((s) => s.setActiveOverlay);
  const user = useGameStore((s) => s.user);
  const setUser = useGameStore((s) => s.setUser);
  const pushToast = useGameStore((s) => s.pushToast);

  const [busy, setBusy] = useState(false);

  if (activeOverlay !== 'businesses') return null;

  const buyBiz = async (businessId: string) => {
    if (!user) {
      pushToast('Biznes sotib olish uchun hisobga kiring.', 'warning');
      return;
    }
    setBusy(true);
    try {
      const res = await apiRequest<{user: UserProfile}>('/api/businesses/buy', {
        method: 'POST',
        body: JSON.stringify({businessId}),
      });
      setUser(res.user);
      pushToast('Biznesingiz ochildi!', 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Xatolik', 'danger');
    } finally {
      setBusy(false);
    }
  };

  const manageBiz = async (businessId: string, action: 'collect' | 'upgrade') => {
    setBusy(true);
    try {
      const res = await apiRequest<{user: UserProfile; collectedUzs?: number}>('/api/businesses/manage', {
        method: 'POST',
        body: JSON.stringify({businessId, action}),
      });
      setUser(res.user);
      if (action === 'collect') {
        pushToast(`+${(res.collectedUzs || 0).toLocaleString('uz-UZ')} so‘m daromad olindi!`, 'success');
      } else {
        pushToast('Biznes darajasi oshirildi!', 'success');
      }
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Xatolik', 'danger');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      title="Biznes Boshqaruvi"
      subtitle="Barcha daromadlar server tomonidan hisoblanadi."
      onClose={() => setActiveOverlay(null)}
      maxWidth="max-w-3xl">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {BUSINESSES_CATALOG.map((b) => {
          const owned = user?.businesses.find((o) => o.businessId === b.id);
          return (
            <div
              key={b.id}
              className="p-4 rounded-[14px] bg-[#0B1220] border border-[rgba(244,241,232,0.12)] flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <h3 className="flex items-center gap-2 text-[15px] font-semibold text-[#F4F1E8]">
                    <Briefcase className="w-4 h-4 text-[#E9B44C]" />
                    <span>{b.name}</span>
                  </h3>
                  {owned && (
                    <span className="text-[12px] font-semibold text-[#4CD98A]">
                      Daraja {owned.level}
                    </span>
                  )}
                </div>
                <p className="text-[12px] text-[#9AA8BD]">{b.description}</p>
                <div className="mt-2 text-[12px] text-[#1FC7B6] flex items-center gap-1 uz-tabular">
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>
                    {Math.round(b.baseIncomePerMin * (owned?.level || 1)).toLocaleString('uz-UZ')} so‘m / daq
                  </span>
                </div>
              </div>

              {owned ? (
                <div className="flex items-center gap-2 pt-2 border-t border-[rgba(244,241,232,0.08)]">
                  <Button
                    size="sm"
                    variant="gold"
                    disabled={busy}
                    onClick={() => manageBiz(b.id, 'collect')}>
                    Foyda olish
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={busy || owned.level >= b.maxLevel}
                    onClick={() => manageBiz(b.id, 'upgrade')}>
                    {owned.level >= b.maxLevel ? 'MAX' : 'Rivojlantirish'}
                  </Button>
                </div>
              ) : (
                <div className="flex items-center justify-between pt-2 border-t border-[rgba(244,241,232,0.08)]">
                  <span className="uz-tabular text-[14px] font-bold text-[#E9B44C]">
                    {b.priceUzs.toLocaleString('uz-UZ')} so‘m
                  </span>
                  <Button size="sm" variant="primary" disabled={busy} onClick={() => buyBiz(b.id)}>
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
