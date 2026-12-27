/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {useState} from 'react';
import {Accessibility, Gamepad2, Globe, Monitor, ShieldAlert, Volume2} from 'lucide-react';
import {TIME_LABELS, WEATHER_LABELS} from '../../shared/constants/design';
import type {
  GraphicsQuality,
  LanguageCode,
  TimeOfDay,
  WeatherKind,
} from '../../shared/types/game';
import {useGameStore} from '../../store/useGameStore';
import {Button, Modal, Slider, Tabs, Toggle} from '../components';

type SettingsTab = 'graphics' | 'world' | 'controls' | 'audio' | 'language' | 'a11y';

const GRAPHICS_UZ: Record<GraphicsQuality, string> = {
  low: 'Past',
  medium: 'O‘rta',
  high: 'Yuqori',
  ultra: 'Ultra',
};

export const SettingsModal: React.FC = () => {
  const open = useGameStore((s) => s.isSettingsOpen);
  const setOpen = useGameStore((s) => s.setSettingsOpen);
  const settings = useGameStore((s) => s.settings);
  const update = useGameStore((s) => s.updateSettings);
  const [tab, setTab] = useState<SettingsTab>('graphics');

  const tabs = [
    {id: 'graphics' as const, label: 'Grafika', icon: <Monitor className="w-3.5 h-3.5" />},
    {id: 'world' as const, label: 'Shahar va YPX', icon: <ShieldAlert className="w-3.5 h-3.5" />},
    {id: 'controls' as const, label: 'Boshqaruv', icon: <Gamepad2 className="w-3.5 h-3.5" />},
    {id: 'audio' as const, label: 'Ovoz', icon: <Volume2 className="w-3.5 h-3.5" />},
    {id: 'language' as const, label: 'Til', icon: <Globe className="w-3.5 h-3.5" />},
    {id: 'a11y' as const, label: 'Qulaylik', icon: <Accessibility className="w-3.5 h-3.5" />},
  ];

  const graphicsOptions: GraphicsQuality[] = ['low', 'medium', 'high', 'ultra'];
  const timeOptions: TimeOfDay[] = ['morning', 'day', 'evening', 'night'];
  const weatherOptions: WeatherKind[] = ['clear', 'cloudy', 'rain', 'snow', 'fog'];
  const langs: Array<{code: LanguageCode; label: string}> = [
    {code: 'uz', label: 'O‘zbekcha'},
    {code: 'ru', label: 'Русский'},
    {code: 'en', label: 'English'},
  ];

  return (
    <Modal
      open={open}
      title="Sozlamalar"
      subtitle="Grafika, shahar hayoti, YPX politsiya, boshqaruv va ovoz parametrlari darhol qo‘llanadi."
      onClose={() => setOpen(false)}
      maxWidth="max-w-2xl"
      footer={
        <Button variant="primary" size="sm" onClick={() => setOpen(false)}>
          Tayyor
        </Button>
      }>
      <div className="flex flex-col gap-6">
        <Tabs items={tabs} value={tab} onChange={setTab} />

        {tab === 'graphics' && (
          <div className="flex flex-col gap-5">
            <div>
              <div className="text-[13px] font-semibold text-[#F4F1E8] mb-2">Grafika sifati</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {graphicsOptions.map((g) => (
                  <Button
                    key={g}
                    variant={settings.graphics === g ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => update({graphics: g})}>
                    {GRAPHICS_UZ[g]}
                  </Button>
                ))}
              </div>
              <p className="mt-1.5 text-[11px] text-[#9AA8BD]">
                Zaif telefon yoki kompyuterlarda «Past» yoki «O‘rta» rejimini tanlang — o‘yin yanada silliq ishlaydi.
              </p>
            </div>

            <div>
              <div className="text-[13px] font-semibold text-[#F4F1E8] mb-2">Kun vaqti</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {timeOptions.map((t) => (
                  <Button
                    key={t}
                    variant={settings.timeOfDay === t ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => update({timeOfDay: t})}>
                    {TIME_LABELS[settings.language][t]}
                  </Button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-[13px] font-semibold text-[#F4F1E8] mb-2">Ob-havo</div>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {weatherOptions.map((w) => (
                  <Button
                    key={w}
                    variant={settings.weather === w ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => update({weather: w})}>
                    {WEATHER_LABELS[settings.language][w]}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'world' && (
          <div className="flex flex-col gap-4">
            <Toggle
              label="YPX politsiya patrullari"
              description="Tezlikni oshirganda, avariya yoki xavfli drift qilganda YPX miltillovchi chiroqlar bilan quvadi."
              checked={settings.policeEnabled}
              onChange={(v) => update({policeEnabled: v})}
            />
            <Toggle
              label="Shahar avtomobil trafigi"
              description="Amir Temur shoh ko‘chasi va aylana yo‘lda harakatlanuvchi mashinalarni yoqadi."
              checked={settings.trafficEnabled}
              onChange={(v) => update({trafficEnabled: v})}
            />
            <Toggle
              label="Piyodalar"
              description="Trotuarlarda yuruvchi fuqarolar animatsiyasini yoqadi yoki o‘chiradi."
              checked={settings.pedestriansEnabled}
              onChange={(v) => update({pedestriansEnabled: v})}
            />
            <Toggle
              label="Politsiya sirenasi ovozi"
              description="YPX ta’qibi vaqtida siren tovushini yoqish yoki o‘chirish."
              checked={settings.sirenEnabled}
              onChange={(v) => update({sirenEnabled: v})}
            />
          </div>
        )}

        {tab === 'controls' && (
          <div className="flex flex-col gap-4">
            <div>
              <div className="text-[13px] font-semibold text-[#F4F1E8] mb-2">Uzatmalar qutisi</div>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant={settings.transmission === 'auto' ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => update({transmission: 'auto'})}>
                  Avtomatik
                </Button>
                <Button
                  variant={settings.transmission === 'manual' ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => update({transmission: 'manual'})}>
                  Mexanik ([ / ])
                </Button>
              </div>
            </div>

            <div>
              <div className="text-[13px] font-semibold text-[#F4F1E8] mb-2">Mobil boshqaruv turi</div>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant={settings.mobileControlStyle === 'wheel' ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => update({mobileControlStyle: 'wheel'})}>
                  Rul
                </Button>
                <Button
                  variant={settings.mobileControlStyle === 'joystick' ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => update({mobileControlStyle: 'joystick'})}>
                  Joysik
                </Button>
              </div>
            </div>

            <Slider
              label="Rul sezgirligi"
              value={Math.round(settings.steerSensitivity * 100)}
              min={60}
              max={150}
              unit="%"
              onChange={(v) => update({steerSensitivity: v / 100})}
            />
            <Slider
              label="Kamera sezgirligi (Erkin rejim)"
              value={Math.round(settings.cameraSensitivity * 100)}
              min={60}
              max={150}
              unit="%"
              onChange={(v) => update({cameraSensitivity: v / 100})}
            />
            <Slider
              label="Mobil tugmalar shaffofligi"
              value={Math.round(settings.mobileHudOpacity * 100)}
              min={40}
              max={100}
              unit="%"
              onChange={(v) => update({mobileHudOpacity: v / 100})}
            />

            <Toggle
              label="ABS (Tormoz bloki himoyasi)"
              description="Kuchli tormozda g‘ildiraklar sirpanishini kamaytiradi."
              checked={settings.absEnabled}
              onChange={(v) => update({absEnabled: v})}
            />
            <Toggle
              label="ESP (Barqarorlik tizimi)"
              description="Tez burilishlarda avtomobilni tekis ushlab turadi."
              checked={settings.espEnabled}
              onChange={(v) => update({espEnabled: v})}
            />

            <div className="rounded-[12px] border border-[rgba(244,241,232,0.12)] bg-[#0F1828]/70 px-3.5 py-2.5 text-[12px] text-[#9AA8BD] leading-relaxed">
              <div className="font-semibold text-[#F4F1E8] mb-1">Tezkor tugmalar (klaviatura)</div>
              <div>WASD / Strelkalar — haydash va yurish · F — mashinadan tushish/o‘tirish · Space — qo‘l tormozi · Shift/N — nitro / yugurish · C — kamera · E — dvigatel · L — fara · H — signal · Q/Z/X — burilish chiroqlari · P — smartfon · G — garaj · B — bank · J — ishlar · M — hududlar · R — tiklash</div>
            </div>
          </div>
        )}

        {tab === 'audio' && (
          <div className="flex flex-col gap-5">
            <Toggle
              label="Barcha ovozlarni o‘chirish"
              checked={settings.audioMuted}
              onChange={(v) => update({audioMuted: v})}
            />
            <Slider
              label="Umumiy ovoz"
              value={Math.round(settings.audioMaster * 100)}
              min={0}
              max={100}
              unit="%"
              disabled={settings.audioMuted}
              onChange={(v) => update({audioMaster: v / 100})}
            />
            <Slider
              label="Dvigatel ovozi"
              value={Math.round(settings.audioEngine * 100)}
              min={0}
              max={100}
              unit="%"
              disabled={settings.audioMuted}
              onChange={(v) => update({audioEngine: v / 100})}
            />
            <Slider
              label="Effektlar (drift, signal, nitro, sirena)"
              value={Math.round(settings.audioSfx * 100)}
              min={0}
              max={100}
              unit="%"
              disabled={settings.audioMuted}
              onChange={(v) => update({audioSfx: v / 100})}
            />
          </div>
        )}

        {tab === 'language' && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {langs.map((item) => (
                <Button
                  key={item.code}
                  variant={settings.language === item.code ? 'primary' : 'secondary'}
                  size="md"
                  onClick={() => update({language: item.code})}>
                  {item.label}
                </Button>
              ))}
            </div>
            <p className="text-[12px] text-[#9AA8BD]">
              O‘zbekcha asosiy til sifatida o‘rnatilgan — barcha bo‘limlar va xabarlar o‘zbek tilida qulay ko‘rsatiladi.
            </p>
          </div>
        )}

        {tab === 'a11y' && (
          <div className="flex flex-col gap-5">
            <Slider
              label="Ekran elementlari o‘lchami (HUD)"
              value={Math.round(settings.hudScale * 100)}
              min={85}
              max={120}
              unit="%"
              onChange={(v) => update({hudScale: v / 100})}
            />
            <Slider
              label="Matn o‘lchami"
              value={Math.round(settings.textScale * 100)}
              min={90}
              max={120}
              unit="%"
              onChange={(v) => update({textScale: v / 100})}
            />
            <Toggle
              label="Animatsiyalarni kamaytirish"
              description="Menyu kamerasi aylanishi va interfeys siljishlarini kamaytiradi."
              checked={settings.reducedMotion}
              onChange={(v) => update({reducedMotion: v})}
            />
          </div>
        )}
      </div>
    </Modal>
  );
};
