// Where everything stands on page 1. Numbers are the units of the original PDFs (1 unit = 1 unit there).

const HEATER_PITCH = 180;
const TANK_PITCH = 310;
const PUMP_PITCH = 55;
const PUMPS_THAT_FIT = 3;
const BASE_HEIGHT = 1100;
const RIGHT_MARGIN = 55;
const MIN_WIDTH = 1425;
const MIN_WIDTH_ONE_PLUS_ONE = 1250;

export const HEATER = Object.freeze({ width: 124, top: 170, height: 75 });
export const TANK = Object.freeze({ width: 120, top: 310, height: 420 });
/** Main pipes that never move. */
export const MAINS = Object.freeze({ hotOut: 95, heatedTop: 180, heated: 530, toHeaters: 590, riser: 95, left: 130, city: 935, recirc: 985, cityJoin: 470 });

const series = (count, first, pitch) => Array.from({ length: count }, (_, i) => first + pitch * i);

function assertPlan(plan) {
  for (const key of ['heaters', 'tanks', 'pumps', 'running']) {
    if (!Number.isInteger(plan?.[key]) || plan[key] < 1) throw new TypeError(`plan.${key} must be a whole number of 1 or more`);
  }
}

/** Page grows wider with heaters and tanks, and taller only when the pumps need it. */
export function layoutFor(plan) {
  assertPlan(plan);
  const { heaters, tanks, pumps } = plan;
  const wider = (heaters - 2) * HEATER_PITCH;
  const down = Math.max(0, pumps - PUMPS_THAT_FIT) * PUMP_PITCH;
  const leftHeader = 580 + wider;
  const rightHeader = leftHeader + 240;
  const tankCenters = series(tanks, rightHeader + 190, TANK_PITCH);
  const right = tankCenters.at(-1) + 185;
  const minWidth = heaters + tanks === 2 ? MIN_WIDTH_ONE_PLUS_ONE : MIN_WIDTH;
  return Object.freeze({
    width: Math.max(minWidth, right + RIGHT_MARGIN),
    height: BASE_HEIGHT + down,
    wider, down, right, leftHeader, rightHeader,
    heatedRiser: leftHeader + 200,
    pumpCenter: leftHeader + 138,
    heaterLefts: series(heaters, 188, HEATER_PITCH),
    tankCenters,
    pumpRows: series(pumps, 640, PUMP_PITCH),
    fromTanks: 790 + down,
    coldIn: 850 + down,
  });
}
