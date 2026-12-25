// Independent checks on the finished layout. Nothing here moves a part.
import { sub, scale, dot, len, along, add, cross, dist } from './vec.js';
import { matchPair, jointOverlap } from './joints.js';
import { distanceTo, surfacePoints, bounds, boundsMeet } from './solids.js';

const isSolid = (p) => !p.mark && !p.fastener && !p.inside;
const ANGLE_LIMIT = 1e-6;

const lookUp = (sys) => new Map(sys.instances.map((i) => [i.id, i]));

function maleDiameterProblem(sys, inst, port) {
  if (!inst.partId || !['npt-m', 'tube', 'pvc'].includes(port.kind)) return null;
  const part = sys.ctx.part(inst.partId);
  const isPipe = part.ports.length === 0 || /nipple/i.test(part.part);
  if (!isPipe) return null;
  const table = { 'npt-m': port.size, tube: `${port.size} tube`, pvc: `${port.size} PVC` }[port.kind];
  const expected = sys.ctx.od(table);
  return Math.abs(part.diameter - expected) > 1e-6 ? `outside diameter ${part.diameter}, expected ${expected}` : null;
}

/** Test one joint: do the ends fit, line up, and go in by the right amount? */
function checkJoint(sys, byId, joint) {
  const [ia, ib] = [byId.get(joint.a.inst), byId.get(joint.b.inst)];
  const [a, b] = [ia.ports[joint.a.port], ib.ports[joint.b.port]];
  const pair = matchPair(a, b);
  const expected = jointOverlap(a, b, sys.ctx.npt);
  const between = sub(a.p, b.p);
  const actual = dot(between, a.d);
  const side = len(sub(between, scale(a.d, actual)));
  const tilt = 1 + dot(a.d, b.d);
  const limit = sys.ctx.layout.checks.joint_tolerance;
  const problems = [
    !pair.ok && pair.reason,
    Math.abs(actual - expected) > limit && `goes in ${actual.toFixed(3)}, should be ${expected.toFixed(3)}`,
    side > limit && `off to the side by ${side.toFixed(3)}`,
    tilt > ANGLE_LIMIT && 'not in line',
    maleDiameterProblem(sys, ia, a),
    maleDiameterProblem(sys, ib, b),
  ].filter(Boolean);
  return { a: joint.a, b: joint.b, size: a.size, type: pair.label, expected, actual, side, problems };
}

export function checkJoints(sys) {
  const byId = lookUp(sys);
  return sys.joints.map((j) => checkJoint(sys, byId, j));
}

/** Ports left open that are not one of the labeled stubs or the known plugs. */
export function openPorts(sys) {
  const used = new Set(sys.joints.flatMap((j) => [`${j.a.inst}/${j.a.port}`, `${j.b.inst}/${j.b.port}`]));
  const known = new Set((sys.openByDesign ?? []).map((o) => `${o.inst}/${o.port}`));
  const isStub = (i, p) => sys.stubs.some((s) => s.inst === i.id && dist(s.p, p.p) < 0.01);
  return sys.instances.flatMap((i) =>
    Object.values(i.ports).filter((p) => !used.has(`${i.id}/${p.name}`) && !known.has(`${i.id}/${p.name}`) && !isStub(i, p) && !['hose', 'anode'].includes(p.name)).map((p) => `${i.id}/${p.name}`),
  );
}

/** Points where two joined parts are allowed to share space: inside the joint only. */
function jointZones(sys, byId, idA, idB) {
  const links = (x, y) => sys.joints.filter((j) => (j.a.inst === x && j.b.inst === y) || (j.a.inst === y && j.b.inst === x));
  return links(idA, idB)
    .map((j) => {
      const a = byId.get(j.a.inst).ports[j.a.port];
      const b = byId.get(j.b.inst).ports[j.b.port];
      return { p: a.p, d: a.d, depth: Math.max(0, jointOverlap(a, b, sys.ctx.npt)), r: 2.5 };
    });
}
const inZone = (z, q) => {
  const s = dot(sub(q, z.p), z.d);
  return s <= 0.06 && s >= -z.depth - 0.06 && len(sub(sub(q, z.p), scale(z.d, s))) <= z.r;
};

const touchesByDesign = (a, b) => (a.cable && !b.partId) || (b.cable && !a.partId) || (a.cable && a.near?.includes(b.id)) || (b.cable && b.near?.includes(a.id)) || a.near?.includes(b.id) || b.near?.includes(a.id);

function deepest(a, b, zones) {
  return a.shapes.reduce((worst, pa) => {
    const near = b.shapes.filter((pb) => boundsMeet(pa.box, pb.box));
    if (!near.length) return worst;
    return pa.points().reduce((w, q) => {
      const depth = -Math.min(...near.map((pb) => distanceTo(pb.prim, q)));
      return depth > w && !zones.some((z) => inZone(z, q)) ? depth : w;
    }, worst);
  }, 0);
}

const around = (boxes) => boxes.reduce((a, b) => a.map(([lo, hi], k) => [Math.min(lo, b[k][0]), Math.max(hi, b[k][1])]), [0, 1, 2].map(() => [Infinity, -Infinity]));

