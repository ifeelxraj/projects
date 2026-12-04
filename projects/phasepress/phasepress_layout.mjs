export function layoutDesk(d) {
  d.$('fields').insertAdjacentHTML(
    'beforeend',
    `<div class="bank"><label for="layout">Section layout</label><select id="layout"><option value="split">Type left / art right</option><option value="mirror">Art left / type right</option><option value="poster">Centred poster</option></select></div>`,
  );
  d.listen('layout', 'change', () => d.patch({ layout: d.$('layout').value }));
  d.onDraw(() => (d.$('layout').value = d.scene().layout));
}
