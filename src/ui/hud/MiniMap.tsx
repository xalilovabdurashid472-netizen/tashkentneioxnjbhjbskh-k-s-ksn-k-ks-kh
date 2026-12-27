/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {useEffect, useRef} from 'react';
import {ROUNDABOUT, WORLD_HALF_EXTENT, WORLD_POIS, WORLD_ROADS} from '../../game/world/worldData';
import {useGameStore} from '../../store/useGameStore';

interface MiniMapProps {
  size?: number;
  className?: string;
}

export const MiniMap: React.FC<MiniMapProps> = ({size = 156, className = ''}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const telemetry = useGameStore((s) => s.telemetry);
  const activeJob = useGameStore((s) => s.activeJob);
  const activeRace = useGameStore((s) => s.activeRace);
  const remotePlayers = useGameStore((s) => s.remotePlayers);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== size * dpr || canvas.height !== size * dpr) {
      canvas.width = size * dpr;
      canvas.height = size * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, size, size);

    ctx.fillStyle = '#0F1828';
    ctx.fillRect(0, 0, size, size);

    const scale = size / (WORLD_HALF_EXTENT * 1.68);
    const cx = size / 2;
    const cy = size / 2;

    const toScreenX = (wx: number) => cx + (wx - telemetry.x) * scale;
    const toScreenY = (wz: number) => cy + (wz - telemetry.z) * scale;

    ctx.strokeStyle = 'rgba(244, 241, 232, 0.05)';
    ctx.lineWidth = 1;
    for (let g = -200; g <= 200; g += 50) {
      const gx = toScreenX(g);
      const gy = toScreenY(g);
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(size, gy);
      ctx.stroke();
    }

    ctx.fillStyle = '#2B3A54';
    for (const r of WORLD_ROADS) {
      const isNS = r.orientation === 'ns';
      const w = (isNS ? r.width : r.length) * scale;
      const d = (isNS ? r.length : r.width) * scale;
      ctx.fillRect(toScreenX(r.x) - w / 2, toScreenY(r.z) - d / 2, w, d);
    }

    ctx.beginPath();
    ctx.arc(toScreenX(0), toScreenY(0), ROUNDABOUT.outerRadius * scale, 0, Math.PI * 2);
    ctx.fillStyle = '#2B3A54';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(toScreenX(0), toScreenY(0), ROUNDABOUT.innerRadius * scale, 0, Math.PI * 2);
    ctx.fillStyle = '#1FC7B6';
    ctx.globalAlpha = 0.35;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#1FC7B6';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    for (const poi of WORLD_POIS) {
      const px = toScreenX(poi.x);
      const py = toScreenY(poi.z);
      if (px < -6 || px > size + 6 || py < -6 || py > size + 6) continue;
      ctx.beginPath();
      ctx.arc(px, py, poi.kind === 'fuel' ? 3.5 : 2.8, 0, Math.PI * 2);
      ctx.fillStyle = poi.color;
      ctx.fill();
    }

    // Live AI traffic & YPX police blips
    const blinkBlue = Math.floor(Date.now() / 220) % 2 === 0;
    for (const blip of telemetry.activeBlips) {
      const px = toScreenX(blip.x);
      const py = toScreenY(blip.z);
      if (px < -6 || px > size + 6 || py < -6 || py > size + 6) continue;
      if (blip.kind === 'police') {
        ctx.beginPath();
        ctx.arc(px, py, blip.alert ? 4.4 : 3.6, 0, Math.PI * 2);
        ctx.fillStyle = blip.alert ? (blinkBlue ? '#3B82F6' : '#FF4D4D') : '#60A5FA';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.2;
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(px, py, 2.3, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(244, 241, 232, 0.55)';
        ctx.fill();
      }
    }

    // Remote multiplayer cars
    for (const rp of remotePlayers) {
      const px = toScreenX(rp.x);
      const py = toScreenY(rp.z);
      if (px < -6 || px > size + 6 || py < -6 || py > size + 6) continue;
      ctx.beginPath();
      ctx.arc(px, py, 3.8, 0, Math.PI * 2);
      ctx.fillStyle = rp.color;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1;
      ctx.fill();
      ctx.stroke();
    }

    // Active GPS target line & dot (Taxi/Job or Race checkpoint)
    let targetX: number | null = null;
    let targetZ: number | null = null;
    let targetColor = '#1FC7B6';
    if (activeRace && activeRace.checkpoints[activeRace.nextIndex]) {
      const cp = activeRace.checkpoints[activeRace.nextIndex];
      targetX = cp.x;
      targetZ = cp.z;
      targetColor = '#E9B44C';
    } else if (activeJob) {
      targetX = activeJob.stage === 'to_pickup' ? activeJob.pickupX : activeJob.dropoffX;
      targetZ = activeJob.stage === 'to_pickup' ? activeJob.pickupZ : activeJob.dropoffZ;
      targetColor = activeJob.stage === 'to_pickup' ? '#1FC7B6' : '#4CD98A';
    }
    if (targetX !== null && targetZ !== null) {
      const tx = Math.max(8, Math.min(size - 8, toScreenX(targetX)));
      const ty = Math.max(8, Math.min(size - 16, toScreenY(targetZ)));
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(tx, ty);
      ctx.strokeStyle = targetColor;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(tx, ty, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = targetColor;
      ctx.fill();
    }

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-telemetry.heading);
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(-10, -2);
    ctx.lineTo(10, -2);
    ctx.closePath();
    ctx.fillStyle = 'rgba(31, 199, 182, 0.22)';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(-5, 6);
    ctx.lineTo(0, 3.5);
    ctx.lineTo(5, 6);
    ctx.closePath();
    ctx.fillStyle = '#F4F1E8';
    ctx.strokeStyle = '#0B1220';
    ctx.lineWidth = 1.2;
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }, [size, telemetry.x, telemetry.z, telemetry.heading, telemetry.activeBlips, activeJob, activeRace, remotePlayers]);

  return (
    <div
      className={`overflow-hidden rounded-[14px] border border-[rgba(244,241,232,0.18)] bg-[rgba(20,30,48,0.85)] relative ${className}`}
      style={{width: size, height: size}}>
      <canvas ref={canvasRef} style={{width: size, height: size, display: 'block'}} />
      <div className="absolute top-1.5 right-2 text-[10px] font-semibold text-[#9AA8BD] uz-tabular pointer-events-none">
        N
      </div>
      <div className="absolute bottom-0 inset-x-0 px-2.5 py-1 bg-[#0B1220]/82 text-[11px] font-medium text-[#F4F1E8] truncate border-t border-[rgba(244,241,232,0.1)]">
        {telemetry.streetLabel}
      </div>
    </div>
  );
};
