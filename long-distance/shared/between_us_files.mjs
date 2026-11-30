export async function readJson(file, max) {
  if (!file || file.size > max) throw new Error('Choose a smaller backup file.');
  try {
    return JSON.parse(await file.text());
  } catch {
    throw new Error('This is not a readable JSON backup.');
  }
}
export function download(name, data, type = 'application/json') {
  const blob = new Blob([typeof data === 'string' ? data : JSON.stringify(data, null, 2)], {
    type,
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
