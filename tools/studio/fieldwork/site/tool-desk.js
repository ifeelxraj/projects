$('work-title').textContent = 'Test a tool input';
pane.className = 'special-pane';
const source = el('textarea'),
  output = el('pre'),
  tip = el('p');
source.id = 'source-note';
source.maxLength = 4000;
source.rows = 3;
output.id = 'tool-pack';
tip.setAttribute('role', 'status');
const label = el('label', 'Source note for Claude');
label.htmlFor = source.id;
function pack() {
  return app.toolPack(source.value);
}
function refresh() {
  try {
    output.textContent = json(pack());
    tip.textContent = 'Ready to use as a prompt pack.';
  } catch (e) {
    output.textContent = '';
    tip.textContent = e.message;
  }
}
pane.append(
  el('h3', 'Claude tool pack'),
  el(
    'p',
    'This is a local prompt and tool-definition builder. No API call, model response or tool execution occurs. Use public or invented notes.',
  ),
  label,
  source,
  button('Build tool pack', refresh),
  button('Download tool pack', () => {
    try {
      saveText('claude-tool-pack.json', json(pack()), 'application/json');
    } catch (e) {
      tip.textContent = e.message;
    }
  }),
  tip,
  output,
);
source.addEventListener('input', () => {
  output.textContent = '';
  tip.textContent = 'Rebuild to preview the updated note.';
});
extension = {
  changed() {},
  load(d) {
    source.value =
      'Prepare ' + meta.rules.task + ' from this fictional catalog note: ' + json(d);
    refresh();
  },
};
