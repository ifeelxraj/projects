# Phasepress · kinetic site studio

Build an animated editorial website from original vector plates and three-layer motion scores. The studio runs locally in your browser; there are no runtime packages, API keys, external fonts, trackers or accounts.

From this directory run `make serve` (or `python3 -m http.server 4173`), and open `http://localhost:4173/`. Select a score to try it in the canvas, play or scrub its timeline, and choose **Export HTML**. The downloaded single-file site can be opened offline or placed on a static host. GitHub displaying its source is not hosting it. Serve only this public app folder, not your home directory.

## Where to start reading

- [Plate engravings](phasepress_plates.mjs): original parametric line drawings, separated into three printable materials.
- [Score library](phasepress_library.mjs): real keyframes for translation, rotation, scale and opacity. A score is a choreography for one plate, not an individual website.
- [Publisher](phasepress_render.mjs): semantic HTML, inline SVG and CSS motion; exports include a still fallback for reduced motion.
- `make test demo` with Node 22+ validates the score library and exercises the actual HTML compiler.
