/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {useState} from 'react';
import {Droplets, Fuel, Gauge, Wrench, Zap} from 'lucide-react';
import {apiRequest} from '../../services/api';
import {TUNING_PRICES, VEHICLE_CATALOG} from '../../shared/constants/catalog';
import type {UserProfile} from '../../shared/types/game';
import {useGameStore} from '../../store/useGameStore';
import {Button, Modal, StatBar, Tabs} from '../components';

const COLORS = ['#F2EFE6', '#1FC7B6', '#2456D6', '#0E4E6E', '#E9B44C', '#C0392B', '#1E293B', '#2D4F3E'];

export const GarageModal: React.FC = () => {
  const activeOverlay = useGameStore((s) => s.activeOverlay);
  const setActiveOverlay = useGameStore((s) => s.setActiveOverlay);
  const user = useGameStore((s) => s.user);
  const setUser = useGameStore((s) => s.setUser);
  const pushToast = useGameStore((s) => s.pushToast);

  const [tab, setTab] = useState<'tuning' | 'cars'>('tuning');
  const [plateInput, setPlateInput] = useState('');
  const [busy, setBusy] = useState(false);

  if (activeOverlay !== 'garage') return null;

  const activeCar = user?.vehicles.find((v) => v.instanceId === user.activeVehicleId) || user?.vehicles[0];
  const spec = VEHICLE_CATALOG.find((v) => v.id === activeCar?.specId) || VEHICLE_CATALOG[0];

  const runAction = async (body: Record<string, unknown>, successMsg: string) => {
    if (!user || !activeCar) {
      pushToast('Avval hisobingizga kiring.', 'warning');
      return;
    }
    setBusy(true);
    try {
      const res = await apiRequest<{user: UserProfile}>('/api/vehicles/tune', {
        method: 'POST',
        body: JSON.stringify({instanceId: activeCar.instanceId, ...body}),
      });
      setUser(res.user);
      pushToast(successMsg, 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Amal bajarilmadi', 'danger');
    } finally {
      setBusy(false);
    }
  };

  const selectCar = async (instanceId: string) => {
    setBusy(true);
    try {
      const res = await apiRequest<{user: UserProfile}>('/api/vehicles/select', {
        method: 'POST',
        body: JSON.stringify({instanceId}),
      });
      setUser(res.user);
      pushToast('Avtomobil tanlandi!', 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Xatolik', 'danger');
    } finally {
      setBusy(false);
    }
  };

  const sellCar = async (instanceId: string) => {
    setBusy(true);
    try {
      const res = await apiRequest<{user: UserProfile}>('/api/vehicles/sell', {
        method: 'POST',
        body: JSON.stringify({instanceId}),
      });
      setUser(res.user);
      pushToast('Avtomobil sotildi!', 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Sotib bo‘lmadi', 'danger');
    } finally {
      setBusy(false);
    }
  };

  const engLvl = activeCar?.engineLevel || 0;
  const speedAfter = Math.min(100, spec.stats.speed + engLvl * 5 + (activeCar?.turboInstalled ? 8 : 0));
  const accelAfter = Math.min(100, spec.stats.acceleration + engLvl * 6 + (activeCar?.turboInstalled ? 10 : 0));

  return (
    <Modal
      open
      title={`Garaj · ${spec.name}`}
      subtitle={`Balans: ${(user?.balanceUzs ?? 1_000_000).toLocaleString('uz-UZ')} so‘m · 3D mashina fonda aylanmoqda`}
      onClose={() => setActiveOverlay(null)}
      maxWidth="max-w-2xl"
      footer={
        <Button variant="primary" size="sm" onClick={() => setActiveOverlay(null)}>
          Haydashga qaytish
        </Button>
      }>
      <div className="flex flex-col gap-5">
        <Tabs
          items={[
            {id: 'tuning', label: 'Tuning va xizmat'},
            {id: 'cars', label: `Mening mashinalarim (${user?.vehicles.length || 1})`},
          ]}
          value={tab}
          onChange={setTab}
        />

        {tab === 'tuning' && (
          <div className="flex flex-col gap-5">
            {/* Performance Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-[14px] bg-[#0B1220] border border-[rgba(244,241,232,0.1)]">
              <StatBar label="Maksimal tezlik" value={speedAfter} color="turquoise" />
              <StatBar label="Tezlanish" value={accelAfter} color="gold" />
              <StatBar label="Tormoz kuchi" value={spec.stats.braking} color="primary" />
              <StatBar label="Boshqaruv" value={spec.stats.handling} color="success" />
            </div>

            {/* Body Color Swatches */}
            <div>
              <div className="text-[13px] font-semibold text-[#F4F1E8] mb-2">
                Kuzov rangi ({TUNING_PRICES.color.toLocaleString('uz-UZ')} so‘m)
              </div>
              <div className="flex flex-wrap gap-2.5">
                {COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    disabled={busy}
                    onClick={() => runAction({action: 'color', color: hex}, 'Rang almashtirildi!')}
                    className={`w-9 h-9 rounded-full border-2 cursor-pointer ${
                      activeCar?.color === hex ? 'border-[#1FC7B6] scale-110' : 'border-white/25'
                    }`}
                    style={{backgroundColor: hex}}
                  />
                ))}
              </div>
            </div>

            {/* Rims */}
            <div>
              <div className="text-[13px] font-semibold text-[#F4F1E8] mb-2">
                Disklar ({TUNING_PRICES.rims.toLocaleString('uz-UZ')} so‘m)
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(['standard', 'sport', 'gold'] as const).map((r) => (
                  <Button
                    key={r}
                    size="sm"
                    disabled={busy}
                    variant={activeCar?.rimStyle === r ? 'primary' : 'secondary'}
                    onClick={() => runAction({action: 'rims', rimStyle: r}, 'Disklar yangilandi!')}>
                    {r === 'standard' ? 'Standart' : r === 'sport' ? 'Sport Qora' : 'Oltin'}
                  </Button>
                ))}
              </div>
            </div>

            {/* Spoiler & Suspension Stance (live visual 3D change!) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="text-[13px] font-semibold text-[#F4F1E8] mb-2">
                  Spoyler ({TUNING_PRICES.spoiler.toLocaleString('uz-UZ')} so‘m)
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    {id: 'none', label: 'Yo‘q'},
                    {id: 'lip', label: 'Lip'},
                    {id: 'gt', label: 'GT Qanot'},
                  ] as const).map((sp) => (
                    <Button
                      key={sp.id}
                      size="sm"
                      disabled={busy}
                      variant={(activeCar?.spoilerStyle || 'none') === sp.id ? 'primary' : 'secondary'}
                      onClick={() => runAction({action: 'spoiler', spoilerStyle: sp.id}, 'Spoyler yangilandi!')}>
                      {sp.label}
                    </Button>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-[13px] font-semibold text-[#F4F1E8] mb-2">
                  Pastga tushirish ({TUNING_PRICES.suspension.toLocaleString('uz-UZ')} so‘m)
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    {lvl: 0, label: 'Standart'},
                    {lvl: 1, label: 'Sport -1'},
                    {lvl: 2, label: 'Stance -2'},
                  ] as const).map((st) => (
                    <Button
                      key={st.lvl}
                      size="sm"
                      disabled={busy}
                      variant={(activeCar?.lowered || 0) === st.lvl ? 'primary' : 'secondary'}
                      onClick={() => runAction({action: 'suspension', lowered: st.lvl}, 'Balandlik sozlandi!')}>
                      {st.label}
                    </Button>
                  ))}
                </div>
              </div>
            </div>

            {/* Upgrades & Service */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <Button
                size="sm"
                variant="secondary"
                disabled={busy || engLvl >= 3}
                leftIcon={<Gauge className="w-3.5 h-3.5" />}
                onClick={() => runAction({action: 'engine'}, 'Dvigatel kuchaytirildi!')}>
                {engLvl >= 3 ? 'Dvigatel MAX' : `Dvigatel +${engLvl + 1}`}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={busy || Boolean(activeCar?.turboInstalled)}
                leftIcon={<Zap className="w-3.5 h-3.5 text-[#E9B44C]" />}
                onClick={() => runAction({action: 'turbo'}, 'Turbo o‘rnatildi!')}>
                {activeCar?.turboInstalled ? 'Turbo bor' : 'Turbo'}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={busy}
                leftIcon={<Wrench className="w-3.5 h-3.5 text-[#4CD98A]" />}
                onClick={() => runAction({action: 'repair'}, 'Mashina ta’mirlandi!')}>
                Ta’mir
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={busy}
                leftIcon={<Droplets className="w-3.5 h-3.5 text-[#1FC7B6]" />}
                onClick={() => runAction({action: 'wash'}, 'Mashina yuvildi!')}>
                Yuvish
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                value={plateInput}
                onChange={(e) => setPlateInput(e.target.value)}
                placeholder={activeCar?.plateNumber || '01 A 777 OZ'}
                maxLength={12}
                className="flex-1 min-w-[160px] h-10 px-3 rounded-[10px] bg-[#0B1220] border border-[rgba(244,241,232,0.16)] text-[14px] text-[#F4F1E8] uz-tabular"
              />
              <Button
                size="sm"
                variant="gold"
                disabled={busy || plateInput.trim().length < 4}
                onClick={() =>
                  runAction({action: 'plate', plateNumber: plateInput}, 'Raqam yangilandi!')
                }>
                Raqam ({TUNING_PRICES.plate.toLocaleString('uz-UZ')})
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={busy}
                leftIcon={<Fuel className="w-3.5 h-3.5 text-[#E9B44C]" />}
                onClick={() => runAction({action: 'refuel'}, 'Bak to‘ldirildi!')}>
                Yoqilg‘i
              </Button>
            </div>
          </div>
        )}

        {tab === 'cars' && (
          <div className="flex flex-col gap-2.5">
            {(user?.vehicles || []).map((car) => {
              const s = VEHICLE_CATALOG.find((v) => v.id === car.specId);
              const isCurrent = car.instanceId === user?.activeVehicleId;
              return (
                <div
                  key={car.instanceId}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-[14px] bg-[#0B1220] border border-[rgba(244,241,232,0.12)]">
                  <div>
                    <div className="text-[14px] font-semibold text-[#F4F1E8]">
                      {s?.name || car.specId} · {car.plateNumber}
                    </div>
                    <div className="text-[12px] text-[#9AA8BD]">
                      Dvigatel +{car.engineLevel} · {car.turboInstalled ? 'Turbo bor' : 'Turbo yo‘q'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant={isCurrent ? 'secondary' : 'primary'}
                      disabled={isCurrent || busy}
                      onClick={() => selectCar(car.instanceId)}>
                      {isCurrent ? 'Tanlangan' : 'Haydash'}
                    </Button>
                    {(user?.vehicles.length || 0) > 1 && (
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={busy}
                        onClick={() => sellCar(car.instanceId)}>
                        Sotish
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Modal>
  );
};
