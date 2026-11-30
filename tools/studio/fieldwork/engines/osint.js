const policy = `Look for ${p.origins} distinct original sources no more than ${p.maxAge} days old. At least ${p.archived} original-source captures must be no older than ${p.archiveAge} days. Reprints and withdrawn records do not corroborate a claim. A current original disputing it requires review. This profile does not establish truth.`;
function evaluateRecord(d) {
  keys(d, ['claim', 'sources']);
  word(d.claim);
  const roots = new Set(),
    captures = new Set();
  let disputes = 0,
    excluded = 0;
  for (const s of list(d.sources, 32)) {
    keys(s, ['origin', 'form', 'stance', 'age_days', 'capture_age_days', 'withdrawn']);
    const root = word(s.origin, 60).trim().toLowerCase(),
      form = one(s.form, ['original', 'reprint']),
      stance = one(s.stance, ['supports', 'disputes']);
    const age = int(s.age_days),
      capture = int(s.capture_age_days),
      withdrawn = flag(s.withdrawn);
    demand(capture <= age, 'A capture cannot predate publication.');
    if (withdrawn || age > p.maxAge || form !== 'original') {
      excluded++;
      continue;
    }
    if (stance === 'disputes') {
      disputes++;
      continue;
    }
    roots.add(root);
    if (capture <= p.archiveAge) captures.add(root);
  }
  return [
    check(
      'origins',
      'Independent current origins',
      roots.size >= p.origins,
      `${[...roots].join(', ') || 'No counted originals'} (${roots.size} distinct); ${excluded} stale, reprinted or withdrawn records excluded.`,
    ),
    check(
      'archive',
      'Freshly captured originals',
      captures.size >= p.archived,
      `${captures.size} independent captures`,
    ),
    check(
      'conflict',
      'Unresolved contradictions',
      disputes === 0,
      `${disputes} current original disputes`,
    ),
  ];
}
