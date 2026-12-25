// Turns the size text in dimensions.json into a plain size and a port kind.

const NUMBER = /^(\d+(?:-\d+\/\d+)?|\d+\/\d+)(?=\s|$)/;

export function nominal(text) {
  const m = NUMBER.exec(text);
  return m ? m[1] : text;
}

export function kindOf({ size, type }) {
  if (type === 'press') return 'press';
  if (type === 'flange') return 'flange';
  if (type === 'socket') return 'socket';
  if (size.includes('PVC')) return type === 'female' ? 'socket' : 'pvc';
  if (size.includes('hose')) return 'hose';
  if (size.includes('NPT')) return type === 'male' ? 'npt-m' : 'npt-f';
  return type;
}
