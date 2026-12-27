// Where the tanks and the pairs of heaters stand, left to right. The first tank is always at x = 0.
// Who stands where comes from standingGroups in js/plan/config.js, which the drawing uses too.
import { standingGroups } from '../plan/config.js';

/** Room a group needs on each side of the middle of its heaters. */
const reachOf = (tank, bare, s, fromMiddle) => (tank === null ? bare : fromMiddle + s.tank_half_width);

/** `fromMiddle` is how far a tank stands from the middle of its pair. Returns {tanks: [x], middles: [x]}. */
export function standingPlaces(plan, layout, fromMiddle) {
  const s = layout.standing;
  const groups = standingGroups(plan);
  const middles = groups.reduce((all, group, i) => {
    if (i === 0) return [fromMiddle];
    const before = reachOf(groups[i - 1].right, s.heaters_right_of_middle, s, fromMiddle);
    return [...all, all[i - 1] + before + s.gap + reachOf(group.left, s.heaters_left_of_middle, s, fromMiddle)];
  }, []);
  const tanks = groups.flatMap(({ left, right }, i) => [[left, middles[i] - fromMiddle], [right, middles[i] + fromMiddle]]).filter(([tank]) => tank !== null);
  return { middles, tanks: tanks.map(([, x]) => x) };
}

/** Shared: with one or two heaters they stand on the left and the tanks on the right. */
export function sharedPlaces(plan, layout) {
  if (standingGroups(plan)) return standingPlaces(plan, layout, layout.standing.tank_from_middle);
  return { middles: [-layout.pumps.middle_left_of_tank], tanks: Array.from({ length: plan.tanks }, (_, i) => i * layout.tanks.spacing) };
}
