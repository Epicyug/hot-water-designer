// Real-looking finishes, plus the see-through and highlighted versions.
import * as THREE from 'three';

const metal = (color, roughness, extra = {}) => ({ color, metalness: 1, roughness, ...extra });
const paint = (color, roughness = 0.45, extra = {}) => ({ color, metalness: 0, roughness, clearcoat: 0.35, clearcoatRoughness: 0.35, ...extra });
const plastic = (color, roughness = 0.55) => ({ color, metalness: 0, roughness });

const FINISHES = {
  copper: metal(0xdc9068, 0.3), brass: metal(0xdcbc6c, 0.3), brassThread: metal(0xb08a3a, 0.48),
  bronze: metal(0xcba06a, 0.42), bronzeThread: metal(0x9a6d36, 0.52),
  iron: metal(0x3b3f44, 0.62), ironThread: metal(0x4c5157, 0.55),
  steel: metal(0xb9bfc5, 0.34), steelDark: metal(0x6f787f, 0.5), stainless: metal(0xd3d8dc, 0.2), nut: metal(0xe2e6e9, 0.16),
  pvc: plastic(0xf3f3ee, 0.5), collar: plastic(0xd9dcdc, 0.6),
  jacket: paint(0xc9d3d9, 0.42), jacketTop: paint(0xb4c0c8, 0.42), plinth: plastic(0x39434b, 0.8),
  heaterBody: paint(0xdfe3e4, 0.4), heaterFront: paint(0xf0f2f2, 0.35), display: { color: 0x111a20, metalness: 0.2, roughness: 0.15 },
  pumpRed: paint(0xa92a22, 0.42), pumpBox: paint(0x2a3137, 0.5),
  pumpDark: paint(0x2b3238, 0.45),
  pipeHot: paint(0xc8321f, 0.38), pipeCold: paint(0x1f68b8, 0.38), pipeGas: paint(0xf0bd0c, 0.42), pipeGasThread: metal(0x4c5157, 0.55),
  pipeCondensate: paint(0x2f9a9e, 0.45), pipeRelief: paint(0x868d92, 0.5),
  gasket: plastic(0x1c1c1c, 0.9), insulator: plastic(0xc9702a, 0.7),
  leverRed: paint(0xc7291e, 0.5), leverBlue: paint(0x1f63b0, 0.5), leverYellow: paint(0xe8b80f, 0.5), leverBlack: plastic(0x1d2226, 0.5),
  arrow: plastic(0x0b5fc2, 0.4), cable: plastic(0xd98a1d, 0.6), cableGray: plastic(0x2f363c, 0.6),
  stand: paint(0x5d6b75, 0.55), expansionBlue: paint(0x2f6da6, 0.4), seam: paint(0x275b8b, 0.45),
  controlBody: paint(0x4b565e, 0.5), socket: plastic(0x30383e, 0.5), outletBox: plastic(0x6b7780, 0.6), outletPlate: plastic(0xf7f7f4, 0.4),
};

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
