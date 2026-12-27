/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {useEffect, useRef} from 'react';
import {RotateCw} from 'lucide-react';
import {OzbekistonDriveEngine} from './game/engine';
import {apiRequest} from './services/api';
import {mpClient} from './services/multiplayer';
import {UI_COPY} from './shared/constants/design';
import type {UserProfile} from './shared/types/game';
import {useGameStore} from './store/useGameStore';
import {ToastStack} from './ui/components';
import {GameHUD} from './ui/hud/GameHUD';
import {AdminPanelModal} from './ui/screens/AdminPanelModal';
import {AuthScreen} from './ui/screens/AuthScreen';
import {BankModal} from './ui/screens/BankModal';
import {BusinessesModal} from './ui/screens/BusinessesModal';
import {CharacterCreator} from './ui/screens/CharacterCreator';
import {ChatPanel} from './ui/screens/ChatPanel';
import {GarageModal} from './ui/screens/GarageModal';
import {JobsModal} from './ui/screens/JobsModal';
import {LoadingScreen} from './ui/screens/LoadingScreen';
import {MainMenu} from './ui/screens/MainMenu';
import {MarketModal} from './ui/screens/MarketModal';
import {PropertiesModal} from './ui/screens/PropertiesModal';
import {RacesModal} from './ui/screens/RacesModal';
import {RegionsModal} from './ui/screens/RegionsModal';
import {SettingsModal} from './ui/screens/SettingsModal';
import {VirtualPhone} from './ui/screens/VirtualPhone';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<OzbekistonDriveEngine | null>(null);

  const screen = useGameStore((s) => s.screen);
  const setScreen = useGameStore((s) => s.setScreen);
  const setHasStartedDrive = useGameStore((s) => s.setHasStartedDrive);
  const settings = useGameStore((s) => s.settings);
  const toasts = useGameStore((s) => s.toasts);
  const dismissToast = useGameStore((s) => s.dismissToast);
  const cycleCameraMode = useGameStore((s) => s.cycleCameraMode);

  const copy = UI_COPY[settings.language];

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    const engine = new OzbekistonDriveEngine(container);
    engineRef.current = engine;

    // Auto-restore active session via HttpOnly cookie
    apiRequest<{user: UserProfile}>('/api/me')
      .then((res) => {
        if (res.user) {
          const st = useGameStore.getState();
          st.setUser(res.user);
          mpClient.connect();
          if (st.screen === 'auth') st.setScreen('menu');
        }
      })
      .catch(() => {
        // Guest session remains active
      });

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--uz-text-scale', String(settings.textScale));
    root.style.setProperty('--uz-hud-scale', String(settings.hudScale));
    root.classList.toggle('uz-reduced-motion', settings.reducedMotion);
  }, [settings.textScale, settings.hudScale, settings.reducedMotion]);

  const handleStartDrive = () => {
    engineRef.current?.unlockAudio();
    setHasStartedDrive(true);
    setScreen('playing');
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0B1220]">
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {screen === 'loading' && <LoadingScreen />}
      {screen === 'auth' && <AuthScreen />}
      {screen === 'character' && <CharacterCreator />}
      {screen === 'menu' && <MainMenu onStartDrive={handleStartDrive} />}

      {screen === 'playing' && (
        <GameHUD
          onCycleCamera={() => cycleCameraMode()}
          onToggleEngine={() => engineRef.current?.toggleEngine()}
          onToggleLights={() => engineRef.current?.toggleHeadlights()}
          onHonk={() => engineRef.current?.honk()}
          onResetCar={() => engineRef.current?.resetCar()}
          onShiftUp={() => engineRef.current?.shiftUp()}
          onShiftDown={() => engineRef.current?.shiftDown()}
          onStopForPolice={() => engineRef.current?.payPoliceFineVoluntary()}
          onToggleOnFoot={() => engineRef.current?.toggleOnFoot()}
          onMobileInput={(partial) => engineRef.current?.setMobileInput(partial)}
        />
      )}

      <div
        className={`uz-portrait-overlay ${
          screen === 'playing' ? 'is-playing' : ''
        } fixed inset-0 z-40 flex-col items-center justify-center bg-[#0B1220]/96 px-8 text-center`}>
        <RotateCw className="w-12 h-12 text-[#1FC7B6] mb-4" aria-hidden="true" />
        <h2 className="uz-display text-[20px] font-bold text-[#F4F1E8]">
          {copy.rotateTitle}
        </h2>
        <p className="mt-2 text-[14px] text-[#9AA8BD] max-w-xs leading-relaxed">
          {copy.rotateDesc}
        </p>
      </div>

      {/* Interactive Phases 3–8 Modals & Smartphone */}
      <VirtualPhone />
      <GarageModal />
      <MarketModal />
      <BankModal />
      <JobsModal />
      <PropertiesModal />
      <BusinessesModal />
      <RacesModal />
      <RegionsModal />
      <ChatPanel />
      <AdminPanelModal />
      <SettingsModal />

      <ToastStack items={toasts} onDismiss={dismissToast} />
    </div>
  );
}
