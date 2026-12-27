/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type {WorldCollider, WorldPoi, WorldRoadSegment} from '../../shared/types/game';

/**
 * Shared single-source-of-truth geometry for the Toshkent Center district.
 * Both the 3D scene builder and the live canvas mini-map consume this file.
 */
export const WORLD_HALF_EXTENT = 195;

export const ROUNDABOUT = {
  x: 0,
  z: 0,
  outerRadius: 28,
  innerRadius: 13,
};

export const SPAWN_POSE = {
  x: 5.2,
  z: 74,
  heading: 0, // Facing -Z (North directly toward Amir Temur roundabout & skyline)
};

export const WORLD_ROADS: WorldRoadSegment[] = [
  // Primary N–S avenue
  {
    id: 'amir-temur-ns',
    name: 'Amir Temur shoh ko‘chasi',
    x: 0,
    z: 0,
    width: 20,
    length: 390,
    orientation: 'ns',
    lanes: 4,
  },
  // Primary E–W avenue
  {
    id: 'navoi-ew',
    name: 'Alisher Navoiy ko‘chasi',
    x: 0,
    z: 0,
    width: 20,
    length: 390,
    orientation: 'ew',
    lanes: 4,
  },
  // Outer ring roads (form 4 large city blocks around the plaza)
  {
    id: 'ring-north',
    name: 'Mustaqillik xalqasi (Shimol)',
    x: 0,
    z: -112,
    width: 14,
    length: 238,
    orientation: 'ew',
    lanes: 2,
  },
  {
    id: 'ring-south',
    name: 'Shota Rustaveli ko‘chasi',
    x: 0,
    z: 112,
    width: 14,
    length: 238,
    orientation: 'ew',
    lanes: 2,
  },
  {
    id: 'ring-east',
    name: 'Shahrisabz ko‘chasi',
    x: 112,
    z: 0,
    width: 14,
    length: 238,
    orientation: 'ns',
    lanes: 2,
  },
  {
    id: 'ring-west',
    name: 'Islom Karimov ko‘chasi',
    x: -112,
    z: 0,
    width: 14,
    length: 238,
    orientation: 'ns',
    lanes: 2,
  },
];

export const WORLD_POIS: WorldPoi[] = [
  {
    id: 'poi-roundabout',
    label: {
      uz: 'Amir Temur xiyoboni',
      ru: 'Сквер Амира Темура',
      en: 'Amir Temur Square',
    },
    kind: 'plaza',
    x: 0,
    z: 0,
    color: '#1FC7B6',
  },
  {
    id: 'poi-tv-tower',
    label: {
      uz: 'Toshkent Teleminorasi',
      ru: 'Ташкентская телебашня',
      en: 'Tashkent TV Tower',
    },
    kind: 'landmark',
    x: 138,
    z: -146,
    color: '#1FC7B6',
  },
  {
    id: 'poi-hotel',
    label: {
      uz: 'Markaziy Mehmonxona',
      ru: 'Центральный отель',
      en: 'Central Hotel',
    },
    kind: 'landmark',
    x: 62,
    z: -56,
    color: '#E9B44C',
  },
  {
    id: 'poi-palace',
    label: {
      uz: 'Madaniyat Saroyi',
      ru: 'Дворец культуры',
      en: 'Cultural Palace',
    },
    kind: 'landmark',
    x: -64,
    z: -56,
    color: '#1FC7B6',
  },
  {
    id: 'poi-fuel',
    label: {
      uz: 'Yoqilg‘i shoxobchasi',
      ru: 'АЗС',
      en: 'Fuel Station',
    },
    kind: 'fuel',
    x: -60,
    z: 56,
    color: '#E9B44C',
  },
  {
    id: 'poi-service',
    label: {
      uz: 'Avtoservis',
      ru: 'Автосервис',
      en: 'Auto Service',
    },
    kind: 'service',
    x: 56,
    z: 148,
    color: '#4CD98A',
  },
];

export const WORLD_COLLIDERS: WorldCollider[] = [
  // Central roundabout island
  {
    id: 'roundabout-island',
    kind: 'circle',
    x: ROUNDABOUT.x,
    z: ROUNDABOUT.z,
    radius: ROUNDABOUT.innerRadius,
    height: 2,
    label: 'Amir Temur xiyoboni',
  },
];

export function resolveStreetName(x: number, z: number): string {
  const distCenter = Math.hypot(x, z);
  if (distCenter < 34) return 'Amir Temur xiyoboni';
  if (Math.abs(x) < 14) return 'Amir Temur shoh ko‘chasi';
  if (Math.abs(z) < 14) return 'Alisher Navoiy ko‘chasi';
  if (Math.abs(z + 112) < 12) return 'Mustaqillik xalqasi';
  if (Math.abs(z - 112) < 12) return 'Shota Rustaveli ko‘chasi';
  if (Math.abs(x - 112) < 12) return 'Shahrisabz ko‘chasi';
  if (Math.abs(x + 112) < 12) return 'Islom Karimov ko‘chasi';
  return 'Toshkent markazi';
}
