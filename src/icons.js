/* ไอคอนไอเทมแบบขนม/พิกเซลสดใส วาดด้วยโค้ด (ไม่มีเส้นขอบดำ) บนตาราง 32x32 */
var Icons = (function () {
  'use strict';
  function die(g, x, y, s, col, pips) {
    g.fillStyle = '#c9b8c0'; g.fillRect(x + 1, y + 2, s, s);
    g.fillStyle = col || '#ffffff'; g.fillRect(x, y, s, s);
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(x, y, s, 2);
    g.fillStyle = '#d6407a';
    var P = { 1: [[.5, .5]], 2: [[.28, .28], [.72, .72]], 3: [[.25, .25], [.5, .5], [.75, .75]], 4: [[.28, .28], [.72, .28], [.28, .72], [.72, .72]], 5: [[.25, .25], [.75, .25], [.5, .5], [.25, .75], [.75, .75]], 6: [[.28, .25], [.72, .25], [.28, .5], [.72, .5], [.28, .75], [.72, .75]] };
    (P[pips] || []).forEach(function (p) { g.beginPath(); g.arc(x + p[0] * s, y + p[1] * s, Math.max(1, s * 0.09), 0, 7); g.fill(); });
  }
  function circ(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  function poly(g, pts, c) { g.fillStyle = c; g.beginPath(); pts.forEach(function (p, i) { i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.closePath(); g.fill(); }
  var D = {
    die: function (g) { die(g, 4, 4, 24, '#ffffff', 5); },
    double: function (g) { die(g, 4, 10, 15, '#fff', 3); die(g, 14, 6, 15, '#ffe9a8', 4); },
    d4: function (g) { poly(g, [[16, 3], [30, 28], [2, 28]], '#7bd88f'); g.fillStyle = '#10331a'; g.font = 'bold 13px TAGBA, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('4', 16, 21); },
    d8: function (g) { poly(g, [[16, 2], [30, 16], [16, 30], [2, 16]], '#5aa9ff'); g.fillStyle = '#fff'; g.font = 'bold 13px TAGBA, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('8', 16, 17); },
    d12: function (g) { poly(g, [[16, 2], [29, 11], [24, 28], [8, 28], [3, 11]], '#ffb454'); g.fillStyle = '#3a1f00'; g.font = 'bold 11px TAGBA, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('12', 16, 18); },
    d20: function (g) { poly(g, [[16, 2], [29, 9], [29, 23], [16, 30], [3, 23], [3, 9]], '#b27cff'); g.fillStyle = '#fff'; g.font = 'bold 11px TAGBA, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('20', 16, 17); },
    giant: function (g) { die(g, 3, 3, 26, '#fff', 5); },
    slow: function (g) { die(g, 9, 9, 14, '#bff5d8', 2); circ(g, 25, 8, 2, '#8fe3b0'); circ(g, 28, 12, 1.5, '#8fe3b0'); },
    lock: function (g) { die(g, 5, 8, 20, '#fff', 4); poly(g, [[18, 18], [29, 18], [29, 29], [18, 29]], '#ffc928'); g.strokeStyle = '#d89a00'; g.lineWidth = 2.2; g.beginPath(); g.arc(23.5, 18, 3.6, Math.PI, 0); g.stroke(); circ(g, 23.5, 24, 1.4, '#9a6400'); },
    gamble: function (g) { die(g, 4, 4, 24, '#ffd0e0', 0); g.fillStyle = '#d6407a'; g.font = 'bold 20px TAGBA, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 16, 17); },
    triple: function (g) { die(g, 2, 14, 13, '#fff', 6); die(g, 17, 14, 13, '#fff', 6); die(g, 9.5, 3, 13, '#ffe9a8', 6); },
    reverse: function (g) { die(g, 12, 10, 18, '#fff', 3); poly(g, [[2, 16], [10, 8], [10, 13], [14, 13], [14, 19], [10, 19], [10, 24]], '#ff6f91'); },
    swap: function (g) { poly(g, [[3, 10], [20, 10], [20, 18], [3, 18]], '#ff8fb8'); poly(g, [[20, 12], [29, 14], [29, 16], [20, 16]], '#ffd24a'); poly(g, [[6, 18], [12, 18], [10, 28], [5, 28]], '#c64a86'); circ(g, 12, 7, 3, '#fff'); },
    steal: function (g) { poly(g, [[10, 12], [22, 12], [27, 28], [5, 28]], '#c98a4a'); poly(g, [[10, 12], [22, 12], [20, 8], [12, 8]], '#e3a85f'); circ(g, 16, 21, 5, '#ffd24a'); g.fillStyle = '#b36b00'; g.fillRect(15, 18, 2, 6); },
    slip: function (g) { circ(g, 16, 22, 9, '#fff'); circ(g, 11, 17, 6, '#fff'); circ(g, 21, 17, 6, '#ffd6e6'); poly(g, [[12, 6], [20, 6], [16, 14]], '#fff'); circ(g, 16, 6, 3, '#fff'); circ(g, 16, 4, 2, '#ff4d6d'); },
    freeze: function (g) { poly(g, [[6, 8], [20, 4], [28, 12], [22, 28], [8, 24]], '#bdeaff'); poly(g, [[6, 8], [20, 4], [16, 14]], '#e9f9ff'); poly(g, [[16, 14], [28, 12], [22, 28]], '#8ccaf0'); g.fillStyle = '#fff'; g.fillRect(10, 11, 2, 2); g.fillRect(19, 18, 2, 2); },
    magnet: function (g) { g.strokeStyle = '#ff5a6e'; g.lineWidth = 7; g.beginPath(); g.arc(16, 16, 8, Math.PI, 0); g.stroke(); g.fillStyle = '#ff5a6e'; g.fillRect(5, 16, 7, 9); g.fillRect(20, 16, 7, 9); g.fillStyle = '#e8eef5'; g.fillRect(5, 21, 7, 6); g.fillRect(20, 21, 7, 6); circ(g, 4, 6, 1.5, '#ffd24a'); circ(g, 28, 5, 1.5, '#ffd24a'); },
    rocket: function (g) { g.fillStyle = '#c98a4a'; g.fillRect(15, 14, 2, 17); g.fillStyle = '#e03131'; g.fillRect(10, 8, 12, 12); g.fillStyle = '#ffd43b'; poly(g, [[10, 8], [22, 8], [16, 2]], '#ffd43b'); circ(g, 6, 6, 2, '#ff6f91'); circ(g, 26, 6, 2, '#74c0fc'); circ(g, 4, 14, 1.5, '#8ce99a'); circ(g, 28, 14, 1.5, '#ffa94d'); },
    hook: function (g) { g.strokeStyle = '#d3d8de'; g.lineWidth = 3; g.beginPath(); g.moveTo(16, 3); g.lineTo(16, 20); g.arc(11, 20, 5, 0, Math.PI * 0.95); g.stroke(); poly(g, [[5, 22], [3, 17], [8, 19]], '#d3d8de'); circ(g, 16, 4, 3, '#ff6f91'); },
    pick: function (g) { g.fillStyle = '#d3d8de'; g.fillRect(15, 2, 2, 12); g.fillStyle = '#ffd43b'; g.fillRect(11, 12, 10, 5); g.strokeStyle = '#c0c6cf'; g.lineWidth = 3; g.beginPath(); g.moveTo(12, 16); g.lineTo(7, 26); g.moveTo(20, 16); g.lineTo(25, 26); g.moveTo(16, 17); g.lineTo(16, 28); g.stroke(); },
    ringturn: function (g) { var c = ['#ff9fb5', '#fff6e0', '#a6e8b8', '#fff09a', '#a5d6ff', '#ffc99a', '#fff6e0', '#ff9fb5', '#a6e8b8']; g.fillStyle = '#8a77a8'; g.fillRect(3, 3, 26, 26); for (var k = 0; k < 9; k++) { g.fillStyle = c[k]; g.fillRect(5 + (k % 3) * 8, 5 + Math.floor(k / 3) * 8, 7, 7); } },
    ticket: function (g) { poly(g, [[3, 9], [29, 9], [29, 14], [27, 16], [29, 18], [29, 23], [3, 23], [3, 18], [5, 16], [3, 14]], '#ffcf2e'); g.fillStyle = '#c98a00'; g.font = 'bold 12px TAGBA, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('x2', 16, 16.5); circ(g, 25, 12, 1.2, '#fff6b0'); }
  };
  var cache = {};
  function make(id, px) {
    px = px || 48; var key = id + ':' + px; if (cache[key]) { var c2 = document.createElement('canvas'); c2.width = c2.height = px; var g2 = c2.getContext('2d'); g2.imageSmoothingEnabled = false; g2.drawImage(cache[key], 0, 0); c2.className = 'ico'; return c2; }
    // วาดที่ 32x32 จริง ตัดขอบเบลอทิ้ง (alpha แข็ง) แล้วขยายแบบพิกเซล
    var sm = document.createElement('canvas'); sm.width = sm.height = 32; var sg = sm.getContext('2d'); if (D[id]) D[id](sg); else circ(sg, 16, 16, 10, '#ffb3cf');
    var im = sg.getImageData(0, 0, 32, 32), d = im.data; for (var i = 0; i < d.length; i += 4) { if (d[i + 3] < 110) d[i + 3] = 0; else d[i + 3] = 255; } sg.putImageData(im, 0, 0);
    var c = document.createElement('canvas'); c.width = c.height = px; c.className = 'ico'; var g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(sm, 0, 0, px, px);
    cache[key] = c; return make(id, px);
  }
  // ไอคอนพิกเซลสำหรับ UI (เฟือง/เหรียญ) สร้างจากตารางจริง คืนค่าเป็น data URL
  var pxc = {};
  // สไปรต์พิกเซลวาดจากรูปทรงบนตาราง 20x20 + ขอบดำอัตโนมัติ (มือเป่ายิ้งฉุบ ระเบิด เชอร์รี่)
  function sprite(kind) {
    var N = 20, g = [], x, y; for (y = 0; y < N; y++) { g.push([]); for (x = 0; x < N; x++) g[y].push(null); }
    var SK = '#ffd9a8', SH = '#e3a874', RD = '#e0245e';
    function R(x0, y0, x1, y1, c) { for (var yy = y0; yy <= y1; yy++) for (var xx = x0; xx <= x1; xx++) if (xx >= 0 && xx < N && yy >= 0 && yy < N) g[yy][xx] = c; }
    function C(cx, cy, r, c) { for (var yy = 0; yy < N; yy++) for (var xx = 0; xx < N; xx++) if ((xx - cx) * (xx - cx) + (yy - cy) * (yy - cy) <= r * r) g[yy][xx] = c; }
    function P(xx, yy, c) { if (xx >= 0 && xx < N && yy >= 0 && yy < N) g[yy][xx] = c; }
    function trim(x0, y0, x1, y1) { P(x0, y0, null); P(x1, y0, null); P(x0, y1, null); P(x1, y1, null); }
    if (kind === 'rock') {
      R(3, 6, 16, 16, SK); trim(3, 6, 16, 16); R(4, 4, 6, 7, SK); R(8, 3, 10, 7, SK); R(12, 4, 14, 7, SK);
      R(7, 5, 7, 8, SH); R(11, 5, 11, 8, SH); R(5, 8, 15, 8, SH); R(1, 9, 4, 13, SK); R(4, 10, 4, 13, SH); R(1, 9, 1, 9, null); R(1, 13, 1, 13, null); R(5, 15, 15, 16, SH);
    } else if (kind === 'paper') {
      R(3, 3, 5, 11, SK); R(7, 1, 9, 11, SK); R(11, 1, 13, 11, SK); R(15, 3, 17, 11, SK); R(3, 11, 17, 17, SK); trim(3, 11, 17, 17); R(4, 16, 16, 17, SH); R(1, 10, 4, 14, SK); R(1, 10, 1, 10, null); R(1, 14, 1, 14, null);
      R(4, 10, 4, 14, SH);
    } else if (kind === 'scissors') {
      var t; for (t = 0; t <= 9; t++) { R(Math.round(6 - t * 0.5) - 1, 11 - t, Math.round(6 - t * 0.5) + 1, 11 - t, SK); R(Math.round(13 + t * 0.5) - 1, 11 - t, Math.round(13 + t * 0.5) + 1, 11 - t, SK); }
      R(4, 11, 16, 17, SK); trim(4, 11, 16, 17); R(5, 16, 15, 17, SH); R(10, 9, 12, 12, SK); R(1, 12, 5, 15, SK); R(5, 12, 5, 15, SH); R(8, 13, 14, 13, SH);
    } else if (kind === 'bomb') {
      C(9, 12, 7, '#2b2b3a'); C(9, 12, 6, '#3a3a50'); R(5, 9, 7, 10, '#ffffff'); R(5, 9, 5, 9, '#3a3a50'); R(10, 3, 12, 6, '#a8742a'); R(12, 2, 14, 3, '#ffb020'); P(16, 1, '#ffd43b'); P(15, 2, '#ffd43b'); P(17, 3, '#ff7a1a');
      R(6, 14, 13, 17, '#2b2b3a'); R(7, 18, 12, 18, null);
    } else if (kind === 'meteor') {
      var m2; for (m2 = 0; m2 <= 9; m2++) { C(15 - m2 * 0.9, 4 + m2 * 0.9, 3 - m2 * 0.12, m2 < 4 ? '#ffd43b' : '#ff7a1a'); }
      C(7, 13, 6, '#6b4a35'); C(7, 13, 5, '#8a6347'); C(5, 11, 1, '#5a3a28'); C(9, 15, 1, '#5a3a28'); C(9, 10, 1, '#a07856'); P(4, 15, '#5a3a28');
    } else if (kind === 'shuffle') {
      R(3, 5, 14, 7, '#ffd43b'); R(12, 3, 14, 9, '#ffd43b'); R(15, 4, 16, 8, '#ffd43b'); R(17, 5, 17, 7, '#ffd43b');
      R(5, 12, 16, 14, '#4dabf7'); R(5, 10, 7, 16, '#4dabf7'); R(3, 11, 4, 15, '#4dabf7'); R(2, 12, 2, 14, '#4dabf7');
    } else if (kind === 'rotate') {   // รูบิก 3x3 หมุนเอียง
      var rc = ['#e03131', '#ffd43b', '#2f9e44', '#4dabf7', '#ffffff', '#ff922b'], ri, rj; R(1, 1, 18, 18, '#2b2b3a');
      for (ri = 0; ri < 3; ri++) for (rj = 0; rj < 3; rj++) R(2 + ri * 5.5 | 0, 2 + rj * 5.5 | 0, 6 + ri * 5.5 | 0, 6 + rj * 5.5 | 0, rc[(ri * 2 + rj * 3 + 1) % 6]);
    } else if (kind === 'inflate') {
      R(8, 2, 10, 14, '#e03131'); R(5, 5, 13, 7, '#e03131'); R(3, 7, 15, 9, '#e03131'); R(7, 1, 11, 2, '#e03131'); R(6, 3, 12, 4, '#e03131');
      C(14, 15, 3, '#ffd24a'); R(14, 13, 14, 17, '#b3841f'); R(12, 15, 16, 15, '#b3841f');
    } else if (kind === 'reset') {
      R(9, 1, 10, 17, '#8a8a99'); R(11, 2, 17, 8, '#2f9e44'); R(11, 5, 14, 5, '#51cf66'); R(4, 17, 15, 18, '#6b5a86'); P(10, 1, '#ffd43b'); P(9, 0, '#ffd43b'); P(10, 0, '#ffd43b'); P(9, 1, '#ffd43b');
    } else if (kind === 'cherry') {
      var L; for (L = 0; L <= 9; L++) { P(6 + Math.round(L * 0.55), 12 - L, '#2f9e44'); P(14 - Math.round(L * 0.45), 12 - L, '#2f9e44'); }
      C(6, 14, 4, RD); C(14, 14, 4, RD); R(4, 12, 5, 13, '#ff8fb8'); R(12, 12, 13, 13, '#ff8fb8'); R(11, 1, 15, 3, '#51cf66'); R(15, 2, 16, 3, '#2f9e44');
    }
    return g;
  }
  function spx(kind, scale) {
    var key = 's:' + kind + scale; if (pxc[key]) return pxc[key];
    var g = sprite(kind), N = 20, c = document.createElement('canvas'); c.width = c.height = N * scale; var x2 = c.getContext('2d'), x, y;
    function f(xx, yy) { return xx >= 0 && yy >= 0 && xx < N && yy < N && g[yy][xx]; }
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
      var col = g[y][x];
      if (!col && (f(x - 1, y) || f(x + 1, y) || f(x, y - 1) || f(x, y + 1))) col = '#2a1a10';
      if (col) { x2.fillStyle = col; x2.fillRect(x * scale, y * scale, scale, scale); }
    }
    return (pxc[key] = c.toDataURL());
  }
  function px(kind, scale) {
    scale = scale || 3; if (/^(rock|paper|scissors|bomb|cherry|meteor|shuffle|inflate|reset|rotate)$/.test(kind)) return spx(kind, scale); var key = kind + scale; if (pxc[key]) return pxc[key];
    var n = kind === 'gear' ? 17 : 11, c = document.createElement('canvas'); c.width = c.height = n * scale; var g = c.getContext('2d'), m = (n - 1) / 2;
    function on(x, y) {
      var dx = x - m, dy = y - m, d = Math.sqrt(dx * dx + dy * dy);
      if (kind === 'gear') { if (d < 2.7) return false; if (d <= 5.6) return true; var ax = Math.abs(dx), ay = Math.abs(dy); return (d <= 7.9 && Math.min(ax, ay) <= 1.6) || (d <= 7.2 && Math.abs(ax - ay) <= 1.3); }
      return d <= 5.2;
    }
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      if (!on(x, y)) continue; var dx = x - m, dy = y - m, edge = !on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1) || !on(x, y + 1), lit = dx + dy < -1, col;
      if (kind === 'gear') col = edge ? '#6e1f47' : (lit ? '#ff9ec0' : '#e0508f'); else col = edge ? '#b3841f' : (dx * dx + dy * dy < 3 && Math.abs(dx) < 1 ? '#d9a21f' : (lit ? '#fff0a0' : '#ffd24a'));
      g.fillStyle = col; g.fillRect(x * scale, y * scale, scale, scale);
    }
    return (pxc[key] = c.toDataURL());
  }
  return { make: make, px: px, ids: Object.keys(D) };
})();
