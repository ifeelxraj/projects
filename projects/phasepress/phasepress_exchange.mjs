import { project } from './phasepress_project.mjs';
export const LIMIT = 65536;
export const sceneFields = [
  'score',
  'title',
  'body',
  'eyebrow',
  'paper',
  'ms',
  'power',
  'layout',
  'trigger',
  'edits',
];
function shape(v, allowed, label) {
  if (
    !v ||
    Array.isArray(v) ||
    typeof v !== 'object' ||
    Object.keys(v).some((k) => !allowed.includes(k))
  )
    throw Error(
      `Unknown or missing ${label} shape. Import project JSON, not HTML, CSS or code.`,
    );
}
export const encode = (input) => JSON.stringify(project(input), null, 2);
export function decode(raw) {
  if (
    typeof raw !== 'string' ||
    raw.length > LIMIT ||
    new TextEncoder().encode(raw).length > LIMIT
  )
    throw Error('Keep the project under 64 KiB.');
  const text = raw.trim(),
    wrapped = /^```(?:json)?\s*\n([\s\S]*?)\n```$/i.exec(text);
  let obj;
  try {
    obj = JSON.parse(wrapped ? wrapped[1] : text);
  } catch {
    throw Error('Paste one complete JSON project.');
  }
  shape(obj, ['version', 'name', 'scenes'], 'project');
  if (!Array.isArray(obj.scenes) || obj.scenes.length > 8) throw Error('Use 1–8 sections.');
  for (const scene of obj.scenes) shape(scene, sceneFields, 'section');
  return project(obj);
}
export function exchangeDesk(d) {
  d.$('below').insertAdjacentHTML(
    'beforeend',
    `<section class="module files"><span class="overline">WORKING FILE</span><h2>Project exchange</h2><p>HTML is the finished website. JSON is your editable working file.</p><div class="row"><button id="save-json" type="button">Download project JSON</button><button id="open-json" type="button">Import project</button></div></section>`,
  );
  document.body.insertAdjacentHTML(
    'beforeend',
    `<dialog id="import-dialog" aria-labelledby="import-title"><div class="row"><h2 id="import-title">Import a project</h2><button type="button" id="quit-import">Close</button></div><p>Choose a working file or paste project JSON. Check the proof before replacing your canvas.</p><label for="upload-json">Working file (64 KiB maximum)</label><input type="file" id="upload-json" accept="application/json,.json"><label for="paste-json">Project JSON</label><textarea id="paste-json" rows="8" maxlength="65536" spellcheck="false"></textarea><p id="import-result" role="status"></p><div class="row"><button type="button" id="proof-json">Check JSON</button><button class="solid" id="apply-json" disabled type="button">Use this project</button></div></dialog>`,
  );
  let proof = null;
  function clear() {
    proof = null;
    d.$('apply-json').disabled = true;
    d.$('import-result').textContent = '';
  }
  function validate() {
    clear();
    try {
      proof = decode(d.$('paste-json').value);
      d.$('import-result').textContent =
        `Ready: ${proof.name} · ${proof.scenes.length} section(s).`;
      d.$('apply-json').disabled = false;
    } catch (e) {
      d.$('import-result').textContent = e.message;
    }
  }
  d.listen('save-json', 'click', () =>
    d.download('studio.phasepress.json', encode(d.get()), 'application/json'),
  );
  d.listen('open-json', 'click', () => {
    clear();
    d.$('paste-json').value = '';
    d.$('upload-json').value = '';
    d.$('import-dialog').showModal();
  });
  d.listen('quit-import', 'click', () => d.$('import-dialog').close());
  d.listen('paste-json', 'input', clear);
  d.listen('proof-json', 'click', validate);
  d.listen('apply-json', 'click', () => {
    if (!proof) return;
    d.set(proof, 0);
    d.$('import-dialog').close();
    d.note('Project imported.');
  });
  d.$('upload-json').onchange = async () => {
    clear();
    const f = d.$('upload-json').files[0];
    if (!f) return;
    try {
      if (f.size > LIMIT) throw Error('Keep the project under 64 KiB.');
      const raw = await f.text();
      if (d.$('upload-json').files[0] !== f || !d.$('import-dialog').open) return;
      d.$('paste-json').value = raw;
      validate();
    } catch (e) {
      d.$('import-result').textContent = e.message;
    }
  };
}
