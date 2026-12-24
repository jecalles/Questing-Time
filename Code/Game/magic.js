/*
 * Six small spells, and three ways to cast them. This knows how hard a cast is, and why.
 *
 *   QT_MAGIC.WAYS[way]                  -> { stat, resist }: what you roll, and what they resist it with
 *   QT_MAGIC.fit(spell, way)            -> 1, 0 or -1: how well your way suits that school
 *   QT_MAGIC.moonFor(spell, moon)       -> 1, 0 or -1: `moon` is { sign, phase }, or null by day
 *   QT_MAGIC.tier(spell, way, moon)     -> the two together, never better than 1 or worse than -1
 *   QT_MAGIC.dc(spell, way, moon, plus) -> what you have to roll. `plus` is true if you add a clause
 *   QT_MAGIC.SLOTS                      -> how many clauses you can add before you have to sleep
 *
 * Canon, from Lore/Magic System.md and Mechanics/Questing Time! Mechanics.md: the three
 * sources and what they roll; which school suits which; that the sign of the moon
 * helps one school by one step that night, and hinders the opposite one; that a new
 * moon does nothing; that a small spell costs nothing, and that slots come back with a
 * long rest. That a clause is what costs the slot is this game's.
 *
 * Nothing here draws or listens. tools/check-magic.mjs goes through all of it.
 */
window.QT_MAGIC = (() => {
  const SLOTS = 3, BASE = 4;
  const WAYS = { derived: { stat: 'int', resist: 'wis' }, innate: { stat: 'pro', resist: 'con' }, gifted: { stat: 'cha', resist: 'ins' } };
  const SCHOOL = { ward: 'abjuration', fetch: 'conjuration', notice: 'divination', mend: 'restoration', spark: 'evocation', turn: 'transmutation' };
  // Lore/Magic System.md: who each school comes easily to, and who it does not.
  const EASY = { abjuration: 'derived', conjuration: 'gifted', divination: 'innate', restoration: 'gifted', evocation: 'innate', transmutation: 'derived' };
  const HARD = { abjuration: 'innate', conjuration: 'innate', divination: 'gifted', restoration: 'derived', evocation: 'derived', transmutation: 'gifted' };
  const AGAINST = { evocation: 'abjuration', abjuration: 'evocation', conjuration: 'divination', divination: 'conjuration', restoration: 'transmutation', transmutation: 'restoration' };
  // Aries first, as the Moon Dice have them.
  const SIGNS = ['evocation', 'restoration', 'conjuration', 'restoration', 'evocation', 'divination', 'transmutation', 'divination', 'conjuration', 'abjuration', 'abjuration', 'transmutation'];

  const fit = (spell, way) => (EASY[SCHOOL[spell]] === way ? 1 : HARD[SCHOOL[spell]] === way ? -1 : 0);
  function moonFor(spell, moon) {
    if (!moon || moon.phase === 0) return 0;
    const s = SIGNS[moon.sign]; return s === SCHOOL[spell] ? 1 : AGAINST[s] === SCHOOL[spell] ? -1 : 0;
  }
  const tier = (spell, way, moon) => Math.max(-1, Math.min(1, fit(spell, way) + moonFor(spell, moon)));
  const dc = (spell, way, moon, plus) => BASE - tier(spell, way, moon) + (plus ? 1 : 0);
  return { SLOTS, BASE, WAYS, SCHOOL, AGAINST, SIGNS, fit, moonFor, tier, dc };
})();
