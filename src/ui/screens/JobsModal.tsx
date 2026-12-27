/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {useState} from 'react';
import {Bus, Car, Package, Truck} from 'lucide-react';
import {apiRequest} from '../../services/api';
import type {ActiveJob} from '../../shared/types/game';
import {useGameStore} from '../../store/useGameStore';
import {Button, Modal} from '../components';

export const JobsModal: React.FC = () => {
  const activeOverlay = useGameStore((s) => s.activeOverlay);
  const setActiveOverlay = useGameStore((s) => s.setActiveOverlay);
  const activeJob = useGameStore((s) => s.activeJob);
  const setActiveJob = useGameStore((s) => s.setActiveJob);
  const user = useGameStore((s) => s.user);
  const pushToast = useGameStore((s) => s.pushToast);

  const [busy, setBusy] = useState(false);

  if (activeOverlay !== 'jobs') return null;

  const requestJob = async (kind: ActiveJob['kind']) => {
    if (!user) {
      pushToast('Buyurtma olish uchun hisobga kiring.', 'warning');
      return;
    }
    setBusy(true);
    try {
      const res = await apiRequest<{job: ActiveJob}>('/api/jobs/request', {
        method: 'POST',
        body: JSON.stringify({kind}),
      });
      setActiveJob(res.job);
      setActiveOverlay(null);
      pushToast(`Buyurtma qabul qilindi: ${res.job.pickupLabel} → ${res.job.dropoffLabel}`, 'success', 3400);
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Xatolik', 'danger');
    } finally {
      setBusy(false);
    }
  };

  const roles: Array<{
    kind: ActiveJob['kind'];
    title: string;
    desc: string;
    pay: string;
    icon: React.ReactNode;
  }> = [
    {
      kind: 'taxi',
      title: 'Taksi haydovchisi',
      desc: 'Yo‘lovchini firuza nishondan olib, yashil manzilga yetkazing.',
      pay: '120 000 – 420 000 so‘m',
      icon: <Car className="w-5 h-5 text-[#E9B44C]" />,
    },
    {
      kind: 'courier',
      title: 'Kuryer',
      desc: 'Ovqat va hujjatlarni shahar bo‘ylab tez yetkazib bering.',
      pay: '140 000 – 450 000 so‘m',
      icon: <Package className="w-5 h-5 text-[#1FC7B6]" />,
    },
    {
      kind: 'cargo',
      title: 'Yuk tashish (Logistika)',
      desc: 'Katta yuk reysi — eng yuqori to‘lov.',
      pay: '280 000 – 650 000 so‘m',
      icon: <Truck className="w-5 h-5 text-[#4CD98A]" />,
    },
    {
      kind: 'bus',
      title: 'Avtobus haydovchisi',
      desc: 'Markaziy bekatlar orasida yo‘lovchilarni tashish.',
      pay: '210 000 – 500 000 so‘m',
      icon: <Bus className="w-5 h-5 text-[#2456D6]" />,
    },
  ];

  return (
    <Modal
      open
      title="Kasblar va Buyurtmalar"
      subtitle="Har bir buyurtma xaritada 3D nurli ustun bilan ko‘rsatiladi. To‘lov serverda hisoblanadi."
      onClose={() => setActiveOverlay(null)}
      maxWidth="max-w-2xl">
      <div className="flex flex-col gap-4">
        {activeJob && (
          <div className="p-4 rounded-[14px] bg-[#1FC7B6]/12 border border-[#1FC7B6]/45 flex items-center justify-between gap-3">
            <div>
              <div className="text-[13px] font-semibold text-[#1FC7B6]">
                Faol: {activeJob.title}
              </div>
              <div className="text-[13px] text-[#F4F1E8]">
                {activeJob.stage === 'to_pickup'
                  ? `Olib ketish: ${activeJob.pickupLabel}`
                  : `Manzil: ${activeJob.dropoffLabel}`}{' '}
                · {activeJob.rewardUzs.toLocaleString('uz-UZ')} so‘m
              </div>
            </div>
            <Button size="sm" variant="danger" onClick={() => setActiveJob(null)}>
              Bekor qilish
            </Button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {roles.map((r) => (
            <div
              key={r.kind}
              className="p-4 rounded-[14px] bg-[#0B1220] border border-[rgba(244,241,232,0.12)] flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center gap-2.5 mb-1.5">
                  {r.icon}
                  <h3 className="text-[15px] font-semibold text-[#F4F1E8]">{r.title}</h3>
                </div>
                <p className="text-[12px] text-[#9AA8BD] leading-relaxed">{r.desc}</p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-[rgba(244,241,232,0.08)]">
                <span className="text-[12px] font-semibold text-[#E9B44C] uz-tabular">{r.pay}</span>
                <Button size="sm" variant="primary" loading={busy} onClick={() => requestJob(r.kind)}>
                  Olish
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
};
