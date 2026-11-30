export function polling(
  task,
  { delay = 1800, onError = () => {}, schedule = setTimeout, cancel = clearTimeout } = {},
) {
  let stopped = false,
    timer,
    failures = 0;
  async function tick() {
    if (stopped) return;
    try {
      await task();
      failures = 0;
    } catch (e) {
      failures++;
      if (!stopped) onError(e);
    }
    if (!stopped)
      timer = schedule(tick, Math.min(15000, delay * 2 ** Math.min(3, failures)));
  }
  timer = schedule(tick, delay);
  return () => {
    stopped = true;
    cancel(timer);
  };
}
