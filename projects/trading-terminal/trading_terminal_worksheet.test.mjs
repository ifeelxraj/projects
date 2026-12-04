import test from 'node:test';
import assert from 'node:assert/strict';
import { FieldbookStore } from './trading_terminal_fieldbook_store.mjs';
import { question, solution } from './trading_terminal_fieldbook_lesson.mjs';
import { worksheet } from './public/shared/tapehouse_worksheet.mjs';
test('portable packet keeps questions before worked keys; no scripting, account identity or external asset dependency', async () => {
  const c = await new FieldbookStore().get('A-0002'),
    q = question(c),
    s = solution(c);
  q.headline = '<script>example</script>';
  q.privateKey = 'not-for-export';
  const html = worksheet([{ q, s }]);
  assert.ok(html.indexOf('class="key"') > html.indexOf('id="A-0002"'));
  assert.ok(html.includes('&lt;script&gt;example'));
  assert.ok(!/<script|https?:|not-for-export/i.test(html));
  assert.throws(() =>
    worksheet([
      { q, s },
      { q, s },
    ]),
  );
});
