/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {useState} from 'react';
import {
  Briefcase,
  Building2,
  Car,
  ChevronRight,
  Compass,
  Flag,
  Landmark,
  LogOut,
  MapPin,
  MessageSquare,
  Settings,
  ShieldCheck,
  ShoppingBag,
  User,
  Volume2,
  VolumeX,
  Wallet,
  Wrench,
} from 'lucide-react';
import {apiRequest, setAuthToken} from '../../services/api';
import {mpClient} from '../../services/multiplayer';
import {REGIONS_CATALOG} from '../../shared/constants/catalog';
import {UI_COPY} from '../../shared/constants/design';
import {useGameStore} from '../../store/useGameStore';
import {BrandEmblem, Button, GirihDivider} from '../components';

interface MainMenuProps {
  onStartDrive: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({onStartDrive}) => {
  const language = useGameStore((s) => s.settings.language);
  const audioMuted = useGameStore((s) => s.settings.audioMuted);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const balanceUzs = useGameStore((s) => s.balanceUzs);
  const hasStartedDrive = useGameStore((s) => s.hasStartedDrive);
  const user = useGameStore((s) => s.user);
  const activeRegionId = useGameStore((s) => s.activeRegionId);
  const remotePlayers = useGameStore((s) => s.remotePlayers);
  const setScreen = useGameStore((s) => s.setScreen);
  const setUser = useGameStore((s) => s.setUser);
  const pushToast = useGameStore((s) => s.pushToast);
  const setActiveOverlay = useGameStore((s) => s.setActiveOverlay);
  const getActiveVehicleSpec = useGameStore((s) => s.getActiveVehicleSpec);

  const handleLogout = async () => {
    try {
      await apiRequest('/api/auth/logout', {method: 'POST'});
    } catch {
      // clear client state regardless
    }
    setAuthToken(null);
    setUser(null);
    mpClient.disconnect();
    pushToast('Hisobdan chiqdingiz.', 'info', 2200);
    setScreen('auth');
  };

  const copy = UI_COPY[language];
  const activeRegion = REGIONS_CATALOG.find((r) => r.id === activeRegionId)?.name || 'Toshkent shahri';
  const activeCar = getActiveVehicleSpec();

  const formatUzs = (val: number) =>
    `${new Intl.NumberFormat('uz-UZ').format(val).replace(/,/g, ' ')} ${copy.uzs}`;

  const menuItemClass =
    'w-full flex items-center justify-between gap-3 h-9 px-3 rounded-[10px] text-[13px] font-medium text-[#F4F1E8] hover:bg-[rgba(244,241,232,0.08)] uz-transition-btn uz-focus-ring cursor-pointer text-left';

  const reducedMotion = useGameStore((s) => s.settings.reducedMotion);
  const [parallax, setParallax] = useState({x: 0, y: 0});

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion) return;
    const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 10;
    const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 8;
    setParallax({x: nx, y: ny});
  };

  return (
    <div
      className="fixed inset-0 z-30 pointer-events-none flex flex-col justify-between"
      onMouseMove={handleMouseMove}>
      <div
        className="fixed inset-y-0 left-0 w-full max-w-[460px] pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(11,18,32,0.92) 0%, rgba(11,18,32,0.72) 68%, rgba(11,18,32,0) 100%)',
        }}
      />

      {/* Top bar */}
      <div className="relative z-10 flex items-center justify-between uz-safe-area">
        <div className="flex items-center gap-3 pointer-events-auto">
          <BrandEmblem size={38} />
          <div>
            <div className="uz-display text-[20px] sm:text-[24px] font-bold text-[#F4F1E8] leading-none">
              O‘zbekiston Drive
            </div>
            <div className="mt-1 text-[12px] text-[#9AA8BD]">
              {activeRegion} · {activeCar.name}
            </div>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setActiveOverlay('bank')}
            className="px-4 py-2 rounded-[12px] uz-surface-hud flex items-center gap-2 cursor-pointer hover:border-[#E9B44C]/50">
            <Wallet className="w-4 h-4 text-[#E9B44C] shrink-0" aria-hidden="true" />
            <span className="uz-tabular text-[14px] font-semibold text-[#E9B44C]">
              {formatUzs(balanceUzs)}
            </span>
          </button>
        </div>
      </div>

      {/* Left-aligned main menu (all buttons wired to real systems!) */}
      <div className="relative z-10 flex-1 flex items-center uz-safe-area overflow-y-auto">
        <div
          className="pointer-events-auto w-full max-w-[330px] flex flex-col gap-4 transition-transform duration-150 ease-out"
          style={
            reducedMotion
              ? undefined
              : {transform: `translate3d(${parallax.x}px, ${parallax.y}px, 0)`}
          }>
          <Button
            variant="primary"
            size="lg"
            className="w-full justify-between"
            rightIcon={<ChevronRight className="w-5 h-5" />}
            onClick={onStartDrive}>
            {hasStartedDrive ? copy.continueDrive : copy.startFreeDrive}
          </Button>

          <GirihDivider />

          {/* Group 1: O‘ynash */}
          <div>
            <div className="px-3 mb-1 text-[11px] font-semibold text-[#1FC7B6]">
              {copy.groupPlay}
            </div>
            <div className="flex flex-col gap-0.5">
              <button type="button" className={menuItemClass} onClick={onStartDrive}>
                <span className="flex items-center gap-2.5">
                  <Compass className="w-4 h-4 text-[#1FC7B6]" />
                  <span>{copy.freeDrive}</span>
                </span>
              </button>
              <button type="button" className={menuItemClass} onClick={() => setActiveOverlay('jobs')}>
                <span className="flex items-center gap-2.5">
                  <Car className="w-4 h-4 text-[#E9B44C]" />
                  <span>{copy.taxiJobs} / Kasblar</span>
                </span>
              </button>
              <button type="button" className={menuItemClass} onClick={() => setActiveOverlay('races')}>
                <span className="flex items-center gap-2.5">
                  <Flag className="w-4 h-4 text-[#FF6B6B]" />
                  <span>{copy.races}</span>
                </span>
              </button>
              <button type="button" className={menuItemClass} onClick={() => setActiveOverlay('regions')}>
                <span className="flex items-center gap-2.5">
                  <MapPin className="w-4 h-4 text-[#1FC7B6]" />
                  <span>Hududlar (14)</span>
                </span>
              </button>
              <button type="button" className={menuItemClass} onClick={() => setActiveOverlay('chat')}>
                <span className="flex items-center gap-2.5">
                  <MessageSquare className="w-4 h-4 text-[#4CD98A]" />
                  <span>Chat ({remotePlayers.length + 1} onlayn)</span>
                </span>
              </button>
            </div>
          </div>

          {/* Group 2: Mulk */}
          <div>
            <div className="px-3 mb-1 text-[11px] font-semibold text-[#E9B44C]">
              {copy.groupProperty}
            </div>
            <div className="flex flex-col gap-0.5">
              <button type="button" className={menuItemClass} onClick={() => setActiveOverlay('garage')}>
                <span className="flex items-center gap-2.5">
                  <Wrench className="w-4 h-4 text-[#9AA8BD]" />
                  <span>{copy.garage}</span>
                </span>
              </button>
              <button type="button" className={menuItemClass} onClick={() => setActiveOverlay('market')}>
                <span className="flex items-center gap-2.5">
                  <ShoppingBag className="w-4 h-4 text-[#9AA8BD]" />
                  <span>{copy.carMarket}</span>
                </span>
              </button>
              <button type="button" className={menuItemClass} onClick={() => setActiveOverlay('properties')}>
                <span className="flex items-center gap-2.5">
                  <Building2 className="w-4 h-4 text-[#9AA8BD]" />
                  <span>{copy.realEstate}</span>
                </span>
              </button>
              <button type="button" className={menuItemClass} onClick={() => setActiveOverlay('businesses')}>
                <span className="flex items-center gap-2.5">
                  <Briefcase className="w-4 h-4 text-[#9AA8BD]" />
                  <span>{copy.business}</span>
                </span>
              </button>
            </div>
          </div>

          {/* Group 3: Profil */}
          <div>
            <div className="px-3 mb-1 text-[11px] font-semibold text-[#9AA8BD]">
              {copy.groupProfile}
            </div>
            <div className="flex flex-col gap-0.5">
              <button
                type="button"
                className={menuItemClass}
                onClick={() => setScreen(user ? 'character' : 'auth')}>
                <span className="flex items-center gap-2.5">
                  <User className="w-4 h-4 text-[#F4F1E8]" />
                  <span>{user ? `${user.displayName} (Personaj)` : 'Kirish / Ro‘yxatdan o‘tish'}</span>
                </span>
              </button>
              <button type="button" className={menuItemClass} onClick={() => setActiveOverlay('bank')}>
                <span className="flex items-center gap-2.5">
                  <Landmark className="w-4 h-4 text-[#E9B44C]" />
                  <span>{copy.bank}</span>
                </span>
              </button>
              <button type="button" className={menuItemClass} onClick={() => setActiveOverlay('admin')}>
                <span className="flex items-center gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#E9B44C]" />
                  <span>Admin panel</span>
                </span>
              </button>
              <button
                type="button"
                className={menuItemClass}
                onClick={() => updateSettings({audioMuted: !audioMuted})}>
                <span className="flex items-center gap-2.5">
                  {audioMuted ? (
                    <VolumeX className="w-4 h-4 text-[#9AA8BD]" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-[#1FC7B6]" />
                  )}
                  <span>{audioMuted ? copy.soundOff : copy.soundOn}</span>
                </span>
              </button>
              <button type="button" className={menuItemClass} onClick={() => setActiveOverlay('settings')}>
                <span className="flex items-center gap-2.5">
                  <Settings className="w-4 h-4 text-[#F4F1E8]" />
                  <span>{copy.settings}</span>
                </span>
              </button>
              {user && (
                <button type="button" className={menuItemClass} onClick={handleLogout}>
                  <span className="flex items-center gap-2.5">
                    <LogOut className="w-4 h-4 text-[#FF6B6B]" />
                    <span className="text-[#FF8A8A]">Chiqish</span>
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom quiet controls hint */}
      <div className="relative z-10 uz-safe-area flex items-center justify-between text-[12px] text-[#9AA8BD]">
        <span className="hidden md:inline">
          {copy.controlsHint} · P — smartfon
        </span>
        <span>O‘zbekiston Drive · Onlayn</span>
      </div>
    </div>
  );
};
