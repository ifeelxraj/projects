(() => {
  'use strict';
  const app = globalThis.NightGame,
    { meta, policy, inspect } = app,
    cards = globalThis.NightCards;
  const $ = (id) => document.getElementById(id),
    json = (x) => JSON.stringify(x, null, 2);
  function el(tag, text, cls) {
    const n = document.createElement(tag);
    if (text !== undefined) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  }
  function button(label, fn) {
    const b = el('button', label, 'quiet');
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  }
  function saveText(name, text, type) {
    const blob = new Blob([text], { type });
    const url = URL.createObjectURL(blob),
      a = el('a');
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  function readDraft() {
    if ($('editor').value.length > 30000)
      throw new Error('Keep the record under 30,000 characters.');
    return JSON.parse($('editor').value);
  }
  function validDraft() {
    const draft = readDraft();
    const result = inspect(draft);
    if (!result.ok) throw new Error('Resolve the failed checks before exporting.');
    return draft;
  }
  let index = 0,
    card,
    extension = { changed() {}, load() {} };
  document.title = meta.name + ' · Fieldwork';
  document.body.dataset.topic = meta.kind;
  $('name').textContent = meta.name;
  $('edition').textContent = meta.day + ' / IST';
  $('topic').textContent = meta.label.toUpperCase();
  $('purpose').textContent = meta.purpose;
  $('count').textContent = `${cards.length} case files`;
  $('policy').textContent = policy;
  $('question').textContent = meta.question;
  function evaluate() {
    const list = $('findings');
    list.replaceChildren();
    try {
      const result = inspect(readDraft());
      $('verdict').textContent = result.ok
        ? 'Meets this edition’s criteria.'
        : 'Needs review.';
      result.checks.forEach((c) => {
        const li = el('li');
        li.dataset.pass = c.pass;
        li.append(
          el('strong', (c.pass ? 'Pass · ' : 'Review · ') + c.label),
          el('span', c.detail),
        );
        list.append(li);
      });
    } catch (e) {
      $('verdict').textContent = 'Cannot read record: ' + e.message;
    }
  }
  $('review-download').addEventListener('click', () => {
    try {
      const report = inspect(readDraft());
      const note = [
        meta.name + ' · ' + meta.day,
        meta.label,
        '',
        policy,
        '',
        report.ok ? 'Meets this profile.' : 'Needs review.',
        ...report.checks.map(
          (c) => `${c.pass ? 'PASS' : 'REVIEW'} · ${c.label}: ${c.detail}`,
        ),
        '',
        'Educational review of supplied data; no live verification performed.',
      ];
      saveText('fieldwork-review.txt', note.join('\n') + '\n', 'text/plain');
    } catch (e) {
      $('verdict').textContent = 'Cannot export: ' + e.message;
    }
  });
  function load(value) {
    $('editor').value = json(value);
    extension.changed();
    evaluate();
    extension.load(value);
  }
  $('evaluate').addEventListener('click', evaluate);
  $('starter').addEventListener('click', () => load(card.records[card.answer]));
  $('editor').addEventListener('input', () => {
    extension.changed();
    $('verdict').textContent = 'Edited. Evaluate the new record.';
    $('findings').replaceChildren();
  });
  function reset() {
    $('records')
      .querySelectorAll('input')
      .forEach((x) => (x.checked = false));
    $('status').textContent = 'Inspect the three candidates. Exactly one meets the brief.';
  }
  function open(i) {
    index = i;
    card = cards[i];
    $('deck').value = String(i);
    $('card-title').textContent = card.title;
    $('records').replaceChildren();
    card.records.forEach((record, j) => {
      const letter = String.fromCharCode(65 + j),
        article = el('article'),
        radio = el('input');
      radio.type = 'radio';
      radio.name = 'decision';
      radio.value = String(j);
      const label = el('label');
      label.append(radio, el('span', 'Candidate ' + letter));
      const details = el('details');
      details.append(el('summary', 'Inspect evidence'), el('pre', json(record)));
      article.append(
        label,
        details,
        button('Load ' + letter + ' in workbench', () => {
          load(record);
          $('workbench').focus();
        }),
      );
      $('records').append(article);
    });
    $('previous').disabled = i === 0;
    $('next').disabled = i === cards.length - 1;
    reset();
    load(card.records[card.answer]);
  }
  function fromHash() {
    const m = /^#card-([1-9]\d*)$/.exec(location.hash);
    open(m && Number(m[1]) <= cards.length ? Number(m[1]) - 1 : 0);
  }
  function go(i) {
    location.hash = 'card-' + (i + 1);
  }
  cards.forEach((c, i) => $('deck').add(new Option(`${i + 1}. ${c.title}`, String(i))));
  $('deck').addEventListener('change', () => go(Number($('deck').value)));
  $('previous').addEventListener('click', () => go(index - 1));
  $('next').addEventListener('click', () => go(index + 1));
  $('reset').addEventListener('click', reset);
  $('hint').addEventListener('click', () => {
    const i = card.witness.findIndex(Boolean);
    const c = inspect(card.records[i]).checks.find((x) => !x.pass);
    $('status').textContent =
      'Hint: compare the evidence for “' + c.label + '” to the brief.';
  });
  $('decide').addEventListener('click', () => {
    const n = $('records').querySelector('input:checked');
    if (!n) {
      $('status').textContent = 'Pick a candidate first.';
      return;
    }
    const failed = inspect(card.records[Number(n.value)]).checks.filter((c) => !c.pass);
    $('status').textContent = failed.length
      ? 'Needs review: ' + failed.map((c) => c.label + ' — ' + c.detail).join('; ')
      : 'Case solved. This candidate meets every criterion.';
  });
  const pane = $('special');
  // The compiler inserts only this edition's optional, reviewed creative workspace.
$('work-title').textContent = 'Storyboard editor';
$('work-help').textContent =
  'Edit the starter or paste storyboard JSON written with Claude. Evaluate it, scrub the preview, then export a silent motion graphic. No media is sent to any service.';
pane.className = 'special-pane';
const p = meta.rules,
  subject = el('input'),
  brief = el('pre'),
  canvas = el('canvas'),
  scrub = el('input'),
  notice = el('p'),
  player = el('video'),
  download = el('a', 'Download video');
subject.type = 'text';
subject.id = 'film-subject';
subject.maxLength = 400;
const subjLabel = el('label', 'Subject for a Claude storyboard brief');
subjLabel.htmlFor = subject.id;
canvas.width = p.width;
canvas.height = p.height;
canvas.setAttribute('aria-label', 'Storyboard frame preview');
const ctx = canvas.getContext('2d');
scrub.type = 'range';
scrub.id = 'frame';
scrub.min = 0;
scrub.step = 1;
const frameLabel = el('label', 'Preview frame');
frameLabel.htmlFor = scrub.id;
notice.setAttribute('role', 'status');
notice.id = 'film-status';
player.controls = true;
player.playsInline = true;
player.hidden = true;
download.download = 'fieldwork-motion.webm';
download.hidden = true;
let clip = null,
  active = null,
  objectUrl = null;
const total = (d) => d.shots.reduce((sum, s) => sum + s.frames, 0);
function palette(i) {
  return [
    ['#213942', '#a6e6ce', '#f9e7ae'],
    ['#392e50', '#f6bfa6', '#b1c9f0'],
    ['#233a50', '#f4d18d', '#aed6da'],
    ['#3a382c', '#eed2a9', '#b5cb8a'],
  ][i % 4];
}
function wrap(text, max) {
  const lines = [''];
  for (const c of [...text]) {
    const i = lines.length - 1;
    if (ctx.measureText(lines[i] + c).width > max && lines[i].length) lines.push(c);
    else lines[i] += c;
  }
  return lines;
}
function paint(d, f) {
  const { index: i, progress: t } = app.frameAt(d.shots, f),
    shot = d.shots[i],
    [bg, fg, mark] = palette(i),
    w = p.width,
    h = p.height,
    u = Math.min(w, h);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#ffffff20';
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += u / 8) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  const cx = w * 0.73,
    cy = h * 0.32,
    r = u * 0.22;
  ctx.strokeStyle = mark;
  ctx.fillStyle = fg;
  ctx.lineWidth = Math.max(2, u / 100);
  if (shot.motif === 'orbit') {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + Math.cos(t * 5) * r, cy + Math.sin(t * 5) * r, r * 0.25, 0, Math.PI * 2);
    ctx.fill();
  }
  if (shot.motif === 'steps') {
    for (let j = 0; j < 5; j++)
      ctx.fillRect(
        cx - r + j * r * 0.38,
        cy + r * 0.8 - (j + 1) * r * (0.22 + 0.1 * t),
        r * 0.28,
        (j + 1) * r * (0.22 + 0.1 * t),
      );
  }
  if (shot.motif === 'wave') {
    ctx.beginPath();
    for (let j = 0; j <= 60; j++) {
      const x = cx - r + (j * r) / 30,
        y = cy + Math.sin(j * 0.16 + t * 6) * r * 0.6;
      j ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();
  }
  if (shot.motif === 'tiles') {
    for (let j = 0; j < 9; j++) {
      ctx.fillStyle = (j + Math.floor(t * 4)) % 3 ? fg : mark;
      ctx.fillRect(
        cx - r + (j % 3) * r * 0.65,
        cy - r + Math.floor(j / 3) * r * 0.65,
        r * (0.4 + 0.1 * t),
        r * (0.4 + 0.1 * t),
      );
    }
  }
  ctx.fillStyle = fg;
  ctx.font = `bold ${Math.round(u * 0.042)}px monospace`;
  ctx.fillText(`FRAME DESK  /  ${String(i + 1).padStart(2, '0')}`, w * 0.06, h * 0.13);
  ctx.fillStyle = '#fff9ed';
  ctx.font = `bold ${Math.round(u * 0.085)}px sans-serif`;
  const lines = wrap(shot.caption, w * 0.88);
  const spacing = u * 0.107;
  lines.forEach((s, j) =>
    ctx.fillText(s.trim(), w * 0.06, h * 0.88 - (lines.length - 1 - j) * spacing),
  );
  ctx.fillStyle = mark;
  ctx.fillRect(0, h - 5, (w * (f + 1)) / total(d), 5);
}
function refreshPreview() {
  clip = validDraft();
  scrub.max = String(total(clip) - 1);
  scrub.value = '0';
  paint(clip, 0);
}
function clearOutput() {
  if (objectUrl) {
    player.pause();
    player.removeAttribute('src');
    player.load();
    URL.revokeObjectURL(objectUrl);
    objectUrl = null;
  }
  player.hidden = download.hidden = true;
  download.removeAttribute('href');
}
function cancel() {
  if (active) {
    active.canceled = true;
    active.finish();
  }
}
function edited() {
  cancel();
  clearOutput();
  clip = null;
  ctx.clearRect(0, 0, p.width, p.height);
  scrub.disabled = true;
  notice.textContent = 'Refresh the preview after editing.';
}
const mime =
  globalThis.MediaRecorder && typeof canvas.captureStream === 'function'
    ? ['video/webm;codecs=vp8', 'video/webm;codecs=vp9', 'video/webm'].find((t) =>
        MediaRecorder.isTypeSupported(t),
      )
    : null;
const renderButton = button('Render video', renderVideo),
  cancelButton = button('Cancel render', cancel);
renderButton.disabled = !mime;
cancelButton.disabled = true;
function renderVideo() {
  if (active || !mime) return;
  let stream, rec, session, timer;
  try {
    refreshPreview();
    const draft = clip;
    clearOutput();
    stream = canvas.captureStream(p.fps);
    rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 900000 });
    const chunks = [];
    session = {
      canceled: false,
      finish() {
        clearTimeout(timer);
        if (rec.state !== 'inactive') rec.stop();
      },
    };
    active = session;
    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    rec.onerror = () => {
      session.canceled = true;
      notice.textContent = 'Encoder error. Try a WebM-capable browser.';
      session.finish();
    };
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      clearTimeout(timer);
      active = null;
      renderButton.disabled = !mime;
      cancelButton.disabled = true;
      scrub.disabled = !clip;
      if (session.canceled) {
        notice.textContent = 'Render canceled. No clip saved.';
        return;
      }
      const blob = new Blob(chunks, { type: 'video/webm' });
      if (!blob.size) {
        notice.textContent = 'The encoder returned no video.';
        return;
      }
      objectUrl = URL.createObjectURL(blob);
      player.src = download.href = objectUrl;
      player.hidden = download.hidden = false;
      notice.textContent = `Video ready · ${p.width} × ${p.height} · ${blob.size.toLocaleString()} bytes.`;
    };
    renderButton.disabled = true;
    cancelButton.disabled = false;
    scrub.disabled = true;
    rec.start();
    const start = performance.now(),
      frames = total(draft);
    function tick() {
      if (active !== session || session.canceled) return;
      const f = Math.floor(((performance.now() - start) * p.fps) / 1000);
      if (f >= frames) {
        session.finish();
        return;
      }
      paint(draft, f);
      scrub.value = String(f);
      notice.textContent = `Rendering ${f + 1} / ${frames} frames. Keep this tab visible.`;
      timer = setTimeout(
        tick,
        Math.max(1, start + ((f + 1) * 1000) / p.fps - performance.now()),
      );
    }
    tick();
  } catch (e) {
    clearTimeout(timer);
    stream?.getTracks().forEach((t) => t.stop());
    active = null;
    renderButton.disabled = !mime;
    cancelButton.disabled = true;
    notice.textContent = e.message;
  }
}
function guarded(fn) {
  return () => {
    if (active) return;
    try {
      fn();
    } catch (e) {
      notice.textContent = e.message;
    }
  };
}
const exportBar = el('div', undefined, 'tools');
exportBar.append(
  renderButton,
  cancelButton,
  button(
    'Save storyboard JSON',
    guarded(() => saveText('storyboard.json', json(validDraft()), 'application/json')),
  ),
  button(
    'Save captions',
    guarded(() => saveText('captions.vtt', app.subtitles(validDraft()), 'text/vtt')),
  ),
);
const promptButton = button(
  'Build Claude brief',
  guarded(() => {
    brief.textContent = app.storyBrief(subject.value);
  }),
);
brief.id = 'story-brief';
subject.addEventListener('input', () => (brief.textContent = ''));
pane.append(
  el('h3', 'Motion-graphics bench'),
  el(
    'p',
    'Claude can draft the shot list from this brief. The animation and WebM encoding happen here, without Claude, a key or a camera.',
  ),
  subjLabel,
  subject,
  promptButton,
  brief,
  canvas,
  frameLabel,
  scrub,
  button(
    'Refresh preview',
    guarded(() => {
      refreshPreview();
      scrub.disabled = false;
      notice.textContent = 'Preview refreshed.';
    }),
  ),
  exportBar,
  notice,
  player,
  download,
);
scrub.addEventListener('input', () => {
  if (clip && !active) paint(clip, Number(scrub.value));
});
extension = {
  changed: edited,
  load(d) {
    subject.value = typeof d.title === 'string' ? d.title : 'A short visual explanation';
    brief.textContent = app.storyBrief(subject.value);
    try {
      refreshPreview();
      scrub.disabled = false;
      notice.textContent = mime
        ? 'Ready to preview or render.'
        : 'WebM recording is unavailable here. Export JSON or captions instead.';
    } catch {
      notice.textContent = 'Resolve the failed checks to preview or render.';
    }
  },
};
window.addEventListener('pagehide', () => {
  cancel();
  clearOutput();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) cancel();
});
  window.addEventListener('hashchange', fromHash);
  fromHash();
})();
