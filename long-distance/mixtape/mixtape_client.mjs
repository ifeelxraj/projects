import { uniqueId } from '../shared/between_us_records.mjs';

export class RoomClient {
  constructor(send = globalThis.fetch.bind(globalThis)) {
    this.send = send;
    this.visitor = uniqueId();
  }
  async request(method, invite, data) {
    const headers = { 'Content-Type': 'application/json', 'X-Listener': this.visitor };
    if (invite) headers.Authorization = 'Bearer ' + invite.key;
    const response = await this.send('/api/rooms' + (invite ? '/' + invite.id : ''), {
      method,
      headers,
      body: data === undefined ? undefined : JSON.stringify(data),
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(10000),
    });
    let out;
    try {
      out = await response.json();
    } catch {
      throw new Error('This space needs the Between Us server.');
    }
    if (!response.ok) {
      const e = new Error(out.error || 'The room could not be reached.');
      e.status = response.status;
      throw e;
    }
    return out;
  }
  create() {
    return this.request('POST', null, {});
  }
  read(a) {
    return this.request('GET', a);
  }
  edit(a, revision, action) {
    return this.request('POST', a, { revision, action });
  }
  close(a) {
    return this.request('DELETE', a);
  }
}
