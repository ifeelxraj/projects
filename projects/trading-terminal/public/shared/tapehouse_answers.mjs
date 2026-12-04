export const labels = {
  'no-cut': 'No cut required',
  'cut-needed': 'A cut within the cap works',
  'cap-short': 'The cap is insufficient',
  held: 'Triggered and still beyond the level',
  reversed: 'Triggered, then reversed',
  'wick-only': 'Only a wick touched',
  untouched: 'Neither wick nor close reached it',
  Filled: 'Fully filled',
  'IOC cancelled': 'Market remainder cancelled',
  Partial: 'Part filled, remainder resting',
  Working: 'Entire limit ticket resting',
};
export const choices = (...keys) => keys.map((value) => ({ value, label: labels[value] }));
// Grade the text as exact INR, not a floating-point tolerance. Blank is never zero. Null is an explicit reveal.
export function judge(question, solution, answer) {
  if (answer === null) return null;
  if (typeof answer !== 'string' || answer.length > 80)
    throw Error('Supply one answer or choose Reveal.');
  if (question.choices.length) {
    if (!question.choices.some((c) => c.value === answer))
      throw Error('Choose one of the listed outcomes.');
    return answer === solution.answer;
  }
  const v = answer.trim(),
    m = /^(-?)(\d{1,11})(?:\.(\d{1,2}))?$/.exec(v);
  if (!m)
    throw Error('Enter a signed rupee amount with at most two decimals, without commas.');
  const paise =
    (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 100 + Number((m[3] || '').padEnd(2, '0')));
  return paise === solution.answer;
}
