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

const MAP_BUILDINGS: Array<[number, number, number, number]> = [
  [66, -62, 42, 18],
  [-68, -62, 36, 26],
  [66, 66, 28, 28],
  [-60, 56, 28, 18],
  [56, 154, 34, 18],
  [-160, -60, 30, 34],
  [-160, -154, 36, 28],
  [-62, -156, 38, 26],
  [160, -60, 28, 34],
  [58, -156, 32, 24],
  [160, 60, 30, 32],
  [160, 158, 34, 28],
  [-160, 60, 30, 34],
  [-160, 158, 36, 28],
  [-58, 156, 34, 24],
  [-74, -148, 28, 28],
  [64, -146, 22, 16],
  [-138, 146, 20, 20],
  [-108, 146, 18, 18],
];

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

    // Base urban green-slate tone
    ctx.fillStyle = '#12202E';
    ctx.fillRect(0, 0, size, size);

    const scale = size / (WORLD_HALF_EXTENT * 1.48);
    const cx = size / 2;
    const cy = size / 2;

    // Rotate entire world around player heading so player always points UP
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(telemetry.heading);
    ctx.translate(-cx, -cy);

    const toScreenX = (wx: number) => cx + (wx - telemetry.x) * scale;
    const toScreenY = (wz: number) => cy + (wz - telemetry.z) * scale;

    // Subtle green lawn district backing inside city bounds
    ctx.fillStyle = 'rgba(45, 75, 48, 0.42)';
    ctx.fillRect(
      toScreenX(-195),
      toScreenY(-195),
      390 * scale,
      390 * scale,
    );

    // Building footprints for clear spatial orientation
    ctx.fillStyle = 'rgba(130, 146, 168, 0.34)';
    ctx.strokeStyle = 'rgba(15, 24, 40, 0.55)';
    ctx.lineWidth = 0.8;
    for (const [bx, bz, bw, bd] of MAP_BUILDINGS) {
      const rx = toScreenX(bx - bw / 2);
      const ry = toScreenY(bz - bd / 2);
      ctx.fillRect(rx, ry, bw * scale, bd * scale);
      ctx.strokeRect(rx, ry, bw * scale, bd * scale);
    }

    // 1. Road curb borders (light edge)
    ctx.fillStyle = '#62748C';
    for (const r of WORLD_ROADS) {
      const isNS = r.orientation === 'ns';
      const w = (isNS ? r.width + 2.2 : r.length) * scale;
      const d = (isNS ? r.length : r.width + 2.2) * scale;
      ctx.fillRect(toScreenX(r.x) - w / 2, toScreenY(r.z) - d / 2, w, d);
    }
    ctx.beginPath();
    ctx.arc(toScreenX(0), toScreenY(0), (ROUNDABOUT.outerRadius + 1.1) * scale, 0, Math.PI * 2);
    ctx.fill();

    // 2. Dark high-contrast asphalt road surface
    ctx.fillStyle = '#2B374A';
    for (const r of WORLD_ROADS) {
      const isNS = r.orientation === 'ns';
      const w = (isNS ? r.width : r.length) * scale;
      const d = (isNS ? r.length : r.width) * scale;
      ctx.fillRect(toScreenX(r.x) - w / 2, toScreenY(r.z) - d / 2, w, d);
    }
    ctx.beginPath();
    ctx.arc(toScreenX(0), toScreenY(0), ROUNDABOUT.outerRadius * scale, 0, Math.PI * 2);
    ctx.fill();

    // 3. Crisp center lane markings
    ctx.save();
    for (const r of WORLD_ROADS) {
      const isNS = r.orientation === 'ns';
      ctx.strokeStyle = r.lanes >= 4 ? 'rgba(233, 180, 76, 0.72)' : 'rgba(244, 241, 232, 0.42)';
      ctx.lineWidth = r.lanes >= 4 ? 1.2 : 0.9;
      ctx.setLineDash(r.lanes >= 4 ? [] : [3, 3]);
      ctx.beginPath();
      if (isNS) {
        ctx.moveTo(toScreenX(r.x), toScreenY(r.z - r.length / 2));
        ctx.lineTo(toScreenX(r.x), toScreenY(r.z + r.length / 2));
      } else {
        ctx.moveTo(toScreenX(r.x - r.length / 2), toScreenY(r.z));
        ctx.lineTo(toScreenX(r.x + r.length / 2), toScreenY(r.z));
      }
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();

    // 4. Roundabout green island & turquoise fountain ring
    ctx.beginPath();
    ctx.arc(toScreenX(0), toScreenY(0), ROUNDABOUT.innerRadius * scale, 0, Math.PI * 2);
    ctx.fillStyle = '#25523D';
    ctx.fill();
    ctx.strokeStyle = '#1FC7B6';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(toScreenX(0), toScreenY(0), 6.2 * scale, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(31, 199, 182, 0.55)';
    ctx.fill();

    // 5. POIs
    for (const poi of WORLD_POIS) {
      const px = toScreenX(poi.x);
      const py = toScreenY(poi.z);
      ctx.beginPath();
      ctx.arc(px, py, poi.kind === 'fuel' ? 3.5 : 2.6, 0, Math.PI * 2);
      ctx.fillStyle = poi.color;
      ctx.fill();
    }

    // 6. Live AI traffic & YPX police blips
    const blinkBlue = Math.floor(Date.now() / 220) % 2 === 0;
    for (const blip of telemetry.activeBlips) {
      const px = toScreenX(blip.x);
      const py = toScreenY(blip.z);
      if (blip.kind === 'police') {
        ctx.beginPath();
        ctx.arc(px, py, blip.alert ? 4.4 : 3.5, 0, Math.PI * 2);
        ctx.fillStyle = blip.alert ? (blinkBlue ? '#3B82F6' : '#FF4D4D') : '#60A5FA';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.2;
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(px, py, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(244, 241, 232, 0.6)';
        ctx.fill();
      }
    }

    // 7. Remote multiplayer cars
    for (const rp of remotePlayers) {
      const px = toScreenX(rp.x);
      const py = toScreenY(rp.z);
      ctx.beginPath();
      ctx.arc(px, py, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = rp.color;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1;
      ctx.fill();
      ctx.stroke();
    }

    // 8. Active GPS target line & beacon dot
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
      const txRaw = toScreenX(targetX);
      const tyRaw = toScreenY(targetZ);
      const dx = txRaw - cx;
      const dy = tyRaw - cy;
      const dist = Math.hypot(dx, dy);
      const maxR = size * 0.42;
      const tx = dist > maxR ? cx + (dx / dist) * maxR : txRaw;
      const ty = dist > maxR ? cy + (dy / dist) * maxR : tyRaw;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(tx, ty);
      ctx.strokeStyle = targetColor;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(tx, ty, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = targetColor;
      ctx.fill();
    }

    ctx.restore(); // end rotated world transform

    // Fixed player directional arrow always facing straight UP
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    ctx.moveTo(0, -19);
    ctx.lineTo(-10, -2);
    ctx.lineTo(10, -2);
    ctx.closePath();
    ctx.fillStyle = 'rgba(31, 199, 182, 0.24)';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, -7.5);
    ctx.lineTo(-5, 6);
    ctx.lineTo(0, 3.2);
    ctx.lineTo(5, 6);
    ctx.closePath();
    ctx.fillStyle = '#F4F1E8';
    ctx.strokeStyle = '#0B1220';
    ctx.lineWidth = 1.25;
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Rotating North ("N") indicator kept above the street name bar
    const nRad = size * 0.39;
    const nx = cx + Math.sin(telemetry.heading) * nRad;
    const ny = Math.min(size - 32, Math.max(12, cy - Math.cos(telemetry.heading) * nRad));
    ctx.beginPath();
    ctx.arc(nx, ny, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(11, 18, 32, 0.88)';
    ctx.fill();
    ctx.font = 'bold 9px sans-serif';
    ctx.fillStyle = '#E9B44C';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', nx, ny + 0.5);

    ctx.restore();
  }, [size, telemetry.x, telemetry.z, telemetry.heading, telemetry.activeBlips, activeJob, activeRace, remotePlayers]);

  return (
    <div
      className={`overflow-hidden rounded-[14px] border border-[rgba(244,241,232,0.2)] bg-[rgba(18,32,46,0.92)] relative ${className}`}
      style={{width: size, height: size}}>
      <canvas ref={canvasRef} style={{width: size, height: size, display: 'block'}} />
      <div className="absolute bottom-0 inset-x-0 px-2.5 py-1 bg-[#0B1220]/84 text-[11px] font-medium text-[#F4F1E8] truncate border-t border-[rgba(244,241,232,0.1)]">
        {telemetry.streetLabel}
      </div>
    </div>
  );
};
