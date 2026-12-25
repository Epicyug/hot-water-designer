// What the person chose, and what follows from it. Used by the 3D model, the diagram and the parts list.

export const LIMITS = { heaters: { min: 1, max: 6 }, tanks: { min: 1, max: 4 } };
export const DEFAULT = { heaters: 2, tanks: 1 };

const clamp = (value, { min, max }, fallback) => {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

/** Whole numbers inside the limits, whatever comes in. Pumps follow the two PDFs: one per heater, and the last is the spare. */
export function makePlan({ heaters, tanks } = {}) {
  const h = clamp(heaters, LIMITS.heaters, DEFAULT.heaters);
  const t = clamp(tanks, LIMITS.tanks, DEFAULT.tanks);
  return Object.freeze({ heaters: h, tanks: t, pumps: h, spare: h > 1 ? 1 : 0, running: h > 1 ? h - 1 : 1, inPdf: (h === 2 && t === 1) || (h === 3 && t === 2) });
}

const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
export const planTitle = ({ heaters, tanks }) => `${count(heaters, 'Tankless Water Heater', 'Tankless Water Heaters')} + ${count(tanks, 'Storage Tank', 'Storage Tanks')}`;
export const planShort = ({ heaters, tanks }) => `${count(heaters, 'heater', 'heaters')} + ${count(tanks, 'tank', 'tanks')}`;

export const allPlans = () =>
  Array.from({ length: LIMITS.heaters.max }, (_, i) => i + 1).flatMap((heaters) =>
    Array.from({ length: LIMITS.tanks.max }, (_, j) => makePlan({ heaters, tanks: j + 1 })));
