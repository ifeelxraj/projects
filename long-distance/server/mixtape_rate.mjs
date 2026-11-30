export function creationGate({
  limit = 12,
  span = 60000,
  now = Date.now,
  capacity = 1024,
} = {}) {
  const buckets = new Map();
  return (address) => {
    const t = now();
    for (const [k, b] of buckets) if (t - b.start >= span) buckets.delete(k);
    let b = buckets.get(address);
    if (!b) {
      if (buckets.size >= capacity) return false;
      b = { start: t, count: 0 };
      buckets.set(address, b);
    }
    if (b.count >= limit) return false;
    b.count++;
    return true;
  };
}
