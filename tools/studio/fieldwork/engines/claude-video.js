const policy = `Cut ${p.shots} shots at ${p.fps} fps, each ${p.minFrames}–${p.maxFrames} frames. Use up to ${p.captionLimit} characters per caption and one of ${p.motifs.join(', ')}. Output: ${p.width} × ${p.height}, silent WebM.`;
function evaluateRecord(d) {
  keys(d, ['title', 'shots']);
  word(d.title, 64);
  const shots = list(d.shots, 12);
  for (const s of shots) keys(s, ['caption', 'frames', 'motif']);
  return [
    check(
      'count',
      'Number of shots',
      shots.length === p.shots,
      `${shots.length} / ${p.shots}`,
    ),
    check(
      'frames',
      'Shot durations',
      shots.every(
        (s) =>
          Number.isInteger(s.frames) && s.frames >= p.minFrames && s.frames <= p.maxFrames,
      ),
      `${p.minFrames}–${p.maxFrames} frames each`,
    ),
    check(
      'caption',
      'Readable captions',
      shots.every(
        (s) =>
          typeof s.caption === 'string' &&
          s.caption.trim().length > 0 &&
          [...s.caption].length <= p.captionLimit,
      ),
      `Nonempty, up to ${p.captionLimit} characters`,
    ),
    check(
      'motif',
      'Renderable motion',
      shots.every((s) => p.motifs.includes(s.motif)),
      p.motifs.join(' / '),
    ),
  ];
}
function storyBrief(subject) {
  word(subject, 400);
  return `Draft a factual, short motion-graphics storyboard about: ${subject}. Return only JSON with a title (1–64 characters) and shots. Each shot has exactly caption (text), frames (integer), motif (text). ${policy} Do not add URLs, assets or executable code.`;
}
function subtitles(d) {
  demand(inspect(d).ok, 'Invalid storyboard.');
  let frames = 0;
  function stamp(f) {
    const ms = Math.round((1000 * f) / p.fps);
    return `00:${String(Math.floor(ms / 60000)).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`;
  }
  return (
    'WEBVTT\n\n' +
    d.shots
      .map((s) => {
        const start = stamp(frames);
        frames += s.frames;
        const caption = s.caption
          .replace(/[\r\n]+/g, ' ')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
        return `${start} --> ${stamp(frames)}\n${caption}\n`;
      })
      .join('\n')
  );
}
function frameAt(shots, frame) {
  for (let i = 0; i < shots.length; i++) {
    if (frame < shots[i].frames)
      return { index: i, progress: frame / Math.max(1, shots[i].frames - 1) };
    frame -= shots[i].frames;
  }
  return { index: shots.length - 1, progress: 1 };
}
function storySchema() {
  return {
    type: 'object',
    additionalProperties: false,
    required: ['title', 'shots'],
    properties: {
      title: { type: 'string', minLength: 1, maxLength: 64, pattern: '\\S' },
      shots: {
        type: 'array',
        minItems: p.shots,
        maxItems: p.shots,
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['caption', 'frames', 'motif'],
          properties: {
            caption: {
              type: 'string',
              minLength: 1,
              maxLength: p.captionLimit,
              pattern: '\\S',
            },
            frames: { type: 'integer', minimum: p.minFrames, maximum: p.maxFrames },
            motif: { type: 'string', enum: [...p.motifs] },
          },
        },
      },
    },
  };
}
