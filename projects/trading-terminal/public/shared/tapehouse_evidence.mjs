// Export only the public problem table. Preserve embedded INR commas and guard spreadsheet formula text.
export function evidenceCSV({ headers, rows }) {
  if (
    !headers?.length ||
    !Array.isArray(rows) ||
    rows.some((r) => r.length !== headers.length)
  )
    throw Error('Invalid evidence table.');
  const cell = (v) => {
    if (typeof v === 'number') {
      if (!Number.isFinite(v)) throw Error('Non-finite evidence number.');
      return String(v);
    }
    let t = String(v);
    if (/^[\s]*[=+@-]/.test(t)) t = "'" + t;
    return '"' + t.replaceAll('"', '""') + '"';
  };
  return [headers, ...rows].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}
