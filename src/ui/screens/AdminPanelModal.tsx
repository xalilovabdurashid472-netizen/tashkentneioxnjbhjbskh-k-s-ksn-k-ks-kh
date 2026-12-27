/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {useEffect, useState} from 'react';
import {ShieldCheck} from 'lucide-react';
import {apiRequest} from '../../services/api';
import type {UserProfile} from '../../shared/types/game';
import {useGameStore} from '../../store/useGameStore';
import {Button, Modal} from '../components';

interface AdminOverview {
  stats: {
    totalUsers: number;
    onlinePlayers: number;
    totalBalanceUzs: number;
    regionsCount: number;
    vehiclesCatalogCount: number;
  };
  users: UserProfile[];
  logs: Array<{id: string; actor: string; action: string; ts: number}>;
}

export const AdminPanelModal: React.FC = () => {
  const activeOverlay = useGameStore((s) => s.activeOverlay);
  const setActiveOverlay = useGameStore((s) => s.setActiveOverlay);
  const user = useGameStore((s) => s.user);
  const setUser = useGameStore((s) => s.setUser);
  const pushToast = useGameStore((s) => s.pushToast);

  const [needsSetup, setNeedsSetup] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [newsTitle, setNewsTitle] = useState('');
  const [newsBody, setNewsBody] = useState('');
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);

  const loadOverview = async () => {
    const data = await apiRequest<AdminOverview>('/api/admin/overview');
    setOverview(data);
  };

  useEffect(() => {
    if (activeOverlay !== 'admin' || !user) return;
    apiRequest<{isAdmin: boolean; needsSetup: boolean}>('/api/admin/status')
      .then((res) => {
        setNeedsSetup(res.needsSetup);
        if (res.isAdmin) loadOverview().catch(() => {});
      })
      .catch(() => {});
  }, [activeOverlay, user]);

  if (activeOverlay !== 'admin') return null;

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const endpoint = needsSetup ? '/api/admin/setup' : '/api/admin/unlock';
      const res = await apiRequest<{user: UserProfile}>(endpoint, {
        method: 'POST',
        body: JSON.stringify({passcode}),
      });
      setUser(res.user);
      setNeedsSetup(false);
      setPasscode('');
      await loadOverview();
      pushToast('Admin panel ochildi', 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Ruxsat berilmadi', 'danger');
    } finally {
      setBusy(false);
    }
  };

  const userAction = async (id: string, action: 'ban' | 'adjustBalance', amount?: number) => {
    try {
      await apiRequest(`/api/admin/user/${id}/action`, {
        method: 'POST',
        body: JSON.stringify({action, amount}),
      });
      await loadOverview();
      pushToast('Amal bajarildi', 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Xatolik', 'danger');
    }
  };

  const postNews = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/news', {
        method: 'POST',
        body: JSON.stringify({title: newsTitle, body: newsBody}),
      });
      setNewsTitle('');
      setNewsBody('');
      await loadOverview();
      pushToast('Yangilik chiqarildi!', 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Xatolik', 'danger');
    }
  };

  return (
    <Modal
      open
      title="Admin Panel"
      subtitle="O‘yinchilar, iqtisodiyot, loglar va yangiliklar nazorati."
      onClose={() => setActiveOverlay(null)}
      maxWidth="max-w-4xl">
      {!user ? (
        <div className="py-6 text-center text-[14px] text-[#9AA8BD]">
          Admin panelga kirish uchun avval o‘yin hisobingizga kiring.
        </div>
      ) : !user.isAdmin || !overview ? (
        <form onSubmit={handleAuth} className="max-w-sm mx-auto py-4 flex flex-col gap-3">
          <div className="flex items-center gap-2 text-[14px] font-semibold text-[#1FC7B6]">
            <ShieldCheck className="w-5 h-5" />
            <span>
              {needsSetup
                ? 'Birinchi marta admin parolini o‘rnating'
                : 'Administrator parolini kiriting'}
            </span>
          </div>
          <input
            type="password"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder="Kamida 6 belgi"
            className="h-10 px-3 rounded-[10px] bg-[#0B1220] border border-[rgba(244,241,232,0.16)] text-[#F4F1E8]"
          />
          <Button type="submit" variant="primary" size="md" loading={busy}>
            {needsSetup ? 'Saqlash va ochish' : 'Kirish'}
          </Button>
        </form>
      ) : (
        <div className="flex flex-col gap-5">
          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-[12px] bg-[#0B1220] border border-[rgba(244,241,232,0.1)]">
              <div className="text-[11px] text-[#9AA8BD]">Jami o‘yinchilar</div>
              <div className="uz-display uz-tabular text-[22px] font-bold text-[#F4F1E8]">
                {overview.stats.totalUsers}
              </div>
            </div>
            <div className="p-3.5 rounded-[12px] bg-[#0B1220] border border-[rgba(244,241,232,0.1)]">
              <div className="text-[11px] text-[#9AA8BD]">Onlayn</div>
              <div className="uz-display uz-tabular text-[22px] font-bold text-[#4CD98A]">
                {overview.stats.onlinePlayers}
              </div>
            </div>
            <div className="p-3.5 rounded-[12px] bg-[#0B1220] border border-[rgba(244,241,232,0.1)]">
              <div className="text-[11px] text-[#9AA8BD]">Hududlar</div>
              <div className="uz-display uz-tabular text-[22px] font-bold text-[#1FC7B6]">
                {overview.stats.regionsCount}
              </div>
            </div>
            <div className="p-3.5 rounded-[12px] bg-[#0B1220] border border-[rgba(244,241,232,0.1)]">
              <div className="text-[11px] text-[#9AA8BD]">Avto katalog</div>
              <div className="uz-display uz-tabular text-[22px] font-bold text-[#E9B44C]">
                {overview.stats.vehiclesCatalogCount}
              </div>
            </div>
          </div>

          {/* Search & Players Table */}
          <div>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="O‘yinchi qidirish…"
              className="w-full sm:w-64 h-9 px-3 mb-2.5 rounded-[8px] bg-[#0B1220] border border-[rgba(244,241,232,0.16)] text-[13px] text-[#F4F1E8]"
            />
            <div className="overflow-x-auto rounded-[12px] border border-[rgba(244,241,232,0.1)]">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-[#0B1220] text-[#9AA8BD]">
                  <tr>
                    <th className="px-3 py-2">O‘yinchi</th>
                    <th className="px-3 py-2">Balans</th>
                    <th className="px-3 py-2">Holat</th>
                    <th className="px-3 py-2 text-right">Amallar</th>
                  </tr>
                </thead>
                <tbody>
                  {overview.users
                    .filter((u) => u.username.includes(search.toLowerCase()) || u.displayName.toLowerCase().includes(search.toLowerCase()))
                    .map((u) => (
                      <tr key={u.id} className="border-t border-[rgba(244,241,232,0.08)]">
                        <td className="px-3 py-2 text-[#F4F1E8]">
                          {u.displayName} <span className="text-[#9AA8BD]">({u.username})</span>
                        </td>
                        <td className="px-3 py-2 uz-tabular text-[#E9B44C]">
                          {u.balanceUzs.toLocaleString('uz-UZ')}
                        </td>
                        <td className="px-3 py-2">
                          <span className={u.banned ? 'text-[#FF6B6B]' : 'text-[#4CD98A]'}>
                            {u.banned ? 'Bloklangan' : 'Faol'}
                          </span>
                        </td>
                        <td className="px-3 py-2 flex justify-end gap-1.5">
                          <Button size="sm" variant="secondary" onClick={() => userAction(u.id, 'adjustBalance', 500_000)}>
                            +500k
                          </Button>
                          <Button size="sm" variant={u.banned ? 'primary' : 'danger'} onClick={() => userAction(u.id, 'ban')}>
                            {u.banned ? 'Ochish' : 'Blok'}
                          </Button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Publish news */}
          <form onSubmit={postNews} className="flex flex-col sm:flex-row gap-2">
            <input
              value={newsTitle}
              onChange={(e) => setNewsTitle(e.target.value)}
              placeholder="Yangilik sarlavhasi"
              className="h-9 px-3 rounded-[8px] bg-[#0B1220] border border-[rgba(244,241,232,0.16)] text-[13px] text-[#F4F1E8] sm:w-56"
            />
            <input
              value={newsBody}
              onChange={(e) => setNewsBody(e.target.value)}
              placeholder="Yangilik matni"
              className="flex-1 h-9 px-3 rounded-[8px] bg-[#0B1220] border border-[rgba(244,241,232,0.16)] text-[13px] text-[#F4F1E8]"
            />
            <Button type="submit" size="sm" variant="primary">
              E’lon qilish
            </Button>
          </form>
        </div>
      )}
    </Modal>
  );
};
