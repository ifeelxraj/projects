const routes = {
  'reported only': 'mail review',
  'account details shared': 'account support',
  'a file was opened': 'device support',
  'a payment was made': 'payment support',
};
const policy = `After a report, retain evidence, use an independent known contact, and route observed impact to the appropriate desk. Acknowledge within ${p.ackMinutes} min, hand off within ${p.handoffMinutes} more, and set a follow-up within ${p.updateHours} h. This is a response drill, not an email detector.`;
function evaluateRecord(d) {
  keys(d, [
    'reported_minute',
    'ack_minute',
    'handoff_minute',
    'next_update_hours',
    'effect',
    'assigned_desk',
    'evidence_recorded',
    'separate_channel',
  ]);
  const ack = int(d.ack_minute) - int(d.reported_minute),
    hand = int(d.handoff_minute) - d.ack_minute;
  const desk = routes[one(d.effect, Object.keys(routes))];
  one(d.assigned_desk, Object.values(routes));
  return [
    check(
      'route',
      'Impact-based support desk',
      d.assigned_desk === desk,
      `Observed: ${d.effect}. Required desk: ${desk}.`,
    ),
    check(
      'evidence',
      'Evidence retained',
      flag(d.evidence_recorded),
      'Record a reference in your organization’s established reporting channel.',
    ),
    check(
      'contact',
      'Independent contact',
      flag(d.separate_channel),
      'Use the known help desk, not the reported message.',
    ),
    check('ack', 'Time to acknowledge', ack >= 0 && ack <= p.ackMinutes, `${ack} minutes`),
    check(
      'handoff',
      'Time to hand off',
      hand >= 0 && hand <= p.handoffMinutes,
      `${hand} minutes after acknowledgement`,
    ),
    check(
      'update',
      'Next update',
      int(d.next_update_hours, 1) <= p.updateHours,
      `${d.next_update_hours} hours`,
    ),
  ];
}
