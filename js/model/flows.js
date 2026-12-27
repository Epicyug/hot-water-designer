// Center lines for the water animation, and the labeled pipe ends.
import { dist } from './vec.js';

export const clean = (pts) => pts.filter((p, i) => i === 0 || dist(p, pts[i - 1]) > 0.02);
export const center = (inst) => inst.frame.o;
const isTee = (inst) => /^tee_/.test(inst.partId ?? '');

/** Join part center lines end to end, flipping any that run the other way. Never steps backward. */
export function centerLine(parts, start) {
  return clean(parts.reduce((line, part) => {
    if (!part.path.length) return line;
    const before = line[Math.max(0, line.length - 2)];
    const flip = dist(before, part.path[0]) > dist(before, part.path[part.path.length - 1]);
    return [...line, ...(flip ? [...part.path].reverse() : part.path).slice(1)];
  }, [start]));
}

/** A branch that ends in the tee of a main: stop at the tee's center. */
const toTee = ({ parts, from }) => [...centerLine(parts.filter((p, i) => !(i === parts.length - 1 && isTee(p))), from.p), center(parts.at(-1))];

/** Straight from fitting to fitting, following the bend of each elbow. */
export const along = (items) => clean(items.reduce((line, inst) => {
  if (isTee(inst) || !line.length) return [...line, ...(isTee(inst) ? [center(inst)] : [...inst.path].reverse())];
  const flip = dist(line.at(-1), inst.path[0]) > dist(line.at(-1), inst.path.at(-1));
  return [...line, ...(flip ? [...inst.path].reverse() : inst.path)];
}, []));

export const flow = (name, kind, pts) => ({ name, kind, pts });

/** Each heater to and from the middle of its pair, and each pump up to that middle. */
function groupFlows({ groups, cold }, first) {
  const tees = cold?.pumpTees;
  return groups.flatMap((g, i) => {
    const start = tees ? center(tees[i]) : first;
    return [
      ...g.units.flatMap((u) => [
        flow(`${u.heater.unit}, cold side`, 'cold', [...centerLine(u.cold.parts, u.cold.from.p), center(g.coldMiddle.inst)].reverse()),
        flow(`${u.heater.unit}, hot side`, 'hot', [...centerLine(u.hot.parts, u.hot.from.p), center(g.hotMiddle.inst)]),
      ]),
      flow(`Pump ${i + 1}`, 'cold', clean([...centerLine([...(tees ? [g.start] : []), ...g.pump.parts, g.corner], start), center(g.coldMiddle.inst)])),
    ];
  });
}

/** The tank side of the loop: straight to the tank, or by way of the loop of main pipe. */
function loopFlows(tanks, loop) {
  const middle = (g) => center(g.hotMiddle.inst);
  if (loop.heated) {
    const { fromTank, heated } = tanks[0];
    const start = centerLine(fromTank.parts, fromTank.from.p);
    const into = centerLine(heated.parts, heated.from.p).reverse();
    return [flow('Tank to pump', 'cold', start), ...groupFlows(loop, start.at(-1)), flow('Heated water to tank', 'hot', clean([middle(loop.groups[0]), ...along(loop.heated), ...into]))];
  }
  return [
    ...groupFlows(loop),
    ...tanks.flatMap((t, i) => [flow(`Tank ${i + 1}, water to pumps`, 'cold', toTee(t.fromTank)), flow(`Tank ${i + 1}, heated water in`, 'hot', toTee(t.heated).reverse())]),
    ...loop.groups.map((g, i) => flow(`Pair ${i + 1}, heated water`, 'hot', [middle(g), center(loop.hot.pumpTees[i])])),
    flow('From tanks', 'cold', along([...[...loop.cold.tankTees].reverse(), ...loop.cold.corners, ...loop.cold.pumpTees])),
    flow('Heated water to tanks', 'hot', along([...loop.hot.pumpTees, ...loop.hot.corners, ...[...loop.hot.tankTees].reverse()])),
  ];
}

export function flowPaths({ tanks, loop, mix, feed, city, back }) {
  const lastTank = tanks.at(-1);
  const cityStart = [...city.parts].reverse();
  const cityIn = clean([...centerLine(cityStart, city.end.p), center(mix.cityTee)]);
  return [
    ...loopFlows(tanks, loop),
    ...tanks.flatMap((t, i) => [flow(`Tank ${i + 1}, cold in`, 'cold', toTee(t.cold).reverse()), flow(`Tank ${i + 1}, hot out`, 'hot', toTee(t.hot))]),
    flow('Hot out main', 'hot', clean([center(lastTank.hot.parts.at(-1)), ...mix.valve.path, ...centerLine(mix.out.parts, mix.out.from.p)])),
    flow('Cold in main', 'cold', along([mix.cityTee, ...feed, (feed.length ? tanks[0] : lastTank).cold.parts.at(-1)])),
    flow('Cold to mixing valve', 'cold', clean([...along([mix.cityTee, ...[...mix.corners].reverse()]), mix.valve.ports.cold.p, center(mix.valve)])),
    flow('City water in', 'cold', cityIn),
    flow('Recirculating line', 'hot', clean([...centerLine([...back.parts].reverse(), back.end.p), center(city.parts.find((p) => p.partId === 'tee_112'))])),
  ];
}

export function stubLabels({ heaters, mix, city, back }) {
  const at = (chain, text, short, kind) => ({ text, short, kind, p: chain.end.p, d: chain.end.d, inst: chain.ids.at(-1) });
  return [
    at(mix.out, 'Hot water to rooms', 'Hot out', 'hot'), at(city, 'City water in', 'City water', 'cold'), at(back, 'Back from rooms', 'Back', 'hot'),
    ...heaters.flatMap((h, i) => [
      at(h.gas, 'Gas', 'Gas', 'gas'), at(h.exhaust, 'Exhaust', 'Exhaust', 'vent'), at(h.intake, 'Air in', 'Air in', 'vent'),
      { text: 'Drain', short: 'Drain', kind: 'condensate', p: h.drain.end, d: [0, -1, 0], inst: h.drain.inst }, at(h.relief, 'Relief', 'Relief', 'drain'),
    ].map((s) => ({ ...s, repeat: i > 0 }))),
  ];
}
