// Decides where a tag goes. Plain numbers only, so it can be tested without a browser.

const GAP = 3;
const EDGE = 2;
const MUST_SHOW = 80; // from this priority up, a tag may cover the point of another one

const hits = (a, b) => a.x < b.x + b.w + GAP && a.x + a.w + GAP > b.x && a.y < b.y + b.h + GAP && a.y + a.h + GAP > b.y;
const inside = (s, room) => s.x >= EDGE && s.y >= EDGE && s.x + s.w <= room.w - EDGE && s.y + s.h <= room.h - EDGE;
const covers = (s, p) => p.x > s.x && p.x < s.x + s.w && p.y > s.y && p.y < s.y + s.h;

/** Tags sit beside their point; they try a few spots before giving up. */
function spotsFor(item, at) {
  const { w, h } = item;
  if (item.kind === 'dim' || item.kind === 'measure') return [{ x: at.x - w / 2, y: at.y - h / 2, w, h }];
  return [
    { x: at.x + 8, y: at.y - h / 2, w, h }, { x: at.x - w - 8, y: at.y - h / 2, w, h },
    { x: at.x + 8, y: at.y + 2, w, h }, { x: at.x - w - 8, y: at.y + 2, w, h },
    { x: at.x - w / 2, y: at.y - h - 10, w, h }, { x: at.x - w / 2, y: at.y + 10, w, h },
  ];
}

/** Best is a free spot that does not sit on another named part, which would name the wrong one. */
export function pickSpot({ item, at }, placed, others, room) {
  const free = spotsFor(item, at).filter((s) => inside(s, room) && !placed.some((p) => hits(s, p)));
  const clear = free.find((s) => !others.some((o) => o.item !== item && o.item.priority >= item.priority && covers(s, o.at)));
  return clear ?? (item.priority >= MUST_SHOW ? free[0] : undefined);
}
