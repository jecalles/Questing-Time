/*
 * Voices. Turns a line of speech into something that sounds like somebody
 * talking and never like words. There are no recordings in it.
 *
 *   QT_VOICE.who(seed, size, own)      the voice one person always has
 *   QT_VOICE.plan(text, who, opts)     what to say and when, as numbers only
 *   QT_VOICE.play(ac, out, noise, t, plan)   say it; returns { stop }
 *   QT_VOICE.room(text)                how long a line should take, in seconds
 *   QT_VOICE.reached(plan, seconds)    how many letters have been said by then
 *
 * A buzz, like vocal cords, goes through three narrow filters side by side.
 * Where those sit is what makes an "ah" not an "ee", and they slide from one
 * sound to the next without starting again. Hisses and puffs go round them.
 * plan() has no sound in it, so tools/check-voice.mjs can look at what it does.
 */
window.QT_VOICE = (() => {
  // Where the three filters sit for each vowel, for somebody of middling size.
  const VOWEL = { a: [740, 1180, 2500], e: [540, 1850, 2550], i: [310, 2230, 2950], o: [500, 890, 2450], u: [340, 960, 2280], y: [400, 1950, 2600] };
  // How a consonant starts: `via` is where the filters come from, `hum` keeps the buzz going through it, `hiss` is [pitch, width, length, loudness].
  const STOP = (pitch, loud) => ({ gap: 0.035, hiss: [pitch, 1.2, 0.022, loud] }), HISS = (pitch, q, loud) => ({ hiss: [pitch, q, 0.075, loud] });
  const START = {
    p: STOP(900, 0.5), b: STOP(700, 0.25), t: STOP(3900, 0.42), d: STOP(3100, 0.22), k: STOP(1900, 0.45), c: STOP(1900, 0.45), g: STOP(1500, 0.25), q: STOP(1700, 0.45),
    s: HISS(6200, 2.5, 0.3), z: HISS(5600, 2.5, 0.18), x: HISS(5800, 2.5, 0.25), j: HISS(2900, 1.8, 0.24), f: HISS(4200, 0.6, 0.12), v: HISS(3600, 0.6, 0.07), h: HISS(1500, 0.6, 0.13),
    sh: HISS(3000, 1.8, 0.32), ch: { gap: 0.03, hiss: [3100, 1.8, 0.05, 0.36] }, th: HISS(4800, 0.6, 0.11),
    m: { hum: 0.5, via: [260, 1050, 2200] }, n: { hum: 0.5, via: [270, 1500, 2450] },
    l: { hum: 0.65, via: [370, 1120, 2700] }, r: { hum: 0.65, via: [360, 1150, 1650] }, w: { hum: 0.6, via: [310, 720, 2200] }, y: { hum: 0.6, via: [290, 2150, 2850] },
  };
  // pitch in hertz, how short the throat is, and syllables a second
  const BODY = { s: [318, 1.27, 11.5], m: [178, 1.07, 9.6], d: [112, 0.93, 8.4], l: [104, 0.9, 8.2], xl: [82, 0.83, 7.6] };

  /** A generator that always gives the same numbers for the same seed. */
  const dice = (seed) => { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const semis = (n) => 2 ** (n / 12);

  /** `own` is a person's `voice` in world.js, and each part of it is optional: { pitch, throat, pace, loud, breath } all as multiples. */
  function who(seed, size, own) {
    own = own || {}; // somebody who is not in the list of people has none
    const r = dice(seed), [hz, throat, pace] = BODY[size] || BODY.m, range = size === 'm' ? 7 : 3.5;
    return { seed, hz: hz * semis((r() - 0.5) * 2 * range) * (own.pitch || 1), throat: throat * (0.95 + r() * 0.1) * (own.throat || 1), pace: pace * (0.9 + r() * 0.2) * (own.pace || 1), loud: own.loud || 1, breath: (0.5 + r()) * (own.breath || 1), lilt: 0.7 + r() * 0.6 };
  }

  /** The syllables in a word, roughly: a consonant to start on and a vowel to land on. */
  function syllables(word) {
    const w = word.toLowerCase().replace(/[^a-z]/g, ''), out = [], re = /([^aeiouy]*)(y(?=[aeiou])|)([aeiouy]+)/g;
    if (!w) return /\d/.test(word) ? [{ on: 'n', v: 'u' }] : [];
    for (let m; (m = re.exec(w));) {
      const c = m[1], v = m[3], on = m[2] ? 'y' : /(sh|ch|th)$/.test(c) ? c.slice(-2) : out.length ? c.slice(-1) : c[0] || '';
      if (v === 'e' && out.length && m.index + m[0].length === w.length && !/l$/.test(c)) break; // the e on the end of "home"
      out.push({ on: START[on] ? on : '', v: /^(ee|ea|ie)/.test(v) ? 'i' : /^(oo|ew|ue)/.test(v) ? 'u' : /^(ai|ay|ei|ey)/.test(v) ? 'e' : v[0] });
    }
    if (!out.length) out.push({ on: START[w[0]] ? w[0] : '', v: 'u' }); // "hm"
    if (/s$/.test(w)) out[out.length - 1].tail = 's';
    return out;
  }

  /** How long a line should take to say, which is also how long it takes to appear. */
  const room = (text) => Math.min(6, 0.3 + text.length * 0.0185);

  /**
   * What to say. `room` is how many seconds there are for it: if it would run
   * over, the later syllables of long words go first, then every other word.
   * `mood` is calm, pleased or cross.
   */
  function plan(text, voice, { room = 3, mood = 'calm' } = {}) {
    const r = dice(voice.seed ^ text.length * 2654435761 ^ text.charCodeAt(0)), step = 1 / voice.pace, most = Math.max(1, Math.floor(room / step));
    let words = [], total = 0;
    for (const m of text.matchAll(/([A-Za-z0-9][A-Za-z0-9'’]*)([^A-Za-z0-9]*)/g)) {
      const s = syllables(m[1]); if (!s.length) continue;
      const shout = m[1].length > 1 && m[1] === m[1].toUpperCase() && /[A-Z]/.test(m[1]);
      const end = /[?]/.test(m[2]) ? '?' : /[!]/.test(m[2]) ? '!' : /[.:;]/.test(m[2]) ? '.' : /,/.test(m[2]) ? ',' : '';
      words.push({ s, shout, end, from: m.index, to: m.index + m[0].length }); total += s.length;
    }
    const rests = () => words.reduce((n, w) => n + (w.end === ',' ? 0.6 : w.end ? 1.3 : 0), 0);
    if (total + rests() > most) for (const w of words) if (w.s.length > 2) { total -= w.s.length - 2; w.s = [w.s[0], w.s[w.s.length - 1]]; }
    if (total + rests() > most) for (const w of words) if (w.s.length > 1) { total -= w.s.length - 1; w.s = w.s.slice(0, 1); }
    while (total + rests() > most && words.length > 2) { const n = words.length; words = words.filter((w, i) => i % 3 !== 1 || w.end || w.shout); total = words.reduce((k, w) => k + w.s.length, 0); if (words.length === n) break; }
    if (total + rests() > most) { let left = most; words = words.filter((w) => (left -= w.s.length + (w.end ? 1 : 0)) >= 0 || left + w.s.length + 1 === most); }

    const up = mood === 'pleased' ? 1.6 : mood === 'cross' ? -1.2 : 0, swing = voice.lilt * (mood === 'pleased' ? 1.35 : mood === 'cross' ? 0.7 : 1), seg = [], marks = [[0, 0]]; // marks: by this time, this many letters
    let t = 0, from = 0;
    while (from < words.length) { // one sentence at a time
      let to = from; while (to < words.length - 1 && !/[.?!]/.test(words[to].end)) to++;
      const line = words.slice(from, to + 1), stop = line[line.length - 1].end, count = line.reduce((n, w) => n + w.s.length, 0);
      let k = 0;
      line.forEach((w, i) => {
        marks.push([t, w.from]);
        w.s.forEach((s, j) => {
          const at = count > 1 ? k / (count - 1) : 1, last = k === count - 1, first = j === 0 && (w.s.length > 1 || w.shout || i % 2 === 0);
          let note = 2 - at * 4.5 + (first ? 1.3 : -0.4) * swing + (r() - 0.5) * 1.6;
          if (stop === '?') note += at > 0.7 ? (at - 0.7) * 24 : -0.8;
          if (stop === '!') note += 2 + (first ? 1.5 : 0);
          if (w.shout) note += 2.5;
          const len = step * (last ? 1.45 : first ? 1.08 : 0.9) * (0.92 + r() * 0.16), F = VOWEL[s.v].map((f) => f * voice.throat * (0.97 + r() * 0.06));
          seg.push({ t, d: len, on: s.on, tail: s.tail, form: F, hz: voice.hz * semis(note + up), to: voice.hz * semis(note + up + (last && stop === '?' ? 3 : last ? -2 : -0.5)), v: (first ? 1 : 0.78) * (w.shout ? 1.35 : 1) * (stop === '!' ? 1.12 : 1) });
          t += len; k++;
        });
        if (w.end) marks.push([t, w.to]);
        if (w.end === ',') t += step * 0.6; else if (w.end) t += step * 1.3;
      });
      from = to + 1;
    }
    const dur = seg.length ? seg[seg.length - 1].t + seg[seg.length - 1].d : 0;
    while (marks.length > 1 && marks[marks.length - 1][0] >= dur) marks.pop();
    marks.push([dur, text.length]);
    return { seg, marks, dur, throat: voice.throat, breath: voice.breath, loud: voice.loud, hard: mood === 'cross' };
  }

  /** How many letters have been said after `t` seconds. The text on the screen goes by this, so the two end together. */
  function reached(P, t) {
    const i = P.marks.findIndex((m) => m[0] > t); if (i < 0) return P.marks[P.marks.length - 1][1]; if (!i) return 0;
    const [a, n] = P.marks[i - 1], [b, m] = P.marks[i]; return Math.floor(n + (m - n) * (t - a) / (b - a));
  }

  let cords = null;
  function play(ac, out, noise, t0, P) {
    if (!P.seg.length) return { stop() {} };
    if (!cords) { const n = 40, re = new Float32Array(n), im = new Float32Array(n); for (let k = 1; k < n; k++) im[k] = 1 / k ** 1.25; cords = ac.createPeriodicWave(re, im); } // softer than a saw
    const end = t0 + P.dur + 0.15, all = ac.createGain(), level = ac.createGain(), buzz = ac.createOscillator(), air = ac.createBufferSource();
    all.gain.value = 0.62 * P.loud; all.connect(out); level.gain.setValueAtTime(0, t0); level.connect(all);
    buzz.setPeriodicWave(cords); buzz.start(t0); buzz.stop(end);
    air.buffer = noise('white'); air.loop = true; air.start(t0, Math.random() * 3); air.stop(end);
    const waver = ac.createOscillator(), wide = ac.createGain(); waver.frequency.value = 5.1; wide.gain.value = P.seg[0].hz * 0.008; waver.connect(wide); wide.connect(buzz.frequency); waver.start(t0); waver.stop(end);
    const breath = ac.createGain(); breath.gain.value = 0.035 * P.breath; air.connect(breath);
    const mouth = [[7, 0.9], [9, P.hard ? 1.25 : 0.95], [11, P.hard ? 1 : 0.68]].map(([q, v]) => { const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'bandpass'; f.Q.value = q; g.gain.value = v * Math.sqrt(q) * 0.62; buzz.connect(f); breath.connect(f); f.connect(g); g.connect(level); return f; });
    const chest = ac.createBiquadFilter(), low = ac.createGain(); chest.type = 'lowpass'; chest.frequency.value = 330 * P.throat; low.gain.value = 0.3; buzz.connect(chest); chest.connect(low); low.connect(level);
    const teeth = ac.createBiquadFilter(), hiss = ac.createGain(); teeth.type = 'bandpass'; hiss.gain.setValueAtTime(0, t0); air.connect(teeth); teeth.connect(hiss); hiss.connect(all);
    // Each puff fades up and down, and the one before it is gone before the filter moves. Cut off short, they crackle.
    const puff = (t, [f, q, d, v]) => { const at = Math.max(t0, t); if (at > t0 + 0.015) hiss.gain.setTargetAtTime(0, at - 0.014, 0.003); teeth.frequency.setValueAtTime(Math.min(f * (0.6 + P.throat * 0.4), 6800), at); teeth.Q.setValueAtTime(q, at); hiss.gain.setTargetAtTime(v * 0.55, at + 0.001, 0.007); hiss.gain.setTargetAtTime(0, at + Math.max(0.014, d * 0.5), d * 0.2); };
    let shut = true; // whether the voice has to start again after a stop or a rest
    P.seg.forEach((s, i) => {
      // Everything in a syllable happens inside it, in this order: t, open, there, leave, over. If one is late, the filters jump, and it sounds like static.
      const c = START[s.on] || {}, t = t0 + s.t, over = t + s.d, open = t + Math.min(s.d * 0.42, c.gap || (c.hiss ? c.hiss[2] * 0.7 : c.hum ? 0.032 : 0.008)), leave = over - Math.min(0.03, s.d * 0.25), there = Math.min(open + 0.045, leave);
      const next = P.seg[i + 1], runs = next && next.t - (s.t + s.d) < 0.01, via = c.via && c.via.map((f) => f * P.throat);
      if (shut) buzz.frequency.setValueAtTime(s.hz, t); else buzz.frequency.linearRampToValueAtTime(s.hz, open);
      buzz.frequency.linearRampToValueAtTime(s.to, over);
      mouth.forEach((f, k) => { // slide in from the last sound, or from where the consonant puts the mouth
        if (!i) f.frequency.setValueAtTime(via ? via[k] : s.form[k], t); else if (via) f.frequency.linearRampToValueAtTime(via[k], t + (open - t) * 0.5);
        f.frequency.linearRampToValueAtTime(s.form[k], there); f.frequency.setValueAtTime(s.form[k], over - 0.004);
      });
      if (c.gap || c.hiss) { level.gain.setTargetAtTime(0, t, 0.008); level.gain.setTargetAtTime(s.v * 0.5, open, 0.012); } else if (c.hum) { level.gain.setTargetAtTime(s.v * 0.5 * c.hum, t, 0.012); level.gain.setTargetAtTime(s.v * 0.5, open, 0.014); } else level.gain.setTargetAtTime(s.v * 0.5, t, 0.012);
      if (c.hiss) puff(t + (c.gap ? open - t : 0), c.hiss);
      level.gain.setTargetAtTime(runs ? s.v * 0.33 : 0, leave, runs ? 0.018 : 0.016);
      if (s.tail && !runs) puff(over - 0.02, [6000, 2.5, 0.07, 0.13]);
      shut = !runs;
    });
    return { stop() { const t = ac.currentTime; all.gain.cancelScheduledValues(t); all.gain.setTargetAtTime(0, t, 0.015); for (const n of [buzz, air, waver]) try { n.stop(t + 0.1); } catch (e) { /* it has ended */ } } };
  }
  return { who, room, plan, reached, play, syllables, VOWEL, START };
})();
