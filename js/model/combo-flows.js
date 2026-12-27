// Individual Combo: center lines for the water animation. Each path goes on inside the tank and the heater,
// because there no tee joins them: the water really turns around in there.
import { along as beyond, lerp } from './vec.js';
import { along, center, centerLine, clean, flow } from './flows.js';
import { UP } from './steps.js';

const back = (list) => [...list].reverse();
/** The point on the center line of the tank at the height of a port. */
const axisAt = ({ tank }, port) => [tank.frame.o[0], tank.ports[port].p[1], tank.frame.o[2]];
const INSIDE_HEATER = 8;

function unitFlows(unit, i, coldParts, hotParts) {
  const name = `Unit ${i + 1}`;
  const { fromTank, heated, pump, corner, riser, level, heater } = unit;
  const [coldPort, hotPort] = [heater.cold.from.p, heater.hot.from.p];
  const [coldIn, hotIn] = [coldPort, hotPort].map((p) => beyond(p, UP, INSIDE_HEATER));
  const turn = lerp(coldIn, hotIn, 0.5);
  const toHeater = centerLine([...fromTank.parts, ...pump.parts, corner, riser, ...back(heater.cold.parts)], fromTank.from.p);
  const toTank = centerLine([...heater.hot.parts, level, ...back(heated.parts)], hotPort);
  return [
    flow(`${name}, tank to heater`, 'cold', clean([axisAt(unit, 'to_pump'), ...toHeater, coldIn, turn])),
    flow(`${name}, heater to tank`, 'hot', clean([turn, hotIn, ...toTank, axisAt(unit, 'hot_return')])),
    flow(`${name}, cold in`, 'cold', clean([...along(coldParts), axisAt(unit, 'cold_in'), axisAt(unit, 'to_pump')])),
    flow(`${name}, hot out`, 'hot', clean([axisAt(unit, 'hot_return'), ...back(along(hotParts))])),
  ];
}

export function comboFlows(units, shared, recirc) {
  const { hot, cold, tops, hotTee, coldTee, hotTees, coldTees, cityTee, out, city } = shared;
  const from = (i) => ({ cold: [coldTee, coldTees?.[i], tops?.[i]].filter(Boolean), hot: [hotTee].filter(Boolean) });
  const meets = coldTee ?? cityTee;
  const recircTee = city.parts.find((p) => p.partId === 'tee_112');
  return [
    ...units.flatMap((u, i) => unitFlows(u, i, [...from(i).cold, ...back(cold[i].parts)], [...from(i).hot, ...back(hot[i].parts)])),
    ...(meets ? [flow('City water in', 'cold', clean([...along(back(city.parts)), center(meets)]))] : []),
    ...(cityTee ? [flow('Cold in main', 'cold', along([cityTee, ...coldTees]))] : []),
    ...(meets ? [flow('Hot out main', 'hot', [...along(hotTees ?? [hotTee]), out.end.p])] : []),
    flow('Recirculating line', 'hot', clean([...centerLine(back(recirc.parts), recirc.end.p), center(recircTee)])),
  ];
}
