import { shelf } from './between_us_store.mjs';

// Read at the point of use. A failed validation or storage write leaves the previous value intact.
export function notebook(key, validate, empty, storage = () => window.localStorage) {
  const open = () => shelf(storage(), key, validate);
  return {
    read: () => open().read(empty()),
    update(change) {
      const s = open();
      return s.write(change(s.read(empty())));
    },
    replace(value) {
      return open().write(value);
    },
    clear() {
      open().clear();
    },
  };
}
