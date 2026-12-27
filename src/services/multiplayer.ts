/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type {ChatMessage, RemotePlayer} from '../shared/types/game';
import {useGameStore} from '../store/useGameStore';
import {getAuthToken} from './api';

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private reconnectTimer = 0;
  private closedByUser = false;
  private lastEmitMs = 0;

  private sendJoin(ws: WebSocket): void {
    const store = useGameStore.getState();
    const user = store.user;
    const activeCar = user?.vehicles.find((v) => v.instanceId === user.activeVehicleId);
    const activeSpec = store.getActiveVehicleSpec();
    ws.send(
      JSON.stringify({
        type: 'join',
        token: getAuthToken(),
        displayName: user?.displayName || 'Haydovchi',
        regionId: user?.activeRegionId || store.activeRegionId,
        x: store.telemetry.x,
        z: store.telemetry.z,
        heading: store.telemetry.heading,
        color: activeCar?.color || activeSpec.bodyColor || '#1FC7B6',
        vehicleName: activeSpec.name || 'Zarafshon S4',
        specId: activeSpec.id,
        rimStyle: activeCar?.rimStyle || 'standard',
        spoilerStyle: activeCar?.spoilerStyle || 'none',
        lowered: activeCar?.lowered || 0,
        turboInstalled: Boolean(activeCar?.turboInstalled),
      }),
    );
  }

  public connect(): void {
    this.closedByUser = false;
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.sendJoin(this.ws);
      return;
    }
    if (this.ws && this.ws.readyState === WebSocket.CONNECTING) {
      return;
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws`;
    const ws = new WebSocket(url);
    this.ws = ws;

    ws.onopen = () => {
      useGameStore.getState().setMpConnected(true);
      this.sendJoin(ws);
    };

    ws.onmessage = (evt) => {
      try {
        const msg = JSON.parse(String(evt.data));
        const store = useGameStore.getState();
        if (msg.type === 'init') {
          store.setRemotePlayers(Array.isArray(msg.players) ? msg.players : []);
          if (Array.isArray(msg.chat)) store.setChatMessages(msg.chat);
        } else if (msg.type === 'player:joined' || msg.type === 'player:moved') {
          if (msg.player?.id) store.upsertRemotePlayer(msg.player as RemotePlayer);
        } else if (msg.type === 'player:left') {
          if (typeof msg.id === 'string') store.removeRemotePlayer(msg.id);
        } else if (msg.type === 'chat:message') {
          if (msg.message?.id) store.appendChatMessage(msg.message as ChatMessage);
        }
      } catch {
        // ignore malformed packets
      }
    };

    ws.onclose = () => {
      useGameStore.getState().setMpConnected(false);
      if (!this.closedByUser) {
        this.reconnectTimer = window.setTimeout(() => this.connect(), 3500);
      }
    };

    ws.onerror = () => {
      ws.close();
    };
  }

  public sendMove(
    x: number,
    z: number,
    heading: number,
    speedKmh: number,
    color: string,
    regionId: string,
    appearance?: {
      specId: string;
      rimStyle: 'standard' | 'sport' | 'gold';
      spoilerStyle: 'none' | 'lip' | 'gt';
      lowered: number;
      turboInstalled: boolean;
    },
  ): void {
    const now = performance.now();
    if (now - this.lastEmitMs < 110) return;
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.lastEmitMs = now;
    this.ws.send(JSON.stringify({type: 'move', x, z, heading, speedKmh, color, regionId, ...appearance}));
  }

  public sendChat(text: string): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const trimmed = text.trim();
    if (!trimmed) return;
    this.ws.send(JSON.stringify({type: 'chat', text: trimmed}));
  }

  public disconnect(): void {
    this.closedByUser = true;
    window.clearTimeout(this.reconnectTimer);
    this.ws?.close();
    this.ws = null;
  }
}

export const mpClient = new MultiplayerClient();
