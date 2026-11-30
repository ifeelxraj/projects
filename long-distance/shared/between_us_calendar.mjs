import { el } from './between_us_dom.mjs';
import { monthCells, monthStart, prettyDay, localToday } from './between_us_dates.mjs';

export function calendar(
  host,
  { month, selected, describe = () => '', onMonth, onSelect },
) {
  const focus = host.contains(document.activeElement)
    ? document.activeElement?.dataset?.focusKey
    : null;
  const title = prettyDay(month, { month: 'long', year: 'numeric' });
  const turn = (n, label) =>
    el(
      'button',
      {
        type: 'button',
        class: 'icon-btn',
        'data-focus-key': n < 0 ? 'previous' : 'next',
        'aria-label': label,
        disabled:
          (n < 0 && month.startsWith('0001-01')) || (n > 0 && month.startsWith('9999-12')),
        onclick: () => onMonth(monthStart(month, n)),
      },
      n < 0 ? '‹' : '›',
    );
  const grid = el('div', { class: 'month-grid', 'aria-label': title });
  for (const d of ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'])
    grid.append(el('span', { class: 'weekday' }, d));
  for (const date of monthCells(month)) {
    if (!date) {
      grid.append(el('span', { 'aria-hidden': 'true' }));
      continue;
    }
    const mark = describe(date);
    grid.append(
      el(
        'button',
        {
          type: 'button',
          'data-focus-key': date,
          class: 'day' + (mark ? ' marked' : ''),
          'aria-label': prettyDay(date) + (mark ? ': ' + mark : ''),
          'aria-pressed': String(date === selected),
          'aria-current': date === localToday() ? 'date' : undefined,
          title: mark || date,
          onclick: () => onSelect(date),
        },
        String(+date.slice(-2)),
      ),
    );
  }
  host.replaceChildren(
    el(
      'div',
      { class: 'cal-head' },
      turn(-1, 'Previous month'),
      el('strong', {}, title),
      turn(1, 'Next month'),
    ),
    grid,
  );
  if (focus) {
    const target = [...host.querySelectorAll('[data-focus-key]')].find(
      (b) => b.dataset.focusKey === focus,
    );
    target?.focus({ preventScroll: true });
  }
}
