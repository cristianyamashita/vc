// The first visit: which language, which character and whether a guide should
// come along. Nothing here runs again once they are answered. Esc leaves the
// usual settings, and no guide at the last question.
import { cutOn, hairSettings } from './barber.js';
import { bodies, firstLook } from './character.js';

// In the order the languages are offered, each one in its own words.
const languages = [
  ['ja', '日本語', 'あ', '1'],
  ['pt', 'Português', 'ã', '2'],
  ['en', 'English', 'a', '3'],
];
const question = { ja: '言語を選んでください', pt: 'Qual é o seu idioma?', en: 'What is your language?' };
export const firstCut = { m: 'crop', f: 'wavy' };
export const startLook = (body) => {
  const { style, color } = hairSettings();
  return { me: body + firstLook.slice(1), style: body === firstLook[0] ? style : cutOn(body, firstCut[body]), color };
};

export function createWelcome({ dialog, title, element, button, modal, t, cam, guide, getLang, setLang, wear, customize, done }) {
  let body = firstLook[0], draw;
  const steps = (n) => {
    modal.dataset.welcome = n;
    const row = element('div');
    row.className = 'welcome-steps';
    row.setAttribute('aria-label', n + ' / 3');
    for (const i of [1, 2, 3]) element('i', '', row).classList.toggle('on', i <= n);
  };
  function language() {
    dialog('welcome');
    title.textContent = 'Hydratation City';
    steps(1);
    const ask = element('div');
    ask.className = 'welcome-ask';
    for (const [code] of languages) {
      const line = element('p', question[code], ask);
      line.lang = code;
    }
    const list = element('div');
    list.className = 'welcome-languages';
    // The one saved by another page, or the language of the browser.
    const guess = localStorage.getItem('app_lang') ?? navigator.languages.map((l) => l.slice(0, 2)).find((l) => question[l]) ?? getLang();
    for (const [code, name, letter, key] of languages) {
      const b = button('', () => {
        setLang(code);
        character();
      }, list, key);
      b.dataset.lang = b.lang = code;
      element('i', letter, b).setAttribute('aria-hidden', 'true');
      element('strong', name, b);
      if (code === guess) b.autofocus = true;
      if (code === guess) b.focus({ focusVisible: true });
    }
  }
  function character() {
    dialog('welcomeCharacter');
    steps(2);
    const list = element('div');
    list.className = 'welcome-characters';
    const cards = bodies.map((value, i) => {
      const b = button('', () => {
        body = value;
        update();
      }, list, String(i + 1));
      b.dataset.body = value;
      const mirror = element('canvas', '', b);
      mirror.width = 400;
      mirror.height = 512;
      element('strong', t('body-' + value), b);
      return { b, value, preview: { place: 'character', draft: startLook(value), mirror, angle: i ? -0.36 : 0.36, focus: 'body' } };
    });
    cam.appearancePreview = { ...cards[0].preview, second: cards[1].preview };
    draw = cards;
    const row = element('div');
    row.className = 'welcome-actions';
    button(t('welcomeBack'), language, row, '0').id = 'welcome-back';
    button(t('welcomeCustom'), () => {
      delete modal.dataset.welcome;
      customize(startLook(body), company);
    }, row, 'C').id = 'welcome-custom';
    const go = button(t('welcomeNext'), () => {
      wear(startLook(body));
      company();
    }, row, 'Enter');
    go.id = 'welcome-next';
    go.className = 'main';
    element('p', t('welcomeLater')).className = 'welcome-note';
    update();
    // The numbers choose and Enter starts, without reaching for the mouse.
    go.focus({ focusVisible: false });
  }
  function update() {
    for (const { b, value } of draw) b.setAttribute('aria-pressed', String(value === body));
  }
  function company() {
    dialog('tour_title');
    steps(3);
    const box = element('div');
    box.className = 'welcome-guide';
    const mirror = element('canvas', '', box);
    mirror.width = 400;
    mirror.height = 512;
    const { hair, clothes } = guide.tutor;
    cam.appearancePreview = { place: 'character', draft: hair, clothes, mirror, angle: 0.36, focus: 'body' };
    const side = element('div', '', box);
    guide.speak(t('tour_hello'), element('p', '', side), { name: guide.called() });
    const yes = button(t('tour_yes'), () => answer(true), side, 'Enter');
    yes.id = 'welcome-yes';
    yes.className = 'main';
    button(t('tour_no'), () => answer(false), side, 'N').id = 'welcome-no';
    const note = element('p', '', side);
    note.className = 'welcome-note';
    guide.speak(t('tour_laterNote'), note);
    yes.focus({ focusVisible: false });
  }
  function answer(yes) {
    finish();
    modal.close();
    yes ? guide.begin() : guide.invite(false);
  }
  function finish() {
    delete modal.dataset.welcome;
    done();
  }
  modal.addEventListener('close', () => {
    if (modal.open || !modal.dataset.welcome) return;
    if (modal.dataset.welcome === '3') answer(false);
    else finish();
  });
  return language;
}
