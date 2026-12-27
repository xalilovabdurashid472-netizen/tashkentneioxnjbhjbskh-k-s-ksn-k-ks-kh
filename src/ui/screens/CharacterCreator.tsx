/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {useEffect, useRef, useState} from 'react';
import {Check, RotateCw} from 'lucide-react';
import * as THREE from 'three';
import {buildCharacterRig, type CharacterRig} from '../../game/characters/characterRig';
import {apiRequest} from '../../services/api';
import type {CharacterAppearance, UserProfile} from '../../shared/types/game';
import {useGameStore} from '../../store/useGameStore';
import {Button, Card, Tabs} from '../components';

type CharTab = 'identity' | 'outfit' | 'hair' | 'accessory';

const SKIN_TONES = ['#F0CDB0', '#DFB592', '#C6926D', '#A06D4A'];
const TOP_COLORS = ['#2456D6', '#1FC7B6', '#F4F1E8', '#E9B44C', '#1E293B', '#8F2D3B'];
const PANTS_COLORS = ['#1B2840', '#2E3440', '#4A4035', '#15181E'];
const HAIR_COLORS = ['#1E1B18', '#4A3728', '#7A593C', '#9AA0A8'];
const SHOE_COLORS = ['#F4F1E8', '#1E2430', '#C48A47', '#1FC7B6'];

