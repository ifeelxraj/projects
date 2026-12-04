import { papers, project } from './phasepress_project.mjs';
import { tracksFor } from './phasepress_keys.mjs';
import { frames } from './phasepress_motion.mjs';
import { score } from './phasepress_library.mjs';
import { plate } from './phasepress_plates.mjs';
export const text = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
export const sheetCSS = `.sheet{container-type:inline-size;min-width:0;position:relative;isolation:isolate;overflow:hidden;color:var(--ink);background:var(--paper);font-family:system-ui,sans-serif}.sheet-inner{position:relative;min-height:max(19rem,58cqw);padding:4.6% 5%;display:flex;flex-direction:column;justify-content:space-between;gap:1rem;background-image:radial-gradient(color-mix(in srgb,var(--ink) 23%,transparent) .65px,transparent .7px);background-size:9px 9px}.sheet-top,.sheet-bottom{position:relative;z-index:1;display:flex;align-items:center;justify-content:space-between;gap:1rem;text-transform:uppercase;letter-spacing:.12em;font:600 .62rem/1.4 ui-monospace,monospace}.sheet-top:before{content:'✳';font:1.55rem/1 Georgia}.sheet-top span:first-child{margin-right:auto}.sheet-bottom{border-top:1px solid currentColor;padding-top:.7em}.sheet-main{flex:1;display:grid;grid-template-columns:1fr 1.15fr;align-items:center;min-width:0}.sheet-copy{position:relative;z-index:1}.sheet-copy small{font:600 clamp(.53rem,1.35cqw,.82rem)/1.4 ui-monospace,monospace;letter-spacing:.12em;text-transform:uppercase}.sheet-copy h2{font:500 clamp(2.2rem,8.7cqw,8.5rem)/.93 Georgia,serif;letter-spacing:-.075em;margin:.22em 0 .24em;overflow-wrap:anywhere;text-wrap:balance}.sheet-copy p{font:450 clamp(.77rem,1.85cqw,1.25rem)/1.45 system-ui,sans-serif;margin:0;max-width:30ch;overflow-wrap:anywhere}.sheet-art{min-width:0}.sheet-art svg{width:115%;margin-left:-6%;display:block;overflow:visible}.mat{transform-box:fill-box;transform-origin:center;animation-duration:var(--ms);animation-timing-function:linear;animation-fill-mode:both}.stage .mat{animation-play-state:paused;animation-delay:var(--seek,0ms)}.layout-mirror .sheet-copy{order:2}.layout-mirror .sheet-art{order:1}.layout-poster .sheet-main{display:flex;flex-direction:column;text-align:center}.layout-poster .sheet-copy p{margin-inline:auto}.layout-poster .sheet-art{width:55%;max-width:380px}.layout-poster .sheet-inner{aspect-ratio:auto}.layout-poster .sheet-copy h2{font-size:clamp(2.25rem,7cqw,6rem)}@container(max-width:400px){.sheet-inner{min-height:23rem;aspect-ratio:auto}.sheet-main{grid-template-columns:1fr;gap:0}.layout-mirror .sheet-copy,.layout-mirror .sheet-art{order:initial}.sheet-copy h2{max-width:15ch}.sheet-art{width:69%;margin:-2% auto -3%}.sheet-copy p{max-width:38ch}.sheet-top,.sheet-bottom{font-size:.53rem}}`;
export function sceneHTML(scene, i = 0) {
  const s = score(scene.score),
    [, paper, ink] = papers[scene.paper],
    num = String(i + 1).padStart(2, '0');
  return `<section id="scene-${i + 1}" data-play="${scene.trigger ?? 'load'}" class="sheet sheet-${i} layout-${scene.layout ?? 'split'}" style="--paper:${paper};--ink:${ink};--ms:${scene.ms}ms" aria-labelledby="title-${i}"><div class="sheet-inner"><div class="sheet-top"><span>Motion folio</span><span>Specimen ${num}</span></div><div class="sheet-main"><div class="sheet-copy"><small>${text(scene.eyebrow)}</small><h2 id="title-${i}">${text(scene.title)}</h2><p>${text(scene.body)}</p></div><div class="sheet-art">${plate(s.key)}</div></div><div class="sheet-bottom"><span>${text(s.name)}</span><span>Plate ${num} ↗</span></div></div></section>`;
}
export function sceneCSS(scene, i = 0) {
  return tracksFor(scene)
    .map((track, l) => {
      const id = `pp-${i}-${l}`;
      return `@keyframes ${id}{${frames(track, scene.power)}}.sheet-${i} .mat-${l}{animation-name:${id}}`;
    })
    .join('\n');
}
export function site(input) {
  const doc = project(input);
  const contents =
    doc.scenes.length > 1
      ? `<nav aria-label="Site sections"><ol>${doc.scenes.map((s, i) => `<li><a href="#scene-${i + 1}">${text(s.title)}</a></li>`).join('')}</ol></nav>`
      : '';
  return `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>${text(doc.name)}</title><style>*{box-sizing:border-box}body{margin:0;color:#292820;background:#f5f2e9;font-family:system-ui,sans-serif}.mast,footer{padding:1.2rem max(5vw,1rem)}.mast h1{font:500 1.5rem Georgia,serif;margin:0}.skip{position:absolute;left:-9999px}.skip:focus{left:1rem;top:1rem;background:#fff;padding:.5rem;z-index:3}.mast nav ol{list-style-position:inside;display:flex;gap:.25rem 1.5rem;flex-wrap:wrap;padding:0;margin:.65rem 0 0;font-size:.84rem}.mast a{color:inherit;overflow-wrap:anywhere}.mast h1{overflow-wrap:anywhere}.mast li{max-width:100%}.sheet-copy small{overflow-wrap:anywhere}a:focus-visible,input:focus-visible{outline:3px solid #157958;outline-offset:2px}@media print{.motion-stop,.reading,.skip,nav{display:none}.sheet{break-inside:avoid}.sheet .mat{animation:none!important}}main{width:min(1320px,100%);margin:auto}.sheet+.sheet{margin-top:1rem}${sheetCSS}\n${doc.scenes.map(sceneCSS).join('\n')}\n.sheet[data-play="still"] .mat,#still-view:checked~main .mat{animation:none!important}.reading{display:inline-block;font:500 .8rem system-ui;margin:.75rem 0}.motion-stop{margin-left:max(5vw,1rem)}@supports(animation-timeline:view()){main .sheet[data-play="scroll"]{view-timeline-name:--phase-view;view-timeline-axis:block}main .sheet[data-play="scroll"] .mat{animation-timeline:--phase-view;animation-range:entry 0% cover 55%;animation-duration:auto}}@media(prefers-reduced-motion:reduce){.sheet .mat{animation:none!important}}</style></head><body><a class="skip" href="#sections">Skip to sections</a><header class="mast"><h1>${text(doc.name)}</h1>${contents}</header><input id="still-view" type="checkbox" class="motion-stop"> <label for="still-view" class="reading">Still viewing mode</label><main id="sections" tabindex="-1">${doc.scenes.map(sceneHTML).join('\n')}</main><footer>Typeset in motion · Made with Phasepress</footer></body></html>`;
}
