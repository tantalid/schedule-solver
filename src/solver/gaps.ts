/** FET-style gaps: empty hours strictly between first and last occupied. */

export function gapFlags(occupied: boolean[]): boolean[] {
  const first = occupied.indexOf(true);
  if (first < 0) return occupied.map(() => false);
  let last = first;
  for (let i = occupied.length - 1; i >= first; i--) {
    if (occupied[i]) {
      last = i;
      break;
    }
  }
  return occupied.map((isOn, i) => !isOn && i > first && i < last);
}

export function countGaps(occupied: boolean[]): number {
  return gapFlags(occupied).filter(Boolean).length;
}
