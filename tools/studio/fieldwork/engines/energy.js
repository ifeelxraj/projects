const policy = `Estimate harvest at ${p.yieldPct}% of nominal panel watt-hours. Allow ${p.nightHours} night hours, leave ${p.reservePct}% of storage untouched, and finish with at least ${p.spareWh} Wh above daily demand. Planning estimates, not installation instructions.`;
function evaluateRecord(d) {
  keys(d, [
    'day_load_w',
    'day_hours',
    'night_load_w',
    'panel_w',
    'sun_hours',
    'storage_wh',
  ]);
  const night = int(d.night_load_w, 1) * p.nightHours,
    day = int(d.day_load_w, 1) * int(d.day_hours, 1, 24 - p.nightHours),
    sun = int(d.sun_hours, 1, 24 - p.nightHours),
    harvest = Math.floor((int(d.panel_w, 1) * sun * p.yieldPct) / 100),
    usable = Math.floor((int(d.storage_wh, 1) * (100 - p.reservePct)) / 100);
  return [
    check(
      'balance',
      'Daily energy balance',
      harvest - day - night >= p.spareWh,
      `${harvest} Wh harvested − ${day + night} Wh used = ${harvest - day - night} Wh spare`,
    ),
    check(
      'overnight',
      'Usable overnight storage',
      usable >= night,
      `${usable} Wh available; ${night} Wh required`,
    ),
  ];
}
