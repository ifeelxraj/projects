// An Actions annotation should identify the failing test, not publish a page,
// pasted card, room invitation or browser trace. Only report source coordinates
// and the class of failure; the ordinary job log retains the full diagnostic.
export function failureLocation(scenario, error) {
  if (!/^[a-z0-9_]+\.scenario\.mjs$/.test(scenario))
    throw Error('Invalid scenario filename.');
  const frames = String(error?.stack ?? '')
    .split('\n')
    .filter((line) => /^\s+at\s/.test(line));
  let source = scenario,
    line = 1;
  for (const frame of frames) {
    const m =
      /[\\/]long-distance[\\/]browser-tests[\\/]([a-z0-9_]+(?:\.(?:scenario|fixture))?\.mjs):([1-9]\d{0,5}):\d+/.exec(
        frame,
      );
    if (m) {
      source = m[1];
      line = Number(m[2]);
      break;
    }
  }
  const type =
    error?.code === 'ERR_ASSERTION'
      ? 'Assertion failed'
      : error?.name === 'TimeoutError'
        ? 'Timed out'
        : 'Browser check failed';
  const primitive = (x) =>
    typeof x === 'boolean' || (typeof x === 'number' && Number.isFinite(x));
  const detail =
    primitive(error?.actual) && primitive(error?.expected)
      ? ` (actual ${error.actual}; expected ${error.expected})`
      : '';
  return `::error file=long-distance/browser-tests/${source},line=${line},title=Browser scenario failed::${scenario}: ${type}${detail}`;
}
