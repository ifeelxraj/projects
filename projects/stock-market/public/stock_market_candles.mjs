// Pure aggregation of already-revealed bars; this browser module contains no future tape.
export function aggregate(bars, minutes) {
  if (![1, 5, 15].includes(minutes))
    throw RangeError('Interval must be 1, 5 or 15 minutes.');
  const out = [];
  let sum = 0,
    vol = 0;
  for (const b of bars) {
    sum += (b.h + b.l + b.c) * b.v;
    vol += b.v;
    const bucket = Math.floor(b.t / minutes),
      prior = out.at(-1);
    if (!prior || prior.bucket !== bucket)
      out.push({
        bucket,
        t: b.t,
        end: b.t,
        o: b.o,
        h: b.h,
        l: b.l,
        c: b.c,
        v: b.v,
        vwap: Math.round(sum / (3 * vol)),
      });
    else
      Object.assign(prior, {
        end: b.t,
        h: Math.max(prior.h, b.h),
        l: Math.min(prior.l, b.l),
        c: b.c,
        v: prior.v + b.v,
        vwap: Math.round(sum / (3 * vol)),
      });
  }
  return out;
}
