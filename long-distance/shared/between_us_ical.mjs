export function icalText(s) {
  return String(s)
    .replaceAll('\\', '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replaceAll(';', '\\;')
    .replaceAll(',', '\\,');
}
export function fold(line) {
  const segments = [];
  let part = '',
    bytes = 0;
  for (const char of line) {
    const n = new TextEncoder().encode(char).length;
    if (bytes + n > 75) {
      segments.push(part);
      part = ' ';
      bytes = 1;
    }
    part += char;
    bytes += n;
  }
  segments.push(part);
  return segments.join('\r\n');
}
