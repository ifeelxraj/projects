export class RoomClient {
  constructor(send = globalThis.fetch.bind(globalThis)) {
    this.send = send;
  }
  async #post(path, data, signal) {
    // Preview gateways can reserve Authorization for themselves. Use only the
    // same-origin JSON transport that already works for creation, even for reads.
    const deadline = AbortSignal.timeout(data.cmd === 'links' ? 25000 : 15000);
    // On older mobile browsers a watch can still time out without AbortSignal.any.
    const bounded =
      signal && AbortSignal.any ? AbortSignal.any([signal, deadline]) : deadline;
    const response = await this.send(path, {
      method: 'POST',
      mode: 'same-origin',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
      signal: bounded,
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
  create(name = 'Host', guestLimit = 1) {
    return this.#post('/api/rooms', { name, guestLimit });
  }
  session({ id, hostKey, key = hostKey }, op, data = {}, signal) {
    return this.#post(
      '/api/rooms/' + encodeURIComponent(id) + '/session',
      {
        ...data,
        op,
        key,
      },
      signal,
    );
  }
  read(a) {
    return this.session(a, 'read');
  }
  edit(a, revision, action) {
    return this.session(a, 'edit', { revision, action });
  }
  close(a) {
    return this.session(a, 'close');
  }
}
