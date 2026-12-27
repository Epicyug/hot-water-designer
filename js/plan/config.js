// What the person chose, and what follows from it. Used by the 3D model, the diagram and the parts list.

import { pipeSizes } from './pipe-size.js';

export const LIMITS = { heaters: { min: 1, max: 8 }, tanks: { min: 1, max: 4 } };
export const DEFAULT = { heaters: 2, tanks: 1 };
/** shared: the heaters work together on all the tanks. combo: "Individual Combo", every heater has its own tank and pump. */
export const LAYOUTS = Object.freeze(['shared', 'combo']);
const COMBO_UNITS = { min: 1, max: 4 };
/** Two units join at one tee with 1-1/2 in pipe, like the owner's drawing. Three or four share 2 in main pipes. */
const COMBO_SMALL_MAIN = 2;
/** 1 in pipe is only big enough for two heaters. */
export const HEATERS_PER_PUMP = 2;

const clamp = (value, { min, max }, fallback) => {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

/**
 * Individual Combo: as many tanks as heaters. Each unit is one heater, pump, aquastat, relief valve, expansion tank and tank.
 * comboMain: the size of the hot and cold pipes the units share, or null for one unit.
 */
function comboPlan(units) {
  const n = clamp(units, COMBO_UNITS, DEFAULT.heaters);
  const comboMain = n === 1 ? null : n <= COMBO_SMALL_MAIN ? '1-1/2' : '2';
  return Object.freeze({
    layout: 'combo', heaters: n, tanks: n, pumps: n, groups: Object.freeze(Array(n).fill(1)), direct: false,
    pipes: Object.freeze({ main: null, tank: '1' }), comboMain, inPdf: n === 2,
  });
}
export const isCombo = ({ layout }) => layout === 'combo';
export const limitsFor = (plan) => (isCombo(plan) ? { heaters: COMBO_UNITS, tanks: COMBO_UNITS } : LIMITS);

/**
 * Whole numbers inside the limits, whatever comes in. Heaters are piped in pairs like the boiler PDF
 * (2 heaters + 1 tank): each pair has its own pump and 1 in pipe, and an odd last heater gets its own pump.
 * groups: heaters on each pump, left to right, for example [2, 2, 1].
 * direct: one pump and one tank, so the 1 in pipe goes straight to the tank. Otherwise main pipes join the pairs and tanks.
 * pipes: the size of those main pipes and of the pipes at each tank (see pipe-size.js).
 */
export function makePlan({ heaters, tanks, layout } = {}) {
  if (layout === 'combo') return comboPlan(heaters ?? tanks);
  const h = clamp(heaters, LIMITS.heaters, DEFAULT.heaters);
  const t = clamp(tanks, LIMITS.tanks, DEFAULT.tanks);
  const pumps = Math.ceil(h / HEATERS_PER_PUMP);
  const groups = Object.freeze(Array.from({ length: pumps }, (_, i) => Math.min(HEATERS_PER_PUMP, h - i * HEATERS_PER_PUMP)));
  const direct = pumps === 1 && t === 1;
  return Object.freeze({ layout: 'shared', heaters: h, tanks: t, pumps, groups, direct, pipes: pipeSizes({ heaters: h, tanks: t, direct }), inPdf: h === 2 && t === 1 });
}

const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
export const planTitle = ({ heaters, tanks, layout }) => (layout === 'combo' ? `${heaters} Tankless ${tanks} Heat, Individual Combo` : `${count(heaters, 'Tankless Water Heater', 'Tankless Water Heaters')} + ${count(tanks, 'Storage Tank', 'Storage Tanks')}`);
export const planShort = ({ heaters, tanks, layout }) => `${count(heaters, 'heater', 'heaters')} + ${count(tanks, 'tank', 'tanks')}${layout === 'combo' ? ', individual combo' : ''}`;

/** Every Shared size. */
export const allPlans = () =>
  Array.from({ length: LIMITS.heaters.max }, (_, i) => i + 1).flatMap((heaters) =>
    Array.from({ length: LIMITS.tanks.max }, (_, j) => makePlan({ heaters, tanks: j + 1 })));
/** Every Individual Combo size: 1+1 to 4+4. */
export const comboPlans = () => Array.from({ length: COMBO_UNITS.max }, (_, i) => makePlan({ heaters: i + 1, layout: 'combo' }));
/** Every size the program can draw, Shared first. */
export const everyPlan = () => [...allPlans(), ...comboPlans()];

/**
 * Who stands where, left to right: groups of a tank, two heaters in the center, and a tank, like the owner's 2-unit drawing.
 * Tanks fill the outer places of the first group, then the second. A place without a tank is null.
 * heaters holds heater numbers from 0; a lone last heater is alone in its group.
 * Null for Shared with one or two heaters (heaters on the left, tanks on the right) and for one combo unit.
 */
export function standingGroups({ layout, heaters, tanks }) {
  if (heaters < 2 || (heaters === 2 && layout !== 'combo')) return null;
  const tank = (i) => (i < tanks ? i : null);
  return Array.from({ length: Math.ceil(heaters / 2) }, (_, g) => ({
    left: tank(2 * g), heaters: [2 * g, 2 * g + 1].filter((i) => i < heaters), right: tank(2 * g + 1),
  }));
}
