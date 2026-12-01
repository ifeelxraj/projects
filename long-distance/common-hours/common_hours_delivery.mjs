import { plan } from '../date-night/date_night_plans.mjs';
import { pack } from '../date-night/date_night_invite.mjs';
import { appointment } from '../date-night/date_night_calendar.mjs';
import { fragmentLink } from '../shared/between_us_share.mjs';
import { el } from '../shared/between_us_dom.mjs';
import { copyCard } from '../shared/between_us_fieldnotes.mjs';
import { report, actionButton } from '../shared/between_us_forms.mjs';
import { uniqueId } from '../shared/between_us_records.mjs';
import { download } from '../shared/between_us_files.mjs';
export function oneCall(start, minutes, home, away, id) {
  return plan({ title: 'Our call', start, minutes, home, away, id });
}
export function invitation(base, p, forMe = false) {
  const u = new URL(base);
  if (!['http:', 'https:'].includes(u.protocol))
    throw Error('Open the running site to invite someone.');
  const dest = new URL('/date-night/', u.origin);
  return fragmentLink(dest, 'date', pack(forMe ? { ...p, home: p.away, away: p.home } : p));
}
export function delivery(read) {
  const mine = el('a', { class: 'button secondary' }, 'Preview in my datebook'),
    copy = el('button', { type: 'button', class: 'subtle' }, 'Copy one-call invite'),
    field = el('input', {
      class: 'fn-share',
      readonly: true,
      hidden: true,
      'aria-label': 'One-call invite to copy',
    });
  const clear = copyCard(copy, field, () => invitation(location.href, read()), report);
  const save = actionButton('Download call .ics', () =>
    download(
      'our-call.ics',
      appointment({ ...read(), id: uniqueId() }),
      'text/calendar;charset=utf-8',
    ),
  );
  return {
    view: el(
      'div',
      { class: 'fn-line' },
      el(
        'p',
        { class: 'small' },
        'Send just this call, not your weekly routine. Neither calendar is updated automatically.',
      ),
      el('div', { class: 'row' }, mine, copy, save),
      field,
    ),
    refresh() {
      clear();
      mine.href = invitation(location.href, read(), true);
    },
  };
}
