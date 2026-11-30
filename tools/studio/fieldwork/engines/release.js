const policy = `Use at least ${p.minRequests} observations, at most ${p.maxErrorBps} basis points of failed requests, p95 latency at most ${p.p95Ms} ms and at least ${p.sparePct}% unused capacity at peak. Synthetic measurements only; nothing is deployed.`;
function evaluateRecord(d) {
  keys(d, ['requests', 'failed', 'p95_ms', 'peak_rps', 'capacity_rps']);
  const total = int(d.requests, 1),
    fail = int(d.failed, 0, total),
    peak = int(d.peak_rps),
    cap = int(d.capacity_rps, 1);
  const bps = Math.ceil((10000 * fail) / total),
    spare = Math.floor((100 * (cap - peak)) / cap);
  return [
    check('sample', 'Observed requests', total >= p.minRequests, total),
    check(
      'errors',
      'Error rate, rounded up',
      bps <= p.maxErrorBps,
      `${bps} basis points (100 bps = 1%)`,
    ),
    check('latency', '95th percentile latency', int(d.p95_ms) <= p.p95Ms, `${d.p95_ms} ms`),
    check('capacity', 'Unused peak capacity', spare >= p.sparePct, `${spare}%`),
  ];
}
