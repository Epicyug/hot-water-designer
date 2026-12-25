// Puts parts together end to end. Every part's position comes from the port it
// joins, so sizes in dimensions.json decide where everything lands.
import { sub, scale, dot, neg, cross, along, makeFrame, toWorld, dirToWorld, perp } from './vec.js';
import { primToWorld } from './prims.js';
import { jointOverlap } from './joints.js';
import { buildLocal } from './catalog.js';

/** Collects placed parts and joints. */
export function createAssembly(ctx) {
  return { ctx, instances: [], joints: [], chains: [] };
}

/** Frame that turns a part so its entry port faces the port it joins. */
function matchFrame(entry, ref, into, up) {
  const local = [entry.d, ref, cross(entry.d, ref)];
  const world = [neg(into), up, cross(neg(into), up)];
  const axis = (k) => [0, 1, 2].map((r) => local.reduce((s, l, i) => s + l[k] * world[i][r], 0));
  return { x: axis(0), y: axis(1), z: axis(2) };
}

function register(asm, partId, local, frame, meta) {
  const count = asm.instances.filter((i) => i.partId === partId).length;
  const id = meta.id ?? `${partId}#${count + 1}`;
  if (asm.instances.some((i) => i.id === id)) throw new Error(`Two parts are named ${id}`);
  const pt = (p) => toWorld(frame, p);
  const mapValues = (o, f) => Object.fromEntries(Object.entries(o ?? {}).map(([k, v]) => [k, f(v)]));
  const inst = {
    explode: [0, 0, 0],
    ...meta,
    id,
    partId,
    frame,
    prims: local.prims.map((p) => primToWorld(frame, p)),
    ports: mapValues(local.ports, (p) => ({ ...p, inst: id, p: pt(p.p), d: dirToWorld(frame, p.d) })),
    path: (local.path ?? []).map(pt),
    branchPath: (local.branchPath ?? []).map(pt),
    length: local.length ?? null,
    anchors: mapValues({ ...local.glands, ...local.sockets, ...(local.mouth ? { mouth: local.mouth } : {}), ...(local.conduit ? { conduit: local.conduit } : {}) }, pt),
    handle: local.handle && {
      ...local.handle,
      pivot: pt(local.handle.pivot),
      stem: dirToWorld(frame, local.handle.stem),
      open: dirToWorld(frame, local.handle.open),
    },
  };
  asm.instances.push(inst);
  return inst;
}

/** Place a part at a fixed spot (tank, heater, stand, posts). */
export function placeAt(asm, partId, frame, meta = {}, opts = {}) {
  return register(asm, partId, buildLocal(partId, asm.ctx, opts), frame, meta);
}
/** Place shapes that are not a part from the list (stand, posts, cords). */
export function placeShapes(asm, id, prims, meta) {
  return register(asm, null, { prims, ports: {}, path: [] }, makeFrame([0, 0, 0], [1, 0, 0], [0, 1, 0]), { id, ...meta });
}

export function recordJoint(asm, a, b) {
  asm.joints.push({ a: { inst: a.inst, port: a.name }, b: { inst: b.inst, port: b.name } });
}

/** Join a part to an open port. step = {part, entry, exit, up, ref, opts}. */
export function placeOn(asm, from, step, meta = {}) {
  const local = buildLocal(step.part, asm.ctx, step.opts ?? {});
  const entry = local.ports[step.entry];
  if (!entry) throw new Error(`${step.part} has no port ${step.entry}`);
  const up = step.up ?? perp(from.d);
  if (Math.abs(dot(up, from.d)) > 1e-6) throw new Error(`${step.part}: "up" must be square to the pipe`);
  const axes = matchFrame(entry, step.ref ?? [0, 1, 0], from.d, up);
  const face = along(from.p, from.d, -jointOverlap(from, entry, asm.ctx.npt));
  const turnedEntry = dirToWorld({ ...axes, o: face }, entry.p);
  const inst = register(asm, step.part, local, { ...axes, o: sub(face, turnedEntry) }, { ...meta, entryDir: from.d });
  recordJoint(asm, from, inst.ports[step.entry]);
  return inst;
}

const isPipe = (step) => step.exposed !== undefined || step.fill;

/** Cut length = bare pipe + what goes into the fitting at each end. */
function cutLength(asm, from, step, next) {
  const tubeEnd = { kind: step.opts.kind ?? 'tube', size: step.opts.size };
  const first = jointOverlap(from, tubeEnd, asm.ctx.npt);
  const last = next ? jointOverlap(tubeEnd, buildLocal(next.part, asm.ctx, next.opts ?? {}).ports[next.entry], asm.ctx.npt) : 0;
  return (step.exposed ?? 0) + first + last;
}

function walk(asm, start, steps, fill, meta) {
  return steps.reduce(
    ({ from, placed }, step, i) => {
      const ready = isPipe(step)
        ? { entry: 'a', exit: 'b', ...step, opts: { ...step.opts, length: cutLength(asm, from, step, steps[i + 1]) + (step.fill ? fill : 0) } }
        : step;
      const inst = placeOn(asm, from, ready, meta);
      return { from: ready.exit ? inst.ports[ready.exit] : null, placed: [...placed, inst] };
    },
    { from: start, placed: [] },
  );
}

/**
 * Build a line of parts from an open port. If `closeOn` is given, the step marked
 * fill:true is stretched so the last part lands exactly on that port.
 */
export function runChain(asm, name, start, steps, { closeOn = null, endHeight = null, meta = {} } = {}) {
  const fillAt = steps.findIndex((s) => s.fill);
  const fill = fillAt < 0 ? 0 : solveFill(asm, name, start, steps, fillAt, closeOn, endHeight);
  const { from, placed } = walk(asm, start, steps, fill, { line: name, ...meta });
  if (closeOn) recordJoint(asm, from, closeOn);
  const chain = { name, from: start, ids: placed.map((i) => i.id), end: from, closeOn };
  asm.chains.push(chain);
  return { ...chain, parts: placed, last: placed[placed.length - 1] };
}

function solveFill(asm, name, start, steps, fillAt, closeOn, endHeight) {
  const trial = { ...asm, instances: [...asm.instances], joints: [], chains: [] };
  const { from, placed } = walk(trial, start, steps, 0, {});
  const dir = placed[fillAt].ports.b.d;
  const goal = closeOn
    ? along(closeOn.p, closeOn.d, -jointOverlap(from, closeOn, asm.ctx.npt))
    : [from.p[0], endHeight, from.p[2]];
  const room = dot(sub(goal, from.p), dir);
  const least = asm.ctx.layout.checks.min_exposed;
  if (room < least) {
    throw new Error(`${name}: the parts are ${(least - room).toFixed(2)} in too long for this layout. Change the spacing in layout.json.`);
  }
  return room;
}
