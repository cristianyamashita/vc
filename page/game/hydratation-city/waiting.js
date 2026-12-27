// While a room or the inside of a car is being prepared, the last picture stays
// and a bar shows how far it is. view.js asks the browser for the shaders, and
// this decides when to draw. No Three.js here.

// What is on the screen: a kind of room, a kind of cabin, a kind of open house
// or the street. Each has materials of its own, and the street is ready from the
// start.
export function sceneOf(room, cabin, house) {
  if (room) return 'room:' + room.a.type;
  if (cabin) return 'cabin:' + cabin.type;
  return house ? 'house:' + house : 'street';
}
// Rooms and cabins of one family share most of what they need.
const family = (scene) => (/^(house:|room:(resort|trailer)$)/.test(scene) ? scene : scene.split(':')[0]);
// Milliseconds: a picture that stands still for longer deserves a bar, the
// shortest time for one to be readable, and the longest wait for a graphics
// card that never answers.
const slow = 120, readable = 350, patience = 9000;

export function waiting(card, t) {
  const words = card.querySelector('p'), bar = card.querySelector('[role=progressbar]'), fill = bar.firstElementChild;
  const cost = new Map([['street', 0]]);
  let current = 'street', step = 'ready', part, first = false, since = 0, frames = 0, shown = 0, timers = [];
  function fillTo(value, seconds) {
    bar.setAttribute('aria-valuenow', Math.round(value * 100));
    fill.style.transitionDuration = seconds + 's';
    fill.style.transform = `translateX(${(value - 1) * 100}%)`;
  }
  function open(now) {
    words.textContent = t('waiting_' + current.split(':')[0]);
    if (shown) return;
    shown = now;
    timers.forEach(clearTimeout);
    card.classList.remove('done');
    card.hidden = false;
    fillTo(0, 0);
    // The browser moves the bar on its own from here, also while the page works.
    fill.getBoundingClientRect();
    fillTo(0.3, 0.6);
  }
  function shut(now) {
    if (!shown) return;
    const rest = Math.max(150, readable - (now - shown));
    shown = 0;
    fillTo(1, 0.15);
    timers = [setTimeout(() => card.classList.add('done'), rest), setTimeout(() => (card.hidden = true), rest + 220)];
  }
  const loader = {
    get busy() {
      return step !== 'ready';
    },
    // Behind the opening screen there is nothing to announce.
    start(scene) {
      current = scene;
      step = 'ready';
      for (const key of [scene, family(scene)]) cost.has(key) || cost.set(key, 0);
    },
    // Calls draw(false) for the next picture, or leaves the last one. draw(true)
    // only asks for what the picture needs. It returns nothing when all of it is
    // there, or a function that tells how much is, from 0 to 1.
    frame(scene, now, draw) {
      // An open house is a part of the street once it has been there.
      const house = scene.startsWith('house:');
      if (house && scene !== current && cost.has(scene)) scene = 'street';
      if (scene !== current) {
        current = scene;
        since = now;
        frames = 0;
        step = (cost.get(scene) ?? cost.get(family(scene)) ?? (house ? 0 : Infinity)) > slow ? 'announce' : 'ask';
        if (step === 'announce') open(now);
        else shut(now);
      }
      // Two pictures on, the bar is on the screen and moves.
      if (step === 'announce' && frames++ < 2) return;
      if (step === 'announce' || step === 'ask') {
        const from = performance.now();
        first = !cost.has(family(scene));
        part = draw(true);
        cost.set(scene, performance.now() - from);
        step = 'wait';
      }
      if (step === 'wait') {
        const done = part && now - since < patience ? part() : 1;
        if (done < 1) {
          if (now - since > slow) open(now);
          return shown && fillTo(0.35 + 0.6 * done, 0.2);
        }
        const from = performance.now();
        draw(false);
        // The first of a family also writes the shaders. The next is quicker.
        const spent = cost.get(scene) + performance.now() - from;
        cost.set(scene, first ? spent / 3 : spent);
        cost.set(family(scene), cost.get(scene));
        step = 'ready';
        part = null;
        return shut(performance.now());
      }
      draw(false);
    },
  };
  return loader;
}
