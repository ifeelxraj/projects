import { readJson, download } from './between_us_files.mjs';

export function envelope(space, value) {
  return { space, version: 1, value };
}
export function unpack(input, space, validate) {
  if (input?.space !== space || input.version !== 1)
    throw new Error('This backup belongs to another space or version.');
  return validate(input.value);
}
export function exportBook(space, book) {
  download(`${space}-backup.json`, envelope(space, book.read()));
}
export async function inspectBackup(file, space, validate, max = 3_000_000) {
  return unpack(await readJson(file, max), space, validate);
}
