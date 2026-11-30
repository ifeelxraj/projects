const policy = `Use a separately held, integrity-checked copy from before the incident. Maximum data gap: ${p.rpoHours} h; recovery budget: ${p.rtoMinutes} min including validation; last successful drill within ${p.drillDays} days.`;
function evaluateRecord(d) {
  keys(d, [
    'age_hours',
    'size_gib',
    'read_mib_s',
    'validation_min',
    'last_drill_days',
    'isolated',
    'integrity_checked',
    'before_incident',
  ]);
  const minutes =
    Math.ceil((int(d.size_gib, 1) * 1024) / (60 * int(d.read_mib_s, 1))) +
    int(d.validation_min);
  return [
    check(
      'boundary',
      'Approved recovery point',
      flag(d.before_incident),
      'Must predate the incident boundary.',
    ),
    check(
      'isolation',
      'Separate copy',
      flag(d.isolated),
      d.isolated
        ? 'Independent copy documented.'
        : 'No independently held copy documented.',
    ),
    check(
      'integrity',
      'Integrity evidence',
      flag(d.integrity_checked),
      'A successful recorded check is required.',
    ),
    check(
      'loss',
      'Data-loss window',
      int(d.age_hours) <= p.rpoHours,
      `${d.age_hours} / ${p.rpoHours} hours`,
    ),
    check(
      'time',
      'Transfer and validation',
      minutes <= p.rtoMinutes,
      `${minutes} min estimated / ${p.rtoMinutes} allowed`,
    ),
    check(
      'drill',
      'Restore drill age',
      int(d.last_drill_days) <= p.drillDays,
      `${d.last_drill_days} / ${p.drillDays} days`,
    ),
  ];
}
