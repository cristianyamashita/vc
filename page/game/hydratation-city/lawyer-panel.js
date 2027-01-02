// The desk of the lawyer: every charge on the account of the player, what the lawyer
// asks for, and what an arrest would cost instead. The rules are in billing.js.
import { defence, settlement, stationFee } from './billing.js';

export function lawyerMenu({ p, t, dialog, element, button, close, pay }) {
  const money = (n) => (n < 0 ? '−$' : '$') + Math.abs(n).toLocaleString(document.documentElement.lang);
  const { items, total, fee } = defence(p);
  dialog('lawyer');
  const leave = (label) => {
    const b = button(label, close, undefined, total ? '0' : 'Enter');
    b.id = 'lawyer-leave';
    return b;
  };
  if (!total) {
    element('p', t('lawyerClean'));
    leave('OK').className = 'main';
    return;
  }
  element('p', t('lawyerOffer'));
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
  for (const { kind, n, sum } of items) row(t('bill_' + kind), n, money(sum), kind);
  row(t('lawyerArrest'), 1, money(Math.max(0, p.cash - settlement(p.cash, total + stationFee).left)), 'arrest');
  row(t('lawyerFee'), 1, money(fee), 'total');
  const chased = p.pursuit || p.wanted > 0, short = fee - p.cash;
  row(t('billBalance'), 1, money(p.cash) + (short > 0 ? '' : ' → ' + money(-short)), 'left');
  if (chased) element('p', t('lawyerChased')).className = 'bill-note';
  const settle = button(short > 0 ? t('lawyerShort').replace('#', money(short)) : t('lawyerPay') + ' · ' + money(fee), pay, undefined, '1');
  settle.id = 'lawyer-pay';
  settle.className = 'main';
  settle.disabled = short > 0 || !!chased;
  leave(t('lawyerLater'));
}
