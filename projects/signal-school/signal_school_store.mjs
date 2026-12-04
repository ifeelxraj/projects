import { course, verifyCase } from './signal_school_engine.mjs'; // Cache per mission, never fetch a user-supplied path. Offline kits use an inline text store.
export function repository(read) {
  const cache = new Map();
  let started;
  async function text(path) {
    const embedded = globalThis.document?.getElementById('case-store');
    if (embedded) {
      const data = (offline ??= JSON.parse(embedded.textContent));
      if (typeof data[path] !== 'string') throw Error('File missing from offline kit.');
      return data[path];
    }
    const r = await fetch(path);
    if (!r.ok) throw Error('Course file unavailable: ' + path);
    return r.text();
  }
  let offline = null;
  const load = read ?? text;
  return {
    courses() {
      if (!started) {
        started = (async () => {
          const keys = JSON.parse(await load('signal_school_index.json'));
          if (
            !Array.isArray(keys) ||
            keys.length > 32 ||
            !keys.every((k) => /^[a-z][a-z0-9-]{0,39}$/.test(k)) ||
            new Set(keys).size !== keys.length
          )
            throw Error('Invalid local course list.');
          return await Promise.all(
            keys.map(async (k) => {
              const c = course(JSON.parse(await load(`courses/signal_school_${k}.json`)));
              if (c.id !== k) throw Error('Unexpected course identity.');
              return c;
            }),
          );
        })().catch((e) => {
          started = null;
          throw e;
        });
      }
      return started;
    },
    async pack(key, id) {
      const c = (await this.courses()).find((k) => k.id === key),
        m = c?.missions.find((a) => a.id === id);
      if (!m) throw Error('No such local brief.');
      const path = `cases/${c.id}/signal_school_${m.id}.jsonl`;
      if (!cache.has(path)) {
        cache.set(
          path,
          (async () => {
            const rows = (await load(path))
              .trimEnd()
              .split('\n')
              .map((line) => JSON.parse(line));
            if (rows.length !== 128) throw Error('Incomplete mission.');
            rows.forEach((r, i) => verifyCase(c, m, r, i + 1));
            return rows;
          })().catch((e) => {
            cache.delete(path);
            throw e;
          }),
        );
      }
      return cache.get(path);
    },
  };
}
