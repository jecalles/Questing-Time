/*
 * What the sky is doing, worked out from the game's clock and nothing else,
 * so it is the same for everybody on the same day at the same hour.
 *
 *   QT_WEATHER.at(clock, map)  what falls on that map: { kind, amount } or null.
 *                              null indoors, and on a map with `weather: false`.
 *   QT_WEATHER.sky(clock)      the same, wherever you are standing. For somebody
 *                              indoors who has looked out of the window.
 *
 * kind is 'rain', 'storm', 'wind' or 'snow'; amount runs from 0.1 to 1.
 * It is only ever a backdrop: nothing may be won, lost or shut because of it.
 */
window.QT_WEATHER = (() => {
  'use strict';
  // Whether it can snow this time of year is John's to say. Until he does, it does not.
  const SNOW = false;
  const LEAST = 0.1;

  /** A number from 0 to 1 that is always the same for a day and a question. */
  function chance(day, ask) {
    let h = Math.imul(day + 1, 0x9e3779b1) ^ Math.imul(ask + 1, 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
    return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
  }

  /** The one spell of weather a day may have. A little under half have none, and neither does the first. */
  function spell(day) {
    if (day < 1) return null;
    const k = chance(day, 0), kind = k < 0.26 ? 'rain' : k < 0.44 ? 'wind' : k < 0.56 ? 'storm' : '';
    if (!kind) return null;
    const from = day * 24 + 6 + chance(day, 1) * 10;
    return { kind: SNOW && kind === 'rain' ? 'snow' : kind, from, to: from + 4 + chance(day, 2) * 8, peak: 0.45 + chance(day, 3) * 0.55 };
  }

  function sky(clock) {
    const day = Math.floor(clock / 24);
    let best = null;
    for (const s of [spell(day), spell(day - 1)]) { // yesterday's can run past midnight
      if (!s) continue;
      const amount = s.peak * Math.min(1, clock - s.from, s.to - clock); // an hour coming on, an hour going off
      if (amount >= LEAST && (!best || amount > best.amount)) best = { kind: s.kind, amount };
    }
    return best;
  }

  const at = (clock, map) => (map && map.outdoor && map.weather !== false ? sky(clock) : null);
  return { at, sky };
})();
