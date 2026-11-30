import { randomBytes, createHash, timingSafeEqual } from 'node:crypto';
import { emptyRoom, change } from '../mixtape/mixtape_queue.mjs';
import { fail } from './between_us_json.mjs';
import { titleLookup } from './mixtape_titles.mjs';

const digest = (k) => createHash('sha256').update(k).digest();
export class Rooms {
  #rooms = new Map();
  constructor({
    now = Date.now,
    limit = 256,
    life = 12 * 3600000,
    idle = 2 * 3600000,
    lookupTitle = titleLookup(),
  } = {}) {
    Object.assign(this, { now, limit, life, idle, lookupTitle });
  }
  prune() {
    const now = this.now();
    for (const [id, e] of this.#rooms)
      if (now - e.born >= this.life || now - e.seen >= this.idle) this.#rooms.delete(id);
  }
  create() {
    this.prune();
    if (this.#rooms.size >= this.limit)
      fail(503, 'The room shelf is full. Please try later.');
    const now = this.now(),
      id = randomBytes(9).toString('base64url'),
      key = randomBytes(24).toString('base64url');
    this.#rooms.set(id, {
      digest: digest(key),
      state: emptyRoom(now),
      visitors: new Map(),
      revision: 0,
      born: now,
      seen: now,
    });
    return { id, key };
  }
  find(id, key) {
    this.prune();
    const entry = this.#rooms.get(id);
    if (
      !entry ||
      typeof key !== 'string' ||
      key.length !== 32 ||
      !timingSafeEqual(entry.digest, digest(key))
    )
      fail(404, 'Room unavailable or invitation incorrect.');
    entry.seen = this.now();
    return entry;
  }
  #writable(id, key, revision) {
    const e = this.find(id, key);
    if (!Number.isSafeInteger(revision) || revision !== e.revision)
      fail(409, 'Your partner changed the room. Refresh and try again.');
    return e;
  }
  async apply(id, key, revision, action) {
    const e = this.#writable(id, key, revision);
    let next;
    try {
      next = change(e.state, action, this.now());
    } catch (err) {
      fail(422, err.message);
    }
    if (action.kind === 'add' && !action.label?.trim()) {
      // change() has already validated the entire add, including capacity. Only
      // the new entry belongs to `next`; no visible room state is mutated yet.
      const song = next.queue.at(-1),
        title = await this.lookupTitle(song.url);
      if (title) song.label = title;
      else song.titleUnavailable = true;
      // A partner may have edited/closed the room during the bounded lookup.
      this.#writable(id, key, revision);
    }
    e.state = next;
    e.revision++;
    return this.snapshot(id, key);
  }
  close(id, key) {
    this.find(id, key);
    this.#rooms.delete(id);
  }
  snapshot(id, key, visitor) {
    const e = this.find(id, key),
      now = this.now();
    for (const [v, t] of e.visitors) if (now - t > 20000) e.visitors.delete(v);
    if (
      typeof visitor === 'string' &&
      /^[A-Za-z0-9_-]{8,48}$/.test(visitor) &&
      (e.visitors.has(visitor) || e.visitors.size < 8)
    )
      e.visitors.set(visitor, now);
    return {
      listeners: e.visitors.size,
      state: structuredClone(e.state),
      revision: e.revision,
      now: this.now(),
    };
  }
}
