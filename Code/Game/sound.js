/*
 * Sound. Plays score.js through the browser's own synthesiser. It knows
 * waves, notes and timing, and nothing about the world.
 *
 * Four volumes: music, background, voices and effects. voice.js makes the voices. Nothing plays until the
 * player first presses something, because browsers do not allow it, and
 * everything stops while the tab is hidden. Nothing in the game is told by
 * sound alone.
 */
window.QT_SOUND = (() => {
  const SC = window.QT_SCORE;
  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const QUALITY = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], sus4: [0, 5, 7] };
  const step = (s) => NOTE[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0);
  function midi(name) {
    const m = /^([A-G][#b]?)(\d)$/.exec(name);
    if (!m) throw new Error(`"${name}" is not a note`);
    return 12 * (Number(m[2]) + 1) + step(m[1]);
  }
  const hz = (m) => 440 * 2 ** ((m - 69) / 12);

  // ------------------------------------------------------- tunes to notes
  /** Read a line of tokens into [step, length, note]. Throws if a bar is the wrong length. */
  function read(notes, per) {
    const out = [];
    let at = 0, open = null;
    notes.split('|').forEach((bar, i) => {
      const toks = bar.trim().split(/\s+/).filter(Boolean);
      if (toks.length !== per) throw new Error(`bar ${i + 1} has ${toks.length} steps, not ${per}`);
      for (const k of toks) {
        if (k === '-') { if (open) open[1] += 1; } else if (k === '.') open = null; else { open = [at, 1, midi(k)]; out.push(open); }
        at += 1;
      }
    });
    return { notes: out, steps: at };
  }
  function chord(name) {
    const m = /^([A-G][#b]?)(.*)$/.exec(name), q = m && QUALITY[m[2]];
    if (!q) throw new Error(`"${name}" is not a chord`);
    const root = step(m[1]);
    return { bass: 36 + ((root + 12 - 4) % 12) + 4, tones: q.map((k) => 55 + ((root + k + 12 - 7) % 12)).sort((a, b) => a - b), fifth: q[2] };
  }
  // How the band plays one bar: [step, length, which], where `which` is
  // b for the bass note, 5 for its fifth, c for the chord, 0.. for one tone.
  // Six steps to a bar: waltz, jig, roll, climb and hold. Eight: the rest.
  const COMP = {
    climb: [[0, 3, 'b'], [1, 1, 0], [2, 1, 1], [3, 3, '5'], [4, 1, 2], [5, 1, 1]],
    hold: [[0, 6, 'b'], [0, 6, 'c']],
    halves: [[0, 4, 'b'], [0, 4, 'c'], [4, 4, '5'], [4, 4, 'c']],
    tiptoe: [[0, 1, 'b'], [2, 1, 'c'], [4, 1, '5'], [6, 1, 'c']],
    gallop: [[0, 1, 'b'], [2, 1, 'b'], [3, 1, 'b'], [4, 1, '5'], [4, 1, 'c'], [6, 1, 'b'], [7, 1, 'c']],
    waltz: [[0, 2, 'b'], [2, 1, 'c'], [4, 1, 'c']],
    jig: [[0, 2, 'b'], [2, 1, 'c'], [3, 2, '5'], [5, 1, 'c']],
    arp: [[0, 6, 'b'], [0, 1, 0], [1, 1, 1], [2, 1, 2], [3, 1, 1], [4, 1, 0], [5, 1, 1], [6, 1, 2], [7, 1, 1]],
    roll: [[0, 5, 'b'], [0, 1, 0], [1, 1, 1], [2, 1, 2], [3, 1, 1], [4, 1, 2], [5, 1, 1]],
    pad: [[0, 8, 'b'], [0, 8, 'c']],
    strum: [[0, 2, 'b'], [2, 2, 'b'], [4, 2, 'b'], [6, 2, 'b'], [0, 2, 'c'], [2, 2, 'c'], [4, 2, 'c'], [6, 1, 'c'], [7, 1, 'c']],
    bass: [[0, 2, 'b'], [2, 2, 'b'], [4, 2, 'b'], [6, 2, 'b']],
    drive: [[0, 1, 'b'], [1, 1, 'b'], [2, 1, 'c'], [3, 1, 'b'], [4, 1, '5'], [5, 1, 'b'], [6, 1, 'c'], [7, 1, '5']],
  };
  const HELD = ['pad', 'hold', 'halves']; // the bass is on the same soft instrument as the chord
  const DRUMS = { waltz: [[0, 'kick'], [2, 'hat'], [4, 'hat']], charge: [[0, 'kick'], [2, 'hat'], [3, 'snare'], [5, 'kick'], [5, 'hat']],
    gallop: [[0, 'kick'], [2, 'hat'], [3, 'kick'], [4, 'snare'], [6, 'kick'], [6, 'hat'], [7, 'snare']], beat: [[0, 'kick'], [0, 'hat'], [2, 'hat'], [4, 'snare'], [4, 'hat'], [6, 'hat'], [7, 'hat']], push: [[0, 'hat'], [1, 'kick'], [2, 'kick'], [2, 'hat'], [4, 'snare'], [4, 'hat'], [6, 'hat'], [7, 'hat']],
    jig: [[0, 'kick'], [2, 'hat'], [3, 'kick'], [5, 'hat']], drive: [[0, 'kick'], [2, 'hat'], [3, 'kick'], [4, 'snare'], [6, 'hat'], [7, 'hat']] };
  const KIT = { kick: [{ w: 'sine', f: [120, 45], d: 0.12, v: 0.5 }], hat: [{ n: 'white', hp: 6500, d: 0.03, v: 0.1 }], snare: [{ n: 'white', bp: 1900, q: 0.8, d: 0.1, v: 0.22 }] };
  const compiled = {};
  /** Who has joined in: one mark for each player in the tune's band. */
  const joined = (id, ask) => ((SC.tunes[id] || {}).band || []).map((b) => (b.when(ask) ? 1 : 0)).join('');
  /**
   * A tune as a list of sections, each whole in itself: { where, chords, lines, level, comp, with, v, drums, band }.
   * The tune's own chords and lead are the first. Each entry in `then` is the first again, with whatever it changes.
   */
  function laid(id) {
    const T = SC.tunes[id], split = (s) => s.split('|');
    const own = T.chords.split(/\s+/), all = [];
    for (const [i, X] of [T, ...(T.then || [])].entries()) {
      const where = i ? `${id}, section ${i + 1}` : id, fresh = i > 0 && !!X.chords;
      // `from` and `bars` take only some of the first section's bars.
      const from = X.from || 0, n = X.bars || own.length - from, cut = (s) => split(s).slice(from, from + n).join('|');
      const chords = fresh ? X.chords.split(/\s+/) : own.slice(from, from + n);
      const lead = X.lead === null ? null : { ...T.lead, ...X.lead };
      if (fresh && lead && !X.lead.notes) throw new Error(`${where} has new chords and no new notes`);
      if (lead && !(X.lead && X.lead.notes)) lead.notes = cut(T.lead.notes);
      // Anybody in `also` who has no notes plays the lead's, `up` so many semitones.
      const lines = [...(lead ? [lead] : []), ...(X.also || []).map((a) => ({ ...a, notes: a.notes || lead.notes }))];
      const pick = (k) => (X[k] === undefined ? T[k] : X[k]), drums = pick('drums');
      all.push({ where, chords, lines, level: (i && X.level) || 1, comp: pick('comp'), with: pick('compWith'), v: pick('compV'), drums: drums ? [].concat(drums) : null,
        // The players who join in know the first section. For new chords they need new notes, or they sit it out.
        band: (T.band || []).map((B, k) => (i > 0 && X.band && X.band[k]) || (fresh ? null : cut(B.notes))) });
    }
    return all;
  }
  function compile(id, band = '') {
    const key = `${id}:${band}`;
    if (compiled[key]) return compiled[key];
    const T = SC.tunes[id], ev = [];
    let at0 = 0;
    const play = (L, at, bars, where, k = 1) => {
      const { notes, steps } = read(L.notes, T.per);
      if (steps !== bars * T.per) throw new Error(`${where}: ${steps / T.per} bars of ${L.with} for ${bars} chords`);
      for (const [a, len, n] of notes) ev.push({ at: at + a, len, n: n + (L.up || 0), with: L.with, v: L.v * k });
    };
    const back = (P, bars, from, where) => bars.forEach((name, i) => {
      const c = chord(name), t0 = from + i * T.per, k = P.level || 1;
      for (const [at, len, which] of COMP[P.comp]) {
        if (at + (len > 6 ? 0 : len) > T.per) throw new Error(`${where}: ${P.comp} does not fit ${T.per} steps`);
        if (which === 'b' || which === '5') ev.push({ at: t0 + at, len, n: c.bass + (which === '5' ? c.fifth : 0), with: HELD.includes(P.comp) ? 'pad' : 'bass', v: 0.42 * k });
        else for (const n of which === 'c' ? c.tones : [c.tones[which]]) ev.push({ at: t0 + at, len, n, with: P.with, v: (P.v * k) / (which === 'c' ? 1.6 : 1) });
      }
      for (const [at, drum] of (P.drums && DRUMS[P.drums[i % P.drums.length]]) || []) ev.push({ at: t0 + at, drum, v: k });
    });
    if (T.lines) { // `lines` that each come in at a bar, over `sections` for the band
      const bars = T.chords.split(/\s+/);
      for (const L of T.lines) {
        const n = L.notes.split('|').length, at = L.at || 0;
        if (at + n > bars.length) throw new Error(`${id}: ${bars.length} chords for ${at + n} bars`);
        play(L, at * T.per, n, id);
      }
      T.sections.forEach((P, i) => back(P, bars.slice(P.at, (T.sections[i + 1] || { at: bars.length }).at), P.at * T.per, id));
      at0 = bars.length * T.per;
    } else for (const P of laid(id)) {
      for (const L of P.lines) play(L, at0, P.chords.length, P.where, P.level);
      P.band.forEach((notes, i) => { if (notes && band[i] === '1') play({ ...T.band[i], notes }, at0, P.chords.length, `${P.where}, ${T.band[i].who}`, P.level); });
      back(P, P.chords, at0, P.where);
      at0 += P.chords.length * T.per;
    }
    ev.sort((a, b) => a.at - b.at);
    return (compiled[key] = { ev, steps: at0, loop: at0 + (T.rest || 0), speed: T.speed, level: T.level || 1 });
  }

  // ---------------------------------------------------- one audio context
  /** Everything that makes a sound, on any audio context: the live one, or a test one. */
  function rig(ac) {
    const R = ac.sampleRate, noises = {};
    let pulse = null;
    function noise(kind) {
      if (noises[kind]) return noises[kind];
      const buf = ac.createBuffer(1, R * 4, R), x = buf.getChannelData(0);
      let b = 0, p0 = 0, p1 = 0, p2 = 0, top = 0;
      for (let i = 0; i < x.length; i++) {
        const w = Math.random() * 2 - 1;
        if (kind === 'white') x[i] = w;
        else if (kind === 'brown') { b = (b + 0.02 * w) / 1.02; x[i] = b; } else { p0 = 0.99765 * p0 + w * 0.099; p1 = 0.963 * p1 + w * 0.2965; p2 = 0.57 * p2 + w * 1.0527; x[i] = p0 + p1 + p2 + w * 0.1848; }
      }
      const fade = Math.round(R * 0.25); // blend the end into the start so the loop has no click
      for (let i = 0; i < fade; i++) { const k = i / fade; x[x.length - fade + i] = x[x.length - fade + i] * (1 - k) + x[i] * k; }
      for (const v of x) top = Math.max(top, Math.abs(v));
      for (let i = 0; i < x.length; i++) x[i] /= top;
      return (noises[kind] = buf);
    }
    const slide = (param, v, t, d, k = 1) => {
      const [a, b] = Array.isArray(v) ? v : [v, v];
      param.setValueAtTime(a * k, t);
      if (b !== a) param.exponentialRampToValueAtTime(b * k, t + d);
    };
    function filtered(p, t, d) {
      const type = p.bp ? 'bandpass' : p.lp ? 'lowpass' : p.hp ? 'highpass' : null;
      if (!type) return null;
      const f = ac.createBiquadFilter();
      f.type = type; f.Q.value = p.q || 0.7; slide(f.frequency, p.bp || p.lp || p.hp, t, d);
      return f;
    }
    function osc(wave, t, end) {
      const o = ac.createOscillator();
      if (wave === 'pulse') {
        if (!pulse) { const n = 24, re = new Float32Array(n), im = new Float32Array(n); for (let k = 1; k < n; k++) im[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * 0.25); pulse = ac.createPeriodicWave(re, im); }
        o.setPeriodicWave(pulse);
      } else o.type = wave;
      o.start(t); o.stop(end);
      return o;
    }
    /** One note on an instrument. */
    function note(out, t, n, len, name, v, off = 0) {
      const I = SC.instruments[name], f = hz(n), end = t + Math.max(len, I.a + I.d * (I.s ? 0 : 1)) + I.r + 0.02, g = ac.createGain();
      const top = v * I.v, held = Math.max(t + I.a + 0.001, t + len);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(top, t + I.a);
      if (I.s) { g.gain.setTargetAtTime(top * I.s, t + I.a, I.d / 3); g.gain.setTargetAtTime(0.0001, held, I.r / 3); } else g.gain.exponentialRampToValueAtTime(0.0001, t + I.a + I.d);
      let into = g;
      if (I.lp) { into = ac.createBiquadFilter(); into.type = 'lowpass'; into.frequency.value = I.lp; into.connect(g); }
      for (const [mul, share] of I.parts || [[1, 1]]) {
        const o = osc(I.wave || 'sine', t, end);
        o.frequency.value = f * mul; o.detune.value = off;
        if (I.vib && len > 0.3) { const l = osc('sine', t + 0.2, end), lg = ac.createGain(); l.frequency.value = I.vib; lg.gain.value = f * 0.006; l.connect(lg); lg.connect(o.frequency); }
        if (share === 1) o.connect(into); else { const pg = ac.createGain(); pg.gain.value = share; o.connect(pg); pg.connect(into); }
      }
      g.connect(out);
    }
    /** A list of parts from the score, started together. */
    function parts(out, t0, list, v = 1, pitch = 1, pan = 0) {
      let to = out;
      if (pan && ac.createStereoPanner) { to = ac.createStereoPanner(); to.pan.value = pan; to.connect(out); }
      for (const p of list) {
        const t = t0 + (p.t || 0);
        if (p.i) { note(to, t, midi(p.f), p.d, p.i, p.v * v, p.off); continue; }
        const g = ac.createGain(), a = p.a || 0.003, end = t + a + p.d;
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(p.v * v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, end);
        let src;
        if (p.n) { src = ac.createBufferSource(); src.buffer = noise(p.n); src.loop = true; src.start(t, Math.random() * 3); src.stop(end + 0.02); } else { src = osc(p.w, t, end + 0.02); slide(src.frequency, p.f, t, p.d, pitch); }
        const f = filtered(p, t, p.d);
        if (f) { src.connect(f); f.connect(g); } else src.connect(g);
        g.connect(to);
      }
    }
    /** A tune that schedules itself: call tick(until) with a time a little ahead. It starts `from` so many steps in. */
    function tune(out, id, t0, band, from = 0) {
      const T = compile(id, band), first = T.ev.findIndex((e) => e.at >= from);
      let i = first < 0 ? T.ev.length : first, start = t0 - from / T.speed;
      return { at: (t) => Math.max(0, (t - t0) * T.speed + from) % T.loop, tick(until) {
        for (;;) {
          if (i >= T.ev.length) { i = 0; start += T.loop / T.speed; }
          const e = T.ev[i], t = start + e.at / T.speed;
          if (t > until) return;
          if (t >= ac.currentTime - 0.05) { if (e.drum) parts(out, t, KIT[e.drum], T.level * e.v); else note(out, t, e.n, (e.len / T.speed) * 0.92, e.with, e.v * T.level); }
          i += 1;
        }
      } };
    }
    /** A background: steady noise, and small sounds dropped in at random. */
    function place(out, id, ask, t0) {
      const layers = (SC.places[id] || SC.weather[id]).filter((l) => !l.when || l.when(ask)), stops = [], drops = [];
      for (const l of layers) {
        if (l.fx) { const gap = () => l.every[0] + Math.random() * (l.every[1] - l.every[0]); drops.push({ l, gap, next: t0 + gap() * (l.every[0] === l.every[1] ? 1 : Math.random()) }); continue; }
        const s = ac.createBufferSource(), g = ac.createGain(), lfo = osc('sine', t0, t0 + 36000), depth = ac.createGain();
        s.buffer = noise(l.n); s.loop = true; s.start(t0, Math.random() * 3);
        g.gain.value = l.v; lfo.frequency.value = l.sway[0]; depth.gain.value = l.v * l.sway[1] * 0.5;
        lfo.connect(depth); depth.connect(g.gain);
        const f = filtered(l, t0, 1); s.connect(f); f.connect(g); g.connect(out);
        stops.push(s, lfo);
      }
      return {
        tick(until) {
          for (const x of drops) while (x.next <= until) {
            if (x.next >= ac.currentTime - 0.05) parts(out, Math.max(x.next, ac.currentTime), SC.fx[x.l.fx], x.l.v, 0.94 + Math.random() * 0.12, x.l.every[0] === x.l.every[1] ? 0 : Math.random() * 1.4 - 0.7);
            x.next += Math.max(0.05, x.gap());
          }
        },
        stop(t) { for (const s of stops) s.stop(t); },
      };
    }
    return { note, parts, tune, place, noise };
  }

  // ------------------------------------------------------------- the desk
  const KEY = 'qt-board-sound-v1', MAX = 5;
  const set = { music: 3, places: 3, voice: 3, fx: 4, mute: false };
  try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); for (const k of Object.keys(set)) if (typeof s[k] === typeof set[k]) set[k] = s[k]; } catch (e) { /* no storage */ }
  const LOUD = { music: 0.42, places: 0.6, voice: 0.5, fx: 0.75 };
  const gainOf = (bus) => LOUD[bus] * (set[bus] / MAX) ** 1.5 * 1.6;
  let ac = null, rg = null, master = null, bus = null, want = {}, tune = null, back = null, sky = null, falling = null, talking = null;

  function wake() {
    if (set.mute || document.hidden) return;
    try {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        ac.onstatechange = () => told();
        rg = rig(ac);
        master = ac.createDynamicsCompressor(); master.threshold.value = -10; master.ratio.value = 6; master.connect(ac.destination);
        bus = {};
        for (const k of Object.keys(LOUD)) { bus[k] = ac.createGain(); bus[k].gain.value = gainOf(k); bus[k].connect(master); }
        setInterval(() => { if (ac.state === 'running') tick(); }, 90);
      }
      if (ac.state !== 'running') { const p = ac.resume(); if (p && p.catch) p.catch(() => {}); }
      settle();
    } catch (e) { ac = null; }
  }
  const tick = () => { const until = ac.currentTime + 0.3; if (tune) tune.p.tick(until); if (back) back.p.tick(until); if (sky) sky.p.tick(until); };
  function swap(old, busName, fade, make) {
    const t = ac.currentTime;
    if (old) {
      old.g.gain.cancelScheduledValues(t); old.g.gain.setValueAtTime(old.g.gain.value, t); old.g.gain.linearRampToValueAtTime(0, t + fade);
      if (old.p.stop) old.p.stop(t + fade + 0.1);
      setTimeout(() => old.g.disconnect(), (fade + 0.6) * 1000);
    }
    if (!make) return null;
    const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + fade); g.connect(bus[busName]);
    return { g, p: make(g, t + 0.08) };
  }
  // Where each tune had got to when it last stopped, so that it can go on from there after a fight, or a look in a shop.
  const left = {}, GONE = 600; // seconds, after which it starts again from the top
  /** How far into a tune to start: where it is now if only the band has changed, or else the top of the phrase it stopped in. */
  function pickUp(id) {
    const now = ac.currentTime, T = SC.tunes[id], was = left[id];
    if (tune && tune.id === id) return tune.p.at(now + 0.08);
    if (T.top || !was || now - was.t > GONE || was.at >= compile(id, '').steps) return 0;
    const phrase = T.per * 4;
    return Math.floor(was.at / phrase) * phrase;
  }
  /** Bring what is playing into line with what was last asked for. */
  function settle() {
    if (!ac || ac.state === 'closed') return;
    if ((tune && tune.id) !== want.music || (tune && tune.band !== want.band)) {
      const from = want.music ? pickUp(want.music) : 0;
      if (tune) left[tune.id] = { at: tune.p.at(ac.currentTime), t: ac.currentTime };
      tune = swap(tune, 'music', want.music && SC.tunes[want.music].sudden ? 0.12 : 0.9, want.music && ((g, t) => rg.tune(g, want.music, t, want.band, from)));
      if (tune) Object.assign(tune, { id: want.music, band: want.band });
    }
    if ((back && back.key) !== want.key) { back = swap(back, 'places', 0.9, want.place && ((g, t) => rg.place(g, want.place, want.ask, t))); if (back) back.key = want.key; }
    const kind = falling && falling.kind;
    if ((sky && sky.id) !== kind) {
      let hard = null;
      sky = swap(sky, 'places', 2, kind && ((g, t) => { hard = ac.createGain(); hard.gain.value = falling.amount; hard.connect(g); return rg.place(hard, kind, {}, t); }));
      if (sky) Object.assign(sky, { id: kind, hard, amount: falling.amount });
    } else if (sky && Math.abs(sky.amount - falling.amount) > 0.02) { sky.amount = falling.amount; sky.hard.gain.setTargetAtTime(sky.amount, ac.currentTime, 0.8); }
  }
  const live = () => ac && ac.state === 'running' && !set.mute;
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(set)); } catch (e) { /* no storage */ } };

  // The browser holds the sound until the first press, so the press that starts it may well be on the switch itself.
  // `before` is whether there was sound when the press began: only then does the switch turn it off.
  let before = null, told = () => {};
  for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, () => { before = { on: !!live(), at: performance.now() }; if (!ac || ac.state !== 'running') wake(); }, true);
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) { if (talking) talking.stop(); talking = null; ac.suspend(); } else wake(); });

  return {
    MAX, levels: () => ({ ...set }), playing: () => ({ on: !!live(), music: tune && tune.id, step: tune && ac ? tune.p.at(ac.currentTime) : 0, place: back && back.key, weather: sky && sky.id }),
    /** Say where we are. The tune and the background follow, and only change if they need to. */
    scene(music, place, where) {
      if (place && !SC.places[place]) place = null; // a missing background is quiet; tools/check-sound.mjs is what complains
      const ask = { ...where, wet: !!falling && falling.kind !== 'wind' };
      const heard = place ? SC.places[place].map((l) => (!l.when || l.when(ask) ? 1 : 0)).join('') : '';
      want = { music: music || null, band: joined(music, ask), place: place || null, ask, key: place ? place + heard : null };
      if (ac && !set.mute) settle();
    },
    /** What is coming down, `{ kind, amount }`, or null. Call it before scene(), which acts on it. */
    weather(w) { falling = w && SC.weather[w.kind] && w.amount > 0 ? { kind: w.kind, amount: Math.min(1, w.amount) } : null; },
    fx(name, v = 1, pitch = 1) { if (live() && SC.fx[name]) rg.parts(bus.fx, ac.currentTime + 0.005, SC.fx[name], v, pitch); },
    /** A footstep. With `echo`, a number of seconds, it comes back, twice, from further off each time. */
    foot(ground, echo) {
      if (!live()) return;
      const step2 = SC.fx[SC.ground[ground] || 'step-soft'], v = 0.55 + Math.random() * 0.2, k = 0.92 + Math.random() * 0.16;
      rg.parts(bus.fx, ac.currentTime, step2, v, k);
      if (echo) for (const [n, q] of [[1, 0.3], [2.1, 0.12]]) rg.parts(bus.fx, ac.currentTime + echo * n, step2, v * q, k * 0.9, n > 2 ? 0.5 : -0.4);
    },
    /** Somebody talking. `who` comes from QT_VOICE.who, and `opts` has the `room` there is for it, in seconds, and their `mood`. Gives back the plan, with how many seconds until it is heard as `lag`, or null if there is nothing to hear. */
    speak(text, who, opts) {
      this.hush();
      if (!live() || !set.voice) return null;
      const V = window.QT_VOICE; P = V.plan(text, who, opts); talking = V.play(ac, bus.voice, rg.noise, ac.currentTime + 0.02, P);
      return { ...P, lag: 0.02 + Math.min(0.4, ac.outputLatency || ac.baseLatency || 0) }; // wireless headphones can be a good deal late
    },
    hush() { if (talking) talking.stop(); talking = null; },
    level(k, n) { set[k] = Math.max(0, Math.min(MAX, n)); store(); if (bus) bus[k].gain.setTargetAtTime(gainOf(k), ac.currentTime, 0.03); },
    mute(on) { set.mute = on; store(); if (on) { if (ac) ac.suspend(); } else wake(); told(); },
    /** The switch. */
    toggle() { const on = before && performance.now() - before.at < 5000 ? before.on : !!live(); before = null; this.mute(on); },
    /** Start now, where the browser allows it before a press. Most do not. */
    wake,
    /** Call this when the sound starts or stops. */
    watch(fn) { told = fn; },
    // for tools/check-sound.mjs and for listening from the console
    rig, compile, laid, joined, midi, chord,
  };
})();
