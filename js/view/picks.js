// Tells a tap from a drag, then finds the part under it.
import * as THREE from 'three';

const CLICK_SLOP = 6;
/** Spots to try around a fingertip, in pixels, when the exact point misses. */
const FINGER = [6, 12].flatMap((d) => [[d, 0], [-d, 0], [0, d], [0, -d], [d, d], [-d, d], [d, -d], [-d, -d]]);

export function listenForPicks(stage, meshes, onPick) {
  const ray = new THREE.Raycaster();
  let down = null;
  let touches = 0;
  stage.canvas.addEventListener('pointerdown', (e) => {
    touches += 1;
    down = touches === 1 && e.button === 0 ? { x: e.clientX, y: e.clientY } : null;
  });
  const lift = () => { touches = Math.max(0, touches - 1); };
  window.addEventListener('pointercancel', lift);
  window.addEventListener('pointerup', (e) => {
    lift();
    const from = down;
    down = null;
    if (!from || Math.hypot(e.clientX - from.x, e.clientY - from.y) > CLICK_SLOP) return;
    const r = stage.canvas.getBoundingClientRect();
    const list = meshes();
    const hitAt = ([dx, dy]) => {
      const [x, y] = [e.clientX - r.left + dx, e.clientY - r.top + dy];
      ray.setFromCamera(new THREE.Vector2((x / r.width) * 2 - 1, 1 - (y / r.height) * 2), stage.camera);
      return ray.intersectObjects(list, false)[0]?.object.userData.id ?? null;
    };
    onPick([[0, 0], ...(e.pointerType === 'touch' ? FINGER : [])].reduce((hit, spot) => hit ?? hitAt(spot), null));
  });
}
