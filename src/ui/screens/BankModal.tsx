/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {useState} from 'react';
import {ArrowDownLeft, ArrowUpRight, CreditCard, Send} from 'lucide-react';
import {apiRequest} from '../../services/api';
import type {UserProfile} from '../../shared/types/game';
import {useGameStore} from '../../store/useGameStore';
import {Button, Modal} from '../components';

export const BankModal: React.FC = () => {
  const activeOverlay = useGameStore((s) => s.activeOverlay);
  const setActiveOverlay = useGameStore((s) => s.setActiveOverlay);
  const user = useGameStore((s) => s.user);
  const setUser = useGameStore((s) => s.setUser);
  const pushToast = useGameStore((s) => s.pushToast);

  const [toUsername, setToUsername] = useState('');
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);

  if (activeOverlay !== 'bank') return null;

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      pushToast('O‘tkazma uchun hisobga kiring.', 'warning');
      return;
    }
    setBusy(true);
    try {
      const res = await apiRequest<{user: UserProfile}>('/api/bank/transfer', {
        method: 'POST',
        body: JSON.stringify({toUsername: toUsername.trim(), amount: Number(amount)}),
      });
      setUser(res.user);
      setToUsername('');
      setAmount('');
      pushToast('O‘tkazma bajarildi!', 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Xatolik', 'danger');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      title="Ipak Yo‘li Virtual Bank"
      subtitle="Faqat o‘yin ichidagi virtual so‘m. Haqiqiy pul kiritish yoki yechish mavjud emas."
      onClose={() => setActiveOverlay(null)}
      maxWidth="max-w-2xl">
      <div className="flex flex-col gap-5">
        {/* Virtual Card */}
        <div
          className="p-5 rounded-[18px] border border-[#E9B44C]/35 flex flex-col justify-between min-h-[148px]"
          style={{background: 'linear-gradient(135deg, #162947 0%, #0E1A30 100%)'}}>
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold text-[#1FC7B6]">
              Virtual Karta · UZS
            </span>
            <CreditCard className="w-5 h-5 text-[#E9B44C]" aria-hidden="true" />
          </div>
          <div>
            <div className="uz-display uz-tabular text-[30px] font-bold text-[#E9B44C]">
              {(user?.balanceUzs ?? 1_000_000).toLocaleString('uz-UZ')} so‘m
            </div>
            <div className="mt-1 text-[12px] text-[#9AA8BD] uz-tabular">
              8600 ···· ···· {user?.id.slice(0, 4).toUpperCase() || '0001'} · {user?.displayName || 'Mehmon'}
            </div>
          </div>
        </div>

        {/* Transfer Form */}
        <form onSubmit={handleTransfer} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <input
            value={toUsername}
            onChange={(e) => setToUsername(e.target.value)}
            placeholder="Qabul qiluvchi login"
            className="h-10 px-3 rounded-[10px] bg-[#0B1220] border border-[rgba(244,241,232,0.16)] text-[14px] text-[#F4F1E8]"
          />
          <input
            type="number"
            min={1000}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Summa (so‘m)"
            className="h-10 px-3 rounded-[10px] bg-[#0B1220] border border-[rgba(244,241,232,0.16)] text-[14px] text-[#F4F1E8] uz-tabular"
          />
          <Button type="submit" variant="primary" size="sm" loading={busy} leftIcon={<Send className="w-3.5 h-3.5" />}>
            O‘tkazish
          </Button>
        </form>

        {/* Transaction History */}
        <div>
          <div className="text-[13px] font-semibold text-[#F4F1E8] mb-2">
            Tranzaksiyalar tarixi
          </div>
          <div className="flex flex-col gap-2 max-h-[240px] overflow-y-auto">
            {(user?.transactions || []).length === 0 ? (
              <div className="text-[13px] text-[#9AA8BD] py-6 text-center">
                Hozircha tranzaksiyalar yo‘q.
              </div>
            ) : (
              user!.transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-[12px] bg-[#0B1220] border border-[rgba(244,241,232,0.08)]">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {tx.amount >= 0 ? (
                      <ArrowDownLeft className="w-4 h-4 text-[#4CD98A] shrink-0" />
                    ) : (
                      <ArrowUpRight className="w-4 h-4 text-[#FF6B6B] shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium text-[#F4F1E8] truncate">
                        {tx.label}
                      </div>
                      <div className="text-[11px] text-[#9AA8BD]">
                        {new Date(tx.createdAt).toLocaleString('uz-UZ')}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`uz-tabular text-[13px] font-semibold shrink-0 ${
                      tx.amount >= 0 ? 'text-[#4CD98A]' : 'text-[#FF6B6B]'
                    }`}>
                    {tx.amount >= 0 ? '+' : ''}
                    {tx.amount.toLocaleString('uz-UZ')} so‘m
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};
