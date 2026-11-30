export function polling(
  task,
  {
    delay = 1800,
    failureDelay = delay,
    immediate = false,
    onError = () => {},
    schedule = setTimeout,
    cancel = clearTimeout,
  } = {},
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
      timer = schedule(
        tick,
        Math.min(15000, (failures ? failureDelay : delay) * 2 ** Math.min(4, failures)),
      );
  }
  timer = schedule(tick, immediate ? 0 : delay);
  return () => {
    stopped = true;
    cancel(timer);
  };
}
