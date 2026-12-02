// A turn log is ephemeral and private to the device. A blocked joint signal is not a move.
export function turnLog() {
  let trail = [];
  return {
    record(from, to, d) {
      if (from !== to) trail = [...trail.slice(-31), { from, d }];
    },
    undo() {
      return trail.pop()?.from ?? null;
    },
    recent() {
      return trail.slice(-8).map((m) => m.d);
    },
    clear() {
      trail = [];
    },
  };
}
