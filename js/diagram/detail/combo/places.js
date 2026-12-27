// Where everything stands on the Individual Combo page. A unit is one heater with its own tank.
// side: 1 when the tank stands right of its heater, -1 when it stands left (its piping is then mirrored, the heater never is).
import { standingGroups } from '../../../plan/config.js';
import { CABINET } from '../cabinet.js';

const REACH = 313; // from the cold flex line of a heater to the middle of its tank
const NARROW_REACH = 285;
const RISER = 300; // from the middle of a tank to its cold pipe up
const NARROW_RISER = 264;
const HEATER_PITCH = 302;
/** The hot tee and the cold tee of two units stand side by side. */
const TEE_GAP = 44;
const ROW = { left: 200, gap: 54, city: 116, cap: 50 };
const GAS_BESIDE = 34;

/** ivNote: the words for the IV kit go to the first heater with free room on its right. */
const unit = (index, heater, side, reach, ivNote = index === 0) => Object.freeze({ index, first: index === 0, heater, side, reach, ivNote, cx: heater + CABINET.cold + side * reach });

export const onePlaces = () => {
  const [only] = [unit(0, 110, 1, 350)];
  return Object.freeze({ units: [only], width: only.cx + 510 });
};

/** Tank 1, heater 1, heater 2, tank 2. The cold pipe up of unit 2 stands further out, so the cold tee is in its exact middle too. */
export const twoPlaces = () => {
  const left = 40 + RISER + REACH - CABINET.cold;
  const units = [unit(0, left, -1, REACH, false), unit(1, left + HEATER_PITCH, 1, REACH, true)];
  const hotTee = (units[0].cx + units[1].cx) / 2;
  const risers = [units[0].cx - RISER, units[1].cx + RISER + 2 * TEE_GAP];
  return Object.freeze({ units, risers, hotTee, coldTee: (risers[0] + risers[1]) / 2, width: risers[1] + 40 });
};

/** Three or four units: the arrangement of two units, once or twice, in one row. Cold comes in at the left end, hot leaves at the right end. */
export const rowPlaces = (plan) => {
  const toHeater = NARROW_RISER + NARROW_REACH - CABINET.cold; // from the cold pipe up of a left tank to its heater
  const pitch = 2 * (NARROW_RISER + NARROW_REACH) + HEATER_PITCH + ROW.gap;
  const groups = standingGroups(plan).map(({ heaters }, g) => {
    const left = ROW.left + pitch * g + toHeater;
    return heaters.map((index, i) => unit(index, left + HEATER_PITCH * i, i ? 1 : -1, NARROW_REACH, index === 1));
  });
  const units = groups.flat();
  const risers = units.map(({ cx, side }) => cx + NARROW_RISER * side);
  const end = Math.max(risers.at(-1) + 60, units.at(-1).heater + CABINET.width + 20);
  return Object.freeze({ groups, units, risers, city: ROW.city, coldCaps: [ROW.city - ROW.cap, risers.at(-1) + ROW.cap], hotCap: units[0].cx - ROW.cap, out: end + 32, width: end + 90 });
};
/** Gas comes down between the two heaters of a group, or beside a heater alone. */
export const gasX = (units) => (units.length === 2 ? units[0].heater + (HEATER_PITCH + CABINET.width) / 2 : units[0].heater - GAS_BESIDE);
