// Center lines for the water animation, and the labeled pipe ends.
import { dist } from './vec.js';

const clean = (pts) => pts.filter((p, i) => i === 0 || dist(p, pts[i - 1]) > 0.02);
const center = (inst) => inst.frame.o;
const isTee = (inst) => /^tee_/.test(inst.partId ?? '');

/** Join part center lines end to end, flipping any that run the other way. Never steps backward. */
function centerLine(parts, start) {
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
const along = (items) => clean(items.reduce((line, inst) => {
  if (isTee(inst)) return [...line, center(inst)];
  const flip = dist(line.at(-1), inst.path[0]) > dist(line.at(-1), inst.path.at(-1));
  return [...line, ...(flip ? [...inst.path].reverse() : inst.path)];
}, []));

export function flowPaths(plan, { tanks, heaters, pumps, joint, heated, mix, city, back }) {
  const flow = (name, kind, pts) => ({ name, kind, pts });
  const lastTank = tanks.at(-1);
  const running = pumps.pumps.slice(0, plan.running);
  const cityStart = [...city.parts].reverse();
  const cityIn = clean([...centerLine(cityStart, city.end.p), center(mix.cityTee)]);
  return [
    ...tanks.flatMap((t, i) => [
      flow(`Tank ${i + 1}, water to pumps`, 'cold', toTee(t.fromTank)),
      flow(`Tank ${i + 1}, heated water in`, 'hot', toTee(t.heated).reverse()),
      flow(`Tank ${i + 1}, cold in`, 'cold', toTee(t.cold).reverse()),
      flow(`Tank ${i + 1}, hot out`, 'hot', toTee(t.hot)),
    ]),
    ...heaters.flatMap((h, i) => [
      flow(`Heater ${i + 1}, cold side`, 'cold', toTee(h.cold).reverse()),
      flow(`Heater ${i + 1}, hot side`, 'hot', toTee(h.hot)),
    ]),
    ...running.map((p, i) => flow(`Pump ${i + 1}`, 'cold', [center(pumps.tees[i]), ...toTee(p)])),
    flow('From tanks', 'cold', along([lastTank.fromTank.parts.at(-1), pumps.corner, pumps.tees[plan.running - 1]])),
    flow('Tank water to heaters', 'cold', along([pumps.outTees[plan.running - 1], joint, heaters[0].cold.last])),
    flow('Heated water to tanks', 'hot', along([heaters[0].hot.last, ...heated, lastTank.heated.parts.at(-1)])),
    flow('Hot out main', 'hot', clean([center(lastTank.hot.parts.at(-1)), ...mix.valve.path, ...centerLine(mix.out.parts, mix.out.from.p)])),
    flow('Cold in main', 'cold', along([mix.cityTee, lastTank.cold.parts.at(-1)])),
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
