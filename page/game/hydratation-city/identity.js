const db = 'HydratationCityIdentityDB',
  bytes = (s) => new TextEncoder().encode(s);
const b64 = (array) => btoa(String.fromCharCode(...new Uint8Array(array)));
const un64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
function record(value) {
  return new Promise((ok, fail) => {
    const req = indexedDB.open(db, 1);
    req.onupgradeneeded = () => req.result.createObjectStore('identity');
    req.onerror = () => fail(req.error);
    req.onsuccess = () => {
      const cn = req.result,
        tx = cn.transaction('identity', value ? 'readwrite' : 'readonly'),
        store = tx.objectStore('identity');
      const op = value ? store.put(value, 'active') : store.get('active');
      tx.oncomplete = () => {
        cn.close();
        ok(value || op.result);
      };
      tx.onabort = () => fail(tx.error);
    };
  });
}
const alg = { name: 'ECDSA', namedCurve: 'P-256' },
  sign = { name: 'ECDSA', hash: 'SHA-256' };
async function active() {
  let v = await record();
  if (v) return v;
  let pair = await crypto.subtle.generateKey(alg, true, ['sign', 'verify']);
  return record({ key: pair.privateKey, pub: b64(await crypto.subtle.exportKey('spki', pair.publicKey)) });
}
export async function credentials(room) {
  if (!crypto.subtle) return {};
  let { key, pub } = await active(),
    { nonce } = await (await fetch('/api/challenge/' + room)).json();
  return { pub, nonce, sig: b64(await crypto.subtle.sign(sign, key, bytes(nonce))) };
}
async function derive(pass, salt) {
  if (!pass) throw Error();
  let k = await crypto.subtle.importKey('raw', bytes(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 },
    k,
    { name: 'AES-GCM', length: 256 },
    false,
    ['wrapKey', 'unwrapKey'],
  );
}
export async function exportKey(pass) {
  let { key, pub } = await active(),
    salt = crypto.getRandomValues(new Uint8Array(16)),
    iv = crypto.getRandomValues(new Uint8Array(12));
  let data = await crypto.subtle.wrapKey('pkcs8', key, await derive(pass, salt), {
    name: 'AES-GCM',
    iv,
    additionalData: bytes(pub),
  });
  return JSON.stringify({ version: 1, pub, salt: b64(salt), iv: b64(iv), data: b64(data) });
}
export async function importKey(str, pass) {
  if (str.length > 8192) throw Error();
  let { version, pub, salt, iv, data } = JSON.parse(str);
  if (version !== 1) throw Error();
  let key = await crypto.subtle.unwrapKey(
    'pkcs8',
    un64(data),
    await derive(pass, un64(salt)),
    { name: 'AES-GCM', iv: un64(iv), additionalData: bytes(pub) },
    alg,
    true,
    ['sign'],
  );
  let check = await crypto.subtle.importKey('spki', un64(pub), alg, false, ['verify']);
  if (!(await crypto.subtle.verify(sign, check, await crypto.subtle.sign(sign, key, bytes(pub)), bytes(pub))))
    throw Error();
  await record({ pub, key });
}
