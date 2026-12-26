// Which devices the game turns away: phones and tablets. The opening screen asks
// before it starts the rest of the code. No DOM here, so the tests run it alone.

// `touchOnly` is true when a finger is all there is to point with. `size` is the
// shorter side of the screen, in CSS pixels.
export function handheld(nav, { touchOnly = false, size = 0 } = {}) {
  const ua = nav.userAgent ?? '', fingers = nav.maxTouchPoints ?? 0;
  if (/iPhone|iPod/.test(ua)) return { kind: 'phone', model: 'iPhone' };
  // An iPad says that it is a Mac. No Mac adds itself to a home screen.
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && fingers > 1 && (touchOnly || 'standalone' in nav)))
    return { kind: 'tablet', model: 'iPad' };
  if (nav.userAgentData?.mobile || /Mobi|Windows Phone/i.test(ua)) return { kind: 'phone', model: written(ua) };
  if (/Android|Silk\/|PlayBook|Tablet;/i.test(ua)) return { kind: 'tablet', model: written(ua) };
  // A phone that asks for the desktop site, or a tablet without a keyboard. A
  // computer with a touch screen also has a mouse or a touchpad.
  if (touchOnly && fingers > 1) return { kind: size < 600 ? 'phone' : 'tablet', model: '' };
  return null;
}

// Samsung's codes say little without the brand. Chrome writes K for every phone.
const named = (model) => {
  const name = (model ?? '').trim().slice(0, 40);
  if (/^(K|Mobile|Tablet|wv|rv:.*|[a-z]{2}[-_][a-z]{2})?$/i.test(name)) return '';
  return /^(SM|GT)-/i.test(name) ? 'Samsung ' + name : name;
};
const written = (ua) => named(ua.match(/Android [^;)]*; ([^;)]+?)(?: Build\/[^;)]*)?[;)]/)?.[1]);

// Chrome tells the model only when asked, and only on a secure address.
export async function modelOf(nav, found) {
  if (found.model) return found.model;
  const more = await nav.userAgentData?.getHighEntropyValues?.(['model']).catch(() => null);
  return named(more?.model);
}
