// Renderer, lights, floor, camera and the draw loop.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const FOV = 28;
const FLAT_FOV = 5; // nearly no perspective, so front, side and top read like drawings
const TOOLBAR_LIFT = 0.02; // share of the view kept clear for the buttons at the bottom
const DEPTH = { before: 320, behind: 900 };
const MOVE_MS = 550;
const KEYS = { ArrowLeft: { turn: -0.12 }, ArrowRight: { turn: 0.12 }, ArrowUp: { tilt: -0.1 }, ArrowDown: { tilt: 0.1 }, '+': { zoom: 0.88 }, '=': { zoom: 0.88 }, '-': { zoom: 1.14 } };
const VIEWS = { home: [-0.34, 0.24, 1], front: [0, 0.0001, 1], side: [1, 0.0001, 0], back: [0, 0.0001, -1], left: [-1, 0.0001, 0], top: [0, 1, 0.0001] };

function floorTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  const fade = g.createRadialGradient(256, 256, 60, 256, 256, 256);
  fade.addColorStop(0, 'rgba(255,255,255,.95)');
  fade.addColorStop(0.55, 'rgba(255,255,255,.6)');
  fade.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = fade;
  g.fillRect(0, 0, 512, 512);
  return new THREE.CanvasTexture(c);
}

function addFloor(rig, center, radius) {
  const geo = new THREE.CircleGeometry(radius, 64).rotateX(-Math.PI / 2);
  const glow = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: floorTexture(), transparent: true, depthWrite: false, toneMapped: false }));
  const shade = new THREE.Mesh(geo, new THREE.ShadowMaterial({ opacity: 0.3, color: 0x17303f }));
  glow.position.set(center.x, -0.06, center.z);
  shade.position.set(center.x, -0.02, center.z);
  shade.receiveShadow = true;
  glow.renderOrder = -2;
  shade.renderOrder = -1;
  rig.add(glow, shade);
}

function addLights(rig, box) {
  const c = box.getCenter(new THREE.Vector3());
  const r = box.getSize(new THREE.Vector3()).length() / 2;
  const key = new THREE.DirectionalLight(0xfff4e6, 2.1);
  key.position.set(c.x - r * 0.55, c.y + r * 1.5, c.z + r * 1.1);
  key.target.position.copy(c);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 7;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.12;
  Object.assign(key.shadow.camera, { left: -r * 1.1, right: r * 1.1, top: r * 1.1, bottom: -r * 1.1, near: 1, far: r * 5 });
  const fill = new THREE.DirectionalLight(0xdcebff, 0.55);
  fill.position.set(c.x + r, c.y + r * 0.4, c.z + r * 0.8);
  rig.add(key, key.target, fill);
}

