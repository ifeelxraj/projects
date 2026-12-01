// Compiled rules specific to this edition. No network or third-party code.
globalThis.NightGame = (() => {
  const meta = {"day":"2026-12-01","fingerprint":"511b903955a4e51c98d2b359e369df38cfd0b4b5dac5b5b9b14ea9d39e1fba2f","format":1,"kind":"lantern","name":"Lantern Relay","purpose":"Light the same constellation from two places. Split the switchboard between you: one partner plays the moon switches, the other the sun.","rules":{"labels":["Toggle 1, 3, 6, 9","Toggle 2, 3, 6, 7","Toggle 1, 3, 4, 11","Toggle 4, 12","Toggle 5, 9, 10","Toggle 6, 11","Toggle 2, 3, 7, 12","Toggle 3, 7, 8, 11","Toggle 5, 6, 9, 11","Toggle 5, 7, 10","Toggle 6, 8, 10, 11","Toggle 4, 7, 12"],"moves":[293,102,1037,2056,784,1056,2118,1220,1328,592,1696,2120]}};
  function step(state, button) {
    switch (button) {
      case 0: return state ^ 0x125;
      case 1: return state ^ 0x066;
      case 2: return state ^ 0x40d;
      case 3: return state ^ 0x808;
      case 4: return state ^ 0x310;
      case 5: return state ^ 0x420;
      case 6: return state ^ 0x846;
      case 7: return state ^ 0x4c4;
      case 8: return state ^ 0x530;
      case 9: return state ^ 0x250;
      case 10: return state ^ 0x6a0;
      case 11: return state ^ 0x848;
      default: throw new RangeError('Unknown move');
    }
  }
  return { meta, step };
})();
