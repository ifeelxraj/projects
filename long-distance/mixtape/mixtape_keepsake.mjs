export function keepsake(room) {
  return [
    'Our long-distance mixtape',
    room.dedication || 'A little soundtrack for two',
    '',
    ...room.queue.map((s, i) => `${i + 1}. ${s.label.replace(/[\r\n]+/g, ' ')}\n${s.url}`),
  ].join('\n');
}
