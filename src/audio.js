/* CakeAudio — เพลงพื้นหลัง (ซีเควนเซอร์สังเคราะห์ 8 บิตนุ่มๆ) + เสียงเอฟเฟกต์ทั้งหมด ไม่ใช้ไฟล์เสียง */
(function (root) {
  'use strict';
  var CA = {}, ctx = null, master = null, musicBus = null, sfxBus = null, noiseBuf = null;
  var S = { music: true, muted: false, cur: null, tracks: [], timer: 0, vM: 1, vm: 1, vs: 1 };
  try { if (localStorage.getItem('cp_music') === '0') S.music = false; if (localStorage.getItem('cp_mute') === '1') S.muted = true; ['M', 'm', 's'].forEach(function (k) { var v = parseFloat(localStorage.getItem('cp_v' + k)); if (v >= 0 && v <= 1) S['v' + k] = v; }); } catch (e) {}

  /* ---------- พื้นฐาน ---------- */
  function mk(c) {
    var m = c.createGain(), comp = c.createDynamicsCompressor(), mb = c.createGain(), sb = c.createGain();
    comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
    mb.connect(m); sb.connect(m); m.connect(comp); comp.connect(c.destination);
    return { master: m, music: mb, sfx: sb };
  }
  function ensure() {
    if (ctx) return ctx;
    try {
      ctx = new (root.AudioContext || root.webkitAudioContext)();
      var n = mk(ctx); master = n.master; musicBus = n.music; sfxBus = n.sfx; applyVol();
    } catch (e) { ctx = null; }
    return ctx;
  }
  function applyVol() {
    if (!ctx) return; var t = ctx.currentTime;
    master.gain.setTargetAtTime(S.muted ? 0 : 0.9 * S.vM, t, 0.03);
    musicBus.gain.setTargetAtTime(S.music ? 0.5 * S.vm : 0, t, 0.08);
    sfxBus.gain.setTargetAtTime(0.9 * S.vs, t, 0.03);
  }
  function getNoise(c) {
    if (noiseBuf && noiseBuf.sampleRate === c.sampleRate) return noiseBuf;
    var n = c.sampleRate, b = c.createBuffer(1, n, c.sampleRate), a = b.getChannelData(0), s = 12345;
    for (var i = 0; i < n; i++) { s = (s * 1664525 + 1013904223) >>> 0; a[i] = s / 2147483648 - 1; }
    return (noiseBuf = b);
  }
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  // เสียงโน้ต: osc -> envelope -> (lowpass) -> bus
  function tone(c, bus, t, f, d, v, type, o) {
    o = o || {};
    var os = c.createOscillator(), g = c.createGain(), att = o.att || 0.005, rel = o.rel || Math.min(0.12, d * 0.6), out = g;
    os.type = type || 'square'; os.frequency.setValueAtTime(f, t);
    if (o.f2) os.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t + d);
    if (o.det) os.detune.value = o.det;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + att);
    g.gain.setValueAtTime(v, Math.max(t + att, t + d - rel)); g.gain.exponentialRampToValueAtTime(0.0001, t + d + rel * 0.5 + 0.01);
    os.connect(g);
    if (o.lp) { var lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.lp; g.connect(lp); out = lp; }
    out.connect(bus); os.start(t); os.stop(t + d + rel + 0.05);
  }
  // เสียงก้องโบสถ์: คอนโวลเวอร์ + IR สร้างจากนอยส์ที่ค่อยๆ จางและมืดลง (แคชต่อ bus)
  function getRev(c, bus) {
    if (bus._rev && bus._rev.c === c) return bus._rev.send;
    var len = Math.floor(c.sampleRate * 3.6), ib = c.createBuffer(2, len, c.sampleRate), s = 777;
    for (var ch = 0; ch < 2; ch++) { var a = ib.getChannelData(ch), lp = 0; for (var k = 0; k < len; k++) { s = (s * 1664525 + 1013904223) >>> 0; var x = s / 2147483648 - 1, tt = k / len, a1 = 0.12 + 0.55 * (1 - tt); lp += (x - lp) * a1; a[k] = lp * Math.pow(1 - tt, 2.4) * (k < 900 ? k / 900 : 1); } }
    var cv = c.createConvolver(), send = c.createGain(), wet = c.createGain(); cv.buffer = ib; wet.gain.value = 0.9; send.connect(cv); cv.connect(wet); wet.connect(bus);
    bus._rev = { c: c, send: send }; return send;
  }
  // เสียงคอรัส "อา/อู": ซอว์ 3 ตัวดีจูน + สามเหลี่ยม -> ฟอร์มันต์ + ลมหายใจ + วิบราโตที่ค่อยๆ เข้า -> ก้องโบสถ์
  var FORM = { a: [[800, 1], [1150, 0.5], [2900, 0.12]], o: [[350, 1], [640, 0.45], [2600, 0.08]], e: [[450, 1], [1900, 0.4], [2700, 0.1]] };
  function choirNote(c, bus, t, f, d, v, vw) {
    var g = c.createGain(), att = Math.min(0.28, d * 0.5), rel = 0.4, m = c.createGain(), lfo = c.createOscillator(), lg = c.createGain(), sm = c.createBiquadFilter(), rv = getRev(c, bus);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.setValueAtTime(v, Math.max(t + att, t + d - rel * 0.4)); g.gain.exponentialRampToValueAtTime(0.0001, t + d + rel);
    lfo.frequency.value = 4.6 + Math.random() * 1.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.006, t + att + 0.25); lfo.connect(lg);
    sm.type = 'lowpass'; sm.frequency.value = 3600; m.connect(sm);
    [-14, -5, 6, 15].forEach(function (dt, i) { var o = c.createOscillator(); o.type = i === 3 ? 'triangle' : 'sawtooth'; o.frequency.setValueAtTime(f * (i === 3 ? 2 : 1), t); o.detune.value = dt + (Math.random() - 0.5) * 8; lg.connect(o.frequency); var og = c.createGain(); og.gain.value = i === 3 ? 0.35 : 1; o.connect(og); og.connect(m); o.start(t); o.stop(t + d + rel + 0.05); });
    (FORM[vw] || FORM.a).forEach(function (fm) { var bp = c.createBiquadFilter(), fg = c.createGain(); bp.type = 'bandpass'; bp.frequency.value = fm[0]; bp.Q.value = 4; fg.gain.value = fm[1]; sm.connect(bp); bp.connect(fg); fg.connect(g); });
    // ลมหายใจ
    var ns = c.createBufferSource(), nb = c.createBiquadFilter(), ng = c.createGain(); ns.buffer = getNoise(c); ns.loop = true; nb.type = 'bandpass'; nb.frequency.value = (FORM[vw] || FORM.a)[1][0]; nb.Q.value = 1.2; ng.gain.value = 0.06; ns.connect(nb); nb.connect(ng); ng.connect(g); ns.start(t, Math.random() * 0.5); ns.stop(t + d + rel + 0.05);
    lfo.start(t); lfo.stop(t + d + rel + 0.05); g.connect(bus); var sg = c.createGain(); sg.gain.value = 0.9; g.connect(sg); sg.connect(rv);
  }
  function noise(c, bus, t, d, v, type, f, q, f2) {
    var s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = getNoise(c); s.loop = true; fl.type = type || 'highpass'; fl.frequency.setValueAtTime(f || 4000, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + d); fl.Q.value = q || 0.7;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(fl); fl.connect(g); g.connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.02);
  }
  var DR = {
    k: function (c, b, t, v) { tone(c, b, t, 150, 0.16, v, 'sine', { f2: 42, att: 0.002, rel: 0.05 }); noise(c, b, t, 0.02, v * 0.2, 'lowpass', 900); },
    s: function (c, b, t, v) { noise(c, b, t, 0.14, v * 0.7, 'bandpass', 1900, 0.9); tone(c, b, t, 200, 0.09, v * 0.5, 'triangle', { f2: 130, att: 0.002, rel: 0.03 }); },
    h: function (c, b, t, v) { noise(c, b, t, 0.04, v * 0.4, 'highpass', 7000); },
    j: function (c, b, t, v) { [2637, 3322, 4186, 5274, 6645, 7902].forEach(function (f, i) { tone(c, b, t + i * 0.004, f * (1 + (i % 2) * 0.004), 0.16, v * 0.16, 'triangle', { att: 0.001, rel: 0.12 }); }); noise(c, b, t, 0.1, v * 0.35, 'highpass', 6500); },
    o: function (c, b, t, v) { noise(c, b, t, 0.2, v * 0.35, 'highpass', 6500); },
    c: function (c, b, t, v) { noise(c, b, t, 0.05, v * 0.5, 'bandpass', 1300, 1.2); noise(c, b, t + 0.012, 0.06, v * 0.5, 'bandpass', 1300, 1.2); noise(c, b, t + 0.026, 0.12, v * 0.55, 'bandpass', 1300, 1.2); },
    t: function (c, b, t, v) { tone(c, b, t, 880, 0.05, v * 0.5, 'sine', { att: 0.001 }); }
  };

  /* ---------- ซีเควนเซอร์เพลง ---------- */
  var SCALES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], mixo: [0, 2, 4, 5, 7, 9, 10] };
  function semi(sc, i) { var n = sc.length, o = Math.floor(i / n), r = ((i % n) + n) % n; return o * 12 + sc[r]; }
  function P(s) { return s.split(/\s+/).filter(function (x) { return x.length; }); }

  var TRACKS = {
    // เมนู/ล็อบบี้: ชิวๆ
    // ธีมคริสต์มาส (เพลงหลักหน้าเมนู): ระฆังใส กระดิ่งเลื่อนหิมะ จังหวะโยกเบาๆ
    xmas: {
      // คริสต์มาสสไตล์ประสานเสียงโบสถ์: คอรัสอา/อู + ระฆัง + กระดิ่งเลื่อนหิมะเบาๆ (ไม่มีเนื้อร้อง)
      file: 'audio/xmas.mp3', fvol: 0.9,
      bpm: 108, key: 52, sc: 'minor', swing: 0.1, vol: 1,
      chords: [0, 6, 0, 3, 5, 6, 3, 6],
      mel: ['4 . 4 . 7 . 4 . 2 . 4 . 0 . . .', '6 . 6 . 8 . 6 . 4 . 3 . 1 . . .', '4 . 4 . 7 . 9 . 7 . 4 . 2 . . .', '3 . 5 . 7 . 5 . 3 . 2 . 3 . . .', '5 . 7 . 9 . 7 . 5 . 4 . 2 . . .', '6 . 8 . 10 . 8 . 6 . 3 . 6 . . .', '7 . 5 . 3 . 5 . 7 . 5 . 3 . . .', '8 . 6 . 4 . 3 . 1 . 3 . 4 . . .'],
      lead: { type: 'sine', vol: 0.15, gate: 0.5, pluck: 1, bell: 1 }, bass: { style: 'half', type: 'sine', vol: 0.2 }, pad: { style: 'none', type: 'sine', vol: 0 },
      choir: { vol: 0.07, hold: 8 },
      dr: { k: '', s: '', h: '', j: 'x...x...x...x...', v: 0.4 }
    },
    menu: {
      bpm: 84, key: 60, sc: 'major', swing: 0.14, vol: 1,
      chords: [0, 5, 3, 4, 0, 2, 3, 4],
      mel: ['4 _ 2 4 7 _ 4 .', '9 _ 7 5 7 _ . .', '5 _ 7 9 7 _ 5 .', '8 _ 6 4 6 _ . .', '7 _ 4 7 9 _ 7 .', '6 _ 4 2 4 _ 6 .', '5 7 9 _ 7 5 3 .', '4 _ 6 _ 8 _ . .'],
      lead: { type: 'triangle', vol: 0.15, gate: 0.85, lp: 2200 }, bass: { style: 'half', type: 'sine', vol: 0.2 }, pad: { style: 'pad', type: 'sine', vol: 0.06 },
      dr: { k: 'x.......x.x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', v: 0.5 }
    },
    // บอร์ดเกม: เด้งๆ สบายๆ
    board: {
      file: 'audio/board.mp3', fvol: 0.7,
      bpm: 112, key: 62, sc: 'major', swing: 0.1, vol: 1,
      chords: [0, 3, 4, 0, 0, 5, 3, 4],
      mel: ['4 4 7 . 9 7 4 .', '5 5 9 . 7 5 3 .', '6 6 8 . 6 4 . .', '7 . 4 . 0 2 4 .', '4 4 7 . 9 7 4 .', '9 . 7 . 5 . 7 9', '10 9 7 . 5 7 9 .', '8 . 6 . 4 6 8 .'],
      lead: { type: 'square', vol: 0.085, gate: 0.55, lp: 3200 }, bass: { style: 'off8', type: 'triangle', vol: 0.26 }, pad: { style: 'stab', type: 'triangle', vol: 0.07 },
      dr: { k: 'x...x...x...x...', s: '....x.......x...', h: '..x...x...x...x.', v: 0.55 }
    },
    // มินิเกมแนวไล่/หลบ/ปะทะ: เร็ว ตึงเครียด
    chase: {
      file: 'audio/mg_chase.mp3', fvol: 0.8,
      bpm: 152, key: 57, sc: 'minor', swing: 0, vol: 1,
      chords: [0, 5, 2, 6, 0, 5, 6, 6],
      mel: ['7 7 . 4 7 7 . 4 7 . 9 . 7 . 4 .', '9 9 . 7 9 9 . 7 9 . 11 . 9 . 7 .', '6 6 . 4 6 6 . 4 6 . 8 . 6 . 4 .', '8 8 . 6 8 8 . 6 10 . 8 . 6 . 8 .', '7 7 . 4 7 7 . 4 7 . 9 . 7 . 4 .', '9 9 . 7 9 9 . 7 9 . 11 . 9 . 7 .', '10 . 8 . 6 . 8 . 10 . 11 . 13 . 11 10', '8 . 6 . 4 . 6 . 8 . . . 8 . 10 .'],
      lead: { type: 'square', vol: 0.08, gate: 0.5, lp: 2800 }, bass: { style: 'pulse16', type: 'sawtooth', vol: 0.15, lp: 700 }, pad: { style: 'arp', type: 'triangle', vol: 0.04 },
      dr: { k: 'x...x...x..xx...', s: '....x.......x..x', h: 'xxxxxxxxxxxxxxxx', v: 0.6, fill: 1 }
    },
    // มินิเกมแนวคิด/จำ/คำนวณ: ขี้เล่น เบาๆ
    puzzle: {
      file: 'audio/mg_puzzle.mp3', fvol: 0.8,
      bpm: 104, key: 65, sc: 'major', swing: 0.1, vol: 1,
      chords: [0, 4, 5, 3, 0, 4, 3, 4],
      mel: ['0 2 4 . 2 4 7 .', '8 6 4 . 6 4 2 .', '9 7 5 . 7 9 11 .', '10 9 7 . 5 . 3 .', '0 2 4 . 7 4 2 .', '8 6 4 6 8 . 6 .', '5 7 9 . 7 5 3 .', '4 6 8 . 6 . 4 .'],
      lead: { type: 'sine', vol: 0.2, gate: 0.4, pluck: 1 }, bass: { style: 'walk', type: 'triangle', vol: 0.2 }, pad: { style: 'pluck', type: 'triangle', vol: 0.06 },
      dr: { k: 'x.......x.......', s: '....t.......t...', h: '..x...x...x...x.', v: 0.38 }
    },
    // มินิเกมแนวเก็บ/ตี/ยิง: สดใส ฮึกเหิม
    arcade: {
      file: 'audio/mg_arcade.mp3', fvol: 0.8,
      bpm: 134, key: 64, sc: 'major', swing: 0, vol: 1,
      chords: [0, 4, 5, 3, 0, 4, 3, 0],
      mel: ['7 . 4 7 9 . 7 . 4 . 7 . 9 . 11 .', '8 . 6 8 11 . 8 . 6 . 8 . 11 . 13 .', '9 . 7 9 12 . 9 . 7 . 9 . 12 . 14 .', '10 . 7 10 9 . 7 . 5 . 7 . 9 . 10 .', '7 . 4 7 9 . 7 . 11 . 9 . 7 . 4 .', '8 . 6 8 11 . 8 . 13 . 11 . 8 . 6 .', '10 . 9 . 7 . 5 . 7 . 9 . 10 . 12 .', '11 . 9 . 7 . 4 . 7 . . . 7 . . .'],
      lead: { type: 'square', vol: 0.08, gate: 0.6, lp: 3500 }, bass: { style: 'root8', type: 'triangle', vol: 0.26 }, pad: { style: 'arp', type: 'square', vol: 0.025, lp: 2200 },
      dr: { k: 'x...x...x...x...', s: '....c.......c...', h: '..x...x...x...x.', v: 0.6, fill: 1 }
    },
    // มินิเกมแนวปาร์ตี้/วุ่นวาย: ฟังกี้ มีสวิง
    funk: {
      file: 'audio/mg_funk.mp3', fvol: 0.8,
      bpm: 118, key: 62, sc: 'mixo', swing: 0.2, vol: 1,
      chords: [0, 0, 6, 6, 3, 3, 0, 4],
      mel: ['4 . . 4 . 7 . 4 . . 2 . 4 . . .', '4 . 4 . 7 . . 9 . 7 . 4 . 2 . .', '8 . . 8 . 10 . 8 . . 6 . 8 . . .', '8 . 8 . 10 . . 11 . 10 . 8 . 6 . .', '5 . . 5 . 7 . 5 . . 3 . 5 . . .', '5 . 7 . 9 . . 7 . 5 . 3 . . 5 .', '4 . . 7 . 9 . 7 . . 4 . 2 . 0 .', '6 . 8 . 6 . 4 . 6 . 8 . 11 . . .'],
      lead: { type: 'square', vol: 0.08, gate: 0.4, lp: 1700 }, bass: { style: 'sync', type: 'triangle', vol: 0.27 }, pad: { style: 'stab', type: 'sawtooth', vol: 0.03, lp: 1400 },
      dr: { k: 'x..x..x...x.....', s: '....x.......x..x', h: 'x.xxx.xxx.xxx.xx', v: 0.55, fill: 1 }
    },
    // หายนะ: อุกกาบาต หนักหน่วง ตึงเครียด
    doom_meteor: {
      bpm: 128, key: 45, sc: 'minor', swing: 0, vol: 0.78,
      chords: [0, 0, 5, 6, 0, 0, 3, 4],
      mel: ['0 . 0 . 3 . 0 . 5 . 4 . 3 . 2 .', '0 . 0 . 3 . 5 . 7 . 6 . 5 . 3 .', '5 . 5 . 8 . 5 . 7 . 6 . 5 . 4 .', '6 . 6 . 9 . 6 . 8 . 7 . 6 . 4 .'],
      lead: { type: 'sawtooth', vol: 0.085, gate: 0.5, lp: 1900 }, bass: { style: 'pulse16', type: 'sawtooth', vol: 0.2, lp: 520 }, pad: { style: 'arp', type: 'sawtooth', vol: 0.028, lp: 1400 },
      dr: { k: 'x..xx..xx..xx.x.', s: '....x.......x...', h: 'x.x.x.x.x.x.x.xx', v: 0.72, fill: 1 }
    },
    // หายนะ: สลับตำแหน่งสุดวุ่น ตลกปนป่วน
    doom_shuffle: {
      bpm: 134, key: 52, sc: 'mixo', swing: 0.22, vol: 1,
      chords: [0, 6, 0, 6, 3, 4, 0, 6],
      mel: ['0 . 4 . 2 . 6 . 3 . 7 . 1 . 5 .', '4 . 0 . 6 . 2 . 7 . 3 . 8 . 4 .', '2 . 5 . 1 . 6 . 3 . 8 . 5 . 2 .', '7 . 3 . 6 . 2 . 5 . 1 . 4 . 0 .'],
      lead: { type: 'square', vol: 0.08, gate: 0.35, lp: 2400 }, bass: { style: 'sync', type: 'triangle', vol: 0.27 }, pad: { style: 'stab', type: 'sawtooth', vol: 0.03, lp: 1500 },
      dr: { k: 'x..x..x...x..x..', s: '....x.......x.x.', h: 'x.xxx.xxx.xxx.xx', v: 0.58, fill: 1 }
    },
    // หายนะ: ราคาพุ่ง ค่อยๆ ไต่ขึ้น
    doom_inflate: {
      bpm: 112, key: 50, sc: 'minor', swing: 0, vol: 1,
      chords: [0, 0, 5, 5, 6, 6, 4, 4],
      mel: ['0 . . . 2 . . . 4 . . . 7 . . .', '2 . . . 4 . . . 7 . . . 9 . . .', '4 . . . 7 . . . 9 . . . 11 . . .', '7 . 9 . 11 . 13 . 14 . 13 . 14 . 16 .'],
      lead: { type: 'square', vol: 0.075, gate: 0.6, lp: 2600 }, bass: { style: 'root8', type: 'triangle', vol: 0.24 }, pad: { style: 'pad', type: 'sawtooth', vol: 0.045, lp: 1200 },
      dr: { k: 'x...x...x...x...', s: '..x...x...x...xx', h: 'x.x.x.x.x.x.x.x.', v: 0.55, fill: 1, build: 1 }
    },
    // หายนะ: ทุกคนกลับจุดเริ่ม ช้าๆ ใจหาย
    doom_reset: {
      bpm: 78, key: 46, sc: 'minor', swing: 0, vol: 1,
      chords: [0, 5, 3, 4, 0, 5, 6, 6],
      mel: ['7 _ _ . 5 _ . .', '4 _ _ . 2 _ . .', '3 _ _ . 5 _ . .', '2 _ _ . 0 _ . .'],
      lead: { type: 'triangle', vol: 0.17, gate: 0.9, lp: 1800 }, bass: { style: 'half', type: 'sine', vol: 0.3 }, pad: { style: 'pad', type: 'sawtooth', vol: 0.05, lp: 800 },
      dr: { k: 'x.......x.......', s: '........x.......', h: '................', v: 0.6 }
    },
    // ประมูลเชอร์รี่: ลุ้นระทึก ติ๊กต๊อก
    auction: {
      file: 'audio/mg_auction.mp3', fvol: 0.8,
      bpm: 138, key: 55, sc: 'minor', swing: 0, vol: 1,
      chords: [0, 0, 5, 6, 0, 3, 4, 4],
      mel: ['7 . 7 . 7 . 4 . 7 . 7 . 9 . 7 .', '8 . 8 . 8 . 5 . 8 . 8 . 10 . 8 .', '9 . 9 . 9 . 6 . 9 . 9 . 11 . 9 .', '10 . 9 . 8 . 7 . 6 . 5 . 4 . 3 .'],
      lead: { type: 'square', vol: 0.075, gate: 0.32, lp: 3000 }, bass: { style: 'pulse16', type: 'triangle', vol: 0.17, lp: 800 }, pad: { style: 'arp', type: 'square', vol: 0.028, lp: 2200 },
      dr: { k: 'x...x...x...x...', s: '....x.......x.xx', h: 'x.x.x.x.x.x.x.xx', v: 0.55, fill: 1 }
    },
    // ดวลเป่ายิงฉุบ: ตึงๆ แบบดวลปืน
    duel: {
      file: 'audio/mg_duel.mp3', fvol: 0.8,
      bpm: 104, key: 52, sc: 'minor', swing: 0.05, vol: 1,
      chords: [0, 0, 5, 5, 3, 3, 4, 0],
      mel: ['0 . . . 4 . . . 7 . . 4 . . . .', '5 . . . 8 . . . 7 . . 5 . . . .', '3 . . . 7 . . . 6 . . 4 . . . .', '4 . 5 . 6 . 7 . 4 . . . 0 . . .'],
      lead: { type: 'triangle', vol: 0.15, gate: 0.8, lp: 2000 }, bass: { style: 'half', type: 'triangle', vol: 0.22 }, pad: { style: 'stab', type: 'square', vol: 0.035, lp: 1500 },
      dr: { k: 'x.......x.......', s: '..x...x...x...xx', h: '................', v: 0.5, fill: 1 }
    },
    // แม่มดขนม: ลึกลับ น่าขนลุกนิดๆ
    witch: {
      file: 'audio/mg_witch.mp3', fvol: 0.8,
      bpm: 94, key: 53, sc: 'minor', swing: 0.16, vol: 1,
      chords: [0, 0, 3, 3, 5, 5, 4, 0],
      mel: ['4 . . 6 . . 8 . . 6 . . 4 . . .', '5 . . 7 . . 9 . . 7 . . 5 . . .', '3 . . 5 . . 7 . . 5 . . 3 . . .', '4 . . 3 . . 2 . . 1 . . 0 . . .'],
      lead: { type: 'sine', vol: 0.22, gate: 0.5, pluck: 1 }, bass: { style: 'walk', type: 'triangle', vol: 0.2 }, pad: { style: 'pluck', type: 'triangle', vol: 0.055 },
      dr: { k: 'x...............', s: '........x.......', h: '..x...x...x...x.', v: 0.3 }
    },
    // ยอดเค้ก: สง่า ระยิบระยับ
    summit: {
      file: 'audio/mg_summit.mp3', fvol: 0.8,
      bpm: 100, key: 67, sc: 'major', swing: 0, vol: 0.95,
      chords: [0, 3, 4, 0, 0, 5, 4, 0],
      mel: ['4 . 7 . 9 . 11 . 9 . 7 . 4 . . .', '5 . 8 . 10 . 12 . 10 . 8 . 5 . . .', '6 . 9 . 11 . 13 . 11 . 9 . 6 . . .', '7 . 9 . 11 . 14 . 11 . 9 . 7 . . .'],
      lead: { type: 'sine', vol: 0.2, gate: 0.5, pluck: 1 }, bass: { style: 'off8', type: 'triangle', vol: 0.2 }, pad: { style: 'pad', type: 'sine', vol: 0.07 },
      dr: { k: 'x.......x.......', s: '........x.......', h: 'x.x.x.x.x.x.x.x.', v: 0.3 }
    },
    // หน้านับคะแนน: ลุ้นๆ เดินแถว
    score: {
      bpm: 100, key: 57, sc: 'minor', swing: 0, vol: 0.85,
      chords: [0, 0, 5, 6, 0, 0, 3, 4],
      mel: ['0 . 2 . 4 . 2 .', '0 . 2 . 4 . 7 .', '9 . 7 . 5 . 7 .', '8 . 6 . 8 . 10 .', '7 . 4 . 2 . 4 .', '7 . 9 . 11 . 9 .', '10 . 9 . 7 . 5 .', '6 . 8 . 11 . 13 .'],
      lead: { type: 'triangle', vol: 0.17, gate: 0.7, lp: 2600 }, bass: { style: 'root8', type: 'triangle', vol: 0.24 }, pad: { style: 'pad', type: 'sawtooth', vol: 0.03, lp: 900 },
      dr: { k: 'x...x...x...x...', s: '..x...x...x...xx', h: 'x.x.x.x.x.x.x.x.', v: 0.5, fill: 1, build: 1 }
    }
  };
  // เกมไหนใช้เพลงอะไร
  var MG_TRACK = {
    tag: 'chase', dodge: 'chase', bomb: 'chase', hill: 'chase', floor: 'chase', wall: 'chase', sumo: 'chase', maze: 'chase', runner: 'chase',
    memory: 'puzzle', simon: 'puzzle', numbers: 'puzzle', order: 'puzzle', shadow: 'puzzle', count: 'puzzle', addmath: 'puzzle', sweetveg: 'puzzle', color: 'puzzle', balance: 'puzzle',
    catcher: 'arcade', coinrush: 'arcade', mole: 'arcade', shoot: 'arcade', mash: 'arcade', stack: 'arcade', reaction: 'arcade', holdbar: 'arcade',
    cream: 'funk', slice: 'funk', chairs: 'funk'
  };
  CA.trackFor = function (id) { return MG_TRACK[id] || 'arcade'; };
  TRACKS.doom_rotate = TRACKS.doom_shuffle;
  CA.TRACKS = TRACKS;

  function parseMel(tr) {
    if (tr._mel) return tr._mel;
    return (tr._mel = tr.mel.map(P));
  }
  // จัดโน้ต 1 ห้อง (4/4) ลงเวลา t0 ปลายทาง bus
  function schedBar(c, bus, tr, bar, t0) {
    var sc = SCALES[tr.sc], bpb = 60 / tr.bpm, sd = bpb / 4, key = tr.key, B = bar % tr.chords.length;
    var root = tr.chords[B], sw = tr.swing || 0, dr = tr.dr;
    function T(step) { return t0 + step * sd + ((step % 4 === 2) ? sw * sd * 2 : 0) + ((step % 2 === 1) ? sw * sd : 0); }
    // ทำนองหลัก
    var tk = parseMel(tr)[B % tr.mel.length], gs = 16 / tk.length, L = tr.lead, last = null, notes = [];
    for (var i = 0; i < tk.length; i++) {
      var tok = tk[i]; if (tok === '.') { last = null; continue; }
      if (tok === '_') { if (last) last.d += gs; continue; }
      last = { step: i * gs, d: gs, deg: parseInt(tok, 10) }; notes.push(last);
    }
    var bellBus = bus; if (tr.choir) { bellBus = c.createGain(); bellBus.gain.value = 1; bellBus.connect(bus); var rvb = c.createGain(); rvb.gain.value = 0.8; bellBus.connect(rvb); rvb.connect(getRev(c, bus)); }
    notes.forEach(function (n) { var m = key + 12 + semi(sc, n.deg), t = T(n.step), d = n.d * sd * (L.gate || 0.6);
      if (L.bell) { var bf = hz(m); [[1, 1], [2, 0.55], [3, 0.3], [4.2, 0.2], [5.4, 0.1]].forEach(function (pr) { tone(c, bellBus, t, bf * pr[0], 0.55 + d, L.vol * pr[1], 'sine', { att: 0.002, rel: 0.5 }); }); }
      else if (L.pluck) tone(c, bus, t, hz(m), d + 0.12, L.vol, 'sine', { att: 0.003, rel: d * 0.9 }), tone(c, bus, t, hz(m + 12), 0.08, L.vol * 0.35, 'triangle', { att: 0.002, rel: 0.05 });
      else tone(c, bus, t, hz(m), d, L.vol, L.type, { lp: L.lp, att: 0.008 }); });
    // คอรัส: คอร์ดค้าง (อู) + ร้องตามทำนอง (อา)
    if (tr.choir) {
      var CH = tr.choir, hd = CH.hold || 8;
      for (var h = 0; h < 16; h += hd) { var ct = T(h), cd = sd * hd * 0.98;
        [0, 2, 4].forEach(function (o) { choirNote(c, bus, ct, hz(key + semi(sc, root + o)), cd, CH.vol, 'o'); });
        choirNote(c, bus, ct, hz(key + 12 + semi(sc, root)), cd, CH.vol * 0.7, 'o'); }
      notes.forEach(function (n) { choirNote(c, bus, T(n.step), hz(key + 12 + semi(sc, n.deg)), n.d * sd * 0.92 + 0.08, CH.vol * 1.1, 'a'); });
    }
    // ดัดเป็นคริสต์มาส: ระฆังซ้อนเสียงนำ (สูงกว่า 1 ออกเทฟ) + ระฆังคอร์ดต้นห้อง + กระดิ่งเลื่อนหิมะ (ผ่านเสียงก้องเล็กน้อย)
    if (tr.xm) {
      var XM = tr.xm, xb = c.createGain(), xr = c.createGain(); xb.gain.value = 1; xb.connect(bus); xr.gain.value = 0.55; xb.connect(xr); xr.connect(getRev(c, bus));
      notes.forEach(function (n) { var m2 = key + 24 + semi(sc, n.deg), t2 = T(n.step), bf2 = hz(m2); [[1, 1], [2, 0.35], [3, 0.15]].forEach(function (pr) { tone(c, xb, t2, bf2 * pr[0], 0.5, XM.bell * pr[1], 'sine', { att: 0.002, rel: 0.5, lp: 3600 }); }); });
      if (XM.chord) { [0, 2, 4].forEach(function (o) { tone(c, xb, t0, hz(key + 12 + semi(sc, root + o)), 1.4, XM.chord, 'sine', { att: 0.003, rel: 1.0, lp: 2800 }); }); }
      for (var jx = 0; jx < 16; jx += (XM.dense ? 2 : 4)) { var jt = T(jx + (XM.off || 0)); DR.j(c, xb, jt, XM.j * (jx % 4 === 0 ? 1.0 : 0.65)); }
    }
    // เบส
    var bs = tr.bass, r = key - 12 + semi(sc, root), rr = hz(r);
    function bn(step, mul, len) { tone(c, bus, T(step), rr * mul, sd * len, bs.vol, bs.type, { lp: bs.lp || 900, att: 0.006 }); }
    var st = bs.style, thirds = hz(key - 12 + semi(sc, root + 2)), fifth = hz(key - 12 + semi(sc, root + 4));
    if (st === 'half') { bn(0, 1, 7); bn(8, 1, 5); tone(c, bus, T(13), fifth, sd * 2.5, bs.vol * 0.8, bs.type, { lp: 900 }); }
    else if (st === 'off8') { bn(0, 1, 1.6); bn(2, 1, 1.4); bn(6, 2, 1.4); bn(8, 1, 1.6); bn(10, 1, 1.4); bn(14, 2, 1.4); }
    else if (st === 'root8') { for (var q = 0; q < 8; q++) bn(q * 2, (q % 4 === 3) ? 2 : 1, 1.5); }
    else if (st === 'walk') { tone(c, bus, T(0), rr, sd * 3.5, bs.vol, bs.type, { lp: 800 }); tone(c, bus, T(4), thirds, sd * 3.5, bs.vol, bs.type, { lp: 800 }); tone(c, bus, T(8), fifth, sd * 3.5, bs.vol, bs.type, { lp: 800 }); tone(c, bus, T(12), thirds, sd * 3.5, bs.vol, bs.type, { lp: 800 }); }
    else if (st === 'sync') { [0, 3, 6, 10, 12].forEach(function (s) { bn(s, 1, 2.2); }); tone(c, bus, T(14), fifth, sd * 1.8, bs.vol * 0.9, bs.type, { lp: 900 }); }
    else if (st === 'pulse16') { for (var z = 0; z < 16; z++) tone(c, bus, T(z), rr * ((z % 8 === 7) ? 2 : 1), sd * 0.7, bs.vol * (z % 4 === 0 ? 1.1 : 0.8), bs.type, { lp: bs.lp || 700, att: 0.004 }); }
    // คอร์ด/แพด
    var pd = tr.pad, c0 = hz(key + semi(sc, root)), c1 = hz(key + semi(sc, root + 2)), c2 = hz(key + semi(sc, root + 4)), chd = [c0, c1, c2];
    if (pd.style === 'pad') { chd.forEach(function (f) { tone(c, bus, t0, f, sd * 15, pd.vol, pd.type, { att: 0.25, rel: 0.5, lp: pd.lp || 1800 }); }); }
    else if (pd.style === 'stab') { [4, 10, 14].forEach(function (s) { chd.forEach(function (f) { tone(c, bus, T(s), f, sd * 1.2, pd.vol, pd.type, { att: 0.004, lp: pd.lp || 2200 }); }); }); }
    else if (pd.style === 'arp') { for (var a = 0; a < 16; a++) tone(c, bus, T(a), chd[[0, 1, 2, 1][a % 4]] * 2, sd * 0.8, pd.vol * (a % 4 === 0 ? 1.3 : 1), pd.type, { att: 0.003, lp: pd.lp || 2500 }); }
    else if (pd.style === 'pluck') { for (var e = 0; e < 8; e++) tone(c, bus, T(e * 2), chd[[0, 2, 1, 2][e % 4]], sd * 1.6, pd.vol, pd.type, { att: 0.003, lp: 1600 }); }
    // กลอง
    if (dr) {
      var fill = dr.fill && (bar % 4 === 3), build = dr.build && (bar % 8 >= 6);
      for (var s = 0; s < 16; s++) {
        var t = T(s), v = dr.v, skip = fill && s >= 12;
        ['k', 's', 'h', 'o', 'j'].forEach(function (nm) {
          var ch = (dr[nm] || '')[s]; if (!ch || ch === '.') return;
          if (skip && (nm === 'k' || nm === 's')) return;
          var vv = v * (nm === 'k' ? 0.9 : nm === 's' ? 0.75 : nm === 'j' ? 1.0 : 0.5); if (nm === 'j' && s % 4 === 0) vv *= 1.3; if (nm === 'h' && s % 4 !== 0) vv *= 0.65;
          if (ch === 'c') DR.c(c, bus, t, vv); else if (ch === 't') DR.t(c, bus, t, v); else DR[nm](c, bus, t, vv);
        });
        if (build) DR.s(c, bus, t, v * (0.25 + 0.6 * ((bar % 8 - 6) * 16 + s) / 32));
        else if (skip) DR.s(c, bus, t, v * (0.55 + (s - 12) * 0.12));
      }
    }
  }
  CA._schedBar = schedBar;

  // ตัวป้อนโน้ตล่วงหน้า
  function tick() {
    if (!ctx) return;
    var now = ctx.currentTime;
    S.tracks.forEach(function (T) {
      if (T.dead || T.file) return;
      while (T.next < now + 2.5) {
        schedBar(ctx, T.gain, T.tr, T.bar, T.next); T.bar++; T.next += 4 * 60 / T.tr.bpm;
      }
    });
    S.tracks = S.tracks.filter(function (T) { if (T.dead && now > T.endAt) { try { if (T.file) T.file.stop(); T.gain.disconnect(); } catch (e) {} return false; } return true; });
    if (!S.tracks.length && S.timer) { clearInterval(S.timer); S.timer = 0; }
  }
  CA._fbuf = {};
  // โหลด+ถอดรหัสไฟล์เพลงภายนอก/ที่ฝังไว้ (ครั้งเดียวต่อไฟล์) แล้วถ้ายังเปิดเพลงนั้นอยู่ ให้สลับจากเสียงสังเคราะห์มาเล่นไฟล์
  function loadFile(name) {
    var tr = TRACKS[name]; if (!tr || !tr.file || CA._fbuf[tr.file] !== undefined || !ensure()) return;
    CA._fbuf[tr.file] = 'load';
    try { var emb = root.AUDIO_B64 && root.AUDIO_B64[tr.file]; (emb ? Promise.resolve().then(function () { var bin = atob(emb), u = new Uint8Array(bin.length); for (var q = 0; q < bin.length; q++) u[q] = bin.charCodeAt(q); return u.buffer; }) : fetch(tr.file).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }))
      .then(function (ab) { return new Promise(function (ok, no) { ctx.decodeAudioData(ab, ok, no); }); })
      .then(function (b) { var pk = 0, d0 = b.getChannelData(0), st = Math.max(1, Math.floor(d0.length / 4000)); for (var z = 0; z < d0.length; z += st) { var av = Math.abs(d0[z]); if (av > pk) pk = av; } if (pk < 0.002) throw new Error('silent'); CA._fbuf[tr.file] = b; if (S.cur === name) { S.cur = null; CA.music(name); } }).catch(function () { CA._fbuf[tr.file] = null; if (!CA._rt) CA._rt = {}; if (!CA._rt[tr.file]) { CA._rt[tr.file] = 1; setTimeout(function () { CA._fbuf[tr.file] = undefined; loadFile(name); }, 1500); } }); } catch (e) { CA._fbuf[tr.file] = null; }
  }
  CA.music = function (name, o) {
    o = o || {};
    if (name === S.cur) return;
    S.cur = name || null;
    if (!ensure()) return;
    var t = ctx.currentTime;
    S.tracks.forEach(function (T) { if (!T.dead) { T.dead = true; T.endAt = t + 0.8; T.gain.gain.cancelScheduledValues(t); T.gain.gain.setValueAtTime(T.gain.gain.value, t); T.gain.gain.linearRampToValueAtTime(0, t + (o.fade || 0.6)); } });
    if (!name || !TRACKS[name]) { if (!S.timer && S.tracks.length) S.timer = setInterval(tick, 40); return; }
    var tr = TRACKS[name];
    // ไฟล์เสียงภายนอก (ถ้ามี audio/<ชื่อ>.mp3 วางข้างเกม จะเล่นแทนเสียงสังเคราะห์; ไม่มีก็ใช้เสียงสังเคราะห์เหมือนเดิม)
    if (tr.file && !CA.synthOnly) {
      var fb = CA._fbuf[tr.file];
      if (fb === undefined) { loadFile(name);       } else if (fb && fb !== 'load') {
        var fg = ctx.createGain(), src = ctx.createBufferSource(); fg.gain.setValueAtTime(0, t); fg.gain.linearRampToValueAtTime(tr.fvol || 1, t + 1.2); fg.connect(musicBus);
        src.buffer = fb; src.loop = true; src.connect(fg); src.start(t);
        S.tracks.push({ tr: tr, gain: fg, file: src, bar: 0, next: 0, dead: false });
        if (!S.timer) S.timer = setInterval(tick, 40);
        return;
      }
    }
    var g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(tr.vol || 1, t + 0.5); g.connect(musicBus);
    S.tracks.push({ tr: tr, gain: g, bar: 0, next: t + 0.12, dead: false });
    if (!S.timer) S.timer = setInterval(tick, 40);
  };
  CA.duck = function (v, sec) { if (!ctx) return; musicBus.gain.setTargetAtTime(S.music ? 0.5 * S.vm * v : 0, ctx.currentTime, sec || 0.1); };
  CA.setMusic = function (on) { S.music = !!on; try { localStorage.setItem('cp_music', on ? '1' : '0'); } catch (e) {} applyVol(); };
  CA.getMusic = function () { return S.music; };
  CA.setMuted = function (m) { S.muted = !!m; try { localStorage.setItem('cp_mute', m ? '1' : '0'); } catch (e) {} applyVol(); };
  CA.isMuted = function () { return S.muted; };
  CA.setVol = function (k, v) { v = Math.max(0, Math.min(1, +v || 0)); S['v' + k] = v; try { localStorage.setItem('cp_v' + k, v); } catch (e) {} applyVol(); };   // k: 'M' รวม, 'm' เพลง, 's' เอฟเฟกต์
  CA.getVol = function (k) { return S['v' + k]; };
  CA.busMusic = function () { ensure(); return musicBus; };
  CA.busSfx = function () { ensure(); return sfxBus; };
  CA.ctx = function () { return ensure(); };
  CA.resume = function () { if (ensure() && ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} } if (ctx && !CA._pre) { CA._pre = 1; var q = Object.keys(TRACKS), qi = 0; (function nx() { if (qi >= q.length) return; loadFile(q[qi++]); setTimeout(nx, 4000); })(); } };
  try { CA.synthOnly = localStorage.getItem('cp_synth') === '1'; } catch (e) {}
  CA.setSynth = function (v) { CA.synthOnly = !!v; try { localStorage.setItem('cp_synth', v ? '1' : '0'); } catch (e) {} var c = S.cur; S.cur = null; if (c) CA.music(c); };
  CA.current = function () { return S.cur; };
  CA.diag = function () { var n = 0, bad = 0; for (var k in CA._fbuf) { if (CA._fbuf[k] && CA._fbuf[k] !== 'load') n++; else if (CA._fbuf[k] === null) bad++; } return 'ctx=' + (ctx ? ctx.state : 'none') + (CA.synthOnly ? ' · โหมดสังเคราะห์' : '') + ' · ไฟล์เพลงโหลดแล้ว ' + n + (bad ? ' (พัง ' + bad + ')' : '') + ' · เพลง=' + (S.music ? 'เปิด' : 'ปิด') + ' ' + Math.round(S.vm * 100) + '% · เพลงที่เล่น=' + (S.cur || '-') + ' · tracks=' + S.tracks.filter(function (T) { return !T.dead; }).length; };
  CA.testMusic = function () { S.music = true; try { localStorage.setItem('cp_music', '1'); } catch (e) {} if (S.vm < 0.3) CA.setVol('m', 1); if (S.vM < 0.3) CA.setVol('M', 1); S.muted = false; try { localStorage.setItem('cp_mute', '0'); } catch (e) {} CA.resume(); applyVol(); var c = S.cur; S.cur = null; CA.music(c || 'menu'); };

  /* ---------- เอฟเฟกต์ ---------- */
  function seq(c, b, t, notes, type, v, d, o) { notes.forEach(function (m, i) { tone(c, b, t + i * d, hz(m), d * 1.6, v, type, o); }); }
  var SFX = {
    // กดปุ่มเมนู: กระดิ่งคริสต์มาส (ระฆังใส + กระดิ่งเลื่อนหิมะ) สุ่มโน้ตเพนทาโทนิกให้ไม่ซ้ำซาก
    bell: function (c, b, t) {
      // ระฆังกังวานนุ่ม: โน้ตกลาง-ต่ำ (C5–A5), ฮาร์โมนิกน้อยและตัดความถี่สูง, เสียงค้างยาว
      var m = [72, 74, 76, 79, 81][Math.floor(Math.random() * 5)], f = hz(m);
      [[1, 0.55], [2, 0.22], [2.76, 0.1], [4.07, 0.035]].forEach(function (p) { tone(c, b, t, f * p[0], 1.1 / (0.6 + p[0] * 0.4), p[1] * 0.2, 'sine', { att: 0.002, rel: 0.9, lp: 3200 }); });
      tone(c, b, t, f * 0.5, 1.0, 0.045, 'sine', { att: 0.004, rel: 0.7 });
    },
    click: function (c, b, t) { tone(c, b, t, 1500, 0.05, 0.1, 'square', { f2: 900, att: 0.001 }); },
    pump: function (c, b, t) { tone(c, b, t, 260, 0.09, 0.22, 'square', { f2: 520, lp: 2400, att: 0.002 }); noise(c, b, t, 0.05, 0.12, 'bandpass', 1800, 2); },
    ready: function (c, b, t) { seq(c, b, t, [76, 83], 'square', 0.08, 0.07); },
    join: function (c, b, t) { seq(c, b, t, [72, 79, 84], 'triangle', 0.12, 0.06); },
    dice: function (c, b, t) {
      var x = 0, k = 0; while (x < 0.8) { noise(c, b, t + x, 0.05, 0.28, 'bandpass', 1200 + (k % 3) * 700, 2); tone(c, b, t + x, 180 + (k % 4) * 40, 0.04, 0.1, 'triangle', { att: 0.001 }); x += 0.06 + x * 0.14; k++; }
      tone(c, b, t + 0.9, 220, 0.12, 0.2, 'sine', { f2: 110, att: 0.002 });
    },
    step: function (c, b, t, n) { var sc = [0, 2, 4, 7, 9, 12, 14, 16], m = 67 + sc[(n || 0) % 8]; tone(c, b, t, hz(m), 0.1, 0.16, 'square', { lp: 2800, att: 0.002 }); tone(c, b, t, hz(m - 12), 0.12, 0.12, 'triangle', { att: 0.002 }); },
    land: function (c, b, t) { tone(c, b, t, 170, 0.18, 0.4, 'sine', { f2: 60, att: 0.002 }); noise(c, b, t, 0.08, 0.2, 'lowpass', 900); },
    coin: function (c, b, t, n) { n = Math.max(1, Math.min(5, n || 1)); for (var i = 0; i < n; i++) { var u = t + i * 0.085; tone(c, b, u, 1319, 0.07, 0.14, 'square', { lp: 4000, att: 0.001 }); tone(c, b, u + 0.06, 1760, 0.22, 0.14, 'square', { lp: 4500, att: 0.001, rel: 0.15 }); } },
    loss: function (c, b, t, n) { tone(c, b, t, 520, 0.28, 0.18, 'sawtooth', { f2: 190, lp: 1800 }); tone(c, b, t + 0.12, 390, 0.3, 0.14, 'sawtooth', { f2: 140, lp: 1500 }); },
    shop: function (c, b, t) { seq(c, b, t, [79, 84, 88], 'sine', 0.16, 0.09); tone(c, b, t + 0.3, hz(91), 0.6, 0.12, 'sine', { rel: 0.5 }); tone(c, b, t + 0.3, hz(103), 0.5, 0.05, 'sine', { rel: 0.4 }); },
    buy: function (c, b, t) { noise(c, b, t, 0.03, 0.3, 'highpass', 5000); tone(c, b, t + 0.06, 1568, 0.1, 0.15, 'square', { lp: 4500, att: 0.001 }); tone(c, b, t + 0.14, 2093, 0.45, 0.15, 'square', { lp: 5000, att: 0.001, rel: 0.4 }); tone(c, b, t + 0.14, 3136, 0.4, 0.05, 'sine', { rel: 0.35 }); },
    get: function (c, b, t) { seq(c, b, t, [72, 76, 79, 84], 'triangle', 0.15, 0.06); },
    deny: function (c, b, t) { tone(c, b, t, 150, 0.14, 0.2, 'sawtooth', { lp: 900 }); tone(c, b, t + 0.17, 120, 0.2, 0.2, 'sawtooth', { lp: 800 }); },
    trap: function (c, b, t) { tone(c, b, t, 1400, 0.55, 0.12, 'square', { f2: 170, lp: 2500 }); noise(c, b, t, 0.5, 0.15, 'bandpass', 2500, 1, 400); tone(c, b, t + 0.55, 90, 0.2, 0.3, 'sine', { f2: 50 }); },
    sent: function (c, b, t) { seq(c, b, t, [72, 67, 62, 55], 'square', 0.1, 0.12, { lp: 2000 }); },
    mystery: function (c, b, t) { seq(c, b, t, [72, 76, 79, 83, 84, 88, 91, 96], 'triangle', 0.11, 0.055); noise(c, b, t + 0.1, 0.6, 0.05, 'highpass', 9000); },
    cherryAsk: function (c, b, t) { seq(c, b, t, [72, 76, 79], 'sine', 0.14, 0.14); tone(c, b, t + 0.5, hz(84), 0.6, 0.1, 'sine', { rel: 0.5 }); },
    cherryBuy: function (c, b, t) { seq(c, b, t, [67, 72, 76, 79, 84], 'square', 0.1, 0.1, { lp: 3000 }); seq(c, b, t + 0.55, [79, 84, 88, 91, 96, 100], 'triangle', 0.12, 0.06); tone(c, b, t + 0.55, hz(60), 1.0, 0.1, 'triangle', { rel: 0.8 }); tone(c, b, t + 0.55, hz(67), 1.0, 0.08, 'triangle', { rel: 0.8 }); },
    use: function (c, b, t) { noise(c, b, t, 0.35, 0.22, 'bandpass', 400, 1.2, 4000); tone(c, b, t + 0.25, 1047, 0.2, 0.12, 'square', { f2: 1568, lp: 3000 }); },
    tick: function (c, b, t) { tone(c, b, t, 880, 0.05, 0.12, 'square'); },
    whoosh: function (c, b, t) { noise(c, b, t, 0.85, 0.22, 'bandpass', 3800, 1.4, 500); tone(c, b, t, 700, 0.85, 0.05, 'sawtooth', { f2: 120 }); },
    rumble: function (c, b, t) { noise(c, b, t, 1.8, 0.5, 'lowpass', 160, 0.8, 70); tone(c, b, t, 52, 1.8, 0.35, 'sawtooth', { f2: 38 }); },
    swirl: function (c, b, t) { noise(c, b, t, 0.7, 0.18, 'bandpass', 400, 2, 3000); tone(c, b, t, 300, 0.7, 0.12, 'triangle', { f2: 1200 }); tone(c, b, t + 0.35, 450, 0.5, 0.09, 'sine', { f2: 1800 }); },
    inflate: function (c, b, t) { tone(c, b, t, 200, 1.0, 0.22, 'sine', { f2: 900 }); tone(c, b, t + 0.9, 1200, 0.25, 0.14, 'triangle', { f2: 600 }); noise(c, b, t + 1.0, 0.25, 0.25, 'bandpass', 2500, 1, 900); },
    sting: function (c, b, t) { tone(c, b, t, 196, 0.6, 0.28, 'square', { f2: 150 }); tone(c, b, t + 0.12, 147, 0.8, 0.25, 'sawtooth', { f2: 100 }); noise(c, b, t, 0.3, 0.18, 'lowpass', 600, 0.8, 200); },
    bid: function (c, b, t) { tone(c, b, t, 988, 0.08, 0.14, 'square', { lp: 4000, att: 0.001 }); tone(c, b, t + 0.07, 1319, 0.2, 0.15, 'square', { lp: 4500, att: 0.001, rel: 0.12 }); noise(c, b, t, 0.04, 0.08, 'highpass', 5000); },
    pass: function (c, b, t) { tone(c, b, t, 440, 0.12, 0.13, 'triangle', { f2: 330 }); tone(c, b, t + 0.1, 294, 0.25, 0.13, 'triangle', { f2: 196 }); },
    gavel: function (c, b, t) { tone(c, b, t, 180, 0.12, 0.35, 'sine', { f2: 70, att: 0.001 }); noise(c, b, t, 0.06, 0.3, 'lowpass', 1500); tone(c, b, t + 0.28, 180, 0.12, 0.35, 'sine', { f2: 70, att: 0.001 }); noise(c, b, t + 0.28, 0.06, 0.3, 'lowpass', 1500); seq(c, b, t + 0.6, [72, 76, 79, 84], 'triangle', 0.14, 0.09); },
    lift: function (c, b, t) { tone(c, b, t, 262, 0.18, 0.14, 'triangle'); tone(c, b, t + 0.2, 330, 0.18, 0.14, 'triangle'); tone(c, b, t + 0.4, 392, 0.18, 0.14, 'triangle'); tone(c, b, t + 0.6, 523, 0.5, 0.16, 'triangle'); },
    doom: function (c, b, t) { noise(c, b, t, 0.9, 0.45, 'lowpass', 220, 0.8, 60); tone(c, b, t, 110, 0.9, 0.3, 'sawtooth', 40); tone(c, b, t + 0.3, 73, 0.9, 0.25, 'square', 36); },
    meteorHit: function (c, b, t) { noise(c, b, t, 0.5, 0.4, 'lowpass', 900, 0.8, 90); tone(c, b, t, 90, 0.4, 0.35, 'sine', 40); noise(c, b, t, 0.15, 0.25, 'highpass', 3000, 0.8, 3000); },
    swap: function (c, b, t) { noise(c, b, t, 0.3, 0.2, 'bandpass', 500, 1.2, 3500); noise(c, b, t + 0.3, 0.3, 0.2, 'bandpass', 3500, 1.2, 500); tone(c, b, t + 0.25, 900, 0.2, 0.1, 'triangle'); },
    freeze: function (c, b, t) { for (var i = 0; i < 7; i++) tone(c, b, t + i * 0.05, hz(96 + (i * 5) % 12), 0.3, 0.07, 'sine', { rel: 0.25 }); noise(c, b, t, 0.4, 0.08, 'highpass', 8000); },
    steal: function (c, b, t) { seq(c, b, t, [72, 79, 76, 84], 'square', 0.08, 0.05, { lp: 3000 }); tone(c, b, t + 0.25, 600, 0.2, 0.1, 'triangle', { f2: 1200 }); },
    turn: function (c, b, t) { tone(c, b, t, 784, 0.1, 0.16, 'square', { lp: 3000 }); tone(c, b, t + 0.11, 1047, 0.25, 0.16, 'square', { lp: 3500, rel: 0.2 }); },
    round: function (c, b, t) { seq(c, b, t, [60, 64, 67, 72], 'square', 0.1, 0.1, { lp: 3000 }); tone(c, b, t + 0.4, hz(76), 0.7, 0.11, 'square', { lp: 3000, rel: 0.5 }); tone(c, b, t + 0.4, hz(72), 0.7, 0.08, 'triangle', { rel: 0.5 }); tone(c, b, t + 0.4, hz(64), 0.7, 0.08, 'triangle', { rel: 0.5 }); DR.k(c, b, t, 0.4); DR.s(c, b, t + 0.4, 0.4); },
    cd: function (c, b, t) { tone(c, b, t, 660, 0.18, 0.2, 'square', { lp: 3000 }); },
    go: function (c, b, t) { tone(c, b, t, 1320, 0.5, 0.2, 'square', { lp: 4000, rel: 0.4 }); tone(c, b, t, 660, 0.5, 0.12, 'triangle', { rel: 0.4 }); tone(c, b, t, 990, 0.5, 0.1, 'triangle', { rel: 0.4 }); DR.c(c, b, t, 0.4); },
    point: function (c, b, t) { tone(c, b, t, 988, 0.06, 0.1, 'square', { lp: 4000, att: 0.001 }); tone(c, b, t + 0.05, 1319, 0.12, 0.1, 'square', { lp: 4000, att: 0.001 }); },
    miss: function (c, b, t) { tone(c, b, t, 300, 0.16, 0.14, 'sawtooth', { f2: 150, lp: 1200 }); },
    mgEnd: function (c, b, t) { noise(c, b, t, 0.5, 0.18, 'highpass', 4000); seq(c, b, t + 0.1, [72, 72, 79], 'square', 0.1, 0.13, { lp: 3000 }); tone(c, b, t + 0.1 + 0.39, hz(84), 0.8, 0.12, 'square', { lp: 3500, rel: 0.6 }); },
    result: function (c, b, t) { seq(c, b, t, [67, 71, 74, 79], 'triangle', 0.14, 0.09); tone(c, b, t + 0.36, hz(83), 0.6, 0.1, 'sine', { rel: 0.5 }); },
    win: function (c, b, t) { seq(c, b, t, [72, 76, 79, 84, 79, 84, 88], 'square', 0.1, 0.09, { lp: 3500 }); tone(c, b, t + 0.63, hz(91), 1.0, 0.12, 'square', { lp: 3500, rel: 0.8 }); }
  };
  CA.sfx = function (name, arg, delay) {
    var f = SFX[name]; if (!f || !ensure()) return;
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
    var t = ctx.currentTime + (delay || 0) + 0.005;
    try { f(ctx, sfxBus, t, arg); } catch (e) {}
  };
  // เล่นเสียงหลังจากหน่วงเวลา (มิลลิวินาที)
  CA.at = function (ms, name, arg) { if (ms <= 0) CA.sfx(name, arg); else setTimeout(function () { CA.sfx(name, arg); }, ms); };
  CA.names = Object.keys(SFX);

  /* ---------- เรนเดอร์ออฟไลน์ (ใช้ทดสอบ) ---------- */
  CA.render = function (name, bars, rate) {
    var tr = TRACKS[name], sec = bars * 4 * 60 / tr.bpm + 1, oc = new (root.OfflineAudioContext || root.webkitOfflineAudioContext)(1, Math.ceil(sec * (rate || 22050)), rate || 22050), n = mk(oc);
    noiseBuf = null;
    for (var i = 0; i < bars; i++) schedBar(oc, n.music, tr, i, i * 4 * 60 / tr.bpm);
    return oc.startRendering();
  };
  CA.renderSfx = function (name, arg, rate) {
    var oc = new (root.OfflineAudioContext || root.webkitOfflineAudioContext)(1, Math.ceil(2 * (rate || 22050)), rate || 22050), n = mk(oc); noiseBuf = null;
    SFX[name](oc, n.sfx, 0.01, arg); return oc.startRendering();
  };

  root.CakeAudio = CA;
})(typeof window !== 'undefined' ? window : this);
