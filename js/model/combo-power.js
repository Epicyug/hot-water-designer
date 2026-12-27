// Individual Combo: what stands beside each unit. Its expansion tank, and a post with its outlet and aquastat.
import { add, along, lerp, makeFrame, scale } from './vec.js';
import { arc, tube } from './prims.js';
import { post } from './shapes-equipment.js';
import { placeAt, placeShapes, runChain } from './assembly.js';
import { drawCord, drawn } from './supports.js';
import { ab, DOWN, LEFT, PIPE, RIGHT, UP } from './steps.js';

/** The ST-42V stands on the floor and takes its pipe through the base. The cold line is low, so the pipe only steps down. */
export function unitExpansion(asm, tee, { expansionSide: side, meta: { unit } }) {
  const meta = { line: 'Expansion tank', unit };
  const chain = runChain(asm, meta.line, tee.ports.branch, [ab('nip_34x2'), ab('ball_34', { up: UP })], { meta });
  const { p } = chain.end;
  const tank = placeAt(asm, 'expansion_20', makeFrame([p[0] + side[0] * asm.ctx.layout.combo.expansion_from_valve, 0, p[2]], RIGHT, UP), meta);
  const low = 1.6;
  const r = (p[1] - low) / 2;
  const [down, level] = [along(along(p, side, 1), DOWN, r), along(along(p, side, 1 + 2 * r), DOWN, r)];
  const inside = asm.ctx.part('expansion_20').diameter / 2 - 2;
  const end = along([tank.frame.o[0], low, p[2]], side, -inside);
  const pts = [along(p, side, -0.55), ...arc(down, UP, side, r), ...arc(level, scale(side, -1), DOWN, r).slice(1), end];
  placeShapes(asm, `expansion-pipe-${tank.id}`, [tube(PIPE.cold, pts, asm.ctx.od('3/4 tube') / 2)], {
    name: 'Pipe to the expansion tank, 3/4 in', note: 'Not on your drawing. This tank stands on the floor and its connection is in the base, so it needs this extra pipe.', ...meta, near: [chain.last.id, tank.id],
  });
  return { chain, tank };
}

function placePost(asm, id, name, [x, z], height) {
  const e = asm.ctx.layout.electrical;
  return placeShapes(asm, id, post(e.post_size, e.base_size, height).map((q) => ({ ...q, c: add(q.c, [x, 0, z]) })), drawn(name, 'Simple post so the boxes are not floating. Not a real product.'));
}

/** The aquastat of this unit reads its own tank and turns its own pump on and off. */
export function unitControls(asm, index, { tank, toHeater, well, pump, meta: { unit } }) {
  const e = asm.ctx.layout.electrical;
  const n = index + 1;
  const x = tank.frame.o[0] + toHeater[0] * asm.ctx.layout.combo.post_from_tank;
  const meta = { line: 'Power', unit };
  placePost(asm, `post-control-${n}`, 'Control post', [x, e.control_z], e.aquastat_height + asm.ctx.part('control').height);
  const at = (h) => makeFrame([x, h, e.control_z + e.post_size / 2], RIGHT, UP);
  const outlet = placeAt(asm, 'outlet', at(e.outlet_height), meta);
  const aquastat = placeAt(asm, 'control', at(e.aquastat_height), meta);
  const plug = outlet.anchors.top;
  const { power, pump: out, sensor } = aquastat.anchors;
  drawCord(asm, `cord-control-${n}`, 'Power cord to aquastat', [plug, add(plug, [0, 0, 1.2]), add(plug, [-1.7, 2, 1]), add(power, [-0.3, -1.4, 0]), power], 'cable', [outlet, aquastat]);

  const motor = pump.parts.find((p) => p.partId === 'pump');
  const into = motor.anchors.conduit;
  const over = add(into, [0, 8, 0]);
  drawCord(asm, `cord-pump-${n}`, `Power to pump ${n}`, [out, add(out, [0, -1.5, 0]), lerp(add(out, [0, -8, 4]), over, 0.5), over, add(into, [0, 1.6, 0]), into], 'cable', [aquastat, motor], 'The aquastat turns the pump on and off.');

  const mouth = well.anchors.mouth;
  const front = scale(well.ports.tank.d, -1);
  const pull = along(mouth, front, 3.5);
  // From the far side the cable goes around the front of the tank, over the pipe at the low port.
  const around = Math.sign(mouth[0] - tank.frame.o[0]) === toHeater[0] ? [lerp(add(sensor, [0, -6, 4]), pull, 0.5)]
    : [add(sensor, [0, -10, 7]), [tank.frame.o[0] + 13, 20, mouth[2] + 6], [tank.frame.o[0], 17, mouth[2] + 6]];
  drawCord(asm, `cord-sensor-${n}`, 'Temperature sensor cable', [sensor, add(sensor, [0, -2.5, 2.5]), ...around, pull, mouth], 'cableGray', [aquastat, well], `The sensor sits inside the well in tank ${n}.`);
}

/** The recirculating pump is behind the tanks, so it has its own post and outlet there. */
export function recircPower(asm, recirc) {
  const e = asm.ctx.layout.electrical;
  const into = recirc.anchors.conduit;
  const x = recirc.frame.o[0];
  const z = recirc.frame.o[2] + asm.ctx.layout.combo.recirc_post_forward;
  placePost(asm, 'post-recirc', 'Outlet post', [x, z], e.outlet_height + asm.ctx.part('outlet').height);
  const outlet = placeAt(asm, 'outlet', makeFrame([x, e.outlet_height, z - e.post_size / 2], LEFT, UP), { line: 'Power' });
  const plug = outlet.anchors.top;
  const top = add(into, [0, 4, 0]);
  drawCord(asm, 'cord-recirc', 'Power cord to recirculating pump', [plug, add(plug, [0, 0, -1.2]), [x, (plug[1] + top[1]) / 2, plug[2] - 1.5], top, add(into, [0, 1.5, 0]), into], 'cable', [outlet, recirc]);
}
