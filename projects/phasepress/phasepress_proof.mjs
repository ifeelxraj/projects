import { site } from './phasepress_render.mjs';
export function proofDesk(d) {
  d.$('below').insertAdjacentHTML(
    'beforeend',
    `<section class="module"><span class="overline">OUTPUT PROOF</span><h2>See the finished site</h2><p>Preview all sections together at desktop or phone width. This is the same standalone HTML that Export downloads.</p><button id="proof-open" type="button">Preview website ↗</button></section>`,
  );
  document.body.insertAdjacentHTML(
    'beforeend',
    `<dialog id="proof-dialog" class="proof-dialog" aria-labelledby="proof-title"><div class="row"><h2 id="proof-title">Website proof</h2><button id="proof-close" type="button">Close</button></div><div class="row widths" role="group" aria-label="Proof width"><button id="wide" type="button">Desktop</button><button id="narrow" type="button">Phone</button><button id="replay-site" type="button">Replay</button></div><iframe sandbox="" referrerpolicy="no-referrer" title="Exported website proof" id="site-frame"></iframe></dialog>`,
  );
  let markup = '';
  function width(phone) {
    d.$('site-frame').classList.toggle('phone', phone);
    d.$('wide').setAttribute('aria-pressed', String(!phone));
    d.$('narrow').setAttribute('aria-pressed', String(phone));
  }
  d.listen('proof-open', 'click', () => {
    d.stop();
    markup = site(d.get());
    width(false);
    d.$('site-frame').srcdoc = markup;
    d.$('proof-dialog').showModal();
  });
  d.listen('wide', 'click', () => width(false));
  d.listen('narrow', 'click', () => width(true));
  d.listen('replay-site', 'click', () => (d.$('site-frame').srcdoc = markup));
  d.listen('proof-close', 'click', () => d.$('proof-dialog').close());
  d.listen('proof-dialog', 'close', () => {
    d.$('site-frame').removeAttribute('srcdoc');
    markup = '';
  });
}
