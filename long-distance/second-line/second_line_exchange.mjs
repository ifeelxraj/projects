import { el } from '../shared/between_us_dom.mjs';
import { copyText, revealCopy } from '../shared/between_us_share.mjs';
import { download } from '../shared/between_us_files.mjs';
import { face } from '../common-hours/common_hours_windows.mjs';
import { windows, channels } from './second_line_plan.mjs';
import {
  available,
  calendar,
  choices,
  decode,
  matchReply,
  respond,
  MAX_CARD_BYTES,
} from './second_line_cards.mjs';
const names = { first: 'First window', backup: 'Backup window', pass: 'Neither works' };
export function exchangeDesk({ $, get, restore, options }) {
  $('plan-tools').innerHTML =
    `<div class="actions"><button id="plan-out" class="strong" type="button">Download plan card</button><button id="plan-copy" type="button">Copy JSON</button><button id="plan-ical" type="button">Calendar .ics</button></div><textarea id="copy-fallback" rows="3" aria-label="Plan JSON to copy" readonly hidden></textarea><p class="hint" id="out-note" role="status">A plan contains the two windows and route type, not contact details or zones.</p>`;
  $('extras').insertAdjacentHTML(
    'beforeend',
    `<section class="panel exchange" aria-labelledby="mail-title"><div class="stamp">03 / HANDOFF</div><h2 id="mail-title">Exchange a card</h2><p>Send the plan privately through a route you already trust. On another device, your partner can read it in their own time zone and reply with a window. Opening a card never calls anyone or replaces your plan.</p><div class="actions"><button id="mail-open" type="button">Open a plan or reply ↗</button></div><p id="mail-state" role="status" class="hint">No card opened.</p></section>`,
  );
  document.body.insertAdjacentHTML(
    'beforeend',
    `<dialog id="mail-dialog" aria-labelledby="mail-heading"><div class="dialog-head"><h2 id="mail-heading">Card reader</h2><button id="mail-close" type="button">Close</button></div><p class="hint">A card is readable and editable, not signed or encrypted. A matching reply isn't proof of identity.</p><label>Choose card · up to 3 KiB<input type="file" id="mail-file" accept=".json,application/json"></label><label>Or paste card JSON<textarea id="mail-raw" rows="4" maxlength="3072" spellcheck="false"></textarea></label><button id="mail-proof" type="button">Check card</button><p class="message" id="mail-message" role="status"></p><div id="mail-plan" hidden><p id="mail-times"></p><label>Your choice<select id="mail-choice"></select></label><div class="actions"><button class="strong" id="reply-out" type="button">Download reply</button><button id="mail-restore" type="button">Reopen as my original plan</button></div></div></dialog>`,
  );
  let read = null,
    revision = 0;
  const out = (t) => ($('out-note').textContent = t);
  const msg = (t) => ($('mail-message').textContent = t);
  function clear() {
    revision++;
    read = null;
    $('mail-plan').hidden = true;
    $('mail-times').replaceChildren();
    msg('');
  }
  const stringify = (v) => JSON.stringify(v, null, 2);
  function refreshChoices(c) {
    const allowed = available(c);
    options(
      $('mail-choice'),
      choices.map((k) => [k, names[k]]),
      allowed[0],
    );
    for (const o of $('mail-choice').options) o.disabled = !allowed.includes(o.value);
    return allowed;
  }
  function proof() {
    clear();
    $('mail-state').textContent = 'No reply matched in this check.';
    try {
      const c = decode($('mail-raw').value);
      if (c.format === 'second-line/reply-1') {
        if (!get()) throw Error('Reopen your original plan first, then check this reply.');
        const choice = matchReply(get(), c),
          w = windows(c.plan).find((w) => w.slot === choice);
        const result =
          `Matching appointment details · ${names[choice]}.` +
          (w && w.start <= Date.now() ? ' That window is in the past.' : '');
        msg(result + ' Confirm through your known route.');
        $('mail-state').textContent = result;
        return;
      }
      read = c;
      const z = $('home-zone').value;
      for (const w of windows(c))
        $('mail-times').append(
          el(
            'span',
            { class: 'received-window' },
            `${names[w.slot]}: ${face(w.start, z)} → ${face(w.end, z)}`,
          ),
        );
      $('mail-times').append(
        el('span', { class: 'received-window' }, channels.get(c.channel)),
      );
      const allowed = refreshChoices(c);
      $('mail-plan').hidden = false;
      msg(
        allowed.length === 1
          ? 'Both windows have passed. You can reply that neither works.'
          : 'Valid plan. Your own plan has not changed.',
      );
    } catch (e) {
      msg(e.message);
    }
  }
  $('mail-open').onclick = () => {
    clear();
    $('mail-file').value = $('mail-raw').value = '';
    $('mail-dialog').showModal();
  };
  $('mail-close').onclick = () => $('mail-dialog').close();
  $('mail-dialog').addEventListener('close', clear);
  $('mail-raw').oninput = () => {
    clear();
    $('mail-file').value = '';
  };
  $('mail-proof').onclick = proof;
  $('mail-file').onchange = async () => {
    clear();
    $('mail-raw').value = '';
    const token = revision,
      f = $('mail-file').files[0];
    if (!f) return;
    try {
      if (f.size > MAX_CARD_BYTES) throw Error('Use a plan or reply no larger than 3 KiB.');
      const text = await f.text();
      if (token !== revision || !$('mail-dialog').open) return;
      $('mail-raw').value = text;
      proof();
    } catch (e) {
      if (token === revision) msg(e.message);
    }
  };
  $('reply-out').onclick = () => {
    try {
      if (!read) return;
      const r = respond(read, $('mail-choice').value);
      download('second-line.reply.json', r);
      $('mail-state').textContent = 'Reply downloaded. Nothing is sent automatically.';
      msg('Reply downloaded. Share the file through the route you trust.');
    } catch (e) {
      if (read) refreshChoices(read);
      msg(e.message);
    }
  };
  $('mail-restore').onclick = () => {
    if (!read) return;
    const p = read;
    restore(p);
    $('mail-dialog').close();
    $('mail-state').textContent =
      'Original plan reopened in memory. Check a reply against this version.';
  };
  $('plan-out').onclick = () => {
    const p = get();
    if (p) {
      download('second-line.plan.json', p);
      out('Plan downloaded. Keep a copy if you want to match a reply later.');
    }
  };
  $('plan-copy').onclick = async () => {
    const p = get();
    if (!p) return;
    const raw = stringify(p),
      ok = await copyText(raw);
    if (get() !== p) return;
    if (ok) out('Plan JSON copied. Send it only where you choose.');
    else {
      revealCopy($('copy-fallback'), raw);
      out('Plan selected. Use Copy on your device.');
    }
  };
  $('plan-ical').onclick = () => {
    const p = get();
    if (p) {
      download('second-line.ics', calendar(p), 'text/calendar;charset=utf-8');
      out(
        'Two tentative calendar windows downloaded. No alarm, contact or invitation was sent.',
      );
    }
  };
  return () => {
    const p = get();
    for (const b of ['plan-out', 'plan-copy', 'plan-ical']) $(b).disabled = !p;
    $('copy-fallback').hidden = true;
    $('copy-fallback').value = '';
    out('A plan contains the two windows and route type, not contact details or zones.');
    $('mail-state').textContent = 'No reply checked for this plan.';
  };
}
