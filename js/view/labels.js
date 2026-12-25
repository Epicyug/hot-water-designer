// Text tags that follow points in the model. Less important tags give way when they would overlap.
import * as THREE from 'three';
import { pickSpot } from './label-spots.js';

const FURNITURE = '#views, #tools, #flow-key'; // tags stay clear of these
const v = new THREE.Vector3();

export function createLabels(stage, holder) {
  const items = new Set();

  function toScreen(point) {
    v.copy(point).project(stage.camera);
    const { clientWidth: w, clientHeight: h } = holder;
    return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h, behind: v.z > 1 };
  }

  function turnArrow(item, at) {
    const tip = toScreen(item.toward());
    item.arrow.style.transform = `rotate(${Math.atan2(tip.y - at.y, tip.x - at.x)}rad)`;
  }
  /** Buttons over the model, measured from the corner the tags are placed from. */
  const furniture = () => {
    const from = holder.getBoundingClientRect();
    return [...document.querySelectorAll(FURNITURE)].map((el) => el.getBoundingClientRect()).map((r) => ({ x: r.x - from.x, y: r.y - from.y, w: r.width, h: r.height }));
  };
  const room = () => ({ w: holder.clientWidth, h: holder.clientHeight });
  function layout() {
    const placed = furniture();
    const size = room();
    const shown = [...items].filter((i) => i.visible).sort((a, b) => b.priority - a.priority);
    const points = shown.map((item) => ({ item, at: toScreen(item.point()) }));
    const seen = new Set(points.filter(({ item, at }) => !at.behind && !item.hidden?.()));
    points.forEach((entry) => {
      const { item, at } = entry;
      if (!item.w) Object.assign(item, { w: item.el.offsetWidth, h: item.el.offsetHeight });
      const spot = seen.has(entry) ? pickSpot(entry, placed, [...seen], size) : null;
      item.el.classList.toggle('off', !spot);
      if (!spot) return;
      placed.push(spot);
      item.el.style.transform = `translate(${spot.x.toFixed(1)}px, ${spot.y.toFixed(1)}px)`;
      if (item.arrow) turnArrow(item, at);
    });
  }
  stage.onDrawn(layout);

  function makeElement({ text, kind, tone, toward }) {
    const el = document.createElement('div');
    el.className = `tag ${kind} ${tone ?? ''} off`;
    const arrow = toward ? document.createElement('span') : null;
    if (arrow) {
      arrow.className = 'arrow';
      arrow.innerHTML = '<svg viewBox="0 0 18 12" width="18" height="12"><path d="M0 4.2h9V0l9 6-9 6V7.800H0z" fill="currentColor"/></svg>';
      el.append(arrow);
    }
    const label = document.createElement('span');
    label.textContent = text;
    el.append(label);
    holder.append(el);
    return { el, arrow, label };
  }

  return {
    clear() { items.forEach((i) => i.el.remove()); items.clear(); },
    /** spec = {text, kind, tone, point: () => Vector3, hidden: () => boolean, toward: () => Vector3, priority} */
    add(spec) {
      const item = { priority: 0, visible: false, ...spec, ...makeElement(spec) };
      items.add(item);
      const setVisible = (on) => {
        item.visible = on;
        item.el.classList.add('off');
        stage.invalidate();
      };
      return {
        setVisible,
        setText(t) { item.label.textContent = t; item.w = 0; stage.invalidate(); },
        remove() { items.delete(item); item.el.remove(); stage.invalidate(); },
      };
    },
  };
}
