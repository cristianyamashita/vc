// The sheet of newspaper: the button on the screen with its mark for unread news, one
// edition at a time, and the way to the older ones. Always black on paper, in both themes.
import { sections } from './news-stories.js';
import { tell } from './news.js';
import { shortcut } from './menus.js';

const languages = ['en', 'pt', 'ja'], founded = Date.UTC(2026, 11, 24);
// Drawn with a few lines, like an engraving. 160 × 84.
const road = '<path d="M0 70H160M6 77H40M60 77H98M118 77H154"/>';
const car = (x, y) => `<g transform="translate(${x} ${y})"><path class="grey" d="M2 20Q3 12 12 11L21 2H43L54 11Q65 12 66 20V25H2Z"/><path class="paper" d="M17 11 23 5H31V11ZM34 11V5H42L48 11Z"/><circle class="ink" cx="15" cy="25" r="6"/><circle class="ink" cx="53" cy="25" r="6"/><circle class="paper" cx="15" cy="25" r="2"/><circle class="paper" cx="53" cy="25" r="2"/></g>`;
const pictures = {
  paper: '<path class="grey" d="M38 12H112V74H46Q38 74 38 66Z"/><path class="paper" d="M112 26H122V66Q122 74 112 74"/><path d="M48 22H102M48 32H72M48 40H72M48 48H72M48 56H102M48 64H102"/><path class="ink" d="M80 32H102V48H80Z"/>',
  car: road + car(46, 40),
  crash: road + car(6, 40) + '<g transform="rotate(-9 120 60)">' + car(86, 38) + '</g><path class="ink" d="m80 14 4 14 13-7-6 14 14 4-14 5 5 12-13-7-5 14-5-14-12 6 5-12-13-5 14-4-6-13 13 7Z"/>',
  jam: road + car(-22, 40) + car(46, 40) + car(114, 40) + '<path d="M30 30q6-5 0-11M38 32q10-8 0-17M98 30q6-5 0-11M106 32q10-8 0-17"/>',
  police: road + car(46, 40) + '<path class="ink" d="M72 36h18v6H72Z"/><path d="M81 31V16M66 33 56 22M96 33l10-11M62 40H46M100 40h16"/>',
  cuffs: '<circle cx="52" cy="46" r="21"/><circle cx="52" cy="46" r="15"/><circle cx="108" cy="46" r="21"/><circle cx="108" cy="46" r="15"/><path class="grey" d="M44 17H60V29H44ZM100 17H116V29H100Z"/><path d="M60 22q20-12 40 0"/>',
  key: '<circle class="grey" cx="48" cy="42" r="21"/><circle class="paper" cx="42" cy="42" r="7"/><path class="ink" d="M68 37H130V47H122V57H114V47H106V54H98V47H68Z"/>',
  fist: '<path class="grey" d="M52 30q0-9 9-9 8 0 8 8 0-10 9-10 8 0 8 9 0-8 8-8 9 0 9 10V52q0 18-20 18H72Q52 70 52 52Z"/><path d="M69 30V42M86 29V42M52 44H84q9 0 9 7t-9 7H74M30 20l12 8M24 44H40M30 68l12-8M118 28l14-8M120 46H136M116 62l14 8"/>',
  lamp: road + '<path class="ink" d="M40 70 44 62H52L56 70Z"/><path d="M48 64 108 30M47 60 106 26M108 30l10 9M106 26l16 2"/><path class="grey" d="M112 32l16-4 4 8-12 8Z"/><path d="M128 48l6 8M138 42l10 4M120 52v10"/>',
  plane: '<path class="grey" d="M30 24 52 30 98 50q12 6 8 12-6 4-18 0L44 40Z"/><path class="ink" d="M70 40 96 18 104 20 88 48ZM62 46 50 70 58 72 80 54ZM34 27 32 10 40 12 50 30Z"/><path d="M10 12 24 18M6 26 20 30M0 78H160M112 72l8-8M124 74l12-4"/>',
  cross: '<path class="grey" d="M36 14H124V76H36Z"/><path class="paper" d="M70 24H90V36H102V54H90V66H70V54H58V36H70Z"/><path d="M0 76H160"/>',
  bank: '<path class="grey" d="M30 30 80 8 130 30Z"/><path class="ink" d="M40 36H50V64H40ZM62 36H72V64H62ZM88 36H98V64H88ZM110 36H120V64H110Z"/><path d="M30 34H130M30 67H130M22 74H138"/>',
  scales: '<path class="ink" d="M76 16H84V66H76ZM58 66H102V74H58Z"/><path d="M34 22H126M36 22 22 50M36 22 50 50M124 22 110 50M124 22 138 50"/><path class="grey" d="M20 50H52Q50 62 36 62T20 50ZM108 50H140Q138 62 124 62T108 50Z"/><circle class="paper" cx="80" cy="14" r="6"/>',
  house: '<path class="grey" d="M44 38V74H116V38"/><path class="ink" d="M34 42 80 10 126 42 120 46 80 19 40 46Z"/><path class="paper" d="M72 52H88V74H72ZM52 48H64V60H52ZM96 48H108V60H96Z"/><path d="M0 74H160"/>',
  shop: '<path class="grey" d="M36 34V74H124V34"/><path class="paper" d="M46 44H82V66H46ZM92 44H112V74H92Z"/><path class="ink" d="M32 14H46L42 34H28ZM60 14H74V34H58ZM88 14H102L104 34H90ZM116 14H128L134 34H120Z"/><path d="M32 14H128L134 34H26ZM0 74H160"/>',
  town: '<path class="grey" d="M20 30H50V74H20ZM96 24H130V74H96Z"/><path class="ink" d="M54 10H92V74H54Z"/><path class="paper" d="M60 18H68V26H60ZM76 18H84V26H76ZM60 34H68V42H60ZM76 34H84V42H76ZM60 50H68V58H60ZM76 50H84V58H76Z"/><path d="M28 40H42M28 50H42M28 60H42M104 36H122M104 48H122M104 60H122M0 74H160"/>',
  map: '<path class="grey" d="M32 20 64 10V64L32 74ZM96 20 128 10V64L96 74Z"/><path class="paper" d="M64 10 96 20V74L64 64Z"/><path d="M38 60Q56 30 78 46T122 24"/><path class="ink" d="M80 20q9 0 9 9 0 7-9 17-9-10-9-17 0-9 9-9Z"/>',
  radio: '<path class="grey" d="M36 30H124V72H36Z"/><circle class="paper" cx="62" cy="51" r="14"/><circle class="ink" cx="62" cy="51" r="6"/><path d="M50 30 104 8M88 42H114M88 50H114"/><path class="ink" d="M88 57H98V65H88ZM104 57H114V65H104Z"/>',
  wheel: '<circle cx="80" cy="38" r="29"/><circle cx="80" cy="38" r="24"/><path d="M80 9V67M51 38H109M59 17 101 59M101 17 59 59M80 38 62 78M80 38 98 78M20 78H140"/><path class="ink" d="M76 4H84V12H76ZM76 64H84V72H76ZM46 34H54V42H46ZM106 34H114V42H106Z"/>',
  brush: '<path class="ink" d="M104 8 116 18 84 50 74 42Z"/><path class="grey" d="M74 42 84 50Q82 66 58 66 68 60 66 52 68 44 74 42Z"/><path d="M28 74Q48 66 62 74T98 72 134 74"/>',
  pool: '<path class="grey" d="M14 24H146V74H14Z"/><path class="paper" d="M22 32H138V66H22Z"/><circle class="ink" cx="22" cy="32" r="5"/><circle class="ink" cx="138" cy="32" r="5"/><circle class="ink" cx="22" cy="66" r="5"/><circle class="ink" cx="138" cy="66" r="5"/><circle cx="66" cy="49" r="5"/><circle class="ink" cx="104" cy="49" r="5"/><circle class="ink" cx="114" cy="43" r="5"/><circle class="ink" cx="114" cy="55" r="5"/><path d="M6 10 60 46"/>',
  cup: '<path class="grey" d="M58 12H102V30Q102 52 80 52T58 30Z"/><path d="M58 18H44Q44 38 62 40M102 18H116Q116 38 98 40"/><path class="ink" d="M76 52H84V64H98V74H62V64H76Z"/>',
};

