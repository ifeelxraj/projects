import test from 'node:test';
import assert from 'node:assert/strict';
import { evidenceCSV } from './public/shared/tapehouse_evidence.mjs';
test('worksheet CSV preserves INR fields, quotes and numbers without executable formula cells', () => {
  assert.equal(
    evidenceCSV({
      headers: ['Kind', 'Evidence'],
      rows: [
        ['Gross', '₹1,335.45'],
        ['Quoted', 'a"b'],
        ['Signed', -650],
        ['Text', '=1+2'],
      ],
    }),
    '"Kind","Evidence"\r\n"Gross","₹1,335.45"\r\n"Quoted","a""b"\r\n"Signed",-650\r\n"Text","\'=1+2"\r\n',
  );
  assert.throws(() => evidenceCSV({ headers: ['A'], rows: [[1, 2]] }));
});
