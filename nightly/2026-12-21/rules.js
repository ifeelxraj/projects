// Compiled rules specific to this edition. No network or third-party code.
globalThis.NightGame = (() => {
  const meta = {"day":"2026-12-21","fingerprint":"480a37b67cacd77b59e86ccaff083a8531f5972a643244bf1188aac2d8c84bfd","format":1,"kind":"lantern","name":"Summer Station Lantern Club","purpose":"Build a constellation together using a switchboard with its own wiring.","rules":{"labels":["Toggle 1, 2, 5, 6","Toggle 2, 3","Toggle 3, 4, 8, 11","Toggle 4, 7, 12","Toggle 5, 7, 9","Toggle 1, 6, 10, 11","Toggle 5, 7, 8","Toggle 4, 6, 8, 11","Toggle 1, 9","Toggle 10, 11, 12","Toggle 10, 11","Toggle 4, 7, 8, 12"],"moves":[51,6,1164,2120,336,1569,208,1192,257,3584,1536,2248]}};
  function step(state, button) {
    switch (button) {
      case 0: return state ^ 0x033;
      case 1: return state ^ 0x006;
      case 2: return state ^ 0x48c;
      case 3: return state ^ 0x848;
      case 4: return state ^ 0x150;
      case 5: return state ^ 0x621;
      case 6: return state ^ 0x0d0;
      case 7: return state ^ 0x4a8;
      case 8: return state ^ 0x101;
      case 9: return state ^ 0xe00;
      case 10: return state ^ 0x600;
      case 11: return state ^ 0x8c8;
      default: throw new RangeError('Unknown move');
    }
  }
  return { meta, step };
})();