function prepare(sys) {
  return sys.instances.map((i) => {
    const shapes = i.prims.filter(isSolid).map((prim) => {
      let cache = null;
      return { prim, box: bounds(prim), points: () => (cache ??= surfacePoints(prim)) };
    });
    return { ...i, shapes, box: around(shapes.map((s) => s.box)) };
  });
}

/** Every pair of parts that share space outside a joint. */
export function findOverlaps(sys) {
  const byId = lookUp(sys);
  const parts = prepare(sys);
  const limit = sys.ctx.layout.checks.overlap_tolerance;
  return parts.flatMap((a, i) =>
    parts.slice(i + 1).flatMap((b) => {
      if (!boundsMeet(a.box, b.box) || touchesByDesign(a, b)) return [];
      const zones = jointZones(sys, byId, a.id, b.id);
      const depth = Math.max(deepest(a, b, zones), deepest(b, a, zones));
      return depth > limit ? [{ a: a.id, b: b.id, depth }] : [];
    }),
  );
}

function leverPoints({ pivot, stem, open, length, width }, angle) {
  const side = cross(stem, open);
  const dir = add(scale(open, Math.cos(angle)), scale(side, Math.sin(angle)));
  const across = cross(stem, dir);
  return Array.from({ length: 12 }, (_, i) => (length * (i + 1)) / 12).flatMap((t) => [-1, 0, 1].map((k) => add(along(pivot, dir, t), scale(across, (k * width) / 2))));
}

/** Can each lever swing from open to closed? Returns the better of the two directions. */
export function checkHandles(sys) {
  const parts = prepare(sys);
  const need = sys.ctx.layout.checks.handle_clearance;
  return sys.instances.filter((i) => i.handle).map((inst) => {
    // Only shapes the lever could come near: anything farther away is clear by a wide margin.
    const { pivot, length, width } = inst.handle;
    const reach = length + width + need + 1;
    const space = pivot.map((v) => [v - reach, v + reach]);
    const others = parts.filter((p) => p.id !== inst.id && boundsMeet(p.box, space)).flatMap((p) => p.shapes.filter((s) => boundsMeet(s.box, space)));
    const clear = (sign) =>
      Math.min(...Array.from({ length: 10 }, (_, i) => (sign * i * Math.PI) / 18).flatMap((a) => leverPoints(inst.handle, a).map((q) => Math.min(...others.map((o) => distanceTo(o.prim, q))))));
    const clearance = Math.max(clear(1), clear(-1)) - inst.handle.thickness / 2;
    return { id: inst.id, clearance, ok: clearance >= need };
  });
}

/** Lowest point of every part, to catch anything under the floor. */
export const belowFloor = (sys) =>
  sys.instances.flatMap((i) => {
    const low = Math.min(...i.prims.map((p) => bounds(p)[1][0]));
    return low < -0.001 ? [{ id: i.id, low }] : [];
  });

/** Parts not joined to anything and not a support. */
export const floating = (sys) => {
  const joined = new Set(sys.joints.flatMap((j) => [j.a.inst, j.b.inst]));
  return sys.instances.filter((i) => i.partId && !joined.has(i.id) && !['outlet', 'control', 'pan', 'expansion_20'].includes(i.partId)).map((i) => i.id);
};

/** Where along a path a point lies: how far off the line it is, and how far from the start. */
function placeOnPath(pts, q) {
  return pts.slice(1).reduce(({ best, run }, b, i) => {
    const a = pts[i];
    const L = dist(a, b);
    const t = L ? Math.min(L, Math.max(0, dot(sub(q, a), sub(b, a)) / L)) : 0;
    const gap = dist(q, L ? along(a, scale(sub(b, a), 1 / L), t) : a);
    return { best: gap < best.gap ? { gap, s: run + t } : best, run: run + L };
  }, { best: { gap: Infinity, s: 0 }, run: 0 }).best;
}

/** Does each check valve's arrow agree with the way the water is drawn flowing through it? */
export function checkValveArrows(sys) {
  return sys.instances.filter((i) => i.partId?.startsWith('check_')).map((inst) => {
    const matches = sys.flows.map((f) => ({ line: f.name, from: placeOnPath(f.pts, inst.ports.in.p), to: placeOnPath(f.pts, inst.ports.out.p) }))
      .filter(({ from, to }) => from.gap < 0.1 && to.gap < 0.1);
    // Water flows through every one except the spare pump's, so "drawn" must be checked too.
    return { id: inst.id, partId: inst.partId, line: matches[0]?.line ?? null, drawn: matches.length > 0, ok: matches.every(({ from, to }) => to.s > from.s) };
  });
}

export const countParts = (sys) => sys.instances.reduce((all, i) => (i.partId ? { ...all, [i.partId]: (all[i.partId] ?? 0) + 1 } : all), {});

/** Feet of each pipe size in the model. */
export const pipeFeet = (sys) => sys.instances.filter((i) => /^cu_/.test(i.partId ?? '')).reduce((all, i) => ({ ...all, [i.partId]: (all[i.partId] ?? 0) + i.length / 12 }), {});

export const runAllChecks = (sys) => ({
  joints: checkJoints(sys), overlaps: findOverlaps(sys), handles: checkHandles(sys), open: openPorts(sys),
  belowFloor: belowFloor(sys), floating: floating(sys), arrows: checkValveArrows(sys),
});
