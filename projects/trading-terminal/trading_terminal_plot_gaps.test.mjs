import test from 'node:test';
import assert from 'node:assert/strict';
import { observedRuns, plot } from './public/shared/tapehouse_plot.mjs';
test('missing valuations break the curve; observed zero is not missing', () => {
  assert.deepEqual(observedRuns([null, 0, -2, null, 8, null, 9, 3]), [
    [
      [1, 0],
      [2, -2],
    ],
    [[4, 8]],
    [
      [6, 9],
      [7, 3],
    ],
  ]);
  const node = {
      clientWidth: 420,
      clientHeight: 180,
      querySelector: () => ({ setAttribute() {} }),
    },
    readout = {},
    base = {
      labels: ['one', 'two', 'three'],
      format: (v) => String(v),
      description: 'Depth',
      readout,
    };
  plot(node, {
    ...base,
    series: [
      { name: 'Full exit', values: [3, null, -2] },
      { name: 'Close', values: [0, 0, 0] },
    ],
  });
  node.onkeydown({ key: 'ArrowLeft', preventDefault() {} });
  assert.equal(readout.textContent, 'two · Full exit unavailable  /  Close 0');
  assert.ok(!node.innerHTML.includes('NaN'));
  plot(node, { ...base, series: [{ name: 'Full exit', values: [null, null, null] }] });
  assert.equal(readout.textContent, 'No observed values.');
  assert.equal(node.onkeydown, null);
});
