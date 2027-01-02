// The bill on the way out of the hospital or the police station, or a traffic fine: what for, how
// much, and what is left. There is nothing to choose, so closing it pays as well.
import { settlement } from './billing.js';

export function createBill({ dialog, element, button, modal, t, pay }) {
  let paying, again = 0;
  const money = (n) => (n < 0 ? '−$' : '$') + Math.abs(n).toLocaleString(document.documentElement.lang);
  function show({ bill, cash }) {
    dialog({ station: 'billStation', fine: 'billFine' }[bill.place] ?? 'billHospital');
    modal.dataset.bill = bill.at;
    const list = element('table');
    list.id = 'bill';
    const row = (label, n, sum, name = '') => {
      const line = element('tr', '', list);
      line.className = name;
      const head = element('th', label, line);
      head.scope = 'row';
      if (n > 1) element('small', ' × ' + n, head);
      element('td', sum, line);
    };
    for (const { kind, n, sum, kmh, limit } of bill.items) row(t('bill_' + kind) + (kmh ? ` · ${kmh} / ${limit} km/h` : ''), n, sum ? money(sum) : t('noCharge'), kind);
    row(t('billTotal'), 1, money(bill.total), 'total');
    const { left, forgiven } = settlement(cash, bill.total);
    if (forgiven) row(t('billForgiven'), 1, money(-forgiven), 'forgiven');
    row(t('billBalance'), 1, money(cash) + ' → ' + money(left), left < 0 ? 'left owed' : 'left');
    if (left < 0) element('p', t('billDebt')).className = 'bill-note';
    const ok = button('OK', () => (settle(), modal.close()), undefined, 'Enter');
    ok.id = 'bill-ok';
    ok.className = 'main';
    ok.focus({ focusVisible: false, preventScroll: true });
  }
  function settle() {
    if (!modal.dataset.bill) return;
    paying = +modal.dataset.bill;
    delete modal.dataset.bill;
    // A room answers a moment later. Ask again if it never does.
    again = performance.now() + 4000;
    pay();
  }
  modal.addEventListener('close', () => modal.open || settle());
  return (w, p) => {
    const { bill } = p;
    if (!bill || w.tick - bill.at < 24 || (bill.at === paying && performance.now() < again)) return;
    show(p);
  };
}
