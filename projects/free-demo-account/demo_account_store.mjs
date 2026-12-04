import { DatabaseSync } from 'node:sqlite';
import { randomBytes, createHash } from 'node:crypto';
export class DeskError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const hash = (x) => createHash('sha256').update(x).digest('hex');
const identity = (key) => {
  if (typeof key !== 'string' || !/^th_[A-Za-z0-9_-]{43}$/.test(key))
    throw new DeskError(401, 'Reconnect your paper account.');
  return hash(key);
};
const normalized = (x) =>
  Array.isArray(x)
    ? x.map(normalized)
    : x && typeof x === 'object'
      ? Object.fromEntries(
          Object.keys(x)
            .sort()
            .map((k) => [k, normalized(x[k])]),
        )
      : x;
export function nickname(x) {
  if (
    typeof x !== 'string' ||
    !/^[- A-Za-z0-9_]{2,24}$/.test(x.trim()) ||
    !/[A-Za-z0-9]/.test(x)
  )
    throw new DeskError(
      400,
      'Use a 2–24 character desk alias: letters, digits, spaces, dash or underscore.',
    );
  return x.trim();
}
export class DeskStore {
  constructor(file = ':memory:') {
    this.db = new DatabaseSync(file);
    this.db.exec(`PRAGMA foreign_keys=ON; PRAGMA busy_timeout=4000; PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS desks(id TEXT PRIMARY KEY,digest TEXT UNIQUE NOT NULL,alias TEXT NOT NULL,version INTEGER NOT NULL,sheet TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS receipts(desk TEXT NOT NULL REFERENCES desks(id) ON DELETE CASCADE,nonce TEXT NOT NULL,signature TEXT NOT NULL,version INTEGER NOT NULL,PRIMARY KEY(desk,nonce));`);
  }
  close() {
    this.db.close();
  }
  create(alias, sheet) {
    alias = nickname(alias);
    if (this.db.prepare('SELECT COUNT(*) AS n FROM desks').get().n >= 2000)
      throw new DeskError(
        503,
        'This practice server is full. Start a local copy for a new desk.',
      );
    const key = 'th_' + randomBytes(32).toString('base64url'),
      id = 'TH-' + randomBytes(5).toString('hex').toUpperCase();
    this.db
      .prepare('INSERT INTO desks VALUES(?,?,?,?,?)')
      .run(id, hash(key), alias, 0, JSON.stringify(sheet));
    return { key, desk: { id, alias, version: 0, sheet: structuredClone(sheet) } };
  }
  read(key) {
    const row = this.db
      .prepare('SELECT id,alias,version,sheet FROM desks WHERE digest=?')
      .get(identity(key));
    if (!row) throw new DeskError(401, 'Reconnect your paper account.');
    return { ...row, sheet: JSON.parse(row.sheet) };
  }
  change(key, v, nonce, action, apply) {
    if (
      !Number.isSafeInteger(v) ||
      v < 0 ||
      typeof nonce !== 'string' ||
      !/^[-A-Za-z0-9_]{12,72}$/.test(nonce)
    )
      throw new DeskError(400, 'Missing revision or request receipt.');
    const sign = hash(JSON.stringify(normalized([v, action])));
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const desk = this.read(key),
        old = this.db
          .prepare('SELECT signature FROM receipts WHERE desk=? AND nonce=?')
          .get(desk.id, nonce);
      if (old && old.signature !== sign)
        throw new DeskError(409, 'That request receipt was already used.');
      if (!old) {
        if (desk.version !== v)
          throw new DeskError(
            409,
            'This desk changed in another tab. Refresh and review before retrying.',
          );
        apply(desk.sheet, action);
        desk.version++;
        this.db
          .prepare('UPDATE desks SET sheet=?,version=? WHERE id=?')
          .run(JSON.stringify(desk.sheet), desk.version, desk.id);
        this.db
          .prepare('INSERT INTO receipts VALUES(?,?,?,?)')
          .run(desk.id, nonce, sign, desk.version);
        this.db
          .prepare('DELETE FROM receipts WHERE desk=? AND version<=?')
          .run(desk.id, desk.version - 128);
      }
      this.db.exec('COMMIT');
      return desk;
    } catch (e) {
      this.db.exec('ROLLBACK');
      throw e;
    }
  }
}
