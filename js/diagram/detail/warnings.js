// Safety warnings for page 1. They say what a plumber must decide; they never say a size is final.
import { BIG_TANK_PIPE } from '../../plan/pipe-size.js';

const HEATER_BTU = 199000; // Rinnai CX199IN, the most each heater can use
const RELIEF_BTU = 500000; // part 7, Rheem SP9012B: CSA capacity on the maker's sheet (Protech catalog, page 457)
const HEATERS_PER_TANK = 2; // the owner's boiler drawing: two heaters on one tank

const number = (value) => value.toLocaleString('en-US');
export const heaterBtu = ({ heaters }) => HEATER_BTU * heaters;

/** Lines of text, or none. */
export function warningsFor(plan) {
  const { heaters, tanks } = plan;
  const covered = RELIEF_BTU * tanks;
  return [
    ...(heaterBtu(plan) > covered ? [
      `${tanks === 1 ? 'Relief valve 7 is' : `The ${tanks} relief valves (7) are`} too small. Plumber must size this.`,
      `${heaters} heaters make up to ${number(heaterBtu(plan))} BTU. ${tanks === 1 ? 'The valve covers' : 'The valves cover'} ${number(covered)}.`,
    ] : []),
    ...(heaters > HEATERS_PER_TANK * tanks ? [
      'More than 2 heaters for each tank. Plumber must size this.',
      heaters > BIG_TANK_PIPE.heatersPerTank * tanks ? 'The flow may be too much for the 2 in ports on each tank.' : 'The pipes at each tank are 2 in here, as big as its ports.',
    ] : []),
  ];
}
