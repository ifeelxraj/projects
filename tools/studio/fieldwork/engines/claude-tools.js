const policy = `Tool: ${p.tool}. Exactly three fields: ${p.text} (${p.minText}–${p.maxText} characters), ${p.qty} (integer ${p.minQty}–${p.maxQty}), ${p.category} (${p.choices.join(' / ')}). Extra keys are not accepted.`;
function toolPack(source) {
  word(source, 4000);
  const properties = {
    [p.text]: { type: 'string', minLength: p.minText, maxLength: p.maxText },
    [p.qty]: { type: 'integer', minimum: p.minQty, maximum: p.maxQty },
    [p.category]: { type: 'string', enum: [...p.choices] },
  };
  return {
    system:
      'Extract only facts explicitly present in the supplied catalog note. Ask for missing required facts rather than guessing.',
    messages: [{ role: 'user', content: source }],
    tools: [
      {
        name: p.tool,
        description: `Prepare a structured entry for ${p.task}.`,
        input_schema: {
          type: 'object',
          properties,
          required: Object.keys(properties),
          additionalProperties: false,
        },
      },
    ],
  };
}
function evaluateRecord(d) {
  const text = d[p.text],
    qty = d[p.qty],
    cat = d[p.category];
  const len = typeof text === 'string' ? [...text].length : -1;
  return [
    check(
      'keys',
      'Exact keys',
      Object.keys(d).length === 3 &&
        [p.text, p.qty, p.category].every((k) => Object.hasOwn(d, k)),
      `Required: ${p.text}, ${p.qty}, ${p.category}`,
    ),
    check(
      'text',
      'Text length',
      len >= p.minText && len <= p.maxText,
      `${len < 0 ? 'Not a string' : len + ' Unicode characters'}`,
    ),
    check(
      'quantity',
      'Integer bounds',
      Number.isInteger(qty) && qty >= p.minQty && qty <= p.maxQty,
      `${p.minQty}–${p.maxQty} inclusive`,
    ),
    check('category', 'Allowed category', p.choices.includes(cat), p.choices.join(' / ')),
  ];
}
