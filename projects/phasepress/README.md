# Phasepress · kinetic site studio

Make a one-page motion website from type, colour and independently animated vector drawings. Start with a print portfolio, field journal or screening programme, or compose your own sequence. No runtime packages, model account or API key. All artwork and motion are local.

### Open the editor

- **Double-click, no install:** from a successful [Project checks run](https://github.com/ifeelxraj/projects/actions/workflows/project-checks.yml), download its **Phasepress-portable-studio** artifact (sign-in may be required). Unzip and open **`Phasepress.html`** in a modern browser. **`index.html`** in the kit is a *finished example*, not the editor. Artifacts expire; you can also build the kit below.
- **From this checkout:** run `make -C projects/phasepress serve` at the repo root (Python 3), then open `http://localhost:4173/` on that machine. Only serve the project folder. The module-based source needs HTTP; the portable editor does not. A GitHub source listing is not a live deployment.

### Make your first motion site

1. Choose **Browse starter sites → Afterimage Press → Use this site**. Or use **Project exchange → Import project** with the [example working file](examples/phasepress_afterimage.json). Loading a project is undoable.
2. Select a section in **Site assembly**. Set its headline, caption, layout and paper in **Inspector**. Audition plates from the **Score library**. A *score* moves the ground, body and trace of one engraving: 20 forms × 24 gestures = **480 playable scores**, not 480 separate sites.
3. Press **Play** or scrub the timeline. **Edit a keyframe** changes one interior pose in just this section; both registration endpoints are preserved. Select entrance, scroll-linked or still playback. Scroll motion has an entrance fallback, and reduced-motion readers get still artwork.
4. Add, duplicate or reorder up to eight sections. Give your site a title. **Preview website** shows the actual export in an isolated frame at phone or desktop width. **Export HTML** downloads a single script-free page, with SVG, CSS animation and (for multi-section sites) jump links inside. Open it offline or publish that file as `index.html` on your static host.
5. Keep an editable copy with **Download project JSON**. **Save on device** is opt-in and local to that browser; the studio does not autosave, send analytics or sync a draft. The exported website is not a substitute for its working JSON.

### Optional: work with Claude

Open **Claude brief**, describe your audience and site, then **Generate brief**. You can edit the prompt itself. It contains your actual project copy and a shortlist of valid score IDs. Copy it to Claude **only if you want to share that content**. Paste the returned project JSON back, choose **Validate reply**, check the name/section count, then **Apply reply**. Undo or import a prior JSON file to restore your site. There is no model connection, key or billing inside Phasepress. The tutorial and tests also work without contacting Claude.

> Example direction: *Make a two-section portfolio for a ceramicist. Start with a quiet mirrored title and use a scroll-linked contour study for the collection. Keep each caption under 25 words.*

The importer accepts plain JSON or a single JSON code fence, not HTML, executable code or remote assets. Unknown properties, unknown score IDs, oversized working files (over 64 KiB), and out-of-range edits are rejected. A hosted score bookmark includes just the public library ID, never your headline or draft. The file-based editor copies the ID rather than sharing a local filesystem path.

### Print without opening a browser

From this directory, Node 22+ only, no install:

```sh
node phasepress_print.mjs list
node phasepress_print.mjs check examples/phasepress_afterimage.json
node phasepress_print.mjs export examples/phasepress_afterimage.json afterimage.html
node phasepress_print.mjs brief examples/phasepress_afterimage.json "A small print exhibition"
```

`export` requires a **new** filename; it won't replace an existing file. `sample strata` and `sample aperture` print the other editable working files to stdout.

### Checks and portable builds

`make -C projects/phasepress test demo` at the repository root checks each score, pose bounds, paper/ink contrast, import, history, starter files, Claude contract and printer. `make verify` includes these checks. On GitHub, Node 22/24 exercise the compiler; Chromium exercises the actual edit → Claude reply → download flow, phone layouts, reduced motion and the downloaded page with networking **and JavaScript disabled**.

To build the portable kit yourself, from the **repo root** (only the build-time bundler needs installation):

```sh
npm ci --prefix tools/phasepress-pack --include=optional --ignore-scripts --no-audit --no-fund
mkdir -p build
node tools/phasepress-pack/phasepress_package.mjs build/Phasepress
```

The destination must not exist yet. Open `build/Phasepress/Phasepress.html`. To reproduce the browser proof, install the locked driver with `npm ci --prefix long-distance/browser-tests --ignore-scripts` and run `CHROME_PATH=/path/to/chrome node long-distance/browser-tests/phasepress_smoke.mjs build/Phasepress/Phasepress.html` from the root.

### Where to start reading

- [Engraved plates](phasepress_plates.mjs) and [score packs](scores/phasepress_packs.mjs): original vectors, gestures and 7,860 timed material keys.
- [Project contract](phasepress_project.mjs), [key overrides](phasepress_keys.mjs) and [Claude handoff](phasepress_brief.mjs): the same bounded data is used across the editor, model handoff and CLI.
- [HTML publisher](phasepress_render.mjs) and [browser proof](../../long-distance/browser-tests/phasepress_smoke.mjs): compare the actual download with the compiler and read it offline.
