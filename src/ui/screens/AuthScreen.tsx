/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {useState} from 'react';
import {ArrowRight, Lock, User} from 'lucide-react';
import {apiRequest, setAuthToken} from '../../services/api';
import {mpClient} from '../../services/multiplayer';
import type {UserProfile} from '../../shared/types/game';
import {useGameStore} from '../../store/useGameStore';
import {BrandEmblem, Button, Card, GirihDivider, Tabs} from '../components';

export const AuthScreen: React.FC = () => {
  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const setUser = useGameStore((s) => s.setUser);
  const setScreen = useGameStore((s) => s.setScreen);
  const pushToast = useGameStore((s) => s.pushToast);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (username.trim().length < 3) {
      setError('Login kamida 3 ta harf yoki raqamdan iborat bo‘lsin.');
      return;
    }
    if (password.length < 4) {
      setError('Parol kamida 4 ta belgidan iborat bo‘lsin.');
      return;
    }
    setLoading(true);
    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const payload =
        mode === 'register'
          ? {username: username.trim(), password, displayName: displayName.trim() || username.trim()}
          : {username: username.trim(), password};
      const res = await apiRequest<{token: string; user: UserProfile}>(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setAuthToken(res.token);
      setUser(res.user);
      mpClient.connect();
      pushToast(`Xush kelibsiz, ${res.user.displayName}!`, 'success');
      setScreen(mode === 'register' ? 'character' : 'menu');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik yuz berdi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0B1220]/58">
      <Card surface="panel" padding="lg" className="w-full max-w-[440px] uz-animate-in">
        <div className="flex items-center gap-3 mb-4">
          <BrandEmblem size={40} />
          <div>
            <h1 className="uz-display text-[22px] font-bold text-[#F4F1E8] leading-tight">
              O‘zbekiston Drive
            </h1>
            <p className="text-[12px] text-[#9AA8BD]">
              3D ochiq dunyo va virtual hayot simulyatori
            </p>
          </div>
        </div>

        <GirihDivider className="mb-5" />

        <Tabs
          items={[
            {id: 'register', label: 'Ro‘yxatdan o‘tish'},
            {id: 'login', label: 'Kirish'},
          ]}
          value={mode}
          onChange={(v) => {
            setMode(v);
            setError('');
          }}
          className="w-full grid grid-cols-2 mb-5"
        />

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          <label className="flex flex-col gap-1.5">
            <span className="text-[12px] font-semibold text-[#9AA8BD]">Login</span>
            <div className="relative">
              <User className="w-4 h-4 text-[#9AA8BD] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="masalan: azizbek_01"
                className="w-full h-11 pl-10 pr-3 rounded-[10px] bg-[#0B1220] border border-[rgba(244,241,232,0.16)] text-[14px] text-[#F4F1E8] uz-focus-ring"
              />
            </div>
          </label>

          {mode === 'register' && (
            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-semibold text-[#9AA8BD]">Qahramon ismi</span>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Azizbek"
                className="w-full h-11 px-3 rounded-[10px] bg-[#0B1220] border border-[rgba(244,241,232,0.16)] text-[14px] text-[#F4F1E8] uz-focus-ring"
              />
            </label>
          )}

          <label className="flex flex-col gap-1.5">
            <span className="text-[12px] font-semibold text-[#9AA8BD]">Parol</span>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#9AA8BD] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="password"
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Kamida 4 ta belgi"
                className="w-full h-11 pl-10 pr-3 rounded-[10px] bg-[#0B1220] border border-[rgba(244,241,232,0.16)] text-[14px] text-[#F4F1E8] uz-focus-ring"
              />
            </div>
          </label>

          {error && (
            <div className="text-[13px] font-medium text-[#FF6B6B]" role="alert">
              {error}
            </div>
          )}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={loading}
            className="mt-2 w-full"
            rightIcon={<ArrowRight className="w-4 h-4" />}>
            {mode === 'register' ? 'Boshlash (1 000 000 so‘m)' : 'Hisobga kirish'}
          </Button>
        </form>

        <div className="mt-4 pt-4 border-t border-[rgba(244,241,232,0.1)] flex items-center justify-between text-[12px] text-[#9AA8BD]">
          <span>Virtual iqtisodiyot · Real pul yo‘q</span>
          <button
            type="button"
            onClick={() => setScreen('menu')}
            className="text-[#1FC7B6] font-semibold hover:underline cursor-pointer">
            Mehmon sayri
          </button>
        </div>
      </Card>
    </div>
  );
};
