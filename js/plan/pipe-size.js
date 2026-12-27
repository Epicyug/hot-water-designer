// How big the water pipes between the heaters and the tanks must be. They grow with the number of heaters.
//
// Source: Rinnai "Commercial Water Heating Solutions" brochure (2024-11), rack tables for the CX199IN: water manifold
// 2 in for 2 and 3 heaters, 2-1/2 in for 4, 5 and 6. Its rack manual says why: the most each heater can flow, at 4 ft/s.
// Rinnai has no rack above 6 heaters. 7 and 8 use the next size by the same rule: 3 in carries about 85 GPM at 4 ft/s.
const MAIN_SIZES = [{ upTo: 3, size: '2' }, { upTo: 6, size: '2-1/2' }, { upTo: 8, size: '3' }];

// The same rule for the pipes at each tank: at 4 ft/s, 1-1/2 in carries 2 heaters and 2 in carries 3.
// The tank's own ports are 2 in, so nothing bigger helps.
const SMALL_TANK_PIPE = { heatersPerTank: 2, size: '1-1/2' };
export const BIG_TANK_PIPE = Object.freeze({ heatersPerTank: 3, size: '2' });

/** main: the pipes that join the pumps and the tanks. tank: the two pipes from those to each tank. Both null when one pump goes straight to one tank. */
export function pipeSizes({ heaters, tanks, direct }) {
  if (direct) return Object.freeze({ main: null, tank: null });
  const { size } = MAIN_SIZES.find(({ upTo }) => heaters <= upTo);
  return Object.freeze({ main: size, tank: heaters > SMALL_TANK_PIPE.heatersPerTank * tanks ? BIG_TANK_PIPE.size : SMALL_TANK_PIPE.size });
}

/** Numbers on the parts list for each main pipe size. */
const MAIN_NUMBERS = {
  '2': { pipe: '43', elbow: '44', cap: '14', pumpTee: '42', tankTee: { '1-1/2': '41', 2: '56' } },
  '2-1/2': { pipe: '57', elbow: '58', cap: '59', pumpTee: '60', tankTee: { '1-1/2': '61', 2: '62' } },
  3: { pipe: '63', elbow: '64', cap: '65', pumpTee: '66', tankTee: { '1-1/2': '67', 2: '68' } },
};
const TANK_NUMBERS = { '1-1/2': { press: '17', coupling: '2', elbow: '21', shutoff: '1-1/2 S' }, 2: { press: '55', coupling: null, elbow: '44', shutoff: '2 in S' } };

/** The part numbers of the heater mains and the tank pipes, or null when there are no mains. */
export function numbersFor({ direct, pipes }) {
  if (direct) return null;
  const main = MAIN_NUMBERS[pipes.main];
  return { main: { ...main, size: pipes.main, tankTee: main.tankTee[pipes.tank] }, tank: { ...TANK_NUMBERS[pipes.tank], size: pipes.tank } };
}
