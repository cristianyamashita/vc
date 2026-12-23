import { $, icon, clock, label } from './ui.js';
import {
  cards,
  library,
  mockLength,
  mockSeconds,
  passMark,
  mark,
  results,
  newPaper,
  validExam,
  secondsLeft,
  submit,
  answer,
} from './theory.js';
import { illustration } from './study-art.js';
import { drawSign } from './signs.js';

const pages = ['library', 'testIntro', 'questionSheet', 'schoolResult'];
// [circuit, note] points to the same physical event as the graded drive.
const drivingExercises = {
  halt: [0, 'stop'],
  limit30: [0, 'speed30'],
  limit40: [1, 'speed40'],
  limit50: [2, 'speed50'],
  bendRight: [0, 'bend'],
  curveSpeed: [0, 'bend'],
  railAhead: [0, 'rail'],
  railStop: [0, 'rail'],
  signalsAhead: [1, 'signal'],
  redLight: [1, 'signal'],
  yellowLight: [1, 'signal'],
  holdBrake: [1, 'signal'],
  zebra: [2, 'cross'],
  diamond: [2, 'cross'],
  hiddenCrossing: [2, 'cross'],
  turnLeft: [2, 'left'],
  turnRight: [1, 'right'],
  turnTiming: [2, 'left'],
  hillStart: [2, 'hill'],
};

