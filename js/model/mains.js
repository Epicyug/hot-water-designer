// Pieces the big pipes are made of: straight runs between fittings that are already
// in place, corners at a set distance, and the capped ends kept for later.
import { sub, dot, len } from './vec.js';
import { placeOn, recordJoint, runChain } from './assembly.js';
import { buildLocal } from './catalog.js';
import { jointOverlap } from './joints.js';
import { HOUSE_MAIN } from './main-parts.js';
import { ab, pipeStep, SIZE } from './steps.js';

/** One straight pipe between two open ports that face each other. */
export function bridge(asm, a, b, part, mat, meta) {
  const gap = sub(b.p, a.p);
  const exposed = dot(gap, a.d);
  const least = asm.ctx.layout.checks.min_exposed;
  if (exposed < least) throw new Error(`${meta.line}: the fittings are ${(least - exposed).toFixed(2)} in too close together. Change the spacing in layout.json.`);
  const tubeEnd = { kind: 'tube', size: SIZE[part] };
  const length = exposed + jointOverlap(a, tubeEnd, asm.ctx.npt) + jointOverlap(tubeEnd, b, asm.ctx.npt);
  const pipe = placeOn(asm, a, { part, entry: 'a', opts: { length, size: SIZE[part], mat } }, meta);
  recordJoint(asm, pipe.ports.b, b);
  return pipe;
}

/** A pipe, then a fitting whose center lands `distance` from the open port. */
export function fittingAt(asm, from, distance, step, mat, meta, pipe = 'cu_2') {
  const face = len(buildLocal(step.part, asm.ctx, step.opts ?? {}).ports[step.entry].p);
  const exposed = distance - face;
  const least = asm.ctx.layout.checks.min_exposed;
  if (exposed < least) throw new Error(`${meta.line}: no room for a fitting ${distance.toFixed(1)} in along. Change the spacing in layout.json.`);
  return runChain(asm, meta.line, from, [pipeStep(pipe, exposed, mat), step], { meta }).last;
}
export const cornerAt = (asm, from, distance, exitDir, mat, meta, { elbow, pipe } = HOUSE_MAIN) => fittingAt(asm, from, distance, ab(elbow, { up: exitDir }), mat, meta, pipe);
export const smallCornerAt = (asm, from, distance, exitDir, mat, meta) => fittingAt(asm, from, distance, ab('ell_1', { up: exitDir }), mat, meta, 'cu_1');

/** Join neighboring tees with straight pipe. Tees run from low to high along run_a to run_b. */
export const joinTees = (asm, tees, mat, meta, { pipe } = HOUSE_MAIN) => tees.slice(1).map((tee, i) => bridge(asm, tees[i].ports.run_b, tee.ports.run_a, pipe, mat, meta));

/** Part 14: a shutoff and a cap, so more can be added later without draining the system. */
export function cappedEnd(asm, from, mat, meta, { pipe, valve, cap, stem } = HOUSE_MAIN) {
  const s = asm.ctx.layout.mains;
  return runChain(asm, meta.line, from, [
    pipeStep(pipe, s.capped_end_exposed, mat), ab(valve, { up: stem }), pipeStep(pipe, s.cap_exposed, mat), { part: cap, entry: 'a' },
  ], { meta });
}

/** How far a point lies from an open port, measured the way the port faces. */
export const reach = (port, p) => dot(sub(p, port.p), port.d);