export const CharacterCreator: React.FC = () => {
  const user = useGameStore((s) => s.user);
  const setUser = useGameStore((s) => s.setUser);
  const setScreen = useGameStore((s) => s.setScreen);
  const pushToast = useGameStore((s) => s.pushToast);

  const [tab, setTab] = useState<CharTab>('identity');
  const [displayName, setDisplayName] = useState(user?.displayName || 'Haydovchi');
  const [saving, setSaving] = useState(false);
  const [appearance, setAppearance] = useState<CharacterAppearance>(
    user?.appearance || {
      skinTone: '#DFB592',
      hairStyle: 'short',
      hairColor: '#1E1B18',
      outfit: 'casual',
      topColor: '#2456D6',
      pantsColor: '#1B2840',
      shoesColor: '#F4F1E8',
      accessory: 'none',
    },
  );

  // Live 3D WebGL Character Turntable
  const previewRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<CharacterRig | null>(null);
  const yawRef = useRef(0.32);
  const dragRef = useRef<{active: boolean; lastX: number}>({active: false, lastX: 0});

  useEffect(() => {
    const container = previewRef.current;
    if (!container) return;

    const w = container.clientWidth || 300;
    const h = container.clientHeight || 340;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({antialias: true, alpha: true});
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, w / h, 0.1, 25);
    camera.position.set(0, 1.18, 3.8);
    camera.lookAt(0, 0.94, 0);

    // Three-point studio lighting so character looks sculptural and real
    const hemi = new THREE.HemisphereLight(0xcbe0ff, 0x2a241f, 1.1);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff1dc, 2.2);
    key.position.set(2.5, 3.8, 3.2);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x1fc7b6, 1.35);
    rim.position.set(-2.6, 2.4, -2.5);
    scene.add(rim);

    // Glowing Silk Road podium turntable
    const podium = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.78, 0.1, 36),
      new THREE.MeshStandardMaterial({color: 0x162238, roughness: 0.35, metalness: 0.6}),
    );
    podium.position.y = -0.05;
    scene.add(podium);
    const podiumRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.69, 0.015, 8, 42),
      new THREE.MeshBasicMaterial({color: 0x1fc7b6}),
    );
    podiumRing.rotation.x = Math.PI / 2;
    podiumRing.position.y = 0.0;
    scene.add(podiumRing);

    const rig = buildCharacterRig(appearance);
    // Rotate character so front (-Z) faces the camera (+Z)
    rig.root.rotation.y = Math.PI + yawRef.current;
    scene.add(rig.root);
    rigRef.current = rig;

    let frameId = 0;
    let last = performance.now();
    let elapsed = 0;

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;
      if (!dragRef.current.active) {
        yawRef.current += dt * 0.22;
      }
      rig.root.rotation.y = Math.PI + yawRef.current;
      rig.setWalkCycle(0, dt, elapsed);
      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      const nw = container.clientWidth || 300;
      const nh = container.clientHeight || 340;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', onResize);
      rig.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      rigRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    rigRef.current?.updateAppearance(appearance);
  }, [appearance]);

  const handleSave = async () => {
    setSaving(true);
    try {
      if (user) {
        const res = await apiRequest<{user: UserProfile}>('/api/character', {
          method: 'PUT',
          body: JSON.stringify({displayName: displayName.trim(), appearance}),
        });
        setUser(res.user);
      }
      pushToast('Personaj saqlandi!', 'success');
      setScreen('menu');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Saqlanmadi', 'danger');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0B1220]/78">
      <Card surface="panel" padding="lg" className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Left: Categories */}
        <div className="md:col-span-4 flex flex-col gap-4">
          <div>
            <h2 className="uz-display text-[22px] font-bold text-[#F4F1E8]">
              Personaj yaratish
            </h2>
            <p className="mt-1 text-[13px] text-[#9AA8BD]">
              3D qahramoningizni sozlang — uni mashinadan tushib boshqarish mumkin (F tugmasi).
            </p>
          </div>
          <Tabs
            items={[
              {id: 'identity', label: 'Ism'},
              {id: 'outfit', label: 'Kiyim'},
              {id: 'hair', label: 'Soch'},
              {id: 'accessory', label: 'Aks.'},
            ]}
            value={tab}
            onChange={setTab}
          />

          {tab === 'identity' && (
            <div className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-[12px] font-semibold text-[#9AA8BD]">Ism</span>
                <input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="h-10 px-3 rounded-[10px] bg-[#0B1220] border border-[rgba(244,241,232,0.16)] text-[#F4F1E8] uz-focus-ring"
                />
              </label>
              <div>
                <div className="text-[12px] font-semibold text-[#9AA8BD] mb-2">Teri rangi</div>
                <div className="flex gap-2.5">
                  {SKIN_TONES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setAppearance({...appearance, skinTone: c})}
                      className={`w-9 h-9 rounded-full border-2 cursor-pointer ${appearance.skinTone === c ? 'border-[#1FC7B6]' : 'border-transparent'}`}
                      style={{backgroundColor: c}}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'outfit' && (
            <div className="flex flex-col gap-3.5">
              <div>
                <div className="text-[12px] font-semibold text-[#9AA8BD] mb-2">Uslub</div>
                <div className="grid grid-cols-2 gap-2">
                  {(['casual', 'business', 'sport', 'silk'] as const).map((o) => (
                    <Button
                      key={o}
                      size="sm"
                      variant={appearance.outfit === o ? 'primary' : 'secondary'}
                      onClick={() => setAppearance({...appearance, outfit: o})}>
                      {o === 'casual' ? 'Kundalik' : o === 'business' ? 'Klassik' : o === 'sport' ? 'Sport' : 'Milliy'}
                    </Button>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-[12px] font-semibold text-[#9AA8BD] mb-1.5">Ustki kiyim</div>
                <div className="flex flex-wrap gap-2">
                  {TOP_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setAppearance({...appearance, topColor: c})}
                      className={`w-7 h-7 rounded-full border-2 cursor-pointer ${appearance.topColor === c ? 'border-[#1FC7B6]' : 'border-white/20'}`}
                      style={{backgroundColor: c}}
                    />
                  ))}
                </div>
              </div>
              <div>
                <div className="text-[12px] font-semibold text-[#9AA8BD] mb-1.5">Shim</div>
                <div className="flex flex-wrap gap-2">
                  {PANTS_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setAppearance({...appearance, pantsColor: c})}
                      className={`w-7 h-7 rounded-full border-2 cursor-pointer ${appearance.pantsColor === c ? 'border-[#1FC7B6]' : 'border-white/20'}`}
                      style={{backgroundColor: c}}
                    />
                  ))}
                </div>
              </div>
              <div>
                <div className="text-[12px] font-semibold text-[#9AA8BD] mb-1.5">Oyoq kiyim</div>
                <div className="flex flex-wrap gap-2">
                  {SHOE_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setAppearance({...appearance, shoesColor: c})}
                      className={`w-7 h-7 rounded-full border-2 cursor-pointer ${appearance.shoesColor === c ? 'border-[#1FC7B6]' : 'border-white/20'}`}
                      style={{backgroundColor: c}}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'hair' && (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-2">
                {(['short', 'fade', 'classic', 'cap'] as const).map((h) => (
                  <Button
                    key={h}
                    size="sm"
                    variant={appearance.hairStyle === h ? 'primary' : 'secondary'}
                    onClick={() => setAppearance({...appearance, hairStyle: h})}>
                    {h === 'short' ? 'Kalta' : h === 'fade' ? 'Zamonaviy' : h === 'classic' ? 'Klassik' : 'Kepka'}
                  </Button>
                ))}
              </div>
              <div className="flex gap-2">
                {HAIR_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setAppearance({...appearance, hairColor: c})}
                    className={`w-8 h-8 rounded-full border-2 cursor-pointer ${appearance.hairColor === c ? 'border-[#1FC7B6]' : 'border-white/20'}`}
                    style={{backgroundColor: c}}
                  />
                ))}
              </div>
            </div>
          )}

          {tab === 'accessory' && (
            <div className="grid grid-cols-2 gap-2">
              {(['none', 'glasses', 'watch', 'scarf'] as const).map((a) => (
                <Button
                  key={a}
                  size="sm"
                  variant={appearance.accessory === a ? 'primary' : 'secondary'}
                  onClick={() => setAppearance({...appearance, accessory: a})}>
                  {a === 'none' ? 'Yo‘q' : a === 'glasses' ? 'Ko‘zoynak' : a === 'watch' ? 'Soat' : 'Sharf'}
                </Button>
              ))}
            </div>
          )}
        </div>

        {/* Center: Real Interactive 3D Character Turntable */}
        <div className="md:col-span-5 flex flex-col items-center justify-center rounded-[16px] bg-gradient-to-b from-[#132036] to-[#090F1B] border border-[rgba(244,241,232,0.12)] p-3 relative overflow-hidden">
          <button
            type="button"
            onClick={() => {
              yawRef.current += Math.PI / 2;
            }}
            className="absolute top-3 right-3 z-10 p-2 rounded-[10px] bg-[#141E30]/90 border border-[rgba(244,241,232,0.14)] text-[#9AA8BD] hover:text-[#F4F1E8] cursor-pointer"
            title="Aylantirish">
            <RotateCw className="w-4 h-4" />
          </button>

          <div
            ref={previewRef}
            onPointerDown={(e) => {
              dragRef.current = {active: true, lastX: e.clientX};
            }}
            onPointerMove={(e) => {
              if (!dragRef.current.active) return;
              const dx = e.clientX - dragRef.current.lastX;
              dragRef.current.lastX = e.clientX;
              yawRef.current += dx * 0.012;
            }}
            onPointerUp={() => {
              dragRef.current.active = false;
            }}
            onPointerLeave={() => {
              dragRef.current.active = false;
            }}
            className="w-full h-[310px] cursor-grab active:cursor-grabbing select-none"
          />

          <div className="pb-1 text-center">
            <div className="uz-display text-[15px] font-semibold text-[#F4F1E8]">
              {displayName || 'Haydovchi'}
            </div>
            <div className="text-[11px] text-[#9AA8BD]">
              Sichqoncha bilan sudrab 360° aylantiring
            </div>
          </div>
        </div>

        {/* Right: Summary & Confirm */}
        <div className="md:col-span-3 flex flex-col justify-between gap-4">
          <div className="text-[13px] text-[#9AA8BD] leading-relaxed">
            Personaj ko‘rinishi serverga saqlanadi. O‘yinda <strong className="text-[#F4F1E8]">F</strong> tugmasini bosib mashinadan tushing va shaharda piyoda yuring!
          </div>
          <div className="flex flex-col gap-2">
            <Button variant="primary" size="lg" loading={saving} leftIcon={<Check className="w-4 h-4" />} onClick={handleSave}>
              Saqlash va kirish
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setScreen('menu')}>
              Keyinroq
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};
