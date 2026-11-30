import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { spaces } from '../shared/between_us_spaces.mjs';

test('project guides and root catalog links resolve in this checkout', async () => {
  const here = new URL('../', import.meta.url),
    files = [
      '../README.md',
      'README.md',
      'between-us-hosting.md',
      'browser-tests/README.md',
      ...spaces.map((s) => s.slug + '/README.md'),
    ];
  for (const path of files) {
    const file = new URL(path, here),
      text = await readFile(file, 'utf8');
    for (const [, target] of text.matchAll(/\[[^\]\n]+\]\(([^()\s]+)\)/g)) {
      if (/^(?:[a-z]+:|#)/i.test(target)) continue;
      const u = new URL(target, file);
      u.hash = '';
      await assert.doesNotReject(access(u), `${path}: ${target}`);
    }
  }
});
