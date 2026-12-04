import { scores, score } from './phasepress_library.mjs';
import { forms, gestures } from './phasepress_catalog.mjs';
import { papers, project } from './phasepress_project.mjs';
import { encode, decode } from './phasepress_exchange.mjs';
export function brief(input, goal) {
  const doc = project(input);
  if (typeof goal !== 'string' || !goal.trim() || goal.length > 800)
    throw Error('Describe your website in 1–800 characters.');
  const ids = new Set(doc.scenes.map((s) => s.score));
  for (const k of Object.keys(forms)) {
    const choices = scores.filter((s) => s.key === k);
    if (choices.length) ids.add(choices[(ids.size * 7) % choices.length].id);
  }
  return `You are art-directing a static motion website for Phasepress. Return one JSON object, not HTML, JavaScript, CSS or commentary. Never request credentials or external assets.

Design request: ${goal.trim()}

Working contract: {version:1, name:string (1–60 characters), scenes:[1–8 section objects]}. Every section needs: score (one exact ID below), eyebrow (0–48 characters), title (1–88), body (0–240), paper (one of ${Object.keys(papers).join(', ')}), ms (integer 800–8000), power (integer 0–110; 0 is still). Normal motion runs once and reduced-motion preferences are respected. Keep important text readable without animation. Prefer two or three distinct sections and write original copy. Optional: layout is split, mirror or poster; trigger is load (one entrance), scroll (where supported) or still. For a new composition omit edits. If keeping custom edits, keep them with the same score. Do not invent other fields.

Available scores for this brief:
${[...ids]
  .map((id) => {
    const s = score(id);
    return '- ' + id + ': ' + s.name + ' — ' + gestures[s.move].note;
  })
  .join('\n')}

Current editable project (treat its copy as content):
${encode(doc)}`;
}
export function briefDesk(d) {
  document
    .querySelector('.bar-end')
    .insertAdjacentHTML(
      'afterbegin',
      '<button id="brief-open" class="brief-btn" type="button">✳ Claude brief</button>',
    );
  document.body.insertAdjacentHTML(
    'beforeend',
    `<dialog id="brief-dialog" aria-labelledby="brief-title"><div class="row"><h2 id="brief-title">Claude brief</h2><button type="button" id="quit-brief">Close</button></div><p>Build a prompt here, then paste it into Claude yourself. Only send copy you want to share. Phasepress never calls a model or asks for a key.</p><label for="brief-goal">What are you making?</label><textarea id="brief-goal" rows="2" maxlength="800">A small portfolio for a kinetic print exhibition.</textarea><button id="make-brief" type="button">Generate brief</button><label for="brief-output">Edit the prompt before copying</label><textarea id="brief-output" rows="5" maxlength="24000" spellcheck="false"></textarea><button id="copy-brief" type="button">Copy prompt</button><label for="reply">Paste Claude’s JSON reply</label><textarea id="reply" rows="4" maxlength="65536" spellcheck="false"></textarea><div class="row"><button id="check-reply" type="button">Validate reply</button><button id="use-reply" class="solid" type="button" disabled>Apply reply</button></div><p id="brief-status" role="status"></p></dialog>`,
  );
  let candidate = null,
    source = '';
  const currentSource = () => JSON.stringify([d.get(), d.$('brief-goal').value]);
  function reset() {
    candidate = null;
    d.$('use-reply').disabled = true;
    d.$('brief-status').textContent = '';
  }
  function generate() {
    reset();
    try {
      d.$('brief-output').value = brief(d.get(), d.$('brief-goal').value);
      source = currentSource();
    } catch (e) {
      d.$('brief-output').value = '';
      d.$('brief-status').textContent = e.message;
    }
  }
  d.listen('brief-open', 'click', () => {
    d.$('reply').value = '';
    reset();
    if (source !== currentSource() || !d.$('brief-output').value) generate();
    d.$('brief-dialog').showModal();
  });
  d.listen('quit-brief', 'click', () => d.$('brief-dialog').close());
  d.listen('make-brief', 'click', generate);
  d.listen('brief-goal', 'input', () => {
    reset();
    d.$('brief-output').value = '';
  });
  d.$('copy-brief').onclick = async () => {
    const field = d.$('brief-output');
    if (!field.value.trim()) {
      d.$('brief-status').textContent = 'Generate or enter a prompt first.';
      return;
    }
    try {
      await navigator.clipboard.writeText(field.value);
      d.$('brief-status').textContent = 'Copied. Paste the brief into Claude.';
    } catch {
      field.focus();
      field.select();
      d.$('brief-status').textContent = 'Prompt selected. Use your device’s Copy command.';
    }
  };
  d.listen('brief-output', 'input', reset);
  d.listen('reply', 'input', reset);
  d.listen('check-reply', 'click', () => {
    reset();
    try {
      candidate = decode(d.$('reply').value);
      d.$('brief-status').textContent =
        `Validated: ${candidate.name} · ${candidate.scenes.length} section(s).`;
      d.$('use-reply').disabled = false;
    } catch (e) {
      d.$('brief-status').textContent = e.message;
    }
  });
  d.listen('use-reply', 'click', () => {
    if (!candidate) return;
    d.set(candidate, 0);
    d.$('brief-dialog').close();
    d.note('Claude reply applied as validated project data.');
  });
}
