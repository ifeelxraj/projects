const policy = `Accept at least ${p.minRows} rows with unique identifiers. Measurements must be in ${p.unit}, range ${p.low}–${p.high} inclusive, in increasing time order with gaps of at most ${p.gapMinutes} minutes.`;
function evaluateRecord(d) {
  keys(d, ['rows']);
  const rows = list(d.rows, 100),
    ids = new Set();
  let wrong = 0,
    outside = 0,
    gaps = 0,
    last = null;
  for (const row of rows) {
    keys(row, ['id', 'minute', 'unit', 'value']);
    ids.add(int(row.id));
    const t = int(row.minute),
      v = int(row.value, -1000000);
    if (word(row.unit, 32) !== p.unit) wrong++;
    if (v < p.low || v > p.high) outside++;
    if (last !== null && (t <= last || t - last > p.gapMinutes)) gaps++;
    last = t;
  }
  return [
    check('volume', 'Batch size', rows.length >= p.minRows, `${rows.length} rows`),
    check(
      'unique',
      'Unique identifiers',
      ids.size === rows.length,
      `${rows.length - ids.size} repeated IDs`,
    ),
    check('unit', 'Expected unit', !wrong, `${wrong} mismatches`),
    check('range', 'Measurement range', !outside, `${outside} out of range`),
    check(
      'cadence',
      'Sampling continuity',
      !gaps,
      `${gaps} reversed, repeated or long intervals`,
    ),
  ];
}