export function createNewspaper({ $, dialog, element, modal, content, t, getLang, modelName, archive }) {
  const button = $('newspaper');
  const language = () => Math.max(0, languages.indexOf(getLang()));
  const date = (day, style) =>
    new Intl.DateTimeFormat(document.documentElement.lang, { ...style, timeZone: 'UTC' }).format(new Date(day + 'T00:00:00Z'));
  const refresh = () => button.classList.toggle('unread', archive.unread());
  const classed = (tag, name, text, parent) => {
    const e = element(tag, text, parent);
    e.className = name;
    return e;
  };
  let list = [], at = 0;

  function open() {
    list = archive.editions();
    dialog('newspaper');
    const desk = classed('div', 'news-desk', '', content);
    const tools = classed('div', 'news-tools', '', desk);
    const turn = (key, label, step) => {
      const b = element('button', t(label), tools);
      b.id = label;
      shortcut(b, key);
      b.onclick = () => show(at + step);
      return b;
    };
    turn('←', 'newsOlder', 1);
    const pick = element('select', '', tools);
    pick.id = 'news-date';
    pick.setAttribute('aria-label', t('newsEdition'));
    for (const [i, { date: day }] of list.entries())
      pick.add(new Option(date(day, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }), i));
    pick.onchange = () => show(+pick.value);
    turn('→', 'newsNewer', -1);
    classed('article', 'news-paper', '', desk).lang = document.documentElement.lang;
    show(0);
    archive.markRead();
    refresh();
  }

  function show(i) {
    if (!list[i]) return;
    at = i;
    const sheet = content.querySelector('.news-paper'), { date: day, stories } = list[at], [lead, ...others] = stories;
    $('newsOlder').disabled = !list[at + 1];
    $('newsNewer').disabled = !at;
    $('news-date').value = at;
    sheet.replaceChildren();
    const line = classed('div', 'news-line', '', sheet);
    element('span', t('newsNumber').replace('{n}', Math.round((Date.parse(day) - founded) / 864e5 + 1)), line);
    element('span', date(day, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), line);
    element('span', t('newsPrice'), line);
    classed('div', 'news-name', t('newsName'), sheet);
    classed('div', 'news-motto', t('newsMotto'), sheet);
    write(lead, 'news-lead', sheet);
    if (others.length) {
      const columns = classed('div', 'news-columns', '', sheet);
      for (const story of others) write(story, '', columns);
    }
    const end = classed('div', 'news-end', '', sheet);
    if (list[at + 1]) {
      const older = element('button', t('newsOlder') + ' · ' + date(list[at + 1].date, { day: 'numeric', month: 'long' }), end);
      older.onclick = () => show(at + 1);
    } else element('span', t('newsFirst'), end);
    modal.scrollTop = 0;
  }

  function write({ section, art, title, text, facts }, name, parent) {
    const box = classed('section', name, '', parent), i = language(), named = (type) => modelName({ type });
    classed('div', 'news-section', sections[section][i], box);
    element('h2', tell(title, facts, i, named), box);
    if (pictures[art]) {
      const picture = classed('div', 'news-picture', '', box);
      picture.innerHTML = `<svg viewBox="0 0 160 84" aria-hidden="true">${pictures[art]}</svg>`;
    }
    const p = element('p', '', box);
    // Newspapers start with the name of the place.
    if (facts?.district) element('b', facts.district.toLocaleUpperCase() + ' — ', p);
    p.append(tell(text, facts, i, named));
  }

  button.onclick = open;
  // The arrows turn the pages, and the key that opened the paper closes it.
  modal.addEventListener('keydown', (e) => {
    if (!content.querySelector('.news-paper') || e.ctrlKey || e.metaKey || e.altKey || e.target.matches('select')) return;
    const step = { ArrowLeft: 1, ArrowRight: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    show(at + step);
  });
  refresh();
  return { refresh, label: () => (button.title = t('newspaper')) };
}
