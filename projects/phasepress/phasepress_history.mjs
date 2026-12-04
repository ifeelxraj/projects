// Snapshots contain validated JSON data and the active section. Never retain personal data across sessions.
const snapshot = (doc, i) => ({ raw: JSON.stringify(doc), i });
export function journal(limit = 30) {
  const prior = [],
    next = [];
  function move(from, to, doc, i) {
    if (!from.length) return null;
    const entry = from.pop();
    to.push(snapshot(doc, i));
    return [JSON.parse(entry.raw), entry.i];
  }
  return {
    edit(doc, i, newDoc) {
      if (JSON.stringify(doc) === JSON.stringify(newDoc)) return;
      prior.push(snapshot(doc, i));
      if (prior.length > limit) prior.shift();
      next.length = 0;
    },
    undo: (doc, i) => move(prior, next, doc, i),
    redo: (doc, i) => move(next, prior, doc, i),
    available: () => [prior.length > 0, next.length > 0],
  };
}
