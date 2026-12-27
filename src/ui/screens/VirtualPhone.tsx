/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  Briefcase,
  Building2,
  Car,
  Flag,
  Landmark,
  Map,
  MapPin,
  MessageSquare,
  Settings,
  ShieldCheck,
  ShoppingBag,
  User,
  Wrench,
  X,
} from 'lucide-react';
import type {AppOverlay} from '../../shared/types/game';
import {useGameStore} from '../../store/useGameStore';

export const VirtualPhone: React.FC = () => {
  const activeOverlay = useGameStore((s) => s.activeOverlay);
  const setActiveOverlay = useGameStore((s) => s.setActiveOverlay);
  const user = useGameStore((s) => s.user);
  const remotePlayers = useGameStore((s) => s.remotePlayers);

  if (activeOverlay !== 'phone') return null;

  const apps: Array<{
    id: AppOverlay;
    label: string;
    color: string;
    icon: React.ReactNode;
  }> = [
    {id: 'regions', label: 'Hududlar', color: '#1FC7B6', icon: <MapPin className="w-5 h-5" />},
    {id: 'map', label: 'Xarita', color: '#2456D6', icon: <Map className="w-5 h-5" />},
    {id: 'jobs', label: 'Taksi/Ish', color: '#E9B44C', icon: <Car className="w-5 h-5" />},
    {id: 'bank', label: 'Bank', color: '#4CD98A', icon: <Landmark className="w-5 h-5" />},
    {id: 'chat', label: `Chat (${remotePlayers.length + 1})`, color: '#1FC7B6', icon: <MessageSquare className="w-5 h-5" />},
    {id: 'garage', label: 'Garaj', color: '#9AA8BD', icon: <Wrench className="w-5 h-5" />},
    {id: 'market', label: 'Avtobozor', color: '#2456D6', icon: <ShoppingBag className="w-5 h-5" />},
    {id: 'properties', label: 'Uylar', color: '#E9B44C', icon: <Building2 className="w-5 h-5" />},
    {id: 'businesses', label: 'Biznes', color: '#4CD98A', icon: <Briefcase className="w-5 h-5" />},
    {id: 'races', label: 'Poygalar', color: '#FF6B6B', icon: <Flag className="w-5 h-5" />},
    {id: 'settings', label: 'Sozlama', color: '#9AA8BD', icon: <Settings className="w-5 h-5" />},
    {id: 'admin', label: 'Admin', color: '#E9B44C', icon: <ShieldCheck className="w-5 h-5" />},
  ];

  return (
    <div
      className="fixed inset-y-0 right-0 z-50 flex items-center justify-end p-4 pointer-events-none"
      aria-label="Virtual smartfon">
      <div className="pointer-events-auto w-[290px] rounded-[28px] bg-[#141E30] border-[2px] border-[rgba(244,241,232,0.22)] shadow-2xl overflow-hidden uz-animate-in">
        {/* Phone Top Status Bar */}
        <div className="px-5 pt-4 pb-3 flex items-center justify-between bg-[#0B1220] border-b border-[rgba(244,241,232,0.1)]">
          <div className="flex items-center gap-2 text-[12px] font-semibold text-[#F4F1E8]">
            <User className="w-3.5 h-3.5 text-[#1FC7B6]" />
            <span className="truncate max-w-[140px]">{user?.displayName || 'Mehmon'}</span>
          </div>
          <button
            type="button"
            onClick={() => setActiveOverlay(null)}
            aria-label="Telefonni yopish"
            className="text-[#9AA8BD] hover:text-[#F4F1E8] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Balance Pill inside Phone */}
        <div className="px-4 py-3 bg-[#0B1220]/70 border-b border-[rgba(244,241,232,0.08)] flex items-center justify-between text-[12px]">
          <span className="text-[#9AA8BD]">Virtual so‘m</span>
          <span className="uz-tabular font-bold text-[#E9B44C]">
            {(user?.balanceUzs ?? 1_000_000).toLocaleString('uz-UZ')}
          </span>
        </div>

        {/* 12-App Grid */}
        <div className="p-4 grid grid-cols-3 gap-3">
          {apps.map((app) => (
            <button
              key={app.label}
              type="button"
              onClick={() => setActiveOverlay(app.id)}
              className="flex flex-col items-center gap-1.5 py-2.5 rounded-[14px] hover:bg-[rgba(244,241,232,0.08)] uz-transition-btn cursor-pointer">
              <div
                className="w-11 h-11 rounded-[14px] flex items-center justify-center bg-[#0B1220] border border-[rgba(244,241,232,0.14)]"
                style={{color: app.color}}>
                {app.icon}
              </div>
              <span className="text-[11px] font-medium text-[#F4F1E8] leading-none">
                {app.label}
              </span>
            </button>
          ))}
        </div>

        {/* Home indicator */}
        <div className="py-3 flex justify-center bg-[#0B1220]">
          <button
            type="button"
            onClick={() => setActiveOverlay(null)}
            aria-label="Yopish"
            className="w-24 h-1 rounded-full bg-[rgba(244,241,232,0.28)] cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
};