export function createSchool({ prefs, save, enter, home, drive, practice }) {
  let page = '',
    t,
    lang,
    paper,
    review = false,
    quizPool,
    shelf = 'signs',
    subject = '',
    lesson = 0,
    confirming,
    timer;
  const record = prefs.theory;
  if (!record.progress || typeof record.progress !== 'object' || Array.isArray(record.progress))
    record.progress = {};
  if (!Number.isInteger(record.best) || record.best < 0 || record.best > mockLength) delete record.best;
  if (!validExam(record.active, false)) delete record.active;
  if (!validExam(record.last, true)) delete record.last;
  const missedCards = () => [...cards.values()].filter((c) => record.progress[c.id] === false);
  const book = () => library[shelf].filter((c) => !subject || c.topic === subject);
  const choice = (value) => t(value === null ? 'unanswered' : value ? 'trueChoice' : 'falseChoice');
  const title = () =>
    t({ mock: 'written', signs: 'quickQuiz', rules: 'ruleQuiz', errors: 'mistakes' }[paper.kind]);
  const timed = () => paper.kind === 'mock';
  const testing = () => page === 'questionSheet' && !review && timed();
  const show = (id, on) => ($(id).hidden = !on);
  const set = (id, text) => ($(id).textContent = text);
  const count = (key, n) => t(key) + ' · ' + n;
  const signCard = (key) => illustration(cards.get(key), lang, true);
  const grades = () => [...cards.values()].filter((card) => record.progress[card.id]).length;
  drawSign($('lobbySign').getContext('2d'), 'halt');

  function lobby() {
    const mistakes = missedCards().length;
    set('learned', count('mastered', grades() + ' / ' + cards.size));
    set('mistakeCount', mistakes);
    show('mistakes', mistakes > 0);
    const passed = record.best >= passMark,
      practical = Object.keys(prefs.records).length > 0;
    set('examBadge', passed && practical ? t('passedBoth') : +passed + +practical + ' / 2');
    $('examBadge').classList.toggle('success', passed && practical);
    set('theoryBest', record.best != null ? record.best + ' / ' + mockLength : clock(mockSeconds));
    set('driveBest', practical ? Math.max(...Object.values(prefs.records)) + ' / 100' : '3D');
    for (const [id, done] of [
      ['written', passed],
      ['practical', practical],
      ['tutorial', prefs.tutorialDone],
    ]) {
      const el = $(id);
      el.classList.toggle('cleared', !!done);
      const symbol = el.lastElementChild;
      symbol.dataset.icon = done ? 'tick' : 'next';
      icon(symbol, symbol.dataset.icon);
    }
    set('tutorialLabel', t(prefs.tutorialDone ? 'repeatLesson' : 'firstLesson'));
  }

  function go(id) {
    enter();
    page = id;
    for (const p of pages) show(p, p === page);
    $('classroom').scrollTop = 0;
    $('decision').close();
    toggleSheet(false);
    render();
  }
  function leave() {
    page = '';
    clearInterval(timer);
    $('decision').close();
    home();
  }
  function render() {
    if (page === 'library') showLibrary();
    if (page === 'testIntro') intro();
    if (page === 'questionSheet') question();
    if (page === 'schoolResult') report();
  }
  function localize(translator, language) {
    t = translator;
    lang = ['en', 'pt', 'ja'].indexOf(language);
    lobby();
    render();
  }

  // Study mode has separate decks for road signs and the rules of driving.
  function learn(which = shelf) {
    if (which !== shelf) {
      shelf = which;
      subject = '';
      lesson = 0;
    }
    go('library');
  }
  function showLibrary() {
    [...$('shelves').children].forEach((b, i) =>
      b.setAttribute('aria-pressed', String(shelf === (i ? 'rules' : 'signs'))),
    );
    const topics = new Set(library[shelf].map((card) => card.topic));
    $('subject').replaceChildren(
      new Option(t('allTopics'), ''),
      ...[...topics].map((topic) => new Option(t('topic_' + topic), topic)),
    );
    $('subject').value = subject;
    const list = book();
    $('libraryList').replaceChildren(
      ...list.map((card, i) => {
        const b = document.createElement('button'),
          name = document.createElement('span');
        name.textContent = card.name[lang];
        if (card.alt) b.append(illustration(card, lang, true));
        else {
          const n = document.createElement('small');
          n.textContent = String(i + 1).padStart(2, '0');
          b.append(n);
        }
        b.append(name);
        const result = record.progress[card.id];
        if (result !== undefined) {
          const status = document.createElement('span');
          status.className = result ? 'success' : 'attention';
          status.setAttribute('role', 'img');
          label(status, t(result ? 'rightBefore' : 'reviewNeeded'));
          icon(status, result ? 'tick' : 'retry');
          b.append(status);
        }
        b.onclick = () => read(i);
        return b;
      }),
    );
    set('studyButton', count('practiceNow', Math.min(10, list.length)));
    read(lesson);
  }
  function read(i) {
    const list = book();
    lesson = (i + list.length) % list.length;
    const card = list[lesson];
    const buttons = $('libraryList').children;
    for (const [index, b] of [...buttons].entries()) b.setAttribute('aria-current', String(index === lesson));
    const item = buttons[lesson],
      container = $('libraryList');
    const diff = item.getBoundingClientRect().top - container.getBoundingClientRect().top;
    if (diff < 0 || diff + item.offsetHeight > container.clientHeight)
      container.scrollTop += diff - container.clientHeight * 0.35;
    const dx = item.getBoundingClientRect().left - container.getBoundingClientRect().left;
    if (dx < 0 || dx + item.offsetWidth > container.clientWidth)
      container.scrollLeft += dx - container.clientWidth * 0.18;
    set('readerTitle', t('topic_' + card.topic));
    set('readerCounter', lesson + 1 + ' / ' + list.length);
    $('sample').replaceChildren(illustration(card, lang));
    const exercise = drivingExercises[card.id];
    show('studyDrive', !!exercise && !$('trainCourse').disabled);
    $('studyDrive').onclick = exercise
      ? () => {
          page = '';
          practice(...exercise);
        }
      : null;
    set('studyName', card.name[lang]);
    const secondary = [lang !== 2 ? card.name[2] : '', card.code].filter(Boolean).join(' · ');
    set('japanese', secondary);
    show('japanese', !!secondary);
    set('ruleText', card.rule[lang]);
    const status = record.progress[card.id];
    set('studied', status == null ? '' : t(status ? 'rightBefore' : 'reviewNeeded'));
    $('studied').className = status ? 'success' : 'attention';
    $('studyBody').scrollTop = 0;
    $('studyPrev').disabled = $('studyNext').disabled = list.length === 1;
  }
  $('study').onclick = () => learn();
  $('introStudy').onclick = () => learn();
  $('shelves').firstElementChild.onclick = () => learn('signs');
  $('shelves').lastElementChild.onclick = () => learn('rules');
  $('subject').onchange = (e) => {
    subject = e.target.value;
    lesson = 0;
    showLibrary();
    e.target.blur();
  };
  $('studyPrev').onclick = () => read(lesson - 1);
  $('studyNext').onclick = () => read(lesson + 1);
  $('studyQuiz').onclick = () => {
    const list = book();
    begin(shelf, list, list[lesson]);
  };

  function intro() {
    set('paperLength', mockLength);
    set('paperDuration', clock(mockSeconds));
    set('paperPass', passMark + ' / ' + mockLength);
    $('coverSigns').replaceChildren(...['railAhead', 'halt', 'limit50'].map(signCard));
    show('lastInfo', !!record.last);
    if (record.last) set('previousMark', count('lastScore', results(record.last).correct + ' / ' + mockLength));
  }
  $('written').onclick = () => go('testIntro');
  $('lastPaper').onclick = () => {
    paper = record.last;
    go('schoolResult');
  };
  $('quickQuiz').onclick = () => begin('signs', library.signs);
  $('beginTheory').onclick = () => begin('mock');
  $('mistakes').onclick = () => begin('errors', missedCards());

  function begin(kind, pool, first) {
    quizPool = pool;
    paper = newPaper(kind, pool, Date.now(), Math.random, first);
    if (timed()) {
      record.active = paper;
      save();
    }
    startPaper();
  }
  function restore() {
    if (record.active) {
      paper = record.active;
      startPaper();
    }
  }
  function startPaper() {
    clearInterval(timer);
    review = false;
    go('questionSheet');
    if (timed()) {
      timer = setInterval(checkClock, 250);
      checkClock();
    }
  }
  function checkClock() {
    if (!testing()) return false;
    const seconds = secondsLeft(paper);
    if (!seconds) {
      finish();
      return true;
    }
    const time = clock(seconds);
    for (const id of ['paperTime', 'sheetTime']) {
      if ($(id).textContent !== time) set(id, time);
      $(id).classList.toggle('attention', seconds <= 120);
    }
    return false;
  }
  function finish() {
    clearInterval(timer);
    if ($('dialog').open) $('dialog').close();
    submit(paper, record);
    save();
    go('schoolResult');
  }
  function confirm(exit) {
    if (checkClock()) return;
    const { blank, flags } = results(paper);
    confirming = exit ? 'exit' : 'submit';
    set('decisionTitle', t(exit ? 'confirmQuit' : 'confirmSubmit'));
    set(
      'decisionInfo',
      exit ? t('quitInfo') : count('unanswered', blank) + '   ·   ' + count('flagged', flags),
    );
    set('acceptDecision', t(exit ? 'quitPaper' : 'submit'));
    $('decision').showModal();
  }
  $('cancelDecision').onclick = () => $('decision').close();
  $('acceptDecision').onclick = () => {
    if (checkClock()) return;
    if (confirming === 'submit') finish();
    else {
      delete record.active;
      save();
      leave();
    }
  };
  function toggleSheet(on) {
    $('questionSheet').classList.toggle('openSheet', on);
    $('question').inert = on;
    $('sheetToggle').setAttribute('aria-expanded', String(on));
    if (on) $('itemGrid').querySelector('[aria-current="true"]')?.focus();
  }
  matchMedia('(max-width:719px)').addEventListener('change', () => toggleSheet(false));
  $('sheetToggle').onclick = () => toggleSheet(true);
  $('closePalette').onclick = () => {
    toggleSheet(false);
    $('sheetToggle').focus();
  };
  function flag() {
    if (!testing() || checkClock()) return;
    const item = paper.items[paper.index];
    item.flagged = !item.flagged;
    save();
    updateGrid();
  }
  $('flag').onclick = flag;
  $('submitPaper').onclick = () => confirm(false);
  function select(i) {
    if (checkClock()) return;
    const n = paper.items.length;
    if (i < 0 || i >= n) return;
    if (
      !timed() &&
      !review &&
      paper.items[i].answer === null &&
      i !== paper.items.findIndex((q) => q.answer === null)
    )
      return;
    paper.index = i;
    if (testing()) save();
    toggleSheet(false);
    question();
  }

  function updateGrid() {
    const { items, index } = paper,
      active = items[index],
      score = results(paper);
    const done = items.length - score.blank,
      showAnswers = review || !timed();
    $('paperProgress').max = items.length;
    $('paperProgress').value = review ? index + 1 : done;
    if (testing()) {
      $('flag').setAttribute('aria-pressed', String(active.flagged));
      label($('flag'), t(active.flagged ? 'unflag' : 'flag'));
    }
    set(
      'countLabel',
      showAnswers
        ? count('rightAnswers', score.correct + ' / ' + items.length)
        : count('answered', done + ' / ' + items.length) + ' · ' + count('flagged', score.flags),
    );
    $('itemGrid').replaceChildren(
      ...items.map((q, i) => {
        const b = document.createElement('button');
        b.textContent = i + 1;
        b.setAttribute('aria-current', String(i === index));
        let status = t('unanswered');
        if (q.answer !== null) {
          b.classList.add(showAnswers ? (q.answer === q.truth ? 'rightItem' : 'wrongItem') : 'filled');
          status = showAnswers ? t(q.answer === q.truth ? 'correct' : 'incorrect') : choice(q.answer);
        } else if (review) b.classList.add('blankItem');
        if (q.flagged) b.classList.add('marked');
        if (!timed() && !review && q.answer === null && i !== done) b.disabled = true;
        label(b, i + 1 + ' · ' + status + (q.flagged ? ' · ' + t('flagged') : ''));
        b.onclick = () => select(i);
        return b;
      }),
    );
    show('nextMistake', review && score.missed.length > 1);
    const grid = $('itemGrid');
    const current = grid.children[index];
    if (current.offsetHeight) {
      const dy = current.getBoundingClientRect().top - grid.getBoundingClientRect().top;
      if (dy < 0 || dy + current.offsetHeight > grid.clientHeight) grid.scrollTop += dy - grid.clientHeight / 2;
    }
  }
  $('nextMistake').onclick = () => {
    for (let i = 1; i < paper.items.length; i++) {
      const target = (paper.index + i) % paper.items.length;
      const q = paper.items[target];
      if (q.answer !== q.truth) return select(target);
    }
  };
  function question() {
    const { items, index } = paper,
      item = items[index],
      card = cards.get(item.id);
    const answered = item.answer !== null,
      feedback = review || (!timed() && answered);
    const last = index === items.length - 1;
    set('qHeading', (review ? t('feedbackTitle') : title()) + '   ' + (index + 1) + ' / ' + items.length);
    show('paperTime', testing());
    show('sheetTime', testing());
    show('flag', testing());
    show('paperBack', review);
    show('submitPaper', testing());
    show('backToReport', review);
    show('nextQ', !(last && review));
    $('previousQ').disabled = !index;
    $('nextQ').disabled = !review && !timed() && !answered;
    set('nextText', last && !review ? t(timed() ? 'submit' : 'finishQuiz') : t('next'));
    $('questionArt').replaceChildren(illustration(card, lang));
    set('statement', card[item.truth ? 'yes' : 'no'][lang]);
    $('question').classList.toggle('hasFeedback', feedback);
    for (const [key, value] of [
      ['yes', true],
      ['no', false],
    ]) {
      const b = $(key);
      b.setAttribute('aria-pressed', String(item.answer === value));
      b.classList.toggle('rightItem', feedback && item.truth === value);
      b.classList.toggle('wrongItem', feedback && item.truth !== value && item.answer === value);
      b.disabled = feedback;
    }
    show('explain', feedback);
    if (feedback) {
      const right = item.answer === item.truth;
      set('judgment', t(answered ? (right ? 'correct' : 'incorrect') : 'unanswered'));
      $('judgment').className = right ? 'success' : 'attention';
      set('correctChoice', ' · ' + t('correctChoice') + ' — ' + choice(item.truth));
      set('reason', card.name[lang] + ' · ' + card.rule[lang]);
    } else {
      for (const id of ['judgment', 'correctChoice', 'reason']) set(id, '');
    }
    updateGrid();
    $('questionBody').scrollTop = 0;
    if (feedback && !review && $('questionBody').scrollHeight > $('questionBody').clientHeight) {
      $('questionBody').scrollTop = $('questionBody').scrollHeight;
    }
  }
  function respond(value) {
    if (review || checkClock() || !answer(paper, value)) return;
    if (!timed()) mark(record.progress, paper.items[paper.index]);
    save();
    question();
  }
  function next() {
    if (checkClock() || $('nextQ').disabled || $('nextQ').hidden) return;
    if (paper.index + 1 < paper.items.length) select(paper.index + 1);
    else if (testing()) confirm(false);
    else if (!review) finish();
  }
  $('yes').onclick = () => respond(true);
  $('no').onclick = () => respond(false);
  $('previousQ').onclick = () => select(paper.index - 1);
  $('nextQ').onclick = next;
  $('paperBack').onclick = $('backToReport').onclick = () => go('schoolResult');

  function report() {
    const { correct, blank, wrong, missed, passed } = results(paper);
    const good = timed() ? passed : !missed.length;
    set('resultsHeading', title());
    set('elapsed', clock(Math.max(0, Math.floor((paper.ended - paper.started) / 1000))));
    set('paperScore', correct + ' / ' + paper.items.length);
    set('paperVerdict', t(timed() ? (passed ? 'pass' : 'complete') : 'rightAnswers'));
    $('scoreDial').classList.toggle('needsWork', !good);
    $('scoreDial').style.setProperty('--score', (100 * correct) / paper.items.length + '%');
    show('timedOut', timed() && secondsLeft(paper) === 0);
    set('correctN', correct);
    set('wrongN', wrong);
    set('blankN', blank);
    $('categoryBreakdown').replaceChildren();
    if (timed()) {
      for (const [key, value] of [
        ['signs', true],
        ['ruleCards', false],
      ]) {
        const subset = paper.items.filter((q) => !!cards.get(q.id).alt === value);
        const span = document.createElement('span');
        span.textContent = count(
          key,
          subset.filter((q) => q.answer === q.truth).length + ' / ' + subset.length,
        );
        $('categoryBreakdown').append(span);
      }
    }
    show('categoryBreakdown', timed());
    show('retryErrors', !!missed.length);
    set('retryErrors', t(blank ? (wrong ? 'retryMissed' : 'retryBlanks') : 'mistakes'));
    set('newQuiz', t(timed() ? 'retryTest' : 'retry'));
    set('nextActivity', t(timed() ? (passed ? 'practical' : 'study') : 'written'));
    $('nextActivity').disabled = timed() && passed && $('practical').disabled;
  }
  $('reviewPaper').onclick = () => {
    review = true;
    paper.index = Math.max(
      0,
      paper.items.findIndex((q) => q.answer !== q.truth),
    );
    go('questionSheet');
  };
  $('retryErrors').onclick = () =>
    begin(
      'errors',
      results(paper).missed.map((q) => cards.get(q.id)),
    );
  $('newQuiz').onclick = () => {
    if (timed()) go('testIntro');
    else begin(paper.kind, quizPool);
  };
  $('nextActivity').onclick = () => {
    if (!timed()) return go('testIntro');
    if (!results(paper).passed) return learn();
    page = '';
    drive();
  };
  function back(toHome = false) {
    if (page === 'questionSheet') {
      if (!toHome && $('questionSheet').classList.contains('openSheet')) return toggleSheet(false);
      if (review) return toHome ? leave() : go('schoolResult');
      return confirm(true);
    }
    leave();
  }
  function keydown(e) {
    const code = e.code;
    if (e.target.matches('select') || $('decision').open) return;
    if (code === 'Escape') back();
    else if (page === 'library' && ['ArrowRight', 'ArrowLeft'].includes(code))
      read(lesson + (code === 'ArrowRight' ? 1 : -1));
    else if (page === 'questionSheet' && !$('questionSheet').classList.contains('openSheet')) {
      if (code === 'Digit1' || code === 'Numpad1') respond(true);
      else if (code === 'Digit2' || code === 'Numpad2') respond(false);
      else if (code === 'KeyF') flag();
      else if (code === 'ArrowLeft') select(paper.index - 1);
      else if (code === 'ArrowRight' || (code === 'Enter' && !e.target.matches('button'))) next();
      else return;
    } else return;
    e.preventDefault();
  }
  return { lobby, localize, keydown, back, restore, render, learn };
}
