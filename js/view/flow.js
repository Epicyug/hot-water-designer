// Cones that travel along the pipe center lines to show which way water moves.
import * as THREE from 'three';

const COLORS = { cold: 0x1477d4, hot: 0xe0321f };
const SPACING = 3; // inches between cones, about
const SPEED = 7; // inches per second
const CONE_RADIUS = 0.36;
const CONE_LENGTH = 1.1;
const CONE_SIDES = 14;

const CONE_AXIS = new THREE.Vector3(0, 1, 0);
const ONE = new THREE.Vector3(1, 1, 1);
// Scratch objects, reused every frame.
const tail = new THREE.Vector3();
const tip = new THREE.Vector3();
const middle = new THREE.Vector3();
const heading = new THREE.Vector3();
const turn = new THREE.Quaternion();
const matrix = new THREE.Matrix4();

/** Points of a path with the distance travelled to reach each one. */
function measurePath(pts) {
  const points = pts.map((p) => new THREE.Vector3(...p));
  const marks = new Float64Array(points.length);
  for (let i = 1; i < points.length; i += 1) marks[i] = marks[i - 1] + points[i].distanceTo(points[i - 1]);
  return { points, marks, total: marks[marks.length - 1] };
}

/** Put `out` at distance s. Starts looking at segment `from`; returns the segment used. */
function pointAt({ points, marks }, s, from, out) {
  let i = from;
  while (i < marks.length - 2 && marks[i + 1] < s) i += 1;
  out.lerpVectors(points[i], points[i + 1], (s - marks[i]) / (marks[i + 1] - marks[i]));
  return i;
}

function createStream(flow, geometry, material) {
  const path = measurePath(flow.pts);
  const run = path.total - CONE_LENGTH;
  const count = Math.max(1, Math.round(run / SPACING));
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.name = `Flow: ${flow.name}`;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  return { path, mesh, count, gap: run / count };
}

/** Both ends of each cone sit on the center line, so cones follow bends. */
function placeCones({ path, mesh, count, gap }, travelled) {
  const shift = travelled % gap;
  let back = 0;
  let front = 0;
  for (let i = 0; i < count; i += 1) {
    const start = i * gap + shift;
    back = pointAt(path, start, back, tail);
    front = pointAt(path, start + CONE_LENGTH, Math.max(front, back), tip);
    middle.lerpVectors(tail, tip, 0.5);
    turn.setFromUnitVectors(CONE_AXIS, heading.subVectors(tip, tail).normalize());
    mesh.setMatrixAt(i, matrix.compose(middle, turn, ONE));
  }
  mesh.instanceMatrix.needsUpdate = true;
}

export function createFlow(sys, stage) {
  const geometry = new THREE.ConeGeometry(CONE_RADIUS, CONE_LENGTH, CONE_SIDES);
  const material = (kind) => new THREE.MeshBasicMaterial({ color: COLORS[kind], toneMapped: false });
  const materials = { cold: material('cold'), hot: material('hot') };
  const streams = sys.flows.map((flow) => createStream(flow, geometry, materials[flow.kind]));
  const group = new THREE.Group();
  group.name = 'Water flow';
  group.visible = false;
  group.add(...streams.map((s) => s.mesh));
  stage.scene.add(group);

  let travelled = 0;
  const place = () => { for (let i = 0; i < streams.length; i += 1) placeCones(streams[i], travelled); };
  place();
  const stop = stage.onTick((dt) => {
    if (!group.visible) return false;
    travelled += SPEED * dt;
    place();
    return true;
  }, false);

  return {
    setVisible(on) {
      group.visible = Boolean(on);
      stage.invalidate();
    },
    dispose() {
      stop();
      stage.scene.remove(group);
      streams.forEach((s) => s.mesh.dispose());
      geometry.dispose();
      Object.values(materials).forEach((m) => m.dispose());
    },
  };
}
