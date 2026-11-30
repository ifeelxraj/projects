import { randomBytes, createHash, timingSafeEqual } from 'node:crypto';
import { emptyRoom, change } from '../mixtape/mixtape_queue.mjs';
import { position } from '../mixtape/mixtape_timeline.mjs';
import { parseTrack } from '../mixtape/mixtape_track.mjs';
import { fail } from './between_us_json.mjs';
import { titleLookup } from './mixtape_titles.mjs';

const token = (bytes = 24) => randomBytes(bytes).toString('base64url');
const digest = (s) => createHash('sha256').update(s).digest();
const missing = () => fail(404, 'Room unavailable or invitation incorrect.');
function text(value, max, label) {
  const t = typeof value === 'string' && value.trim();
  if (!t || t.length > max || /[\x00-\x08\x0b-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u.test(t))
    fail(422, `${label} must be 1–${max} characters.`);
  return t;
}
function newSeat(r, name, role, status, now) {
  const key = token(),
    member = { id: token(9), name, role, status, seen: now, chatTimes: [] };
  r.seats.set(digest(key).toString('hex'), member);
  return { key, member };
}
// Media revision protects edits; version also wakes long polls on social changes.
function notify(r) {
  r.version++;
  for (const wake of [...r.waiters]) wake();
}
export class Rooms {
  #rooms = new Map();
  constructor({
    now = Date.now,
    limit = 256,
    life = 12 * 3600000,
    idle = 2 * 3600000,
    lookupTitle = titleLookup(),
    lead = 750,
  } = {}) {
    Object.assign(this, { now, limit, life, idle, lookupTitle, lead });
  }
  #drop(id, r) {
    this.#rooms.delete(id);
    r.seats.clear();
    notify(r);
  }
  prune() {
    const t = this.now();
    for (const [id, r] of this.#rooms)
      if (t - r.born >= this.life || t - r.seen >= this.idle) this.#drop(id, r);
  }
  #room(id) {
    this.prune();
    const r = this.#rooms.get(id);
    if (!r) missing();
    let removed = false;
    for (const [k, m] of r.seats)
      if (
        m.role !== 'host' &&
        this.now() - m.seen >= (m.status === 'declined' ? 30000 : 180000)
      ) {
        r.seats.delete(k);
        removed = true;
      }
    if (removed) notify(r);
    return r;
  }
  create(name = 'Host', guestLimit = 1) {
    name = text(name, 32, 'Display name').replace(/\s+/gu, ' ');
    if (!Number.isInteger(guestLimit) || guestLimit < 1 || guestLimit > 8)
      fail(422, 'Choose 1–8 guest seats, not counting the host.');
    this.prune();
    if (this.#rooms.size >= this.limit)
      fail(503, 'The room shelf is full. Please try later.');
    const now = this.now(),
      id = token(9),
      inviteKey = token();
    const r = {
      inviteDigest: digest(inviteKey),
      guestLimit,
      seats: new Map(),
      state: emptyRoom(now),
      revision: 0,
      version: 0,
      waiters: new Set(),
      chat: [],
      chatSeq: 0,
      born: now,
      seen: now,
    };
    this.#rooms.set(id, r);
    const { key } = newSeat(r, name, 'host', 'admitted', now);
    return { id, key, inviteKey };
  }
  #identify(id, key) {
    const r = this.#room(id);
    if (typeof key !== 'string' || key.length !== 32) missing();
    const member = r.seats.get(digest(key).toString('hex'));
    if (!member) missing();
    return { r, member };
  }
  access(id, key, host = false) {
    const { r, member } = this.#identify(id, key);
    if (member.status !== 'admitted') fail(403, 'Host admission required.');
    if (host && member.role !== 'host') fail(403, 'Only the host can do that.');
    r.seen = member.seen = this.now();
    return { r, member };
  }
  admittedMember(id, memberId) {
    try {
      return [...this.#room(id).seats.values()].find(
        (m) => m.id === memberId && m.status === 'admitted',
      );
    } catch {
      return null;
    }
  }
  request(id, inviteKey, name) {
    const r = this.#room(id);
    if (
      typeof inviteKey !== 'string' ||
      inviteKey.length !== 32 ||
      !timingSafeEqual(r.inviteDigest, digest(inviteKey))
    )
      missing();
    name = text(name, 32, 'Display name').replace(/\s+/gu, ' ');
    const seats = [...r.seats.values()];
    if (
      seats.filter((m) => m.status === 'admitted' && m.role === 'guest').length >=
      r.guestLimit
    )
      fail(409, 'All guest seats are taken. Try after someone leaves.');
    if (
      seats.some(
        (m) => m.status !== 'declined' && m.name.toLowerCase() === name.toLowerCase(),
      )
    )
      fail(409, 'That name is already in the room or waiting. Choose a different name.');
    if (seats.length >= 32) fail(429, 'The waiting list is full. Try later.');
    const { key } = newSeat(r, name, 'guest', 'pending', this.now());
    notify(r);
    return { id, key, status: 'pending' };
  }
  admission(id, key) {
    const { member } = this.#identify(id, key);
    if (member.status !== 'declined') member.seen = this.now();
    return { status: member.status };
  }
  decide(id, key, target, admit) {
    const { r } = this.access(id, key, true);
    const seats = [...r.seats.values()],
      m = seats.find((m) => m.id === target && m.status === 'pending');
    if (!m) fail(409, 'That request is no longer waiting.');
    if (
      admit &&
      seats.filter((s) => s.status === 'admitted' && s.role === 'guest').length >=
        r.guestLimit
    )
      fail(409, 'The room is full. Free a guest seat first.');
    m.status = admit ? 'admitted' : 'declined';
    m.seen = this.now();
    notify(r);
    return this.snapshot(id, key);
  }
  leave(id, key, target) {
    const { r, member } = this.#identify(id, key);
    if (target !== undefined) this.access(id, key, true);
    const seat =
      target === undefined ? member : [...r.seats.values()].find((s) => s.id === target);
    if (!seat || seat.role === 'host')
      fail(422, 'The host can end the room, not leave a guest seat.');
    for (const [k, m] of r.seats) if (m === seat) r.seats.delete(k);
    notify(r);
    return { left: true };
  }
  receipt(id, key, { survey, phase, driftMs }) {
    const { r, member } = this.access(id, key),
      clock = r.state.timeline;
    if (
      !Number.isSafeInteger(survey) ||
      survey !== clock.survey ||
      this.now() - clock.stamp > 15000 ||
      member.check?.survey === survey
    )
      return { recorded: false };
    const measured = ['playing', 'ready'].includes(phase);
    if (
      measured
        ? !Number.isInteger(driftMs) || Math.abs(driftMs) > 86400000
        : !['off', 'blocked', 'muted', 'ended', 'error', 'unknown'].includes(phase)
    )
      fail(422, 'Invalid player check.');
    member.check = { survey, phase, driftMs: measured ? driftMs : null };
    notify(r);
    return { recorded: true };
  }
  chat(id, key, value) {
    const { r, member } = this.access(id, key),
      message = text(value, 500, 'Message'),
      now = this.now();
    member.chatTimes = member.chatTimes.filter((t) => now - t < 5000);
    if (member.chatTimes.length >= 5)
      fail(429, 'Give your partner a moment before sending more.');
    member.chatTimes.push(now);
    r.chat.push({
      seq: ++r.chatSeq,
      at: now,
      sender: member.id,
      name: member.name,
      role: member.role,
      text: message,
    });
    if (r.chat.length > 100) r.chat.shift();
    notify(r);
    return this.snapshot(id, key);
  }
  #writable(id, key, revision) {
    const { r } = this.access(id, key);
    if (!Number.isSafeInteger(revision) || revision !== r.revision)
      fail(409, 'The room changed. Try that action again.');
    return r;
  }
  async title(id, key, url) {
    this.access(id, key);
    let track;
    try {
      track = parseTrack(url);
    } catch (e) {
      fail(422, e.message);
    }
    const title = await this.lookupTitle(track.url);
    this.access(id, key);
    return { url: track.url, title };
  }
  async apply(id, key, revision, action) {
    const r = this.#writable(id, key, revision),
      t = this.now();
    let next;
    if (action?.kind === 'align') {
      if (!r.state.current) fail(422, 'Add a song first.');
      const clock = r.state.timeline;
      next = {
        ...r.state,
        timeline: {
          playing: clock.playing,
          seconds: position(clock, t),
          stamp: t,
          survey: r.revision + 1,
        },
      };
    } else
      try {
        next = change(r.state, action, t);
      } catch (e) {
        fail(422, e.message);
      }
    if (action.kind === 'add' && !action.label?.trim()) {
      const song = next.queue.at(-1),
        title = await this.lookupTitle(song.url);
      if (title) song.label = title;
      else song.titleUnavailable = true;
      this.#writable(id, key, revision);
    }
    // All admitted players can pre-cue against the same future server instant.
    if (next.timeline !== r.state.timeline && next.timeline.playing)
      next.timeline = { ...next.timeline, stamp: t + this.lead };
    r.state = next;
    r.revision++;
    notify(r);
    return this.snapshot(id, key);
  }
  stage(id, key, tracks, summary) {
    const { r, member } = this.access(id, key),
      capacity = 30 - r.state.queue.length;
    if (!capacity) fail(409, 'Your queue is full. Remove a song before importing.');
    if (!tracks.length) fail(422, 'No playable songs were found.');
    const selected = tracks.slice(0, capacity);
    const draft = {
      draftId: token(12),
      tracks: selected,
      summary: { ...summary, more: summary.more || selected.length < tracks.length },
      until: this.now() + 300000,
    };
    member.draft = draft;
    return draft;
  }
  import(id, key, revision, draftId) {
    const r = this.#writable(id, key, revision),
      { member } = this.access(id, key),
      d = member.draft;
    if (!d || d.draftId !== draftId || d.until <= this.now())
      fail(409, 'Preview the playlist again.');
    if (d.tracks.length + r.state.queue.length > 30)
      fail(409, 'Queue capacity changed. Preview again.');
    const additions = d.tracks.map((s) => ({
      ...parseTrack(s.url),
      key: token(9),
      label: s.label,
      titleUnavailable: !!s.titleUnavailable,
    }));
    r.state = {
      ...r.state,
      queue: [...r.state.queue, ...additions],
      current: r.state.current || additions[0].key,
    };
    delete member.draft;
    r.revision++;
    notify(r);
    return this.snapshot(id, key);
  }
  close(id, key) {
    const { r } = this.access(id, key, true);
    this.#drop(id, r);
  }
  snapshot(id, key) {
    const { r, member } = this.access(id, key),
      now = this.now(),
      seats = [...r.seats.values()];
    const people = seats
      .filter((s) => s.status === 'admitted')
      .map((s) => ({
        id: s.id,
        name: s.name,
        role: s.role,
        online: now - s.seen < 20000,
        ...(s.check && s.check.survey === r.state.timeline.survey
          ? { check: { ...s.check } }
          : {}),
      }));
    return {
      self: { id: member.id, name: member.name, role: member.role },
      people,
      listeners: people.filter((s) => s.online).length,
      guestLimit: r.guestLimit,
      ...(member.role === 'host'
        ? {
            waiting: seats
              .filter((s) => s.status === 'pending')
              .map((s) => ({ id: s.id, name: s.name })),
          }
        : {}),
      messages: r.chat.slice(),
      state: structuredClone(r.state),
      revision: r.revision,
      version: r.version,
      now,
    };
  }
  async watch(id, key, since, signal) {
    const { r, member } = this.access(id, key);
    if (since === r.version && !signal.aborted) {
      if ((member.watches || 0) >= 2) fail(429, 'Too many open room views.');
      member.watches = (member.watches || 0) + 1;
      try {
        await new Promise((resolve) => {
          const wake = () => {
            clearTimeout(timer);
            signal.removeEventListener('abort', wake);
            r.waiters.delete(wake);
            resolve();
          };
          const timer = setTimeout(wake, 6000);
          r.waiters.add(wake);
          signal.addEventListener('abort', wake, { once: true });
        });
      } finally {
        member.watches--;
      }
    }
    if (signal.aborted) return null;
    return this.snapshot(id, key);
  }
}
