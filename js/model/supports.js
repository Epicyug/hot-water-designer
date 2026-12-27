// Stands, outlets, controls and cords. Drawn so nothing floats: most are not parts from the list.
import { add, along, makeFrame, pathLength } from './vec.js';
import { box, tube } from './prims.js';
import { post } from './shapes-equipment.js';
import { controlBox } from './shapes-mains.js';
import { placeAt, placeShapes } from './assembly.js';
import { RIGHT, UP } from './steps.js';

export const drawn = (name, note) => ({ name, note, line: 'Supports' });
const NOT_REAL = 'Drawn to show where power goes. Not a real length.';

export function heaterStand(asm, heater, outletX) {
  const s = asm.ctx.layout.stand;
  const [cx, bottom, back] = heater.frame.o;
  const h = s.post_size / 2;
  const z = back - s.plate_gap - h;
  const top = bottom + asm.ctx.part('heater').height;
  const bars = [bottom + s.bar_from_case_edge, top - s.bar_from_case_edge];
  const sides = [-1, 1].map((k) => cx + (k * s.post_spacing) / 2);
  const footZ = z + s.foot_forward - s.foot_length / 2;
  const arm = [sides[1] + h, outletX];
  return placeShapes(asm, `stand-${heater.id}`, [
    ...sides.flatMap((x) => [
      box('stand', [x, (top + s.post_size) / 2, z], [h, (top - s.post_size) / 2, h]),
      box('stand', [x, h, footZ], [h, h, s.foot_length / 2]),
      ...bars.map((y) => box('stand', [x, y, back - s.plate_gap / 2], [h * 0.8, h, s.plate_gap / 2])),
    ]),
    ...bars.map((y) => box('stand', [cx, y, z], [s.post_spacing / 2 - h, h * 0.7, h * 0.7])),
    box('stand', [(arm[0] + arm[1]) / 2, bottom + 12, z], [(arm[1] - arm[0]) / 2, h * 0.7, h * 0.7]),
  ], { ...drawn('Heater stand', 'Simple stand so the heater is not floating. Not a real product.'), unit: heater.unit });
}

/** Smooth cord through a few points. */
function cord(points, n = 12) {
  const P = [points[0], ...points, points[points.length - 1]];
  return points.slice(1).flatMap((_, i) =>
    Array.from({ length: i === points.length - 2 ? n + 1 : n }, (__, k) => {
      const t = k / n;
      const [a, b, c, d] = P.slice(i, i + 4);
      return [0, 1, 2].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3));
    }),
  );
}
export function drawCord(asm, id, name, pts, mat, near, note = NOT_REAL) {
  const line = cord(pts);
  return placeShapes(asm, id, [tube(mat, line, asm.ctx.look.cable_radius)], { ...drawn(name, note), cable: true, cableLength: pathLength(line), near: near.map((n) => n.id) });
}

/** Stand, outlet and cord for one heater. */
export function heaterPower(asm, heater) {
  const part = asm.ctx.part('heater');
  const [x, bottom, back] = heater.frame.o;
  const outletX = x + part.width / 2 + 3.2;
  heaterStand(asm, heater, outletX);
  const s = asm.ctx.layout.stand;
  const outlet = placeAt(asm, 'outlet', makeFrame([outletX, bottom + 9.75, back - s.plate_gap - s.post_size * 0.15], RIGHT, UP), { line: 'Power', unit: heater.unit });
  const plug = outlet.anchors.bottom;
  const under = [x + part.width * 0.44, bottom, back + 6.5];
  drawCord(asm, `cord-${heater.id}`, 'Power cord to heater', [plug, add(plug, [0, 0, 1.4]), [plug[0], bottom + 2, back + 5], [plug[0] - 0.8, bottom - 2.5, back + 6.3], [under[0], under[1] - 1.6, under[2]], under], 'cable', [outlet, heater]);
}

/** Part 13 hangs between two neighbors, behind the pipes. */
export function linkCable(asm, a, b) {
  const half = asm.ctx.part('heater').width / 2 - 1;
  const [p, q] = [add(a.frame.o, [half, 0, 0.7]), add(b.frame.o, [-half, 0, 0.7])];
  const mid = [(p[0] + q[0]) / 2, p[1] - 4, p[2]];
  drawCord(asm, `link-${a.id}`, 'Heater link cable, REU-CSA-C1', [p, add(p, [0.6, -2, 0]), mid, add(q, [-0.6, -2, 0]), q], 'cableGray', [a, b], 'Part 13. Lets the heaters work as a team. The real cable is 10 ft.');
}

