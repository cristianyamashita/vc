// Opens the pages of a test as somebody who has been to the city before, so
// the questions of the first visit do not stand in front of the game.
const known = () => {
  const key = 'vc.hydratationCity.prefs.v1';
  try {
    if (!localStorage.getItem(key)) localStorage.setItem(key, '{}');
  } catch {
    // A blank page has no storage.
  }
};
export function returning(browser) {
  for (const make of ['newContext', 'newPage']) {
    const open = browser[make].bind(browser);
    browser[make] = async (...options) => {
      const target = await open(...options);
      await target.addInitScript(known);
      return target;
    };
  }
  return browser;
}
