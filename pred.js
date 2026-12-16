/* ทำนายตำแหน่งตัวเองในมินิเกมสนามร่วมแบบออนไลน์ (ลดอาการหน่วง)
   รันซิมเดียวกับเซิร์ฟเวอร์ในเครื่องด้วยปุ่มที่เรากดเอง แล้วเทียบกับตำแหน่งจริงจากเซิร์ฟเวอร์ ณ เวลาเดียวกัน
   ถ้าต่างกันมาก (เช่นโดนชน/ติดสตัน) จะกลับไปใช้ตำแหน่งจากเซิร์ฟเวอร์ชั่วคราวจนกว่าจะตรงกันอีกครั้ง */
(function (root) {
  'use strict';
  var P = {};
  function ownOf(snap, slot) {
    var L = snap && snap.P; if (!L) return null;
    for (var i = 0; i < L.length; i++) if (L[i][0] === slot && typeof L[i][1] === 'number' && typeof L[i][2] === 'number') return L[i];
    return null;
  }
  P.create = function (def, order, seed, slot) {
    var sim; try { sim = def.make(order.slice(), seed); } catch (e) { return null; }
    return { sim: sim, slot: slot, hist: [], c: [0, 0], ok: true, last: 0, x: 0, y: 0, has: false, dead: false };
  };
  P.input = function (o, inp) { if (o && !o.dead) try { o.sim.input(o.slot, inp); } catch (e) { o.dead = true; } };
  P.frame = function (o, now, running) {
    if (!o || o.dead) return;
    var dt = Math.min(0.05, Math.max(0, (now - (o.last || now)) / 1000)); o.last = now;
    if (!running) return;
    try {
      o.sim.tick(dt);
      var e = ownOf(o.sim.snapshot(), o.slot); if (!e) { o.has = false; return; }
      o.x = e[1]; o.y = e[2]; o.has = true; o.hist.push([now, o.x, o.y]); if (o.hist.length > 120) o.hist.shift();
    } catch (er) { o.dead = true; }
  };
  function at(o, t) {
    var h = o.hist, n = h.length; if (!n) return null;
    if (t <= h[0][0]) return [h[0][1], h[0][2]];
    for (var i = n - 1; i > 0; i--) if (h[i - 1][0] <= t) { var a = h[i - 1], b = h[i], u = b[0] > a[0] ? (t - a[0]) / (b[0] - a[0]) : 1; u = Math.max(0, Math.min(1, u)); return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; }
    return [h[n - 1][1], h[n - 1][2]];
  };
  // เรียกเมื่อได้ snapshot จากเซิร์ฟเวอร์ rtt = เวลาไป-กลับ (มิลลิวินาที)
  P.onSnap = function (o, snap, now, rtt) {
    if (!o || o.dead || !o.has) return;
    var s = ownOf(snap, o.slot), p = at(o, now - rtt); if (!s || !p) return;
    var ex = s[1] - p[0], ey = s[2] - p[1], m = Math.hypot(ex, ey);
    if (o.ok) { if (m > 30) o.ok = false; } else if (m < 12) { o.ok = true; o.c = [ex, ey]; }
    if (o.ok) { o.c[0] += (ex - o.c[0]) * 0.4; o.c[1] += (ey - o.c[1]) * 0.4; }
  };
  // ตำแหน่งที่ควรแสดงของตัวเรา หรือ null ถ้าให้ใช้ของเซิร์ฟเวอร์
  P.view = function (o) { return o && !o.dead && o.has && o.ok ? [o.x + o.c[0], o.y + o.c[1]] : null; };
  root.CakePred = P;
})(typeof self !== 'undefined' ? self : globalThis);
if (typeof module === 'object' && module.exports) module.exports = (typeof self !== 'undefined' ? self : globalThis).CakePred;
