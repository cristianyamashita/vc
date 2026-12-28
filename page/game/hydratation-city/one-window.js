// The saved game belongs to one window at a time: the last one that was opened. Two of
// them would write over each other every few seconds, and the older one would take back
// what was bought or earned in the other.
const key = 'vc.hydratationCity.window';

export function soleWindow(onTaken, store = localStorage, target = globalThis) {
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2);
  let claimed = false, lost = false;
  // Asked before every save, because a window that slept may not have heard of the other.
  function holds() {
    if (!claimed || lost) return false;
    const owner = store.getItem(key);
    // Cleared by hand, not taken.
    if (owner === null) store.setItem(key, id);
    else if (owner !== id) {
      lost = true;
      onTaken();
    }
    return !lost;
  }
  target.addEventListener('storage', (e) => {
    if (e.key === key) holds();
  });
  return {
    claim() {
      store.setItem(key, id);
      claimed = true;
    },
    holds,
    get lost() { return lost; },
  };
}
