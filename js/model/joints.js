// How two pipe ends join, and how far one goes inside the other.

/** Port kinds that fit together, and which one goes inside. */
const PAIRS = [
  { male: 'npt-m', female: 'npt-f', label: 'NPT thread' },
  { male: 'tube', female: 'press', label: 'press' },
  { male: 'flange', female: 'flange', label: 'bolted flange' },
  { male: 'pvc', female: 'socket', label: 'PVC slip' },
];

export function matchPair(a, b) {
  const pair = PAIRS.find(
    (p) => (p.male === a.kind && p.female === b.kind) || (p.male === b.kind && p.female === a.kind),
  );
  if (!pair) return { ok: false, label: 'mismatch', reason: `${a.kind} cannot join ${b.kind}` };
  if (a.size !== b.size) return { ok: false, label: pair.label, reason: `size ${a.size} against ${b.size}` };
  const male = a.kind === pair.male ? a : b;
  return { ok: true, label: pair.label, male, female: male === a ? b : a };
}

/** Inches one end goes inside the other. Negative = a gasket holds them apart. */
export function jointOverlap(a, b, npt) {
  const m = matchPair(a, b);
  if (!m.ok) return 0;
  if (m.label === 'NPT thread') {
    const size = npt.sizes[a.size];
    if (!size) throw new Error(`No NPT data for size ${a.size}`);
    return size.engagement;
  }
  if (m.label === 'bolted flange') return -(a.gasket ?? b.gasket ?? 0);
  if (!(m.female.insertion > 0)) throw new Error(`No insertion depth for ${m.female.size} ${m.label}`);
  return m.female.insertion;
}
