// The opening screen. It runs before the rest of the code has arrived, so it
// carries its own words and imports nothing.
const words = {
  en: {
    code: 'Loading the city…',
    build: 'Building the streets…',
    people: 'Calling the residents…',
    first: 'The first time takes a little longer.',
    failed: 'The game could not open. Check your connection and whether WebGL is on in this browser.',
    again: 'Try again',
  },
  pt: {
    code: 'Carregando a cidade…',
    build: 'Montando as ruas…',
    people: 'Chamando os moradores…',
    first: 'A primeira vez demora um pouco mais.',
    failed: 'Não foi possível abrir o jogo. Verifique a conexão e se o WebGL está ligado neste navegador.',
    again: 'Tentar de novo',
  },
  ja: {
    code: '街を読み込み中…',
    build: '道をつくっています…',
    people: '住民を呼んでいます…',
    first: '初回は少し時間がかかります。',
    failed: 'ゲームを開けませんでした。接続と、このブラウザーでWebGLが有効かを確認してください。',
    again: 'もう一度試す',
  },
};
// How much of the bar belongs to each stage. The two downloads fill their part
// file by file and byte by byte. The other two keep the page busy.
const share = { code: 0.4, people: 0.26, build: 0.17, picture: 0.17 };
// Files that the code consists of, Three.js included. scripts/tests/hydratation-city/loading.mjs counts them.
export const codeFiles = 181;

const $ = (id) => document.getElementById(id);
const screen = $('loading'), bar = $('loading-bar');
const languages = [localStorage.getItem('app_lang'), ...navigator.languages.map((l) => l.slice(0, 2))];
const lang = languages.find((l) => words[l]) ?? 'en';
const part = { code: 0, people: 0, build: 0, picture: 0 };
let open = false;

function show(seconds = 0.3) {
  let sum = 0;
  for (const name in share) sum += share[name] * part[name];
  bar.setAttribute('aria-valuenow', Math.round(sum * 100));
  bar.firstElementChild.style.transitionDuration = seconds + 's';
  bar.firstElementChild.style.transform = `translateX(${(sum - 1) * 100}%)`;
}
const say = (text) => ($('loading-step').textContent = text);
// Two pictures on, the browser has started what was asked of the bar. A hidden
// tab draws none, so do not wait for long.
const drawn = () => Promise.race([
  new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))),
  new Promise((ok) => setTimeout(ok, 150)),
]);

// Keys would already reach the game behind the screen. The button still works.
const hold = (event) => event.stopImmediatePropagation();
// The browser also reports harmless notes this way, without an error in them.
const crash = (event) => event.error && loading.failed();
const arrived = new Set();
const watch = new PerformanceObserver((list) => {
  for (const { name } of list.getEntries())
    if (/\/hydratation-city\/[\w-]+\.js$|\/three@.*\.js$/.test(name)) arrived.add(name);
  part.code = Math.max(part.code, Math.min(1, arrived.size / codeFiles));
  show();
});

export const loading = {
  say,
  // How much of the residents has arrived, from 0 to 1.
  people(done) {
    part.people = Math.min(1, done);
    show();
  },
  // The page stands still during `build` and `picture`. The browser moves the
  // bar on its own meanwhile, at about the pace of a common computer.
  async stage(name) {
    watch.disconnect();
    part.code = 1;
    if (name === 'picture') part.build = 1;
    part[name] = 1;
    say(words[lang].build);
    show(1.4);
    await drawn();
  },
  waiting: () => say(words[lang].people),
  done() {
    if (open) return;
    open = true;
    watch.disconnect();
    for (const name in part) part[name] = 1;
    show(0.2);
    removeEventListener('keydown', hold, true);
    removeEventListener('error', crash);
    for (const el of document.querySelectorAll('header, main')) el.inert = false;
    screen.classList.add('done');
    setTimeout(() => screen.remove(), 450);
  },
  failed() {
    if (open) return;
    watch.disconnect();
    screen.classList.add('failed');
    say(words[lang].failed);
    $('loading-again').focus();
  },
};

// The theme comes first, or a light page would open with a dark flash.
document.body.classList.toggle('light', localStorage.getItem('app_theme') === 'light');
screen.lang = lang === 'pt' ? 'pt-BR' : lang;
say(words[lang].code);
bar.setAttribute('aria-label', words[lang].code);
$('loading-first').textContent = localStorage.getItem('vc.hydratationCity.prefs.v1') ? '' : words[lang].first;
$('loading-again').textContent = words[lang].again;
$('loading-again').onclick = () => location.reload();
addEventListener('keydown', hold, true);
addEventListener('error', crash);
// Its own files may fail to arrive, which no code of the game could report.
document.querySelector('script[src="app.js"]').addEventListener('error', loading.failed);
watch.observe({ type: 'resource', buffered: true });
