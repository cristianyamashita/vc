// Without its server, the game opens from the copy that the service worker saved
// in this browser. That copy may be old, so the page says when it is the one open.
const every = 30000;

// The workers only answer GET: a HEAD always goes to the server.
async function answers() {
  if (!navigator.onLine) return false;
  try {
    return (await fetch('./index.html', { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(5000) })).ok;
  } catch {
    return false;
  }
}

export async function watchCopy(chip, { t, notice, dialog, element, button }) {
  // A page without a worker came straight from the server.
  if (!navigator.serviceWorker?.controller || (await answers())) return;
  const label = chip.querySelector('span');
  const say = (key) => {
    label.dataset.t = key;
    label.textContent = t(key);
  };
  const reload = () => location.reload();
  chip.onclick = () => {
    dialog('savedCopy');
    element('p', t('savedCopyText'));
    button(t('reloadGame'), reload);
  };
  say('savedCopy');
  chip.hidden = false;
  notice(t('savedCopyNotice'), 8000);
  const timer = setInterval(async () => {
    if (!(await answers())) return;
    clearInterval(timer);
    say('reloadGame');
    chip.classList.add('ready');
    chip.onclick = reload;
    notice(t('serverBack'), 6000);
  }, every);
}
