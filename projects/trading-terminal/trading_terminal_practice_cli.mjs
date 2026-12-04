import { FieldbookStore } from './trading_terminal_fieldbook_store.mjs';
import { BOOKS, PER_BOOK } from './public/shared/tapehouse_books.mjs';
import { question, grade } from './trading_terminal_fieldbook_lesson.mjs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
export async function run(argv, store = new FieldbookStore()) {
  const args = [...argv],
    json = args.at(-1) === '--json';
  if (json) args.pop();
  const [op, id, answer] = args;
  let value, text;
  if (op === 'list' && args.length === 1) {
    value = BOOKS.map(({ slug, title, prefix }) => ({
      slug,
      title,
      first: prefix + '-0001',
      count: PER_BOOK,
    }));
    text = value
      .map((b) => `${b.first}  ${b.title}  ·  ${b.count} synthetic cases in ${b.slug}`)
      .join('\n');
  } else if (
    ['show', 'reveal', 'grade'].includes(op) &&
    args.length === (op === 'grade' ? 3 : 2)
  ) {
    const c = await store.get(id);
    if (op === 'show') {
      value = question(c);
      text = [
        `${id} · ${value.headline}`,
        value.ask,
        ...value.facts.map(([k, v]) => k + ': ' + v),
        '',
        value.data.headers.join(' | '),
        ...value.data.rows.map((r) => r.join(' | ')),
        '',
        value.choices.length
          ? 'Answer code: ' + value.choices.map((o) => o.value + ' = ' + o.label).join('; ')
          : 'Answer: signed INR, for example -2.75.',
      ].join('\n');
    } else {
      value = grade(c, op === 'reveal' ? null : answer);
      text = [
        `${id} · ${value.correct === null ? 'Worked example' : value.correct ? 'Correct' : 'Review'}: ${value.solution.label}`,
        ...value.solution.steps.map((s, i) => `${i + 1}. ${s}`),
      ].join('\n');
    }
  } else throw Error('Usage: list | show ID | grade ID ANSWER | reveal ID [--json]');
  return json ? JSON.stringify(value, null, 2) : text;
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    console.log(await run(process.argv.slice(2)));
  } catch (e) {
    console.error('Practice reader: ' + e.message);
    process.exitCode = 1;
  }
}
