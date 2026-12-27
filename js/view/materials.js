// Real-looking finishes, plus the see-through and highlighted versions.
import * as THREE from 'three';
import { FINISHES } from './finishes.js';

const cache = new Map();

/** look = {ghost, glow} */
export function materialFor(name, look = {}) {
  const key = `${name}|${look.ghost ? 'g' : ''}|${look.glow ? 's' : ''}`;
  if (cache.has(key)) return cache.get(key);
  const finish = FINISHES[name];
  if (!finish) throw new Error(`No finish named ${name}`);
  const m = new THREE.MeshPhysicalMaterial(finish);
  if (look.ghost) m.setValues({ transparent: true, opacity: 0.22, depthWrite: false });
  if (look.glow) m.setValues({ emissive: 0x0a84d6, emissiveIntensity: 0.45 });
  cache.set(key, m);
  return m;
}
