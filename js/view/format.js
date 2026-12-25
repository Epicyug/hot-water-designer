// Turns inches into shop-style text, to the nearest 1/16.
const PARTS = 16;

function reduce(top, bottom) {
  return top % 2 === 0 ? reduce(top / 2, bottom / 2) : `${top}/${bottom}`;
}

/** 29.375 -> "29-3/8 in", 0.75 -> "3/4 in", 11 -> "11 in". */
export function inches(n) {
  if (!Number.isFinite(n)) throw new TypeError(`inches() needs a number, got ${n}`);
  const total = Math.round(Math.abs(n) * PARTS);
  const whole = Math.floor(total / PARTS);
  const rest = total % PARTS;
  const pieces = [whole || !rest ? String(whole) : '', rest ? reduce(rest, PARTS) : ''].filter(Boolean);
  return `${n < 0 && total ? '-' : ''}${pieces.join('-')} in`;
}
