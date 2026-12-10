// Compiled rules specific to this edition. No network or third-party code.
globalThis.NightGame = (() => {
  const meta = {"day":"2026-12-10","fingerprint":"6f60309ade5d646601db37e8cec276a464786d49081512603ac634fb78faaedd","format":1,"kind":"planner","name":"Stitch Relay","purpose":"Estimate how many joint craft sessions are needed when both partners add stitches to the same shared target.","rules":{"example":{"expected":[3,20],"values":[120,20,30]},"inputs":[{"label":"Stitches in the pattern","unit":"stitches"},{"label":"Your stitches per call","unit":"stitches"},{"label":"Their stitches per call","unit":"stitches"}],"name":"Stitch Relay","outputs":[{"formula":"ceil(a/(b+c))","label":"Calls to finish","unit":"calls"},{"formula":"a-(ceil(a/(b+c))-1)*(b+c)","label":"Stitches in last call","unit":"stitches"}],"purpose":"Estimate how many joint craft sessions are needed when both partners add stitches to the same shared target."}};
  function calculate(values) {
    if (values.length !== 3 || !values.every(n => Number.isInteger(n) && n >= 1 && n <= 10000))
      throw new RangeError('Use whole numbers between 1 and 10000.');
    const [a, b, c] = values;
    return [Math.ceil((a / (b + c))), (a - ((Math.ceil((a / (b + c))) - 1) * (b + c)))].map(n => Math.floor(1000 * n + 0.5) / 1000);
  }
  return { meta, calculate };
})();
