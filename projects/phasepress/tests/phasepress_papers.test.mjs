import test from 'node:test';
import assert from 'node:assert/strict';
import { papers } from '../phasepress_project.mjs';
import { contrast } from '../phasepress_papers.mjs';
test('every authored ink/paper combination meets normal text contrast', () => {
  for (const id of Object.keys(papers)) assert.ok(contrast(id) >= 4.5, id);
});
