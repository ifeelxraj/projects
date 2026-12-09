/** Small arithmetic grammar. No JavaScript evaluation or module lookups. */
export function calculate(input) {
  const s = input.trim();
  if (!s || s.length > 180) throw new Error('Use a short arithmetic expression.');
  const tokens = [];
  const re = /\s*(\d+(?:\.\d*)?|\.\d+|[()+\-*/])/y;
  let cursor = 0;
  while (cursor < s.length) {
    re.lastIndex = cursor;
    const match = re.exec(s);
    if (!match || tokens.length >= 80) throw new Error('Use numbers, parentheses and + − × ÷ only.');
    tokens.push(match[1]);
    cursor = re.lastIndex;
  }
  let i = 0;
  const finite = (n) => {
    if (!Number.isFinite(n) || Math.abs(n) > 1e15)
      throw new Error('That result is outside the calculator range.');
    return n;
  };
  function atom() {
    if (tokens[i] === '+') {
      i++;
      return atom();
    }
    if (tokens[i] === '-') {
      i++;
      return -atom();
    }
    if (tokens[i] === '(') {
      i++;
      const n = sum();
      if (tokens[i++] !== ')') throw new Error('A closing parenthesis is missing.');
      return n;
    }
    const t = tokens[i++];
    if (!t || !/^[.\d]/.test(t)) throw new Error('I expected a number.');
    return finite(Number(t));
  }
  function product() {
    let n = atom();
    while (tokens[i] === '*' || tokens[i] === '/') {
      const op = tokens[i++],
        operand = atom();
      if (op === '/' && operand === 0) throw new Error('Division by zero is undefined.');
      n = finite(op === '*' ? n * operand : n / operand);
    }
    return n;
  }
  function sum() {
    let n = product();
    while (tokens[i] === '+' || tokens[i] === '-') {
      const op = tokens[i++],
        operand = product();
      n = finite(op === '+' ? n + operand : n - operand);
    }
    return n;
  }
  const n = sum();
  if (i !== tokens.length) throw new Error('I expected an operator between the numbers.');
  return Number(n.toPrecision(12));
}
