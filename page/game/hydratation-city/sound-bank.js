// Recorded voices, effects and music. Nothing here is part of the first load:
// a file is downloaded when the game is about to need it, and each sound in it
// is decoded on its first use. See scripts/build_hydratation_voices.py.

const files = new Map();
// Starts a download, once. After a failure it is tried again a little later.
function file(name) {
  let entry = files.get(name);
  if (!entry || (entry.failed && entry.tries < 4 && Date.now() > entry.failed)) {
    const made = { data: null, tries: (entry?.tries || 0) + 1 };
    entry = made;
    made.ready = fetch(new URL(`audio/${name}`, import.meta.url))
      .then(async (r) => {
        if (r.ok) return r.arrayBuffer();
        await r.body?.cancel();
        throw Error(r.status);
      })
      .then((data) => {
        if (name.endsWith('.pack')) {
          const start = 4 + new DataView(data).getUint32(0, true);
          made.index = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, start - 4)));
          made.start = start;
        }
        made.data = data;
      })
      .catch(() => {
        made.failed = Date.now() + 5000 * made.tries ** 2;
      });
    files.set(name, made);
  }
  return entry;
}
export const need = (pack) => void file(pack + '.pack');
export const needTune = (name) => void file(name + '.ogg');

// Decoded sounds of each output. Speech is short-lived, so only the last ones
// stay. Effects and loops are few and small.
const decoded = new WeakMap(), kept = 24;
function decode(ctx, key, bytes, spoken) {
  if (!decoded.has(ctx)) decoded.set(ctx, new Map());
  const all = decoded.get(ctx);
  let entry = all.get(key);
  if (!entry) {
    const data = bytes();
    if (!data) return;
    const made = (entry = { spoken });
    // An old browser may not know the format. The game goes on without it.
    ctx.decodeAudioData(data).then((buffer) => (made.buffer = buffer), () => (made.failed = true));
  }
  all.delete(key);
  all.set(key, entry);
  if (spoken) {
    const old = [...all].filter(([, e]) => e.spoken);
    for (const [k] of old.slice(0, Math.max(0, old.length - kept))) all.delete(k);
  }
  return entry.buffer;
}
// The sound, or undefined while it is on its way. Asking for it starts that.
export function sound(ctx, pack, id, spoken = false) {
  return decode(ctx, pack + '/' + id, () => {
    const { data, index, start } = file(pack + '.pack');
    if (!data || !index[id]) return;
    const [from, size] = index[id];
    return data.slice(start + from, start + from + size);
  }, spoken);
}
// It will not come: no connection, or a browser that cannot read the format.
export function broken(ctx, pack, id) {
  const entry = files.get(pack + '.pack');
  return !!entry?.failed || (!!entry?.data && !entry.index[id]) || !!decoded.get(ctx)?.get(pack + '/' + id)?.failed;
}
// An effect has to answer at once, so the whole pack is decoded beforehand.
export function ready(ctx, pack) {
  for (const id of Object.keys(file(pack + '.pack').index ?? {})) sound(ctx, pack, id);
}
export const tune = (ctx, name) => decode(ctx, name, () => file(name + '.ogg').data?.slice(0));
// A minute of music takes over 20 MB once decoded.
export const forget = (ctx, name) => decoded.get(ctx)?.delete(name);
// A song of the radio plays from the compact file itself.
export function tuneFile(name) {
  const { data } = file(name + '.ogg');
  return data && new Blob([data], { type: 'audio/ogg' });
}
const about = (pack, id) => files.get(pack + '.pack')?.index?.[id];
export const lasts = (pack, id) => about(pack, id)?.[2] ?? 2.5;
export const steps = (id) => about('body', id)?.[3] ?? [0];
