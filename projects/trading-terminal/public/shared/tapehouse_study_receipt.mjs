// Save a reproducible simulation request and its measured output, never a desk session or key.
export function studyReceipt(v) {
  const fields = v.lab.fields.map((f) => f.key),
    pick = (x) => Object.fromEntries(fields.map((k) => [k, x[k]]));
  return {
    format: 'Tapehouse scenario receipt v1',
    fictional: true,
    id: v.id,
    lab: v.lab.key,
    mode: v.modified ? 'what-if' : 'reference',
    baseline: { inputs: pick(v.baseline), scores: { ...v.referenceScores } },
    observed: { inputs: pick(v.inputs), scores: { ...v.report.scores } },
    replay: {
      method: 'POST',
      path: '/api/studies/' + v.id + '/compare',
      body: { inputs: pick(v.inputs) },
    },
  };
}
