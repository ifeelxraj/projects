const policy = `Deliver ${p.minSeconds}–${p.maxSeconds} seconds, at most ${p.maxMiB} MiB of uncompressed PCM payload and at most ${p.maxGap}s of inserted silence. Subtract the crossfade overlap once. No estimate of compressed size or file headers.`;
function evaluateRecord(d) {
  keys(d, ['voice_s', 'music_s', 'gap_s', 'crossfade_s', 'rate_hz', 'bits', 'channels']);
  const v = int(d.voice_s, 1, 7200),
    m = int(d.music_s, 1, 7200),
    g = int(d.gap_s, 0, 7200),
    x = int(d.crossfade_s, 0, 7200),
    dur = v + m + g - x;
  const size =
    (((Math.max(0, dur) *
      one(d.rate_hz, [22050, 44100, 48000, 96000, 192000]) *
      one(d.bits, [16, 24, 32])) /
      8) *
      int(d.channels, 1, 8)) /
    1048576;
  return [
    check('overlap', 'Possible crossfade', x <= Math.min(v, m), `${x}s overlap`),
    check('window', 'Mix length', dur >= p.minSeconds && dur <= p.maxSeconds, `${dur}s`),
    check('storage', 'PCM payload', size <= p.maxMiB, `${size.toFixed(2)} MiB`),
    check('pause', 'Inserted silence', g <= p.maxGap, `${g}s`),
  ];
}
