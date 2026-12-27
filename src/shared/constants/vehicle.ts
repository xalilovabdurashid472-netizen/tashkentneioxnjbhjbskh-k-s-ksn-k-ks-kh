/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type {VehicleSpec} from '../types/game';

/**
 * Original flagship sedan for O‘zbekiston Drive (no trademarked brands/logos).
 * Inspired by modern mid-size sedans seen across Tashkent boulevards.
 */
export const ZARAFSHON_S4: VehicleSpec = {
  id: 'zarafshon-s4',
  name: 'Zarafshon S4',
  classLabel: 'Shaharcha sedani · 2.0 Turbo',
  category: 'daily',
  year: 2026,
  priceUzs: 210_000_000,
  bodyColor: '#F2EFE6', // Pearl Samarkand white
  accentColor: '#1FC7B6', // Turquoise detail trim
  plateNumber: '01 A 777 OZ',
  maxSpeedKmh: 218,
  accelerationForce: 14.5,
  brakeForce: 22.0,
  massKg: 1460,
  horsePower: 184,
  gearRatios: [3.45, 2.15, 1.48, 1.12, 0.89, 0.72],
  finalDrive: 3.72,
  redlineRpm: 6800,
  fuelCapacityLiters: 55,
  stats: {
    speed: 78,
    acceleration: 74,
    braking: 80,
    handling: 82,
  },
};

export const INITIAL_VIRTUAL_BALANCE_UZS = 1_000_000;
