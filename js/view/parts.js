// One Three.js group per placed part, and how each looks in every mode.
import * as THREE from 'three';
import { geometriesFor } from './geometry.js';
import { materialFor } from './materials.js';

const EASE = 7;

function buildGroup(inst) {
  const group = new THREE.Group();
  geometriesFor(inst.prims).forEach(({ mat, geometry }) => {
    const mesh = new THREE.Mesh(geometry, materialFor(mat));
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData = { id: inst.id, mat };
    group.add(mesh);
  });
  return group;
}

/** Simple stand-ins for the tanks and heaters, to tell when a tag is hidden behind one. */
function createBlockers(sys, offset) {
  const ray = new THREE.Raycaster();
  const [tank, heater] = [sys.ctx.part('tank'), sys.ctx.part('heater')];
  const shapes = {
    tank: [new THREE.CylinderGeometry(tank.diameter / 2 - 0.5, tank.diameter / 2 - 0.5, tank.height - 1, 24), new THREE.Vector3(0, tank.height / 2, 0)],
    heater: [new THREE.BoxGeometry(heater.width - 1, heater.height - 1, heater.length - 1), new THREE.Vector3(0, heater.height / 2, heater.length / 2)],
  };
  const blockers = sys.instances.filter((i) => shapes[i.partId]).map((inst) => {
    const [geometry, shift] = shapes[inst.partId];
    return { id: inst.id, mesh: new THREE.Mesh(geometry), at: new THREE.Vector3(...inst.frame.o).add(shift) };
  });
  const toPoint = new THREE.Vector3();
  const isBlocked = (point, ownId, camera) => {
    toPoint.copy(point).sub(camera.position);
    ray.near = 0;
    ray.far = toPoint.length() - 0.5;
    ray.set(camera.position, toPoint.normalize());
    return blockers.some(({ id, mesh, at }) => {
      if (id === ownId) return false;
      mesh.position.copy(at).add(offset(id));
      mesh.updateMatrixWorld();
      return ray.intersectObject(mesh, false).length > 0;
    });
  };
  return { isBlocked, dispose: () => Object.values(shapes).forEach(([g]) => g.dispose()) };
}

export function createParts(sys, stage) {
  const groups = new Map(sys.instances.map((i) => [i.id, buildGroup(i)]));
  const root = new THREE.Group();
  root.add(...groups.values());
  stage.scene.add(root);
  let mode = { flow: false, exploded: false, selected: null };
  let spread = 0;

  function paint() {
    sys.instances.forEach((inst) => {
      const g = groups.get(inst.id);
      g.visible = !(mode.exploded && inst.cable);
      const look = { ghost: mode.flow && inst.path.length > 0, glow: mode.selected === inst.id };
      g.children.forEach((m) => {
        m.material = materialFor(m.userData.mat, look);
        m.castShadow = !look.ghost;
      });
    });
    stage.refreshShadows();
  }
  const stop = stage.onTick((dt) => {
    const goal = mode.exploded ? 1 : 0;
    if (spread === goal) return false;
    const next = spread + (goal - spread) * Math.min(1, dt * EASE);
    spread = Math.abs(next - goal) < 0.002 ? goal : next;
    sys.instances.forEach((i) => groups.get(i.id).position.set(...i.explode.map((k) => k * spread)));
    stage.refreshShadows();
    return true;
  });
  const offset = (id) => groups.get(id).position;
  const blockers = createBlockers(sys, offset);

  return {
    /** True when a tank or heater stands between the camera and this point. */
    isHidden: (point, id) => blockers.isBlocked(point, id, stage.camera),
    setMode(change) { mode = { ...mode, ...change }; paint(); },
    offset,
    isShown: (id) => groups.get(id).visible,
    meshes: () => [...groups.values()].filter((g) => g.visible).flatMap((g) => g.children),
    explodedBox() {
      const box = new THREE.Box3();
      sys.instances.filter((i) => !i.cable).forEach((i) => {
        const b = new THREE.Box3().setFromObject(groups.get(i.id));
        box.union(b.translate(new THREE.Vector3(...i.explode).multiplyScalar(1 - spread)));
      });
      return box;
    },
    dispose() {
      stop();
      stage.scene.remove(root);
      groups.forEach((g) => g.children.forEach((m) => m.geometry.dispose()));
      blockers.dispose();
    },
  };
}
