import { encode, decode } from './phasepress_exchange.mjs';
export const address = 'phasepress:workbench:v1';
export function shelf(storage = () => window.localStorage) {
  const access = () => {
    try {
      return storage();
    } catch {
      throw Error('Device storage is unavailable. Use Download project JSON instead.');
    }
  };
  return {
    read() {
      let raw;
      try {
        raw = access().getItem(address);
      } catch {
        throw Error('Cannot read device storage. You can still edit and export.');
      }
      if (raw === null) return null;
      try {
        return decode(raw);
      } catch {
        throw Error('Saved project could not be read. It was not overwritten.');
      }
    },
    save(doc) {
      this.read();
      const raw = encode(doc);
      try {
        access().setItem(address, raw);
      } catch {
        throw Error('Could not save on this device. Download project JSON instead.');
      }
    },
    clear() {
      try {
        access().removeItem(address);
      } catch {
        throw Error('This browser did not allow clearing its saved project.');
      }
    },
  };
}
export function draftDesk(d) {
  const book = shelf();
  d.$('below').insertAdjacentHTML(
    'beforeend',
    '<section class="module"><span class="overline">LOCAL ONLY</span><h2>Draft drawer</h2><p id="draft-label"></p><div class="row"><button id="store" type="button">Save on device</button><button id="restore" type="button">Restore draft</button><button id="erase" type="button">Clear draft</button></div></section>',
  );
  function inspect() {
    try {
      const saved = book.read();
      d.$('draft-label').textContent = saved
        ? `Saved: ${saved.name} · ${saved.scenes.length} section(s).`
        : 'Empty. Nothing is saved until you choose Save on device.';
      d.$('store').disabled = false;
      d.$('restore').disabled = d.$('erase').disabled = !saved;
    } catch (e) {
      d.$('draft-label').textContent = e.message;
      d.$('store').disabled = d.$('restore').disabled = true;
      d.$('erase').disabled = false;
    }
  }
  d.listen('store', 'click', () => {
    if (book.read() && !confirm('Replace the previous device draft?')) return;
    book.save(d.get());
    inspect();
    d.note('Draft saved to this browser only.');
  });
  d.listen('restore', 'click', () => {
    const saved = book.read();
    if (saved) d.set(saved, 0);
    d.note('Draft restored to the canvas.');
  });
  d.listen('erase', 'click', () => {
    if (confirm('Clear the saved project from this browser?')) {
      book.clear();
      inspect();
      d.note('Device draft cleared.');
    }
  });
  window.addEventListener('storage', (e) => {
    if (e.key === address || e.key === null) inspect();
  });
  inspect();
}
