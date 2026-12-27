/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {useState} from 'react';
import {Send, Users} from 'lucide-react';
import {mpClient} from '../../services/multiplayer';
import {useGameStore} from '../../store/useGameStore';
import {Button, Modal} from '../components';

export const ChatPanel: React.FC = () => {
  const activeOverlay = useGameStore((s) => s.activeOverlay);
  const setActiveOverlay = useGameStore((s) => s.setActiveOverlay);
  const chatMessages = useGameStore((s) => s.chatMessages);
  const remotePlayers = useGameStore((s) => s.remotePlayers);
  const mpConnected = useGameStore((s) => s.mpConnected);

  const [text, setText] = useState('');

  if (activeOverlay !== 'chat') return null;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    mpClient.sendChat(text);
    setText('');
  };

  return (
    <Modal
      open
      title="Multiplayer Chat"
      subtitle={
        mpConnected
          ? `Onlayn bog‘langan · ${remotePlayers.length + 1} o‘yinchi`
          : 'Serverga qayta ulanilmoqda…'
      }
      onClose={() => setActiveOverlay(null)}
      maxWidth="max-w-2xl">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-8 flex flex-col gap-3">
          <div className="h-[280px] overflow-y-auto p-3 rounded-[14px] bg-[#0B1220] border border-[rgba(244,241,232,0.1)] flex flex-col gap-2.5">
            {chatMessages.map((m) => (
              <div key={m.id} className="text-[13px] leading-snug">
                <span className="font-semibold text-[#1FC7B6]">{m.senderName}: </span>
                <span className="text-[#F4F1E8]">{m.text}</span>
              </div>
            ))}
          </div>
          <form onSubmit={handleSend} className="flex gap-2">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={220}
              placeholder="Xabar yozing…"
              className="flex-1 h-10 px-3 rounded-[10px] bg-[#0B1220] border border-[rgba(244,241,232,0.16)] text-[14px] text-[#F4F1E8]"
            />
            <Button type="submit" variant="primary" size="sm" leftIcon={<Send className="w-3.5 h-3.5" />}>
              Yuborish
            </Button>
          </form>
        </div>

        <div className="md:col-span-4 p-3 rounded-[14px] bg-[#0B1220] border border-[rgba(244,241,232,0.1)] flex flex-col gap-2">
          <div className="text-[12px] font-semibold text-[#E9B44C] flex items-center gap-1.5 mb-1">
            <Users className="w-3.5 h-3.5" />
            <span>Onlayn o‘yinchilar</span>
          </div>
          <div className="text-[13px] text-[#4CD98A] font-medium">Siz (faol)</div>
          {remotePlayers.length === 0 ? (
            <div className="text-[12px] text-[#9AA8BD]">
              Yana bir brauzer oynasini oching — bir-biringizni 3D dunyoda ko‘rasiz.
            </div>
          ) : (
            remotePlayers.map((p) => (
              <div key={p.id} className="text-[13px] text-[#F4F1E8] flex items-center justify-between">
                <span className="truncate">{p.displayName}</span>
                <span className="text-[11px] text-[#9AA8BD] uz-tabular">{Math.round(p.speedKmh)} km/s</span>
              </div>
            ))
          )}
        </div>
      </div>
    </Modal>
  );
};
