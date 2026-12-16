/* กระดานเค้กแบบ 3 ชั้น ชั้นละ 2 วง (วงนอก + วงใน) — โมเดลล้วน ไม่แตะ DOM
   โหนด (ช่อง) เรียงเลขต่อกัน: ชั้น t = [วงนอก NO[t] ช่อง][วงใน NI[t] ช่อง]; โหนดสุดท้าย (TOP) = เชอร์รี่ที่ยอด
   - วงนอก: เดินวนได้ 2 ทิศ จุดเข้าชั้น E = ช่องแรกของวงนอก
   - เดินตามทิศ "+" ผ่านช่องต่อ J ของวงนอก จะถูกพาเข้าวงในอัตโนมัติ
   - วงในวนได้ 2 ทิศ มี "ลิฟต์ขนม" 2 ช่อง ก้าวถึง/ผ่านจะขึ้นไปชั้นถัดไป (ชั้นบนสุดขึ้นไปหาเชอร์รี่) */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CakeBoard = factory();
})(typeof self !== 'undefined' ? self : globalThis, function () {
  'use strict';

  var NT = 3, NO = [20, 16, 12], NI = [20, 16, 12], JO = [8, 6, 5];
  var BASE = [], N = 0, t, i;
  for (t = 0; t < NT; t++) { BASE[t] = N; N += NO[t] + NI[t]; }
  var TOP = N;   // โหนดเชอร์รี่

  // ขนาดเค้ก (หน่วยโลก): รัศมีชั้น, ความสูงพื้นชั้น, รัศมีวงนอก/วงใน
  var TIER_R = [16.6, 11.4, 6.2];
  var TIER_BASE = [0, 5.5, 9.3], TIER_HS = [5.5, 3.8, 3.2];
  var Y_TOP = [5.5, 9.3, 12.5];
  var R_OUT = [15.3, 10.1, 4.9], R_IN = [13.4, 8.2, 3.0];
  var A0 = -Math.PI / 2;   // มุมของจุดเข้าชั้น E

  var nT = [], nInner = [], nIdx = [], nRing = [];
  for (t = 0; t < NT; t++) for (i = 0; i < NO[t] + NI[t]; i++) {
    var n = BASE[t] + i;
    nT[n] = t; nInner[n] = i >= NO[t]; nIdx[n] = nInner[n] ? i - NO[t] : i; nRing[n] = t * 2 + (nInner[n] ? 1 : 0);
  }
  nT[TOP] = NT - 1; nInner[TOP] = false; nIdx[TOP] = 0; nRing[TOP] = -1;

  function tier(n) { return nT[n]; }
  function isInner(n) { return !!nInner[n]; }
  function ringOf(n) { return nRing[n]; }
  function entry(t) { return BASE[t]; }                       // E: จุดเข้าชั้น (วงนอกช่องแรก)
  function junction(t) { return BASE[t] + JO[t]; }            // J: ช่องต่อเข้าวงใน
  function entrance(t) { return BASE[t] + NO[t]; }            // ปากทางวงใน
  function ringNodes(r) {
    var tt = r >> 1, inn = r & 1, out = [], k, c = inn ? NI[tt] : NO[tt], b = BASE[tt] + (inn ? NO[tt] : 0);
    for (k = 0; k < c; k++) out.push(b + k);
    return out;
  }
  function ringSize(r) { return (r & 1) ? NI[r >> 1] : NO[r >> 1]; }

  // เพื่อนบ้านตามทิศ dir (+1 / -1) — ไม่รวมลิฟต์
  function next(n, dir) {
    if (n === TOP) return TOP;
    var tt = nT[n], inn = nInner[n], k = nIdx[n], c = inn ? NI[tt] : NO[tt], b = BASE[tt] + (inn ? NO[tt] : 0);
    if (!inn && dir > 0 && k === JO[tt]) return entrance(tt);   // ผ่านช่องต่อทิศ + -> เข้าวงใน
    return b + ((k + dir + c) % c);
  }
  // ถอย/เดินในวงเดียวกันเฉยๆ (ใช้กับกับดัก/ลื่น/ลม) ไม่ถูกพาเข้าวงใน
  function ringStep(n, dir) {
    if (n === TOP) return TOP;
    var tt = nT[n], inn = nInner[n], k = nIdx[n], c = inn ? NI[tt] : NO[tt], b = BASE[tt] + (inn ? NO[tt] : 0);
    return b + ((k + dir + c) % c);
  }

  // เดิน v ก้าวจาก from ทิศ dir; stairs = เซ็ตโหนดลิฟต์ของทุกชั้น (object {node:1})
  // คืน { path:[โหนด...], lifts:[ดัชนีช่วงที่เป็นลิฟต์], end, cherry }
  function walk(from, v, dir, stairs, noCherry) {
    var cur = from, path = [from], lifts = [], left = v;
    while (left > 0) {
      var nx = next(cur, dir);
      path.push(nx); left--; cur = nx;
      if (stairs[cur]) {
        var tt = nT[cur];
        if (tt === NT - 1) { if (noCherry) break; path.push(TOP); lifts.push(path.length - 2); cur = TOP; break; }
        var e = entry(tt + 1); path.push(e); lifts.push(path.length - 2); cur = e;
      }
    }
    return { path: path, lifts: lifts, end: cur, cherry: cur === TOP };
  }
  // เดินในวงเดียวกัน n ก้าว (ถอย/ลม) แล้วถ้าไปหยุดบนลิฟต์ให้ขึ้นเลย
  function ringWalk(from, n, dir, stairs, noCherry) {
    var cur = from, path = [from], lifts = [], k;
    for (k = 0; k < n; k++) { cur = ringStep(cur, dir); path.push(cur); }
    if (stairs[cur]) {
      var tt = nT[cur];
      if (tt === NT - 1) { if (!noCherry) { path.push(TOP); lifts.push(path.length - 2); cur = TOP; } }
      else { var e = entry(tt + 1); path.push(e); lifts.push(path.length - 2); cur = e; }
    }
    return { path: path, lifts: lifts, end: cur, cherry: cur === TOP };
  }

  /* ---------- ตำแหน่งในโลก ---------- */
  function angleOf(n) {
    if (n === TOP) return 0;
    var tt = nT[n], k = nIdx[n];
    if (!nInner[n]) return A0 + k * Math.PI * 2 / NO[tt];
    return A0 + k * Math.PI * 2 / NI[tt];
  }
  function radiusOf(n) { return n === TOP ? 0 : (nInner[n] ? R_IN[nT[n]] : R_OUT[nT[n]]); }
  // off = มุมที่วงหมุนอยู่ (เรเดียน) ระหว่างแอนิเมชันเค้กหมุน
  function pos(n, off) {
    off = off || 0;
    if (n === TOP) return { x: 0, y: Y_TOP[NT - 1] + 0.1, z: 0, a: 0, r: 0, t: NT - 1, inner: false };
    var a = angleOf(n) + off, r = radiusOf(n), tt = nT[n];
    return { x: Math.cos(a) * r, y: Y_TOP[tt] + 0.13, z: Math.sin(a) * r, a: a, r: r, t: tt, inner: nInner[n] };
  }
  // กราฟเพื่อนบ้าน: เดินไปหน้า/หลังตามวง + ข้ามวงนอก<->วงในที่อยู่ติดกัน + (ชั้นบนสุด) เข้าเชอร์รี่
  var NB = [], ii, jj;
  for (ii = 0; ii < N; ii++) NB.push([ringStep(ii, 1), ringStep(ii, -1)]);
  function link(a, b) { if (NB[a].indexOf(b) < 0) NB[a].push(b); if (NB[b].indexOf(a) < 0) NB[b].push(a); }
  function angD(a, b) { var d = Math.abs(a - b) % (Math.PI * 2); return Math.min(d, Math.PI * 2 - d); }
  for (var tt2 = 0; tt2 < NT; tt2++) {
    for (ii = 0; ii < NO[tt2]; ii++) { var best = -1, bd = 9, ao = angleOf(BASE[tt2] + ii); for (jj = 0; jj < NI[tt2]; jj++) { var dd = angD(ao, angleOf(BASE[tt2] + NO[tt2] + jj)); if (dd < bd) { bd = dd; best = jj; } } link(BASE[tt2] + ii, BASE[tt2] + NO[tt2] + best); }
    for (jj = 0; jj < NI[tt2]; jj++) { var best2 = -1, bd2 = 9, ai = angleOf(BASE[tt2] + NO[tt2] + jj); for (ii = 0; ii < NO[tt2]; ii++) { var d2 = angD(ai, angleOf(BASE[tt2] + ii)); if (d2 < bd2) { bd2 = d2; best2 = ii; } } link(BASE[tt2] + NO[tt2] + jj, BASE[tt2] + best2); }
  }
  var TOPNB = []; for (jj = 0; jj < NI[2]; jj++) { TOPNB.push(BASE[2] + NO[2] + jj); }
  function neighbors(n) { if (n >= TOP) return TOPNB.slice(); return NB[n].slice(); }   // ขึ้นยอดเชอร์รี่ได้ทางลิฟต์ชั้น 3 เท่านั้น
  function liftDest(n) { var t = nT[n]; return t < NT - 1 ? entry(t + 1) : TOP; }
  // ระยะทางสั้นสุด (จำนวนก้าว) จากทุกช่องไปยังกลุ่มเป้าหมาย
  function distTo(goals) {
    var d = []; for (var i = 0; i <= TOP; i++) d.push(999); var q = [];
    goals.forEach(function (g) { d[g] = 0; q.push(g); });
    while (q.length) { var c = q.shift(); neighbors(c).forEach(function (m) { if (d[m] > d[c] + 1) { d[m] = d[c] + 1; q.push(m); } }); }
    return d;
  }
  // ความกว้างแผ่นช่อง (ขึ้นกับระยะห่างบนวง)
  function slabHalf(n) {
    var tt = nT[n], inn = nInner[n], r = inn ? R_IN[tt] : R_OUT[tt], c = inn ? NI[tt] : NO[tt], pitch = Math.PI * 2 * r / c;
    return Math.max(0.5, Math.min(2.4, pitch * 0.475));
  }

  return {
    NT: NT, NO: NO, NI: NI, JO: JO, BASE: BASE, N: N, TOP: TOP, TIER_R: TIER_R, TIER_BASE: TIER_BASE, TIER_HS: TIER_HS, Y_TOP: Y_TOP,
    R_OUT: R_OUT, R_IN: R_IN, A0: A0,
    tier: tier, isInner: isInner, ringOf: ringOf, entry: entry, junction: junction, entrance: entrance, ringNodes: ringNodes, ringSize: ringSize,
    next: next, ringStep: ringStep, walk: walk, ringWalk: ringWalk, angleOf: angleOf, radiusOf: radiusOf, pos: pos, slabHalf: slabHalf, neighbors: neighbors, liftDest: liftDest, distTo: distTo
  };
});
