// Where recordings stay in this browser. The rolling recording of the last
// minutes and the replays saved with a name have a database each: only the
// second one belongs in a backup.
const open = (name, stores) =>
  new Promise((ok, fail) => {
    const req = indexedDB.open(name, 1);
    req.onupgradeneeded = () => {
      for (const [store, options] of Object.entries(stores)) req.result.createObjectStore(store, options);
    };
    req.onsuccess = () => {
      req.result.onversionchange = () => req.result.close();
      ok(req.result);
    };
    req.onerror = () => fail(req.error);
  });
// Runs `work` in one transaction and waits until it is on disk.
async function use(name, stores, mode, work) {
  const db = await open(name, stores);
  try {
    return await new Promise((ok, fail) => {
      const tx = db.transaction(Object.keys(stores), mode);
      const req = work(tx);
      tx.oncomplete = () => ok(req?.result);
      tx.onabort = tx.onerror = () => fail(tx.error);
      if (mode === 'readwrite') tx.commit?.();
    });
  } finally {
    db.close();
  }
}

// The recorder keeps its connection, so that the last seconds before the page
// closes are still written.
let tape;
async function recent(mode, work) {
  tape ??= open('HydratationCityRecorderDB', { recent: {} });
  const db = await tape.catch((error) => {
    tape = null;
    throw error;
  });
  return new Promise((ok, fail) => {
    let tx;
    try {
      tx = db.transaction('recent', mode);
    } catch (error) {
      // Another page deleted or replaced the database.
      tape = null;
      return fail(error);
    }
    const req = work(tx.objectStore('recent'));
    tx.oncomplete = () => ok(req.result);
    tx.onabort = () => fail(tx.error);
    if (mode === 'readwrite') tx.commit?.();
  });
}
const library = ['HydratationCityReplaysDB', { saved: { keyPath: 'id' }, tapes: { keyPath: 'id' } }];

export const recentReels = {
  // The time of the reel is its key, which also keeps them in order.
  keep(reel) {
    reel.key = Math.max(reel.when, (recentReels.last ?? 0) + 1);
    recentReels.last = reel.key;
    return recent('readwrite', (store) => store.put({ ...reel }, reel.key));
  },
  drop: (reel) => (reel.key ? recent('readwrite', (store) => store.delete(reel.key)) : Promise.resolve()),
  all: () => recent('readonly', (store) => store.getAll()),
  clear: () => recent('readwrite', (store) => store.clear()),
};

export const replays = {
  list: async () =>
    (await use(...library, 'readonly', (tx) => tx.objectStore('saved').getAll())).sort((a, b) => b.when - a.when),
  // The list opens without reading the recordings, which are much larger.
  async save({ name, when = Date.now(), from, to, reels }) {
    const id = crypto.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2);
    const size = reels.reduce((sum, r) => sum + r.text.length, 0);
    await use(...library, 'readwrite', (tx) => {
      tx.objectStore('saved').put({ id, name, when, ticks: to - from, size });
      return tx.objectStore('tapes').put({ id, from, to, reels: reels.map(({ take, ticks, marks, text }) => ({ take, ticks, marks, text })) });
    });
    return id;
  },
  load: (id) => use(...library, 'readonly', (tx) => tx.objectStore('tapes').get(id)),
  rename: (entry, name) => use(...library, 'readwrite', (tx) => tx.objectStore('saved').put({ ...entry, name })),
  remove: (id) =>
    use(...library, 'readwrite', (tx) => {
      tx.objectStore('saved').delete(id);
      return tx.objectStore('tapes').delete(id);
    }),
};
