export function shelf(storage, key, validate) {
  const address = 'between-us:' + key + ':v1';
  return {
    read(fallback) {
      let raw;
      try {
        raw = storage.getItem(address);
      } catch {
        throw new Error(
          'This browser is blocking device storage. No notebook data was changed.',
        );
      }
      if (raw === null) return fallback;
      try {
        const obj = JSON.parse(raw);
        if (obj.version !== 1) throw 0;
        return validate(obj.value);
      } catch {
        throw new Error('Saved data could not be read. It has not been overwritten.');
      }
    },
    write(value) {
      const clean = validate(value);
      try {
        storage.setItem(address, JSON.stringify({ version: 1, value: clean }));
      } catch {
        throw new Error(
          'This device could not save the change. Storage may be full or unavailable.',
        );
      }
      return clean;
    },
    clear() {
      try {
        storage.removeItem(address);
      } catch {
        throw new Error('This browser did not allow erasing its storage.');
      }
    },
  };
}