export function createStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // redrawn only when parts change
  renderer.shadowMap.needsUpdate = true;
  const scene = new THREE.Scene();
  const lightRoom = () => { scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture; };
  lightRoom();
  scene.environmentIntensity = 0.72;
  let box = new THREE.Box3(new THREE.Vector3(-50, 0, -50), new THREE.Vector3(50, 80, 50));
  let rig = new THREE.Group();

  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 3000);
  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, { enableDamping: true, dampingFactor: 0.12, minDistance: 6, maxDistance: 6000, zoomToCursor: true, maxPolarAngle: Math.PI * 0.96 });

  const tickers = new Set();
  const after = new Set();
  let dirty = true;
  let labelsDirty = true;
  const invalidate = () => { dirty = labelsDirty = true; };
  const refreshShadows = () => { renderer.shadowMap.needsUpdate = true; invalidate(); };
  // Phones may drop the picture while the page is in the background.
  canvas.addEventListener('webglcontextrestored', () => { lightRoom(); refreshShadows(); });
  controls.addEventListener('change', invalidate);

  /** Floor and lights sized for a new model. */
  function setModel(next) {
    box = next;
    scene.remove(rig);
    rig.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); o.shadow?.dispose?.(); });
    rig = new THREE.Group();
    addFloor(rig, box.getCenter(new THREE.Vector3()), box.getSize(new THREE.Vector3()).length() * 1.1);
    addLights(rig, box);
    scene.add(rig);
    refreshShadows();
  }

  let current = null; // the chosen view, until the person turns the model
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas.parentElement;
    if (!w || !h) return; // another tab is open
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    invalidate();
    if (current) goTo(current.name, current.target, true);
  }

  function placement(name, target = box) {
    const dir = new THREE.Vector3(...VIEWS[name]).normalize();
    const mid = target.getCenter(new THREE.Vector3());
    const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), dir).normalize();
    const up = new THREE.Vector3().crossVectors(dir, right);
    const k = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const pad = camera.aspect < 0.8 ? 1.08 : 1.15;
    const { min, max } = target;
    const distance = [min.x, max.x].flatMap((x) => [min.y, max.y].flatMap((y) => [min.z, max.z].map((z) => new THREE.Vector3(x, y, z).sub(mid))))
      .reduce((far, v) => Math.max(far, v.dot(dir) + (Math.max(Math.abs(v.dot(up)), Math.abs(v.dot(right)) / camera.aspect) * pad) / k), 0);
    const center = mid.clone().addScaledVector(up, -distance * k * 2 * TOOLBAR_LIFT);
    return { target: center, position: center.clone().addScaledVector(dir, distance) };
  }

  /** Change the lens without changing how big things look. */
  function setLens(fov) {
    if (camera.fov === fov) return;
    const ratio = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / Math.tan(THREE.MathUtils.degToRad(fov / 2));
    camera.position.sub(controls.target).multiplyScalar(ratio).add(controls.target);
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  function fitDepth() {
    const d = camera.position.distanceTo(controls.target);
    camera.near = Math.max(1, d - DEPTH.before);
    camera.far = d + DEPTH.behind;
    camera.updateProjectionMatrix();
  }

  let move = null;
  function goTo(name, target, instant = matchMedia('(prefers-reduced-motion: reduce)').matches) {
    setLens(name === 'home' ? FOV : FLAT_FOV);
    current = { name, target };
    const to = placement(name, target);
    move = null;
    if (instant) {
      camera.position.copy(to.position);
      controls.target.copy(to.target);
      controls.update();
      invalidate();
      return;
    }
    move = { t0: performance.now(), from: { target: controls.target.clone(), position: camera.position.clone() }, to };
  }
  // A tap on a part also starts and ends a "turn", so only a real change of the camera counts.
  const turned = new Set();
  const forget = () => { current = null; turned.forEach((f) => f()); };
  let grabbed = null;
  controls.addEventListener('start', () => { move = null; grabbed = camera.position.clone(); });
  controls.addEventListener('change', () => {
    if (!grabbed || !current || camera.position.distanceTo(grabbed) < camera.position.distanceTo(controls.target) * 0.01) return;
    forget();
  });
  canvas.addEventListener('keydown', (e) => {
    const act = KEYS[e.key];
    if (!act) return;
    e.preventDefault();
    move = null;
    forget();
    const s = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    s.set(s.radius * (act.zoom ?? 1), s.phi + (act.tilt ?? 0), s.theta + (act.turn ?? 0)).makeSafe();
    camera.position.setFromSpherical(s).add(controls.target);
    invalidate();
  });

  new ResizeObserver(resize).observe(canvas.parentElement);
  resize();

  function stepMove(now) {
    if (!move) return;
    const t = Math.min(1, (now - move.t0) / MOVE_MS);
    const e = 1 - (1 - t) ** 3;
    camera.position.lerpVectors(move.from.position, move.to.position, e);
    controls.target.lerpVectors(move.from.target, move.to.target, e);
    if (t === 1) move = null;
    invalidate();
  }

  let last = performance.now();
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    stepMove(now);
    controls.update();
    tickers.forEach(({ tick, movesLabels }) => {
      if (!tick(dt)) return;
      dirty = true;
      labelsDirty ||= movesLabels;
    });
    if (!dirty || !canvas.clientWidth) return; // nothing changed, or another tab is open
    dirty = false;
    fitDepth();
    renderer.render(scene, camera);
    if (labelsDirty) after.forEach((f) => f());
    labelsDirty = false;
  });

  /** Both return a function that stops the calls again. */
  const onTick = (tick, movesLabels = true) => { const t = { tick, movesLabels }; tickers.add(t); return () => tickers.delete(t); };
  const onDrawn = (f) => { after.add(f); return () => after.delete(f); };
  return { renderer, scene, camera, controls, canvas, get box() { return box; }, setModel, invalidate, refreshShadows, goTo, onTurned: (f) => turned.add(f), onTick, onDrawn };
}
