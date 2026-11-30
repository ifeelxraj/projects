import { uniqueId } from '../shared/between_us_records.mjs';

export class RoomClient {
  constructor(send = globalThis.fetch.bind(globalThis)) {
    this.send = send;
    this.visitor = uniqueId();
  }
  async #post(path, data) {
    // Preview gateways can reserve Authorization for themselves. Use only the
    // same-origin JSON transport that already works for creation, even for reads.
    const response = await this.send(path, {
      method: 'POST',
      mode: 'same-origin',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(10000),
    });
    let out;
    try {
      out = await response.json();
    } catch {
      throw new Error(
        'Open the live Between Us preview. A static copy cannot host a room.',
      );
    }
    if (!response.ok) {
      const e = new Error(out?.error || 'The room could not be reached.');
      e.status = response.status;
      throw e;
    }
    return out;
  }
  create() {
    return this.#post('/api/rooms', { listener: this.visitor });
  }
  #session({ id, key }, op, data = {}) {
    return this.#post('/api/rooms/' + encodeURIComponent(id) + '/session', {
      ...data,
      op,
      key,
    });
  }
  read(a) {
    return this.#session(a, 'read', { listener: this.visitor });
  }
  edit(a, revision, action) {
    return this.#session(a, 'edit', { revision, action });
  }
  close(a) {
    return this.#session(a, 'close');
  }
}
