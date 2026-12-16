/** Which editor a low-level design problem opens on: a program of one's own, or the checked one. */
export type Way = 'own' | 'checked';
const KEY = 'odyssey:lld-way';

export function readWay(): Way {
  try {
    return localStorage.getItem(KEY) === 'checked' ? 'checked' : 'own';
  } catch {
    return 'own';
  }
}

export function writeWay(way: Way): void {
  try {
    localStorage.setItem(KEY, way);
  } catch {
    // Not kept: the next visit opens the usual one.
  }
}