/** The way of a cord to one pump. Direct: behind the pump. With main pipes: between the runs of the loop, then forward over the pump. */
function cordWay(asm, plan, out, leave, into, behind, i) {
  const { electrical: e, loop } = asm.ctx.layout;
  if (plan.direct) {
    const y = e.pump_cord_height + i;
    return [[Math.min(out[0] - 4, into[0] + 6), y, behind], [into[0] + 3, y, behind], [into[0], into[1] + 5, into[2] - 5]];
  }
  const y = loop.cord_height + i * loop.cord_apart;
  const turn = Math.sign(into[0] - out[0]);
  return [[out[0] + leave[0] * 3 + turn * 2, y + 4, loop.cord_depth - 4], [out[0] + turn * 8, y, loop.cord_depth], [into[0] - turn * 4, y, loop.cord_depth], [into[0], y, into[2] - 5], [into[0], y - 6, into[2]]];
}

function pumpCords(asm, plan, from, leave, source, pumps) {
  const e = asm.ctx.layout.electrical;
  pumps.forEach((pump, i) => {
    const into = pump.anchors.conduit;
    const behind = pump.frame.o[2] - e.pump_cord_behind;
    const out = add(from, [0, leave[0] ? i * 1.2 : 0, 0]);
    drawCord(asm, `cord-pump-${i + 1}`, `Power to pump ${i + 1}`, [out, add(out, leave), ...cordWay(asm, plan, out, leave, into, behind, i), add(into, [0, 1.6, 0]), into], 'cable', [source, pump],
      plan.pumps > 1 ? 'The pump control turns this pump on and off.' : 'The aquastat turns the pump on and off.');
  });
}

/** One post with the outlet, the aquastat and, with two or more pumps, the pump control. */
export function controls(asm, plan, pumps, well, recirc) {
  const e = asm.ctx.layout.electrical;
  const x = -e.control_left_of_tank;
  const z = e.control_z;
  const front = z + e.post_size / 2;
  const shared = plan.pumps > 1;
  const aquaTop = e.aquastat_height + asm.ctx.part('control').height;
  const height = shared ? e.pump_control_height + e.pump_control[1] : aquaTop;
  const stand = placeShapes(asm, 'post-control', post(e.post_size, e.base_size, height).map((q) => ({ ...q, c: add(q.c, [x, 0, z]) })), drawn('Control post', 'Simple post so the boxes are not floating. Not a real product.'));
  const at = (h) => makeFrame([x, h, front], RIGHT, UP);
  const outlet = placeAt(asm, 'outlet', at(e.outlet_height), { line: 'Power' });
  const aquastat = placeAt(asm, 'control', at(e.aquastat_height), { line: 'Power' });
  const box = shared && placeShapes(asm, 'pump-control', controlBox(e.pump_control, [x, e.pump_control_height, front]), {
    name: 'Pump control', note: 'Part 16. Turns on every pump when the aquastat calls for heat. No model is picked, so this box is only a stand-in.', line: 'Power', label: 'Pump control', near: [stand.id],
  });
  const plug = outlet.anchors.top;
  const power = aquastat.anchors.power;
  drawCord(asm, 'cord-control', 'Power cord to aquastat', [plug, add(plug, [0, 0, 1.2]), add(plug, [-1.7, 2, 1]), add(power, [-0.3, -1.4, 0]), power], 'cable', [outlet, aquastat]);
  // With two or more pumps the cords leave the side of the pump control, clear of the aquastat below it.
  const [source, from, leave] = shared ? [box, [x + e.pump_control[0] / 2, e.pump_control_height + 1, front + 2], [1, 0, 0]] : [aquastat, aquastat.anchors.pump, [0, -1.5, 0]];
  if (shared) {
    const a = add(aquastat.frame.o, [0.7, asm.ctx.part('control').height, 1]);
    drawCord(asm, 'cord-signal', 'Aquastat to pump control', [a, [a[0], (a[1] + e.pump_control_height) / 2, a[2]], [a[0], e.pump_control_height, a[2]]], 'cableGray', [aquastat, box], 'Tells the pump control when the tank needs heat.');
  }
  pumpCords(asm, plan, from, leave, source, pumps);
  const second = placeAt(asm, 'outlet', at(e.outlet_height - 7), { line: 'Power' });
  const from2 = second.anchors.top;
  const into = recirc.anchors.conduit;
  drawCord(asm, 'cord-recirc', 'Power cord to recirculating pump', [from2, add(from2, [0, 0, 1.2]), add(from2, [-4, 1, -1]), add(into, [3, 3.5, 2]), add(into, [0, 1.5, 0]), into], 'cable', [second, recirc]);
  const mouth = well.anchors.mouth;
  const out = well.ports.tank.d.map((v) => -v);
  const s = aquastat.anchors.sensor;
  drawCord(asm, 'cord-sensor', 'Temperature sensor cable', [s, add(s, [0.6, -2.5, 0.2]), add(s, [4.5, -13, 3]), along(mouth, out, 3.5), mouth], 'cableGray', [aquastat, well], 'The sensor sits inside the well in tank 1.');
}
