/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {useState} from 'react';
import {apiRequest} from '../../services/api';
import {VEHICLE_CATALOG} from '../../shared/constants/catalog';
import type {UserProfile, VehicleSpec} from '../../shared/types/game';
import {useGameStore} from '../../store/useGameStore';
import {Button, ConfirmDialog, Modal, StatBar, Tabs} from '../components';

export const MarketModal: React.FC = () => {
  const activeOverlay = useGameStore((s) => s.activeOverlay);
  const setActiveOverlay = useGameStore((s) => s.setActiveOverlay);
  const user = useGameStore((s) => s.user);
  const setUser = useGameStore((s) => s.setUser);
  const pushToast = useGameStore((s) => s.pushToast);

  const [cat, setCat] = useState<'all' | VehicleSpec['category']>('all');
  const [confirmCar, setConfirmCar] = useState<VehicleSpec | null>(null);
  const [busy, setBusy] = useState(false);

  if (activeOverlay !== 'market') return null;

  const filtered =
    cat === 'all' ? VEHICLE_CATALOG : VEHICLE_CATALOG.filter((v) => v.category === cat);

  const handleBuy = async () => {
    if (!confirmCar) return;
    if (!user) {
      pushToast('Xarid qilish uchun tizimga kiring.', 'warning');
      setConfirmCar(null);
      return;
    }
    setBusy(true);
    try {
      const res = await apiRequest<{user: UserProfile}>('/api/vehicles/buy', {
        method: 'POST',
        body: JSON.stringify({specId: confirmCar.id}),
      });
      setUser(res.user);
      pushToast(`${confirmCar.name} garajingizga qo‘shildi!`, 'success');
      setConfirmCar(null);
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Xarid amalga oshmadi', 'danger');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Modal
        open
        title="Avtosalon va Avtobozor"
        subtitle={`Balans: ${(user?.balanceUzs ?? 1_000_000).toLocaleString('uz-UZ')} so‘m`}
        onClose={() => setActiveOverlay(null)}
        maxWidth="max-w-4xl">
        <div className="flex flex-col gap-5">
          <Tabs
            items={[
              {id: 'all', label: 'Barchasi'},
              {id: 'daily', label: 'Shahar'},
              {id: 'electric', label: 'Elektro'},
              {id: 'suv', label: 'SUV'},
              {id: 'sport', label: 'Sport'},
              {id: 'commercial', label: 'Yuk / Xizmat'},
            ]}
            value={cat}
            onChange={setCat}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((car) => (
              <div
                key={car.id}
                className="p-4 rounded-[14px] bg-[#0B1220] border border-[rgba(244,241,232,0.12)] flex flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="uz-display text-[16px] font-bold text-[#F4F1E8]">
                      {car.name}
                    </h3>
                    <div className="text-[12px] text-[#9AA8BD]">
                      {car.classLabel} · {car.horsePower} ot kuchi
                    </div>
                  </div>
                  <div
                    className="w-6 h-6 rounded-full border border-white/25 shrink-0"
                    style={{backgroundColor: car.bodyColor}}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <StatBar label="Tezlik" value={car.stats.speed} color="turquoise" />
                  <StatBar label="Tezlanish" value={car.stats.acceleration} color="gold" />
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[rgba(244,241,232,0.08)]">
                  <span className="uz-display uz-tabular text-[15px] font-bold text-[#E9B44C]">
                    {car.priceUzs.toLocaleString('uz-UZ')} so‘m
                  </span>
                  <Button size="sm" variant="primary" onClick={() => setConfirmCar(car)}>
                    Sotib olish
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!confirmCar}
        title="Xaridni tasdiqlash"
        description={`${confirmCar?.name} avtomobilini ${confirmCar?.priceUzs.toLocaleString('uz-UZ')} virtual so‘mga sotib olasizmi?`}
        confirmLabel="Ha, sotib olish"
        cancelLabel="Bekor qilish"
        loading={busy}
        onConfirm={handleBuy}
        onCancel={() => setConfirmCar(null)}
      />
    </>
  );
};
