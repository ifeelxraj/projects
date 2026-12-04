export function triggerDesk(d) {
  d.$('fields').insertAdjacentHTML(
    'beforeend',
    `<div class="bank"><label for="trigger">Playback on the website</label><select id="trigger"><option value="load">Page entrance</option><option value="scroll">Scroll with section</option><option value="still">Still plate</option></select><p class="swatch-read">Unsupported scroll timelines fall back to an entrance. Reduced-motion viewers always see a still plate.</p></div>`,
  );
  d.listen('trigger', 'change', () => d.patch({ trigger: d.$('trigger').value }));
  d.onDraw(() => {
    d.$('trigger').value = d.scene().trigger;
  });
}
