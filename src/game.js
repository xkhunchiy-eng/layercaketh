/* เกมหลัก: ไต่เค้ก 3 ชั้น 2 วง ผลัดกันทอยเต๋า เลือกทิศหลังทอย ซื้อเชอร์รี่ 3 รอบ
   ลอจิกล้วน (ไม่แตะ DOM/เครือข่าย) ให้เครื่องเจ้าของห้องเป็นผู้ตัดสิน */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CakeGame = factory();
})(typeof self !== 'undefined' ? self : globalThis, function () {
  'use strict';

  var Board = typeof CakeBoard !== 'undefined' ? CakeBoard : require('./board.js');
  var G = Object.freeze({
    TOP: Board.TOP, ROUNDS: 3, CHERRY_PRICE: 90, SALE_PRICE: 70, LIFT_COST: 15, LIFT_COSTS: [15, 25, 30], DOOM_TURNS: 5, DOOM_END_D: 6.2, DOOM_RESPAWN: 5, AUC_TIME: 10, AUC_START: 5, AUC_INC: [5, 10, 15], RPS_WINS: 2, RPS_MAX: 5, DOOM_D: { meteor: 8.2, shuffle: 8.0, inflate: 7.2, reset: 8.0, rotate: 8.4 }, CHERRY_POINTS: 10, START_COINS: 10,
    COIN_GAIN: 3, COIN_LOSS: 8, MINI_REWARDS: [12, 8, 5, 2], MINI_REWARDS_2: [15, 5], MINI_REWARDS_3: [13, 8, 3], RICH_BONUS: 3, AWARD_COUNT: 12,
    DICE_TIME: 2.5, RESULT_TIME: 3.6, CHERRY_TIME: 86400, CHERRY_ANIM: 4.5, PREP_TIME: 40, TURN_TIME: 86400, SHOP_TIME: 86400, INTRO_TIME: 27, INTRO_FAST: 17, STEP_TIME: 0.5,
    COUNTS: { coin: 22, minus: 12, mystery: 12, shop: 4, witch: 2, duel: 3 }, STAIRS_PER_TIER: 1, DIR_TIME: 86400, ROT_TIME: 6.5, WITCH_COST: 30, WITCH_CHANCE: 0.1, WITCH_BOMB: 20, DUEL_STAKE: 20, RPS_TIME: 86400,
    FIRE_LOSS: 12, FIRE_PASS: 6, FIRE_PER_EVENT: [4, 3, 3], FIRE_MAX: 24, INFL_STEP: 0.2, INFL_MAX: 3, ROCKET_STEPS: 10, ROCKET_HIT: 10   // ที่เหลือเป็นช่องธรรมดา
  });
  var SHORT = { TURN_TIME: 25, SHOP_TIME: 30, CHERRY_TIME: 20, DIR_TIME: 15, RPS_TIME: 12, AUC_TIME: 10 };   // ใช้เฉพาะการทดสอบ/จำลอง (Game.shortTimers = true) ของจริงไม่จำกัดเวลาคิด
  var AWARDS = [   // คลังรางวัลโบนัสตอนจบเกม: สุ่มมาประกาศ 5 รางวัล แต้มต่างกัน (แต้มสูงประกาศท้ายๆ)
    { id: 'rich', name: 'เศรษฐีเหรียญ', icon: '💰', desc: 'มีเหรียญเหลือมากที่สุดตอนจบเกม', unit: 'เหรียญ', pts: [8, 14] },
    { id: 'win', name: 'แชมป์มินิเกม', icon: '🏅', desc: 'ได้ที่ 1 ในมินิเกมมากที่สุด', unit: 'ครั้ง', pts: [8, 14] },
    { id: 'thief', name: 'จอมโจรเหรียญ', icon: '🦹', desc: 'ขโมยเหรียญจากเพื่อนได้มากที่สุด', unit: 'เหรียญ', pts: [6, 12] },
    { id: 'earned', name: 'นักล่าเหรียญ', icon: '🤑', desc: 'หาเหรียญได้รวมมากที่สุดตลอดเกม', unit: 'เหรียญ', pts: [6, 12] },
    { id: 'prank', name: 'จอมแกล้ง', icon: '😈', desc: 'ใช้ไอเทมแกล้งเพื่อนมากที่สุด', unit: 'ครั้ง', pts: [6, 12] },
    { id: 'trap', name: 'เหยื่อกับดัก', icon: '🪤', desc: 'เหยียบครีมลื่นและช่องโดนหักมากที่สุด', unit: 'ครั้ง', pts: [5, 10] },
    { id: 'target', name: 'เป้าหมายยอดนิยม', icon: '🎯', desc: 'โดนเพื่อนใช้ไอเทมแกล้งมากที่สุด', unit: 'ครั้ง', pts: [5, 10] },
    { id: 'loser', name: 'ขวัญใจท้ายตาราง', icon: '😭', desc: 'จบมินิเกมอันดับท้ายสุดมากที่สุด', unit: 'ครั้ง', pts: [5, 10] },
    { id: 'sent', name: 'เกือบได้เชอร์รี่', icon: '🥲', desc: 'ไปถึงยอดเค้กแต่เหรียญไม่พอมากที่สุด', unit: 'ครั้ง', pts: [5, 10] },
    { id: 'lost', name: 'ผู้ใจบุญบริจาคเหรียญ', icon: '💸', desc: 'เสียเหรียญไปมากที่สุดตลอดเกม', unit: 'เหรียญ', pts: [5, 10] },
    { id: 'items', name: 'นักใช้ไอเทม', icon: '🎒', desc: 'ใช้ไอเทมมากที่สุด', unit: 'ครั้ง', pts: [4, 8] },
    { id: 'pips', name: 'เต๋าเทพ', icon: '🎲', desc: 'ทอยได้แต้มรวมสูงที่สุด', unit: 'แต้ม', pts: [4, 8] },
    { id: 'shop', name: 'ขาประจำร้านค้า', icon: '🛍️', desc: 'ซื้อของในร้านมากที่สุด', unit: 'ชิ้น', pts: [4, 8] },
    { id: 'ones', name: 'ดวงซวยเลขหนึ่ง', icon: '1️⃣', desc: 'ทอยเต๋าธรรมดาได้เลข 1 มากที่สุด', unit: 'ครั้ง', pts: [6, 12] },
    { id: 'sixes', name: 'ราชาเลขหก', icon: '6️⃣', desc: 'ทอยเต๋าธรรมดาได้เลข 6 มากที่สุด', unit: 'ครั้ง', pts: [6, 12] },
    { id: 'back', name: 'นักถอยหลัง', icon: '⏪', desc: 'โดนถอยหลังรวมมากที่สุด', unit: 'ช่อง', pts: [6, 12] },
    { id: 'meet', name: 'เพื่อนซี้ตัวติด', icon: '👯', desc: 'ไปหยุดช่องเดียวกับเพื่อนมากที่สุด', unit: 'ครั้ง', pts: [6, 12] },
    { id: 'broke', name: 'กระเป๋าแห้ง', icon: '🪹', desc: 'เริ่มตาโดยไม่มีเหรียญสักอันมากที่สุด', unit: 'ครั้ง', pts: [5, 10] },
    { id: 'frozen', name: 'ตู้เย็นเคลื่อนที่', icon: '🧊', desc: 'โดนแช่แข็งมากที่สุด', unit: 'ครั้ง', pts: [5, 10] },
    { id: 'peak', name: 'ยอดเศรษฐีชั่วคราว', icon: '👑', desc: 'เคยถือเหรียญพร้อมกันมากที่สุดช่วงใดช่วงหนึ่ง', unit: 'เหรียญ', pts: [6, 12] },
    { id: 'streak', name: 'ชนะรัวๆ', icon: '🔥', desc: 'ชนะมินิเกมติดต่อกันนานที่สุด', unit: 'เกมติด', pts: [8, 14] },
    { id: 'mgcoins', name: 'เศรษฐีมินิเกม', icon: '🎰', desc: 'ได้เหรียญจากมินิเกมรวมมากที่สุด', unit: 'เหรียญ', pts: [6, 12] },
    { id: 'mystery', name: 'นักผจญภัย', icon: '❓', desc: 'ลงช่องปริศนามากที่สุด', unit: 'ครั้ง', pts: [4, 8] },
    { id: 'climb', name: 'นักปีนเค้ก', icon: '🧗', desc: 'ขึ้นลิฟต์ขนมมากที่สุด', unit: 'ครั้ง', pts: [6, 12] },
    { id: 'summit', name: 'ผู้พิชิตยอดเค้ก', icon: '🏔️', desc: 'ขึ้นไปยืนบนยอดเค้กมากที่สุด', unit: 'ครั้ง', pts: [7, 13] },
    { id: 'fire', name: 'ดาวตกเลือกแล้ว', icon: '☄️', desc: 'หยุดบนช่องไฟอุกกาบาตมากที่สุด', unit: 'ครั้ง', pts: [6, 12] },
    { id: 'doom', name: 'ผู้เรียกหายนะ', icon: '🌋', desc: 'ลงช่องหายนะจนเกิดเหตุการณ์สุดอลหม่านมากที่สุด', unit: 'ครั้ง', pts: [6, 12] },
    { id: 'rpsw', name: 'เซียนเป่ายิงฉุบ', icon: '✌️', desc: 'ชนะดวลเป่ายิงฉุบมากที่สุด', unit: 'ครั้ง', pts: [6, 12] },
    { id: 'rpsl', name: 'หินแพ้กระดาษ', icon: '📄', desc: 'แพ้ดวลเป่ายิงฉุบมากที่สุด', unit: 'ครั้ง', pts: [5, 10] },
    { id: 'duels', name: 'นักท้าดวลตัวยง', icon: '🥊', desc: 'อยู่ในศึกท้าดวลมากที่สุด', unit: 'ครั้ง', pts: [5, 10] },
    { id: 'witch', name: 'ลูกค้าสุดเสี่ยงของแม่มด', icon: '🧙', desc: 'เซ็นสัญญากับแม่มดขนมมากที่สุด', unit: 'ครั้ง', pts: [6, 12] },
    { id: 'aucbid', name: 'มือประมูลสายโหด', icon: '🔨', desc: 'ยกราคาประมูลเชอร์รี่มากที่สุด', unit: 'ครั้ง', pts: [6, 12] },
    { id: 'auclose', name: 'ใจเสาะตอนประมูล', icon: '🏳️', desc: 'ถอนตัวจากการประมูลมากที่สุด', unit: 'ครั้ง', pts: [5, 10] },
    { id: 'aucwin', name: 'ราชาประมูล', icon: '🏆', desc: 'ชนะการประมูลเชอร์รี่มากที่สุด', unit: 'ครั้ง', pts: [8, 14] },
    { id: 'bigd', name: 'สายเต๋าใหญ่', icon: '🎯', desc: 'ใช้เต๋าลูกใหญ่ (12 หน้า/20 หน้า/ยักษ์) มากที่สุด', unit: 'ครั้ง', pts: [5, 10] },
    { id: 'smalld', name: 'สายเดินจิ๋ว', icon: '🐜', desc: 'ใช้เต๋าเดินสั้น (4 หน้า/ช้า) มากที่สุด', unit: 'ครั้ง', pts: [4, 8] },
    { id: 'rocket', name: 'นักบินพลุ', icon: '🎆', desc: 'ขี่พลุพุ่งชนเพื่อนมากที่สุด', unit: 'ครั้ง', pts: [6, 12] },
    { id: 'hooked', name: 'ปลาติดเบ็ด', icon: '🎣', desc: 'โดนเบ็ดตกปลาเกี่ยวมากที่สุด', unit: 'ครั้ง', pts: [5, 10] },
    { id: 'hoard', name: 'กระเป๋ารกไอเทม', icon: '🧳', desc: 'ถือไอเทมที่ยังไม่ได้ใช้ค้างตอนจบมากที่สุด', unit: 'ชิ้น', pts: [4, 8] },
    { id: 'spent', name: 'ขาช้อปมือเติบ', icon: '🛒', desc: 'ใช้เหรียญซื้อของและเชอร์รี่รวมมากที่สุด', unit: 'เหรียญ', pts: [5, 10] },
    { id: 'think', name: 'เต่าทะเลนักคิด', icon: '🐢', desc: 'ใช้เวลาคิดก่อนเดินนานที่สุด (เพื่อนหลับไปแล้ว)', unit: 'วิ', pts: [5, 10] },
    { id: 'rps0', name: 'หัวหินดื้อด้าน', icon: '🪨', desc: 'ออกหินในศึกเป่ายิงฉุบมากที่สุด (ไม่คิดอะไรเลย)', unit: 'ครั้ง', pts: [4, 8] },
    { id: 'rps2', name: 'กรรไกรคมกริบ', icon: '✂️', desc: 'ออกกรรไกรในศึกเป่ายิงฉุบมากที่สุด', unit: 'ครั้ง', pts: [4, 8] },
    { id: 'gamble', name: 'สายมูเตลู', icon: '🔮', desc: 'ใช้เต๋าเสี่ยงดวงมากที่สุด ฟ้าลิขิต', unit: 'ครั้ง', pts: [5, 10] },
    { id: 'dither', name: 'ลังเลตลอดกาล', icon: '🤔', desc: 'ปฏิเสธลิฟต์หรือแม่มดมากที่สุด (กลัวอะไรเหรอ)', unit: 'ครั้ง', pts: [4, 8] },
    { id: 'witchbomb', name: 'แม่มดชอบแกล้ง', icon: '💥', desc: 'โดนแม่มดระเบิดใส่มากที่สุด แต่ก็ยังกลับไปหาอีก', unit: 'ครั้ง', pts: [5, 10] },
    { id: 'rep', name: 'เต๋าติดลูปซ้ำซาก', icon: '🔁', desc: 'ทอยได้แต้มซ้ำเลขเดิมสองครั้งติดมากที่สุด', unit: 'ครั้ง', pts: [5, 10] },
    { id: 'pioneer', name: 'ผู้กล้าลิฟต์ตัวแรก', icon: '🚀', desc: 'เป็นคนแรกของเกมที่กล้าขึ้นลิฟต์ขนม', unit: 'เกียรติยศ', pts: [4, 8], f: function (g, sl) { return g.stats.pioneer[sl]; } },
    { id: 'longname', name: 'ชื่อยาวเป็นพรวน', icon: '📛', desc: 'ชื่อผู้เล่นยาวที่สุด (ผู้ประกาศอ่านลิ้นพันกัน)', unit: 'ตัวอักษร', pts: [3, 7], f: function (g, sl) { return String(g.names[sl] || '').length; } },
    { id: 'lucky7', name: 'เลขเด็ดเลขท้าย 7', icon: '🍀', desc: 'จบเกมโดยมีเหรียญลงท้ายด้วยเลข 7 พอดี', unit: 'เหรียญ', pts: [5, 10], f: function (g, sl) { return g.coins[sl] % 10 === 7 ? g.coins[sl] : 0; } },
    { id: 'empty', name: 'กระเป๋าเกลี้ยงเกลา', icon: '🕳️', desc: 'จบเกมโดยไม่มีเหรียญเหลือสักอัน (ใช้ชีวิตคุ้มมาก)', unit: 'ใช่', pts: [4, 8], f: function (g, sl) { return g.coins[sl] === 0 ? 1 : 0; } },
    { id: 'grounded', name: 'ติดดินที่สุด', icon: '🌱', desc: 'ไม่เคยขึ้นลิฟต์เลยทั้งเกม เดินด้วยขาตัวเองล้วนๆ', unit: 'ใช่', pts: [4, 8], f: function (g, sl) { return g.stats.climb[sl] === 0 ? 1 : 0; } },
    { id: 'pocket', name: 'มือสะอาดไร้ไอเทม', icon: '🎁', desc: 'ใช้ไอเทมน้อยสุดแต่ยังได้แต้ม (ประหยัดหรือลืมกดก็ไม่รู้)', unit: 'ใช่', pts: [3, 7], f: function (g, sl) { return g.stats.items[sl] === 0 ? 1 : 0; } },
    { id: 'poorwin', name: 'จนแต่โก้', icon: '🧢', desc: 'ชนะมินิเกมได้บ่อยแต่เหรียญในกระเป๋าน้อยที่สุดในวง', unit: 'ใช่', pts: [5, 10], f: function (g, sl) { var mn = Math.min.apply(null, g.slots.map(function (x) { return g.coins[x.slot]; })); return g.coins[sl] === mn && g.stats.win[sl] > 0 ? 1 : 0; } },
    { id: 'second', name: 'รองแชมป์ตลอดกาล', icon: '🥈', desc: 'จบมินิเกมอันดับ 2 มากที่สุด', unit: 'ครั้ง', pts: [5, 10] }
  ];

  function tm(k) { return Game.shortTimers ? SHORT[k] : G[k]; }

  // รายการไอเทม: kind d=เต๋าพิเศษ(ใช้กับตัวเอง) p=แกล้งเพื่อน c=เหรียญ  target=ต้องเลือกเป้าหมาย
  var ITEMS = {
    double:  { name: 'เต๋าคู่', kind: 'd', price: 16, desc: 'ทอย 2 ลูกบวกกัน (2-12)' },
    giant:   { name: 'เต๋ายักษ์', kind: 'd', price: 20, desc: 'ได้แต้ม 4-10' },
    slow:    { name: 'เต๋าช้า', kind: 'd', price: 8, desc: 'ได้แต้ม 1-3 คุมระยะแม่นๆ' },
    lock:    { name: 'เต๋าล็อกเลข', kind: 'd', price: 16, desc: 'ได้แต้ม 6 แน่นอน' },
    gamble:  { name: 'เต๋าเสี่ยงดวง', kind: 'd', price: 10, desc: 'ออก 0 หรือ 10 เท่านั้น' },
    triple:  { name: 'เต๋าสามลูก', kind: 'd', price: 28, desc: 'ทอย 3 ลูก รวมแต้ม 2 ลูกที่สูงสุด (2-12)' },
    d4:      { name: 'เต๋า 4 หน้า', kind: 'd', price: 6, desc: 'ได้แต้ม 1-4 เดินสั้นๆ คุมระยะ' },
    d8:      { name: 'เต๋า 8 หน้า', kind: 'd', price: 14, desc: 'ได้แต้ม 1-8' },
    d12:     { name: 'เต๋า 12 หน้า', kind: 'd', price: 22, desc: 'ได้แต้ม 1-12' },
    d20:     { name: 'เต๋า 20 หน้า', kind: 'd', price: 34, desc: 'ได้แต้ม 1-20 ลุ้นพุ่งไกลสุดๆ' },
    swap:    { name: 'ปืนสลับที่', kind: 'p', price: 38, target: true, desc: 'สลับตำแหน่งกับคนที่เลือก' },
    steal:   { name: 'ขโมยเหรียญ', kind: 'p', price: 26, target: true, desc: 'ขโมย 20 เหรียญจากคนที่เลือก' },
    slip:    { name: 'ครีมลื่น', kind: 'p', price: 13, desc: 'วางกับดักบนช่องที่ยืน คนอื่นที่เหยียบถอยหลัง 3 ช่อง' },
    freeze:  { name: 'แช่แข็ง', kind: 'p', price: 26, target: true, desc: 'เป้าหมายข้ามการทอยครั้งถัดไป' },
    magnet:  { name: 'แม่เหล็กดูดเหรียญ', kind: 'c', price: 30, desc: 'ดูดเหรียญจากทุกคนที่เหลือคนละ 12' },
    rocket:  { name: 'พลุพุ่ง', kind: 'd', price: 32, desc: 'ใช้แทนเต๋า ขี่พลุพุ่ง 10 ช่องตามวง เลือกซ้าย/ขวา ชนเพื่อนระหว่างทางแย่ง 10 เหรียญ (ไม่เก็บเหรียญ/กับดักระหว่างทาง)' },
    hook:    { name: 'เบ็ดตกปลา', kind: 'p', price: 34, target: true, desc: 'เกี่ยวเพื่อน (อยู่ห่างชั้นเราไม่เกิน 1 ชั้น) มายืนช่องเดียวกัน และโดนผลของช่องนี้ด้วย' },
    pick:    { name: 'ล้วงไอเทม', kind: 'p', price: 36, target: true, desc: 'สุ่มขโมยไอเทม 1 ชิ้นจากเป้าหมาย' },
    ringturn:{ name: 'รูบิกป่วนวง', kind: 'p', price: 24, desc: 'บิดรูบิกทั้งกระดาน 1 ครั้ง! ทุกวงหมุนไม่เท่ากัน ทุกคนและช่องพิเศษหมุนตามไปด้วย' },
    ticket:  { name: 'ตั๋วทอง', kind: 'c', price: 12, desc: 'เหรียญรางวัลมินิเกมครั้งถัดไปคูณ 2 (ได้อย่างน้อย 16)' }
  };
  var ITEM_IDS = Object.keys(ITEMS);
  var MAX_ITEMS = 4;

  // เหตุการณ์ประจำรอบ: สุ่มกฎพิเศษทั้งบอร์ดต้นรอบ (4 รอบไม่ซ้ำกัน)
  var ROUND_EVENTS = [
    { id: 'fest', name: 'เทศกาลเหรียญ', desc: 'ช่องเหรียญได้เหรียญ x2 ตลอดรอบนี้', icon: '🪙' },
    { id: 'tax', name: 'ด่านภาษีเข้ม', desc: 'ช่องโดนหักเสียเหรียญ x2 ตลอดรอบนี้', icon: '💸' },
    { id: 'mgbonus', name: 'มินิเกมจัดหนัก', desc: 'เหรียญรางวัลมินิเกมเพิ่ม 50% ตลอดรอบนี้', icon: '🎮' },
    { id: 'sale', name: 'เชอร์รี่ลดราคา', desc: 'เชอร์รี่ลดเหลือ 70 เหรียญ ตลอดรอบนี้', icon: '🍒' },
    { id: 'lucky', name: 'วันโชคดี', desc: 'ช่องปริศนาออกแต่เรื่องดีๆ ตลอดรอบนี้', icon: '🍀' },
    { id: 'unlucky', name: 'วันโชคร้าย', desc: 'ช่องปริศนาออกแต่เรื่องซวยๆ ตลอดรอบนี้', icon: '🌧️' },
    { id: 'rain', name: 'ฝนไอเทม', desc: 'ทุกคนได้ไอเทมสุ่มคนละ 1 ชิ้นตอนเริ่มรอบ (ถ้าช่องไม่เต็ม)', icon: '🎁' }
  ];
  var REV = {}; ROUND_EVENTS.forEach(function (e) { REV[e.id] = e; });
  var GOOD_EVT = { coins: 1, wind: 1, treat: 1, gift: 1 }, BAD_EVT = { spill: 1, slide: 1, tax: 1, thief: 1 };

  // เหตุการณ์ช่องปริศนา (น้ำหนักเท่ากันทุกอย่าง)
  var EVENTS = [
    { id: 'coins', name: 'เหรียญตกจากฟ้า', desc: 'ได้เหรียญ +10' },
    { id: 'spill', name: 'ครีมหกใส่กระเป๋า', desc: 'เสียเหรียญ -8' },
    { id: 'wind', name: 'ลมพัดหลัง', desc: 'ก้าวหน้า 3 ช่อง' },
    { id: 'slide', name: 'ลื่นล้ม', desc: 'ถอยหลัง 3 ช่อง' },
    { id: 'treat', name: 'แจกขนม', desc: 'ทุกคนได้เหรียญ +2' },
    { id: 'gift', name: 'ของขวัญลึกลับ', desc: 'ได้ไอเทมสุ่ม 1 ชิ้น (ถ้าช่องเต็มก็ไม่ได้อะไร)' },
    { id: 'thief', name: 'โจรขนม', desc: 'ขโมย 6 เหรียญจากคนสุ่ม' },
    { id: 'tax', name: 'ภาษีหวาน', desc: 'ทุกคนเสียเหรียญ -2' }
  ];

  function Game(slots, opts) {
    opts = opts || {};
    this.rng = opts.rng || Math.random;
    this.onChange = opts.onChange || function () {};
    this.rounds = Math.min(6, Math.max(1, (opts.rounds | 0) || G.ROUNDS));
    var pr = Game.recommendPrices(slots.length, this.rounds, 0); if (opts.prices) pr = opts.prices;
    this.cherryPrice = pr.cherry; this.salePrice = pr.sale; this.liftCosts = pr.lifts;   // จำนวนรอบ (เชอร์รี่ที่ต้องซื้อจนจบเกม) เจ้าของห้องเลือกได้
    this.slots = slots.slice();              // [{slot,name}]
    this.names = {};
    var self = this;
    this.slots.forEach(function (s) { self.names[s.slot] = s.name; });
    this.coins = [0, 0, 0, 0]; this.points = [0, 0, 0, 0]; this.pos = [0, 0, 0, 0];
    this.items = [[], [], [], []]; this.mod = [null, null, null, null];
    this.stats = {}; ['trap', 'target', 'loser', 'win', 'earned', 'lost', 'items', 'pips', 'shop', 'prank', 'thief', 'mystery', 'sent', 'ones', 'sixes', 'back', 'meet', 'broke', 'frozen', 'peak', 'streak', 'mgcoins', 'cur'].concat(['think', 'rps0', 'rps2', 'gamble', 'dither', 'witchbomb', 'rep', 'pioneer']).concat(['climb', 'fire', 'doom', 'rpsw', 'rpsl', 'witch', 'aucbid', 'auclose', 'bigd', 'smalld', 'rocket', 'hoard', 'spent', 'duels', 'second', 'hooked', 'summit', 'aucwin']).forEach(function (k) { self.stats[k] = [0, 0, 0, 0]; }); this.final = null;
    this.lastDice = null; this.witchSlot = -1; this.duel = null;
    this.skip = [0, 0, 0, 0]; this.ticket = [false, false, false, false]; this.useFx = { seq: 0, slot: -1, id: '', target: -1 };
    this.slots.forEach(function (s) { self.coins[s.slot] = G.START_COINS; });
    this.fire = {}; this.fireList = []; this.fireBorn = {}; this.inflList = []; this.cycle = 0; this.infl = 0; this.doomBy = -1;   // ช่องหายนะ: ช่องไฟอุกกาบาต (ถาวรทั้งเกม) และระดับราคาแพงขึ้น
    this.revDeck = this._shuffle(ROUND_EVENTS.map(function (e) { return e.id; })); this.rev = this.revDeck.pop(); this.price = this._calcPrice();
    this.round = 1; this.cherries = 0; this.cn = [0, 0, 0, 0]; this.buyer = -1;
    this.order = this._shuffle(this.slots.map(function (s) { return s.slot; }));
    this.turn = 0; this.stairs = {}; this.layout = this._makeLayout(); this.traps = {}; this.pend = null; this.rotEv = { seq: 0, k: [0, 0, 0, 0, 0, 0] };
    this.shop = null; this.mg = null; this.lastMg = null; this.mgDeck = []; this.minis = opts.minis || (typeof CakeMini !== 'undefined' ? CakeMini.GAMES : null);
    this.sharedDefs = opts.shared || (typeof CakeShared !== 'undefined' ? CakeShared.GAMES : null);
    this.sim = null; this.mgT = 0; this.simEnd = 0;
    this.useIntro = !!opts.intro; this.skips = {};
    this.phase = 'roll'; this.timer = tm('TURN_TIME'); this.next = null;
    this.last = { seq: 0, slot: -1, v: 0, from: 0, to: 0, back: false, via: -1 };
    this.msg = 'เริ่มเกม! รอบที่ 1 · ' + REV[this.rev].name + ': ' + REV[this.rev].desc; this.msgSeq = 1;
    this.results = null; this.winners = [];
    this._roundStart();
    if (this.useIntro) { this.phase = 'intro'; this.timer = G.INTRO_TIME; this.msg = 'เริ่มเกม! ดูว่ารอบนี้เค้กสุ่มอะไรไว้ตรงไหน'; }
  }

  Game.prototype._shuffle = function (a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(this.rng() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  };
  Game.prototype._pick = function (a) { return a[Math.floor(this.rng() * a.length) % a.length]; };
  Game.prototype._d6 = function () { return 1 + Math.floor(this.rng() * 6); };

  Game.prototype._makeLayout = function () {
    this.doomSpent = undefined; this.doomAt = undefined;
    var self = this, k, i, t;
    // ลิฟต์: ชั้นละ 1 จุด (ชั้นล่างและชั้นกลาง) อยู่ช่องไหนของชั้นก็ได้ ยกเว้นช่องที่ลิฟต์ปล่อยคนลงมา
    this.stairs = {};
    for (t = 0; t < Board.NT; t++) {
      var lo = Board.BASE[t], cnt = Board.NO[t] + Board.NI[t], q;
      do { q = lo + Math.floor(this.rng() * cnt); } while (q === lo);
      this.stairs[q] = 1;
    }
    var pool = [], free = [];
    for (k in G.COUNTS) for (i = 0; i < G.COUNTS[k]; i++) pool.push(k);
    for (i = 1; i < G.TOP; i++) if (!this.stairs[i] && i !== Board.BASE[1] && i !== Board.BASE[2]) free.push(i);
    pool = this._shuffle(pool); free = this._shuffle(free);
    var lay = []; for (i = 0; i <= G.TOP; i++) lay.push('plain');
    pool.forEach(function (ty, j) { if (j < free.length) lay[free[j]] = ty; });
    // ช่องหายนะ: ชั้น 1 และ 2 ชั้นละ 1 "ประตู" = 2 ช่องคู่ (วงนอก+วงใน) อยู่มุมเดียวกัน ปิดทางเดินวนทั้งชั้น เดินผ่านก็โดน
    this._shuffle([0, 1]).slice(0, 1).forEach(function (tr) {
      var cols = [], k; for (k = 0; k < Board.NO[tr]; k++) { var o = Board.BASE[tr] + k, ii2 = Board.BASE[tr] + Board.NO[tr] + k; if (free.indexOf(o) >= 0 && free.indexOf(ii2) >= 0) cols.push(k); }
      if (cols.length) { var kc = cols[Math.floor(self.rng() * cols.length)]; lay[Board.BASE[tr] + kc] = 'doom'; lay[Board.BASE[tr] + Board.NO[tr] + kc] = 'doom'; }
    });
    lay[0] = 'start'; lay[G.TOP] = 'cherry';
    Object.keys(this.fire).forEach(function (n) { n = +n; if (lay[n] !== 'doom' && lay[n] !== 'start' && lay[n] !== 'cherry') lay[n] = 'fire'; });   // รอยอุกกาบาตอยู่ข้ามรอบ
    return lay;
  };

  /* ราคาแนะนำของเชอร์รี่/ลิฟต์ ตามจำนวนผู้เล่นและจำนวนรอบ (ค่าประมาณจากการจำลอง ไม่ใช่ค่าที่วัดจากการเล่นจริง)
     k = ขั้นที่เจ้าของห้องปรับ −5..+5 (ขั้นละ 10% จากค่าแนะนำ) k=0 คือค่ากลาง/ค่าแนะนำ */
  Game.recommendPrices = function (n, rounds, kc, kl) {   // kc = ช่องแถบเชอร์รี่, kl = ช่องแถบลิฟต์ (−2..+2, 0 = ค่าแนะนำ ช่องละ 20%)
    n = Math.max(2, Math.min(4, n | 0 || 2)); rounds = Math.max(1, Math.min(6, rounds | 0 || 2));
    kc = Math.max(-2, Math.min(2, kc | 0)); kl = Math.max(-2, Math.min(2, kl | 0));
    var pf = { 2: 0.9, 3: 0.95, 4: 1 }[n], rf = [0, 0.85, 1, 1, 1.05, 1.1, 1.15][rounds], f = pf * rf, fc = f * (1 + 0.2 * kc), fl = f * (1 + 0.2 * kl);
    function r5(x) { return Math.max(5, Math.round(x / 5) * 5); }
    return { cherry: r5(G.CHERRY_PRICE * fc), sale: r5(G.SALE_PRICE * fc), lifts: G.LIFT_COSTS.map(function (c) { return Math.max(3, Math.round(c * fl)); }) };
  };
  Game.prototype._calcPrice = function () { return Math.round((this.rev === 'sale' ? this.salePrice : this.cherryPrice) * (1 + G.INFL_STEP * this.infl)); };
  Game.prototype.itemPrice = function (id) { return Math.round(ITEMS[id].price * (1 + G.INFL_STEP * this.infl)); };
  Game.prototype._roundStart = function () {
    var self = this;
    this.price = this._calcPrice();
    if (this.rev === 'rain') this.slots.forEach(function (s) { self._giveItem(s.slot, self._pick(ITEM_IDS)); });
  };
  Game.prototype._peak = function () { var self = this; this.slots.forEach(function (x) { if (self.coins[x.slot] > self.stats.peak[x.slot]) self.stats.peak[x.slot] = self.coins[x.slot]; }); };
  Game.prototype._say = function (m) { this.msg = m; this.msgSeq++; };
  Game.prototype.current = function () { return this.phase === 'roll' ? this.order[this.turn] : -1; };
  Game.prototype._others = function (slot) { return this.order.filter(function (s) { return s !== slot; }); };
  Game.prototype._addCoins = function (slot, n) { var o = this.coins[slot]; this.coins[slot] = Math.max(0, o + n); var d = this.coins[slot] - o; if (d > 0) this.stats.earned[slot] += d; else this.stats.lost[slot] -= d; };
  Game.prototype._take = function (from, to, n) { var t = Math.min(n, this.coins[from]); this.coins[from] -= t; this.coins[to] += t; this.stats.lost[from] += t; this.stats.earned[to] += t; this.stats.thief[to] += t; return t; };
  Game.prototype._giveItem = function (slot, id) {
    if (this.items[slot].length >= MAX_ITEMS) return false;
    this.items[slot].push(id); return true;
  };

  /* ---------- ใช้ไอเทม (ก่อนทอย ในตาตัวเองเท่านั้น) ---------- */
  Game.prototype.useItem = function (slot, idx, target) {
    if (this.phase !== 'roll' || this.order[this.turn] !== slot) return false;
    var list = this.items[slot];
    if (typeof idx !== 'number' || idx < 0 || idx >= list.length || idx !== Math.floor(idx)) return false;
    var id = list[idx], it = ITEMS[id], name = this.names[slot], t = -1;
    if (it.kind === 'd' && this.mod[slot]) { this._say('เลือกเต๋าพิเศษได้เพียง 1 ลูกต่อตา'); this.onChange(); return false; }
    var rtSlot = -1, rdir = 1;
    if (it.ringTarget) {
      if (typeof target !== 'number') return false; rtSlot = target >> 1; rdir = (target & 1) ? 1 : -1;
      if (this.order.indexOf(rtSlot) < 0 || this.pos[rtSlot] >= G.TOP) return false;
    }
    if (it.target) {
      var cands = this._others(slot);
      if (!cands.length) { this._say('ไม่มีเพื่อนให้ใช้ ' + it.name); this.onChange(); return false; }
      t = cands.indexOf(target) >= 0 ? target : (cands.length === 1 ? cands[0] : -1);
      if (t < 0) return false;
      if ((id === 'swap' || id === 'hook') && this.pos[t] === G.TOP) { this._say(this.names[t] + ' อยู่บนยอดเค้กแล้ว ' + it.name + ' ไม่ได้'); this.onChange(); return false; }
      if (id === 'hook') {
        var ta = Board.tier(Math.min(this.pos[t], G.TOP - 1)), tb = Board.tier(Math.min(this.pos[slot], G.TOP - 1));
        if (Math.abs(ta - tb) > 1 || this.pos[t] === this.pos[slot]) { this._say('เกี่ยว ' + this.names[t] + ' ไม่ได้ (อยู่ห่างเกิน 1 ชั้น หรืออยู่ช่องเดียวกันแล้ว)'); this.onChange(); return false; }
      }
      if (id === 'pick' && !this.items[t].length) { this._say(this.names[t] + ' ไม่มีไอเทมให้ล้วง'); this.onChange(); return false; }
    }
    list.splice(idx, 1); this.useFx = { seq: this.useFx.seq + 1, slot: slot, id: id, target: t >= 0 ? t : (id === 'ringturn' ? slot : rtSlot) };
    this.stats.items[slot]++; if (id === 'swap' || id === 'steal' || id === 'freeze' || id === 'slip' || id === 'magnet') this.stats.prank[slot]++;
    if (t >= 0 && (id === 'swap' || id === 'steal' || id === 'freeze')) this.stats.target[t]++;
    var tn = t >= 0 ? this.names[t] : '', text = name + ' ใช้' + it.name;
    if (it.kind === 'd') {
      this.mod[slot] = id; this.lastDice = id;
      text += ' (ใช้กับการทอยครั้งนี้)';
    }
    else if (id === 'hook') {
      var oldp = this.pos[t], newp = this.pos[slot], c0h = this.coins.slice(), tlh = this.layout[newp];
      this.pos[t] = newp; this.stats.target[t]++; this.stats.hooked[t]++;
      if (tlh === 'coin') this._addCoins(t, G.COIN_GAIN * (this.rev === 'fest' ? 2 : 1));
      else if (tlh === 'minus') this._addCoins(t, -G.COIN_LOSS * (this.rev === 'tax' ? 2 : 1));
      else if (tlh === 'mystery') this._addCoins(t, this.rng() < 0.5 ? 10 : -8);
      text += ' เกี่ยว ' + tn + ' มาช่องเดียวกัน' + (tlh === 'coin' ? ' (ช่องเหรียญ)' : tlh === 'minus' ? ' (ช่องหักเหรียญ)' : tlh === 'mystery' ? ' (ช่องปริศนา)' : '');
      this.last = { seq: this.last.seq + 1, slot: t, v: 0, from: oldp, to: newp, back: false, via: -1, mod: '', dice: [1], dir: 0, path: [oldp], lifts: [], pre: true, p2: { nodes: [oldp, newp], lifts: [], mode: 'fly' }, steps: 0, cd: this.coins.map(function (c, i) { return c - c0h[i]; }), tile: (tlh === 'coin' || tlh === 'minus') ? tlh : null, evt: null, gift: null, hook: true };
    }
    else if (id === 'pick') {
      var gi = Math.floor(this.rng() * this.items[t].length), got = this.items[t].splice(gi, 1)[0]; this.stats.target[t]++; this.stats.thief[slot]++;
      this._giveItem(slot, got); text += ' ล้วง ' + ITEMS[got].name + ' จาก ' + tn; this.useFx.got = got;
    }
    else if (id === 'ringturn') {
      this._applyRot(this._randRotKs()); this.stats.prank[slot]++;
      text += ' หมุนเค้กทั้งกระดาน!';
      this.phase = 'busy'; this.next = 'again'; this.timer = 5.6;
    }
    else if (id === 'swap') { var tp = this.pos[t]; this.pos[t] = this.pos[slot]; this.pos[slot] = tp; text += ' สลับที่กับ ' + tn; this.last = { seq: this.last.seq + 1, slot: -1, v: 0, from: 0, to: 0, back: false, via: -1, teleport: true, path: [], lifts: [] }; }
    else if (id === 'steal') { var n = this._take(t, slot, 20); text += ' ขโมย ' + n + ' เหรียญจาก ' + tn; }
    else if (id === 'slip') { this.traps[this.pos[slot]] = slot; text += ' วางกับดักครีมไว้ที่ช่องนี้'; }
    else if (id === 'freeze') { this.skip[t]++; this.stats.frozen[t]++; text += ' ใส่ ' + tn + ' ข้ามตาถัดไป'; }
    else if (id === 'magnet') {
      var tot = 0, self = this; this._others(slot).forEach(function (o) { var g2 = self._take(o, slot, 12); tot += g2; if (g2 > 0) self.stats.target[o]++; });
      text += ' ดูดเหรียญได้รวม ' + tot;
    } else if (id === 'ticket') { this.ticket[slot] = true; text += ' มินิเกมถัดไปได้เหรียญ x2 (อย่างน้อย 16)'; }
    this._say(text); this.onChange();
    return true;
  };

  /* ---------- ทอยเต๋า แล้วเดินทีละก้าว (เลือกช่องข้างเคียงเอง) ---------- */
  Game.prototype.roll = function (slot, forced) {
    if (this.phase !== 'roll' || this.order[this.turn] !== slot) return false;
    var mod = this.mod[slot]; this.mod[slot] = null; if (mod === 'gamble') this.stats.gamble[slot]++;
    this._peak(); if (this.coins[slot] === 0) this.stats.broke[slot]++;
    if (mod === 'rocket' && this.pos[slot] < G.TOP) return this._rocketStart(slot, forced);
    var v, dv = null;
    if (mod === 'double') { var da = this._d6(), db = this._d6(); v = da + db; dv = [da, db]; }
    else if (mod === 'giant') v = 4 + Math.floor(this.rng() * 7);
    else if (mod === 'slow') v = 1 + Math.floor(this.rng() * 3);
    else if (/^d(4|8|12|20)$/.test(mod || '')) v = 1 + Math.floor(this.rng() * (+mod.slice(1)));
    else if (mod === 'lock') v = 6;
    else if (mod === 'gamble') v = this.rng() < 0.5 ? 0 : 10;
    else if (mod === 'triple') { var ta = this._d6(), tb = this._d6(), tc = this._d6(); v = ta + tb + tc - Math.min(ta, tb, tc); dv = [ta, tb, tc]; }
    else v = this._d6();
    if (!dv) dv = [Math.max(1, Math.min(6, v))];
    if (mod === 'd12' || mod === 'd20' || mod === 'giant') this.stats.bigd[slot]++; else if (mod === 'd4' || mod === 'slow') this.stats.smalld[slot]++;
    if (!mod) { this._lr = this._lr || {}; if (this._lr[slot] === v) this.stats.rep[slot]++; this._lr[slot] = v; }
    if (!mod) { if (v === 1) this.stats.ones[slot]++; else if (v === 6) this.stats.sixes[slot]++; }
    var id = (this.pend ? this.pend.id : 0) + 1 + Math.floor(this.rng() * 1000);
    var name = this.names[slot] + (mod ? ' (' + ITEMS[mod].name + ')' : '');
    if (v === 0) {
      var from = this.pos[slot];
      this.last = { seq: this.last.seq + 1, slot: slot, v: 0, from: from, to: from, back: false, via: -1, mod: mod || '', dice: dv, dir: 0, path: [from], lifts: [], pre: false, p2: null, steps: 0, cd: this.coins.map(function () { return 0; }), tile: null, evt: null, gift: null };
      this.next = 'turn'; this.phase = 'busy'; this.timer = G.DICE_TIME + 1.2; this._say(name + ' ทอยได้ 0 อยู่กับที่'); this.onChange(); return true;
    }
    this.pend = { slot: slot, v: v, left: v, mod: mod || '', dice: dv, id: id, visited: [this.pos[slot]], opts: [], queue: [], first: true };
    this._say(name + ' ทอยได้ ' + v + (forced ? ' (หมดเวลา ทอยให้อัตโนมัติ)' : '') + ' เลือกช่องที่จะเดิน');
    this._beginWalk();
    return true;
  };
  Game.prototype._rocketStart = function (slot, forced) {
    var rs = Board.ringSize(Board.ringOf(this.pos[slot])), steps = Math.min(G.ROCKET_STEPS, rs - 1);
    var id = (this.pend ? this.pend.id : 0) + 1 + Math.floor(this.rng() * 1000);
    this.pend = { slot: slot, v: steps, left: 1, mod: 'rocket', dice: [1], id: id, visited: [this.pos[slot]], opts: [], queue: [], first: true, rocket: true, steps: steps };
    this._say(this.names[slot] + ' จุดพลุ! เลือกทิศที่จะพุ่ง ' + steps + ' ช่อง' + (forced ? ' (หมดเวลา)' : ''));
    this.phase = 'walk'; this.timer = tm('DIR_TIME'); this.onChange(); return true;
  };
  Game.prototype.rocketGo = function (slot, d) {
    var p = this.pend; if (this.phase !== 'walk' || !p || !p.rocket || p.slot !== slot || (d !== 1 && d !== -1)) return false;
    var cur = this.pos[slot], path = [cur], k;
    for (k = 0; k < p.steps; k++) { cur = Board.ringStep(cur, d); path.push(cur); }
    p.first = true; p.queue = []; return this._doStep(slot, cur, path, d);
  };
  Game.prototype._opts = function (slot) {
    var p = this.pend, self = this, cur = this.pos[slot];
    return Board.neighbors(cur).filter(function (n) { return p.visited.indexOf(n) < 0 && !(n === G.TOP && self.coins[slot] < self.price); });
  };
  Game.prototype._beginWalk = function () {
    var p = this.pend; p.opts = this._opts(p.slot);
    if (!p.opts.length || p.left <= 0) { this.pend = null; return this._advance(); }
    this.phase = 'walk'; this.timer = tm('DIR_TIME'); this.onChange();
  };
  Game.prototype._resume = function () {
    var p = this.pend;
    if (p && p.left > 0 && p.queue && p.queue.length) {
      var nx = p.queue.shift();
      if (this._opts(p.slot).indexOf(nx) >= 0) return this._doStep(p.slot, nx);
      p.queue = [];
    }
    if (p && p.left > 0) return this._beginWalk();
    this.pend = null; this._advance();
  };
  Game.prototype._autoStep = function () {   // ใช้ตอนหมดเวลา / บอททดสอบ: เดินเข้าหาลิฟต์หรือเชอร์รี่
    var p = this.pend, cur = this.pos[p.slot], t = Board.tier(Math.min(cur, G.TOP - 1)), goals;
    goals = Object.keys(this.stairs).map(Number).filter(function (q) { return Board.tier(q) === t; });
    var d = Board.distTo(goals), best = p.opts[0], self = this;
    var rem = p.left - 1;   // ก้าวที่เหลือหลังก้าวนี้: พยายามให้ไปหยุดพอดีที่ลิฟต์ (ไม่เดินเลยลิฟต์)
    function sc(n) { var l = self.layout[n]; return (d[n] >= rem ? d[n] : (rem - d[n]) * 1.5) + (l === 'minus' ? 2.5 : l === 'fire' ? 4 : l === 'coin' ? -1.2 : 0); }
    p.opts.forEach(function (n) { if (sc(n) < sc(best)) best = n; });
    return best;
  };
  Game.prototype.step = function (slot, node) {
    var p = this.pend;
    if (this.phase !== 'walk' || !p || p.rocket || p.slot !== slot || p.opts.indexOf(node) < 0) return false;
    p.first = true; p.queue = []; return this._doStep(slot, node);
  };
  // วางเส้นทางทั้งหมดล่วงหน้า แล้วเดินรวดเดียว (ถ้าเจออีเวนต์กลางทางจะถามใหม่)
  Game.prototype.pathStep = function (slot, list) {
    var p = this.pend; if (this.phase !== 'walk' || !p || p.rocket || p.slot !== slot || !Array.isArray(list) || !list.length || list.length > p.left) return false;
    var seen = p.visited.slice(), cur = this.pos[slot], i;
    for (i = 0; i < list.length; i++) {
      var n = list[i] | 0; list[i] = n;
      if (seen.indexOf(n) >= 0 || Board.neighbors(cur).indexOf(n) < 0) return false;
      if (n === G.TOP && (i < list.length - 1 || this.coins[slot] < this.price)) return false;
      seen.push(n); cur = n;
    }
    p.first = true; p.queue = list.slice(1); return this._doStep(slot, list[0]);
  };
  Game.prototype._doStep = function (slot, to, rpath, rdir) {
    var p = this.pend, from = this.pos[slot], name = this.names[slot];
    var d = rdir || (Board.ringStep(from, 1) === to ? 1 : Board.ringStep(from, -1) === to ? -1 : 1);
    p.left--; p.visited.push(to); this.pos[slot] = to; this.stats.pips[slot] += rpath ? rpath.length - 1 : 1;
    var c0 = this.coins.slice(); this._evt = null; this._gift = null;
    var hitTxt = '';
    if (rpath) {
      var hitN = {}, selfR = this;
      rpath.slice(1).forEach(function (nd) { selfR._others(slot).forEach(function (o) { if (selfR.pos[o] === nd && !hitN[o]) { hitN[o] = 1; var tk2 = selfR._take(o, slot, G.ROCKET_HIT); selfR.stats.rocket[slot]++; selfR.stats.target[o]++; hitTxt += ' ชน ' + selfR.names[o] + ' ได้ ' + tk2; } }); });
    }
    var ev = { seq: this.last.seq + 1, slot: slot, v: p.v, from: from, to: to, back: false, via: -1, mod: p.mod, dice: p.dice, dir: d, path: rpath || [from, to], lifts: [], pre: true, p2: null, step: true, left: p.left, cont: !p.first, fast: !!rpath };
    p.first = false; var queued = p.queue && p.queue.length > 0;
    var text = hitTxt ? name + hitTxt : '', extra = 0; this.next = 'walkcont';
    if (to === G.TOP) {
      ev.cherry = 'ask'; this.next = 'cherryask'; this.cherrySlot = slot; this.pend = null;
      text = name + ' ถึงยอดเค้ก! เลือกว่าจะซื้อเชอร์รี่ ' + this.price + ' เหรียญหรือไม่';
    } else {
      var trapOwner = this.traps[to];
      if (trapOwner !== undefined && trapOwner !== slot) {
        this.stats.trap[slot]++; delete this.traps[to];
        var rw = Board.ringWalk(to, 3, -d, {}, true);
        this.pos[slot] = rw.end; p.visited.push(rw.end); this.stats.back[slot] += 3; ev.via = to; ev.p2 = { nodes: rw.path, lifts: [], mode: 'fast' }; extra = 1.2;
        text = name + ' เหยียบครีมลื่นของ ' + (this.names[trapOwner] || 'ใครสักคน') + ' ไถลถอยหลัง 3 ช่อง';
      } else {
        var lt = this._landing(slot, to, ev, d); if (lt) text = (text ? text + ' ·' : name) + lt;
        if (this.pos[slot] !== to) p.visited.push(this.pos[slot]);
      }
      if (this.layout[to] === 'shop' && ev.via < 0) this.next = 'shop';
      else if (this.layout[to] === 'doom' && ev.via < 0 && this.pos[slot] === to && !p.doomed) { p.doomed = true; this.doomAt = to; this.next = 'doom'; this.doomBy = slot; this.stats.doom[slot]++; }   // เดินผ่านก็โดน (ครั้งเดียวต่อเทิร์น)
      else if (this.layout[to] === 'witch' && ev.via < 0 && this.pos[slot] === to) this.next = 'witch';
      else if (this.layout[to] === 'duel' && ev.via < 0 && this.pos[slot] === to && this._others(slot).length) this.next = 'duel';
      else if (!queued && this.pos[slot] === to && this.stairs[to] && Board.liftDest(to) >= 0) this.next = 'liftask';
    }
    if (p.left <= 0 && this.pend) { var fp = this.pos[slot], me = this; if (fp > 0 && this.order.some(function (o) { return o !== slot && me.pos[o] === fp; })) this.stats.meet[slot]++; }
    this.last = ev; if (text) this._say(text);
    ev.cd = this.coins.map(function (c, i) { return c - c0[i]; }); ev.tile = this.layout[to]; ev.evt = this._evt; ev.gift = this._gift; ev.steps = rpath ? rpath.length - 1 : 1;
    var tl = this.layout[to]; if ((tl === 'doom' && this.next !== 'doom')) tl = 'plain';
    var effect = (tl === 'coin' || tl === 'minus' || tl === 'mystery' || tl === 'shop' || tl === 'fire' || tl === 'doom') || ev.via >= 0;
    if ((ev.evt === 'slide' || ev.evt === 'wind') && ev.p2) extra = 1.5 + (ev.p2.nodes.length - 1) * 0.4 + 1.5 - G.RESULT_TIME;
    if (!effect) ev.tile = null;
    if (ev.via >= 0 || ev.p2) p.queue = [];
    queued = p.queue && p.queue.length > 0;
    this.phase = 'busy'; this.timer = (rpath ? 0.3 + (rpath.length - 1) * 0.2 : (ev.cont ? 0 : 0.3) + G.STEP_TIME) + (effect ? ((tl === 'coin' || tl === 'minus' || tl === 'fire') && ev.via < 0 ? 1.3 : (tl === 'shop' || tl === 'doom') && ev.via < 0 ? 0.5 : G.RESULT_TIME) : (queued ? 0 : 0.05)) + extra;
    this.onChange();
    return true;
  };
  Game.prototype._canLift = function (slot, node) { var lc = this.liftCosts[Board.tier(node)]; return this.coins[slot] >= lc + (Board.liftDest(node) === G.TOP ? this.price : 0); };   // ลิฟต์ขึ้นเชอร์รี่: ต้องมีเหรียญพอจ่ายค่าลิฟต์ + ซื้อเชอร์รี่
  Game.prototype.liftChoice = function (slot, yes) {
    var p = this.pend; if (this.phase !== 'liftask' || !p || p.slot !== slot) return false;
    var from = this.pos[slot], dest = Board.liftDest(from);
    if (!yes || dest < 0 || !this._canLift(slot, from)) { if (!yes) this.stats.dither[slot]++; this._resume(); return true; }
    var lc = this.liftCosts[Board.tier(from)];
    var c0 = this.coins.slice(); this.coins[slot] -= lc; this.stats.lost[slot] += lc; this.pos[slot] = dest; p.visited.push(dest); this.stats.climb[slot]++; if (!this._firstLift) { this._firstLift = 1; this.stats.pioneer[slot] = 1; } if (dest === G.TOP) this.stats.summit[slot]++;
    var ev = { seq: this.last.seq + 1, slot: slot, v: p.v, from: from, to: dest, back: false, via: -1, mod: p.mod, dice: p.dice, dir: 0, path: [from, dest], lifts: [0], pre: true, p2: null, step: true, lift: true, left: p.left, steps: 2.2, tile: null, evt: null, gift: null };
    ev.cd = this.coins.map(function (c, i) { return c - c0[i]; });
    this.last = ev; this.next = 'walkcont'; this._say(this.names[slot] + ' จ่าย ' + lc + ' เหรียญ ขึ้นลิฟต์ขนมไปชั้นถัดไป!');
    if (dest === G.TOP) { ev.top = true; this.next = 'turn'; this.pend = null; this._say(this.names[slot] + ' จ่าย ' + lc + ' เหรียญ ขึ้นลิฟต์สู่ยอดเค้ก! หยุดรออยู่ที่ยอด — เชอร์รี่จะตัดสินหลังมินิเกมจบ'); }
    this.phase = 'busy'; this.timer = 0.4 + 2.2 * G.STEP_TIME + 0.5; this.onChange(); return true;
  };

  Game.prototype._landing = function (slot, to, ev, dir) {
    var t = this.layout[to];
    if (t === 'coin') { var cg = G.COIN_GAIN * (this.rev === 'fest' ? 2 : 1); this._addCoins(slot, cg); return ' ช่องเหรียญ +' + cg; }
    if (t === 'minus') { this.stats.trap[slot]++; var l = Math.min(G.COIN_LOSS * (this.rev === 'tax' ? 2 : 1), this.coins[slot]); this.coins[slot] -= l; this.stats.lost[slot] += l; return ' ช่องโดนหัก -' + l; }
    if (t === 'fire') {   // ช่องไฟอุกกาบาต: หยุดบนช่อง เสีย FIRE_LOSS / เดินผ่านก็เสีย FIRE_PASS (ครึ่งหนึ่ง)
      var passing = this.pend && this.pend.left > 0;
      this.stats.trap[slot]++; this.stats.fire[slot]++; var lf = Math.min((passing ? G.FIRE_PASS : G.FIRE_LOSS) * (this.rev === 'tax' ? 2 : 1), this.coins[slot]); this.coins[slot] -= lf; this.stats.lost[slot] += lf; return (passing ? ' เดินผ่านช่องไฟอุกกาบาต! -' : ' หยุดบนช่องไฟอุกกาบาต! -') + lf;
    }
    if (t === 'doom') return this.pend && this.pend.doomed ? '' : ' ลงช่องหายนะ!';
    if (t === 'shop') return ' ถึงร้านค้า!';
    if (t === 'witch') return ' พบแม่มดขนม!';
    if (t === 'duel') return ' ลงช่องท้าทาย!';
    if (t === 'mystery') { this.stats.mystery[slot]++; return this._mystery(slot, ev, dir); }
    return '';
  };

  Game.prototype._mystery = function (slot, ev, dir) {
    var pool = EVENTS, rv = this.rev; if (rv === 'lucky' || rv === 'unlucky') pool = EVENTS.filter(function (x) { return (rv === 'lucky' ? GOOD_EVT : BAD_EVT)[x.id]; });
    var e = this._pick(pool), self = this; this._evt = e.id;
    var ee = e, r = ' ช่องปริศนา: ' + ee.name + ' — ' + e.desc;
    var others = this._others(slot);
    if (e.id === 'coins') this._addCoins(slot, 10);
    else if (e.id === 'spill') this._addCoins(slot, -8);
    else if (e.id === 'wind') { var ww = Board.ringWalk(this.pos[slot], 3, dir || 1, {}, true); this.pos[slot] = ww.end; ev.via = ev.to; ev.p2 = { nodes: ww.path, lifts: ww.lifts, mode: 'slow' }; }
    else if (e.id === 'slide') { var sw = Board.ringWalk(this.pos[slot], 3, -(dir || 1), {}, true); this.pos[slot] = sw.end; this.stats.back[slot] += 3; ev.via = ev.to; ev.p2 = { nodes: sw.path, lifts: sw.lifts, mode: 'slow' }; }
    else if (e.id === 'treat') this.order.forEach(function (o) { self._addCoins(o, 2); });
    else if (e.id === 'tax') this.order.forEach(function (o) { self._addCoins(o, -2); });
    else if (e.id === 'gift') { var id = this._pick(ITEM_IDS); r += this._giveItem(slot, id) ? ' → ' + ITEMS[id].name : ' → ช่องเต็ม ไม่ได้อะไร'; this._gift = id; }
    else if (e.id === 'thief') { if (others.length) { var o = this._pick(others); this.stats.target[o]++; r += ' (จาก ' + this.names[o] + ' ' + this._take(o, slot, 6) + ')'; } }
    return r;
  };

  // ผลหายนะที่ค้างอยู่ (ช่องไฟ/ราคาแพงขึ้น) หมดอายุหลังผ่านไป DOOM_TURNS ตา (1 ตา = ทุกคนเล่นครบหนึ่งรอบก่อนมินิเกม)
  Game.prototype._expireDoom = function () {
    var self = this, n; this.cycle++; var endK = [], fireN0 = Object.keys(this.fire).length, fireEnd = [], p0 = this.price;
    Object.keys(this.fire).forEach(function (k) { if (self.cycle - self.fireBorn[k] >= G.DOOM_TURNS) { fireEnd.push(+k); delete self.fire[k]; delete self.fireBorn[k]; var ix = self.fireList.indexOf(+k); if (ix >= 0) self.fireList.splice(ix, 1); if (self.layout[+k] === 'fire') self.layout[+k] = 'plain'; } });
    var before = this.inflList.length; this.inflList = this.inflList.filter(function (c) { return self.cycle - c < G.DOOM_TURNS; });
    if (this.inflList.length !== before) { this.infl = this.inflList.length; this.price = this._calcPrice(); }
    if (fireN0 && !Object.keys(this.fire).length) endK.push('meteor'); if (before && !this.inflList.length) endK.push('inflate');
    if (endK.length) this._endKinds = { kinds: endK, fires: fireEnd, prices: endK.indexOf('inflate') >= 0 ? [p0, this.price] : null };   // เล่นคัตซีนจบหายนะหลังมินิเกมจบ (ดู _rotateBoard)
    if (this.doomSpent !== undefined && this.cycle - this.doomSpent >= G.DOOM_RESPAWN) {   // ประตูหายนะโผล่ใหม่ (ชั้น 1 หรือ 2 สุ่ม)
      for (var tq = 0, order = this._shuffle([0, 1]); tq < order.length; tq++) {
        var t = order[tq], b = Board.BASE[t], no = Board.NO[t], cols = [], k, okp = function (nd) { var l = self.layout[nd]; return !self.stairs[nd] && (l === 'plain' || l === 'coin' || l === 'minus') && nd !== 0 && nd !== Board.BASE[1] && nd !== Board.BASE[2]; };
        for (k = 0; k < no; k++) if (okp(b + k) && okp(b + no + k)) cols.push(k);
        if (!cols.length) continue;
        var kc = cols[Math.floor(this.rng() * cols.length)]; this.layout[b + kc] = 'doom'; this.layout[b + no + kc] = 'doom'; this.doomSpent = undefined; break;
      }
    }
  };
  /* ---------- ช่องหายนะ: สุ่ม 1 ใน 4 เหตุการณ์ที่กระทบทั้งกระดานและอยู่ถาวรทั้งเกม ---------- */
  Game.prototype._doom = function (by) {
    var self = this, kind = this._pick(['meteor', 'shuffle', 'inflate', 'reset', 'rotate']), moves = {}, meteors = [], text = '';
    var movers = this.order.filter(function (o) { return self.pos[o] < G.TOP; });
    var ev = { seq: this.last.seq + 1, slot: -1, v: 0, from: 0, to: 0, back: false, via: -1, teleport: true, path: [], lifts: [], steps: 0, doom: kind, by: by, cd: this.coins.map(function () { return 0; }) };
    if (kind === 'meteor') {
      for (var t = 0; t < Board.NT; t++) {
        var cand = []; for (var n = Board.BASE[t]; n < Board.BASE[t] + Board.NO[t] + Board.NI[t]; n++) {
          var ly = this.layout[n]; if (this.stairs[n] || (ly !== 'plain' && ly !== 'coin' && ly !== 'minus' && ly !== 'mystery') || movers.some(function (o) { return self.pos[o] === n; })) continue; cand.push(n);
        }
        cand = this._shuffle(cand); for (var q = 0; q < G.FIRE_PER_EVENT[t] && q < cand.length; q++) meteors.push(cand[q]);
      }
      meteors.forEach(function (n) { self.layout[n] = 'fire'; self.fire[n] = 1; self.fireBorn[n] = self.cycle; self.fireList.push(n); });
      while (this.fireList.length > G.FIRE_MAX) { var old = this.fireList.shift(); delete this.fire[old]; delete this.fireBorn[old]; if (this.layout[old] === 'fire') this.layout[old] = 'plain'; }
      ev.meteors = meteors; text = 'อุกกาบาตถล่มเค้ก! ช่องไฟเกิดขึ้น ' + meteors.length + ' ช่อง อยู่ ' + G.DOOM_TURNS + ' ตา (หยุดเสีย ' + G.FIRE_LOSS + ' เดินผ่านเสีย ' + G.FIRE_PASS + ' เหรียญ)';
    } else if (kind === 'shuffle') {
      var from = movers.map(function (o) { return self.pos[o]; }), to = from.slice(), tries = 0;
      do { to = this._shuffle(from.slice()); tries++; } while (tries < 30 && to.every(function (v, i) { return v === from[i]; }));
      if (to.every(function (v, i) { return v === from[i]; })) {   // ทุกคนยืนช่องเดียวกัน: โยนไปช่องสุ่มคนละที่ในชั้นเดียวกัน
        to = from.map(function (v) { var tt = Board.tier(v), c2 = []; for (var m = Board.BASE[tt]; m < Board.BASE[tt] + Board.NO[tt] + Board.NI[tt]; m++) if (!self.stairs[m] && m !== v) c2.push(m); return c2.length ? self._pick(c2) : v; });
      }
      movers.forEach(function (o, i) { moves[o] = [from[i], to[i]]; self.pos[o] = to[i]; });
      text = 'เค้กสลับตำแหน่งทุกคนแบบสุ่ม!';
    } else if (kind === 'rotate') {
      this._rotDoom = this._randRotKs(); ev.rot = this._rotDoom.slice();
      text = 'เค้กหมุน! ทุกวงหมุนไม่เท่ากัน คนกับช่องพิเศษและลิฟต์หมุนตามไปด้วย';
    } else if (kind === 'inflate') {
      var pr0 = this.price; if (this.inflList.length < G.INFL_MAX) this.inflList.push(this.cycle); this.infl = this.inflList.length; this.price = this._calcPrice(); ev.prices = [pr0, this.price];
      text = 'ราคาสูงขึ้น! เชอร์รี่ ' + this.price + ' เหรียญ และของในร้านแพงขึ้น +' + Math.round(G.INFL_STEP * this.infl * 100) + '% อยู่ ' + G.DOOM_TURNS + ' ตา';
    } else {
      movers.forEach(function (o) { moves[o] = [self.pos[o], 0]; self.pos[o] = 0; });
      text = 'เค้กสั่นสะเทือน! ทุกคนกลับไปจุดเริ่มต้น';
    }
    // ประตูหายนะที่ถูกใช้แล้วจะหายไป แล้วโผล่ใหม่ในชั้นเดิมหลังผ่านไปหลายรอบมินิเกม
    if (this.doomAt !== undefined) { var dt = Board.tier(this.doomAt), nn; for (nn = Board.BASE[dt]; nn < Board.BASE[dt] + Board.NO[dt] + Board.NI[dt]; nn++) if (this.layout[nn] === 'doom') this.layout[nn] = 'plain'; this.doomSpent = this.cycle; this.doomAt = undefined; }
    ev.moves = moves; ev.at = by >= 0 ? this.pos[by] : -1;
    if (kind === 'rotate') { this._applyRot(this._rotDoom); ev.at = by >= 0 ? this.pos[by] : -1; }
    this.last = ev; this.phase = 'busy'; this.timer = G.DOOM_D[kind]; this._say(text); this.onChange();
  };

  /* ---------- ร้านค้า ---------- */
  Game.prototype._openShop = function () {
    if (this.order[this.turn] === undefined) return this._advance();
    var n = 3 + Math.floor(this.rng() * 2);
    this.shop = { slot: this.order[this.turn], stock: this._shuffle(ITEM_IDS).slice(0, n) };
    this.phase = 'shop'; this.timer = tm('SHOP_TIME');
    this._say(this.names[this.shop.slot] + ' เข้าร้านค้า');
    this.onChange();
  };
  Game.prototype.buy = function (slot, i) {
    if (this.phase !== 'shop' || !this.shop || this.shop.slot !== slot) return false;
    var id = this.shop.stock[i]; if (!id) return false;
    var it = ITEMS[id];
    var pr = this.itemPrice(id);
    if (this.coins[slot] < pr) { this._say('เหรียญไม่พอซื้อ ' + it.name); this.onChange(); return false; }
    if (this.items[slot].length >= MAX_ITEMS) { this._say('ช่องไอเทมเต็ม (สูงสุด ' + MAX_ITEMS + ')'); this.onChange(); return false; }
    this.coins[slot] -= pr; this.stats.spent[slot] += pr; this.stats.shop[slot]++; this.items[slot].push(id); this.shop.stock[i] = null;
    this._say(this.names[slot] + ' ซื้อ ' + it.name + ' (' + pr + ' เหรียญ)'); this.onChange();
    return true;
  };
  Game.prototype.leaveShop = function (slot) {
    if (this.phase !== 'shop' || !this.shop || this.shop.slot !== slot) return false;
    this._closeShop(); return true;
  };
  Game.prototype._closeShop = function () { this.shop = null; this._resume(); };

  /* ---------- แม่มดขนม: จ่ายเหรียญลุ้นเชอร์รี่ ---------- */
  Game.prototype.witchChoice = function (slot, yes) {
    if (this.phase !== 'witch' || this.witchSlot !== slot) return false;
    this.witchSlot = -1;
    if (!yes || this.coins[slot] < G.WITCH_COST) { this.stats.dither[slot]++; this._say(this.names[slot] + ' ปฏิเสธข้อเสนอของแม่มด'); this._resume(); return true; }
    var c0 = this.coins.slice(), at = this.pos[slot];
    this._addCoins(slot, -G.WITCH_COST); this.stats.witch[slot]++;
    var ev = { seq: this.last.seq + 1, slot: slot, v: 0, from: at, to: at, back: false, via: -1, mod: '', dice: [1], dir: 0, path: [at], lifts: [], pre: true, p2: null, steps: 0, tile: null, evt: null, gift: null };
    if (this.rng() < G.WITCH_CHANCE) {
      // ดาวจากแม่มดเข้าตัวผู้เล่นเฉยๆ: ไม่จบรอบ ไม่รีเซ็ตกระดาน (รอบจบได้เฉพาะตอนมีคนขึ้นไปซื้อเชอร์รี่ที่ยอดเค้ก) แล้วเดินต่อตามเดิม
      this.points[slot] += G.CHERRY_POINTS; this.cn[slot]++; this.next = 'walkcont';
      ev.teleport = true; ev.cherry = 'buy'; ev.path = []; ev.witch = 'win'; this.timer = G.CHERRY_ANIM;
      this._say(this.names[slot] + ' จ่าย ' + G.WITCH_COST + ' ให้แม่มด… ได้เชอร์รี่!');
    } else {
      this._addCoins(slot, -G.WITCH_BOMB); this.stats.trap[slot]++; this.stats.witchbomb[slot]++; this.next = 'walkcont'; ev.tile = 'minus'; ev.witch = 'lose'; this.timer = 2.4;
      this._say(this.names[slot] + ' โดนแม่มดหลอก! ระเบิดใส่ เสียเพิ่มอีก ' + G.WITCH_BOMB + ' เหรียญ');
    }
    ev.cd = this.coins.map(function (c, i) { return c - c0[i]; });
    this.last = ev; this.phase = 'busy'; this.onChange(); return true;
  };

  /* ---------- ช่องท้าทาย: เป่ายิ้งฉุบแย่งเหรียญ ---------- */
  Game.prototype._duelCands = function (slot) {
    var self = this; if (this.coins[slot] < 5) return [];
    return this._others(slot).filter(function (o) { return self.coins[o] >= 5; });
  };
  Game.prototype.duelChoice = function (slot, target) {
    var d = this.duel; if (this.phase !== 'duelask' || !d || d.slot !== slot) return false;
    if (target < 0 || d.cands.indexOf(target) < 0) { this.duel = null; this._say(this.names[slot] + ' ไม่ท้าใคร'); this._resume(); return true; }
    this.stats.duels[slot]++; this.stats.duels[target]++; d.opp = target; d.stake = Math.min(G.DUEL_STAKE, this.coins[slot], this.coins[target]); this.phase = 'rps'; this.timer = tm('RPS_TIME');
    this._say(this.names[slot] + ' ท้า ' + this.names[target] + ' เป่ายิ้งฉุบ คนละ ' + d.stake + ' เหรียญ'); this.onChange(); return true;
  };
  Game.prototype.rpsPick = function (slot, c) {
    var d = this.duel; if (this.phase !== 'rps' || !d || (slot !== d.slot && slot !== d.opp) || !(c === 0 || c === 1 || c === 2) || d.picks[slot] !== undefined) return false;
    d.picks[slot] = c; if (c === 0) this.stats.rps0[slot]++; else if (c === 2) this.stats.rps2[slot]++;
    if (d.picks[d.slot] !== undefined && d.picks[d.opp] !== undefined) this._rpsResolve(); else this.onChange();
    return true;
  };
  Game.prototype._rpsResolve = function () {
    var d = this.duel, a = d.picks[d.slot], b = d.picks[d.opp], c0 = this.coins.slice(), self = this;
    d.round++; d.wins = d.wins || {}; d.wins[d.slot] = d.wins[d.slot] || 0; d.wins[d.opp] = d.wins[d.opp] || 0;
    d.res = { a: a, b: b, win: -1, rw: -1, tie: a === b, final: false, w: [0, 0] };
    if (a !== b) { var rw = ((a - b + 3) % 3 === 1) ? d.slot : d.opp; d.res.rw = rw; d.wins[rw]++; }
    d.res.w = [d.wins[d.slot], d.wins[d.opp]];
    var fin = d.wins[d.slot] >= G.RPS_WINS || d.wins[d.opp] >= G.RPS_WINS || d.round >= G.RPS_MAX;
    if (!fin) {
      this._say(a === b ? 'เสมอ! รอบนี้ไม่นับ เป่าใหม่' : this.names[d.res.rw] + ' ชนะรอบที่ ' + d.round + ' (' + d.res.w[0] + '-' + d.res.w[1] + ')');
      this.phase = 'rpsres'; this.timer = 4.4; this.onChange(); return;
    }
    d.res.final = true;
    if (d.wins[d.slot] === d.wins[d.opp]) { this._say('เป่าครบ ' + d.round + ' ตา เสมอกัน คืนเหรียญทั้งคู่'); this.phase = 'rpsres'; this.timer = 4.8; this.onChange(); return; }
    var w = d.wins[d.slot] > d.wins[d.opp] ? d.slot : d.opp, l = w === d.slot ? d.opp : d.slot, n = this._take(l, w, d.stake);
    this.stats.target[l]++; d.res.win = w; this.stats.rpsw[w]++; this.stats.rpsl[l]++;
    this._say(this.names[w] + ' ชนะเป่ายิ้งฉุบ ' + Math.max(d.wins[d.slot], d.wins[d.opp]) + '-' + Math.min(d.wins[d.slot], d.wins[d.opp]) + ' ได้ ' + n + ' เหรียญจาก ' + this.names[l]);
    this.last = { seq: this.last.seq + 1, slot: w, v: 0, from: this.pos[w], to: this.pos[w], back: false, via: -1, mod: '', dice: [1], dir: 0, path: [this.pos[w]], lifts: [], pre: true, p2: null, steps: 0, cd: this.coins.map(function (c, i) { return c - c0[i]; }) };
    this.phase = 'rpsres'; this.timer = 5.0; this.onChange();
  };
  Game.prototype._rpsTimeout = function () {
    var d = this.duel, self = this; if (!d) return this._resume();
    [d.slot, d.opp].forEach(function (s) { if (d.picks[s] === undefined) d.picks[s] = Math.floor(self.rng() * 3); });
    this._rpsResolve();
  };
  Game.prototype._rpsDone = function () {
    var d = this.duel; if (d && d.res && !d.res.final) { d.picks = {}; d.res = null; this.phase = 'rps'; this.timer = tm('RPS_TIME'); this.onChange(); return; }
    this.duel = null; this._resume();
  };

  /* ---------- การไหลของตา ---------- */

  /* ---------- เชอร์รี่หลังมินิเกม: ขึ้นมาคนเดียวซื้อปกติ / ขึ้นมาหลายคนประมูล ---------- */
  Game.prototype._cherryPhase = function () {
    var self = this, tops = this.order.filter(function (s) { return self.pos[s] === G.TOP; });
    if (!tops.length) return this._rotateBoard();
    var auction = tops.length >= 2, need = auction ? G.AUC_START : this.price;
    var rich = tops.filter(function (s) { return self.coins[s] >= need; });
    if (auction && rich.length === 1) { need = this.price; rich = rich.filter(function (s) { return self.coins[s] >= need; }); }
    tops.forEach(function (s) { if (rich.indexOf(s) < 0) { self.pos[s] = 0; self._say(self.names[s] + ' เหรียญไม่พอ' + (auction ? 'ร่วมประมูลเชอร์รี่' : 'ซื้อเชอร์รี่') + ' กลับไปจุดเริ่ม'); } });
    if (!rich.length) return this._rotateBoard();
    if (rich.length === 1) {
      this.cherrySlot = rich[0]; this.phase = 'cherry'; this.timer = tm('CHERRY_TIME'); this.next = 'rotate';
      this.last = { seq: this.last.seq + 1, slot: rich[0], v: 0, from: G.TOP, to: G.TOP, back: false, via: -1, teleport: true, cherry: 'ask', steps: 0, path: [], lifts: [], cd: [0, 0, 0, 0] };
      this._say(this.names[rich[0]] + ' อยู่บนยอดเค้กคนเดียว เลือกว่าจะซื้อเชอร์รี่ ' + this.price + ' เหรียญหรือไม่'); this.onChange(); return;
    }
    // ประมูล: ทอยเต๋าหาคนเริ่มก่อน (เสมอทอยใหม่เฉพาะคนที่เสมอ)
    var rolls = {}, rounds = [], cand = rich.slice(), guard = 0;
    while (guard++ < 20) {
      var rr = {}; cand.forEach(function (s) { rr[s] = self._d6(); }); rounds.push(rr);
      var mx = Math.max.apply(null, cand.map(function (s) { return rr[s]; })), top = cand.filter(function (s) { return rr[s] === mx; });
      rich.forEach(function (s) { if (rr[s] !== undefined) rolls[s] = rr[s]; });
      if (top.length === 1) { cand = top; break; } cand = top;
    }
    var first = cand[0], order = rich.slice().sort(function (a, b) { return (a === first ? -1 : b === first ? 1 : (rolls[b] - rolls[a]) || (a - b)); });
    this.auc = { players: order, active: order.slice(), rolls: rolls, rounds: rounds, first: first, bid: G.AUC_START, leader: first, cur: -1, inc: G.AUC_INC.slice(), hist: [] };
    this.phase = 'aucroll'; this.timer = 4.2; this.next = 'turn';
    this._say('ประมูลเชอร์รี่! ' + order.map(function (s) { return self.names[s] + ' ทอยได้ ' + rolls[s]; }).join(' · ') + ' → ' + this.names[first] + ' เริ่มก่อน');
    this.onChange();
  };
  Game.prototype._aucNextCur = function (after) {
    var a = this.auc, act = a.active, ix = act.indexOf(after), guard = 0, n;
    if (act.length <= 1) return -1;
    for (;;) {   // หาคนถัดไปที่ยังอยู่ ถ้าไม่มีเงินพอยกขั้นต่ำ ถือว่าถอนทันที
      ix = (ix + 1) % act.length; n = act[ix];
      if (n === a.leader) return -1;       // ทุกคนตอบราคาล่าสุดครบแล้ว
      if (this.coins[n] >= a.bid + a.inc[0]) return n;
      a.hist.push({ s: n, k: 'pass', auto: true }); act.splice(ix, 1); ix--; if (act.length <= 1) return -1; if (guard++ > 12) return -1;
    }
  };
  Game.prototype._aucStart = function () {
    var a = this.auc; if (!a) return this._rotateBoard();
    a.hist.push({ s: a.first, k: 'open', bid: a.bid });
    this._aucTurn(this._aucNextCur(a.first));
  };
  Game.prototype._aucTurn = function (cur) {
    var a = this.auc;
    if (cur < 0 || a.active.length <= 1) return this._aucEnd();
    a.cur = cur; this.phase = 'auc'; this.timer = tm('AUC_TIME');
    this.onChange();
  };
  Game.prototype.aucBid = function (slot, inc) {
    var a = this.auc; if (this.phase !== 'auc' || !a || a.cur !== slot || a.inc.indexOf(inc) < 0 || this.coins[slot] < a.bid + inc) return false;
    a.bid += inc; a.leader = slot; this.stats.aucbid[slot]++; a.hist.push({ s: slot, k: 'raise', inc: inc, bid: a.bid });
    this._say(this.names[slot] + ' ประมูลเพิ่ม +' + inc + ' เป็น ' + a.bid + ' เหรียญ');
    this._aucTurn(this._aucNextCur(slot)); return true;
  };
  Game.prototype.aucPass = function (slot, auto) {
    var a = this.auc; if (this.phase !== 'auc' || !a || a.cur !== slot) return false;
    this.stats.auclose[slot]++; var ix = a.active.indexOf(slot); a.hist.push({ s: slot, k: 'pass', auto: !!auto }); this._say(this.names[slot] + ' ถอนตัวจากการประมูล');
    var prev = a.active[(ix - 1 + a.active.length) % a.active.length]; a.active.splice(ix, 1);
    this._aucTurn(a.active.length <= 1 ? -1 : this._aucNextCur(prev)); return true;
  };
  Game.prototype._aucEnd = function () {
    var a = this.auc, w = a.leader, c0 = this.coins.slice(), pay = a.bid;
    this.coins[w] -= pay; this.stats.spent[w] += pay; this.stats.aucwin[w]++; this.points[w] += G.CHERRY_POINTS; this.cherries++; this.cn[w]++; this.buyer = w; this.next = 'round'; this.cherrySlot = w;
    this._say(this.names[w] + ' ชนะการประมูล! ซื้อเชอร์รี่ในราคา ' + pay + ' เหรียญ');
    this.last = { seq: this.last.seq + 1, slot: w, v: 0, from: G.TOP, to: G.TOP, back: false, via: -1, teleport: true, cherry: 'buy', auction: pay, steps: 0, path: [], lifts: [], cd: this.coins.map(function (c, i) { return c - c0[i]; }) };
    a.done = true; a.winner = w; this.timer = G.CHERRY_ANIM; this.phase = 'busy'; this.onChange();
  };
  Game.prototype.cherryChoice = function (slot, yes) {
    if (this.phase !== 'cherry' || this.cherrySlot !== slot) return false;
    var c0 = this.coins.slice(), ev = { seq: this.last.seq + 1, slot: slot, v: 0, from: G.TOP, to: G.TOP, back: false, via: -1, teleport: true, steps: 0, path: [], lifts: [] };
    if (yes && this.coins[slot] >= this.price) {
      this.coins[slot] -= this.price; this.stats.spent[slot] += this.price; this.points[slot] += G.CHERRY_POINTS; this.cherries++; this.cn[slot]++; this.buyer = slot; this.next = 'round'; ev.cherry = 'buy';
      this._say(this.names[slot] + ' ซื้อเชอร์รี่ ' + this.price + ' เหรียญ');
      this.timer = G.CHERRY_ANIM;
    } else {
      this.pos[slot] = 0; this.next = 'rotate'; ev.cherry = 'no'; ev.back = true;
      this._say(this.names[slot] + ' ไม่ซื้อเชอร์รี่ กลับไปจุดเริ่ม'); this.timer = 1.8;
    }
    ev.cd = this.coins.map(function (c, i) { return c - c0[i]; });
    this.last = ev; this.phase = 'busy'; this.onChange(); return true;
  };

  Game.prototype._afterBusy = function () {
    if (this.next === 'cherryask') { this.next = 'turn'; this.phase = 'cherry'; this.timer = tm('CHERRY_TIME'); this._say(this.names[this.cherrySlot] + ' เลือกว่าจะซื้อเชอร์รี่หรือไม่'); this.onChange(); return; }
    if (this.next === 'startturn') { this.next = 'turn'; this.turn = 0; return this._startTurn(); }
    if (this.next === 'round') return this._newRound();
    if (this.next === 'rotate') { this.next = 'turn'; return this._cherryPhase(); }
    if (this.next === 'doom') { this.next = 'walkcont'; var dr = this._doom(this.doomBy); if (this.pend && (this.last.doom === 'shuffle' || this.last.doom === 'reset' || this.last.doom === 'rotate')) { this.pend.left = 0; this.pend.queue = []; } return dr; }
    if (this.next === 'shop') { this.next = 'turn'; return this._openShop(); }
    if (this.next === 'liftask') { this.next = 'turn'; this.phase = 'liftask'; this.timer = tm('CHERRY_TIME'); this.onChange(); return; }
    if (this.next === 'walkcont') { this.next = 'turn'; return this._resume(); }
    if (this.next === 'again') { this.next = 'turn'; return this._toRoll(); }
    if (this.next === 'witch') { this.next = 'turn'; this.witchSlot = this.pend.slot; this.phase = 'witch'; this.timer = tm('CHERRY_TIME'); this._say(this.names[this.witchSlot] + ' ได้ข้อเสนอจากแม่มดขนม'); this.onChange(); return; }
    if (this.next === 'duel') {
      this.next = 'turn'; var ds = this.pend.slot, dc = this._duelCands(ds);
      this.duel = { slot: ds, opp: -1, cands: dc, all: this._others(ds), stake: G.DUEL_STAKE, round: 0, picks: {}, res: null }; this.phase = 'duelask'; this.timer = tm('CHERRY_TIME');
      this._say(this.names[ds] + ' ลงช่องท้าทาย เลือกคนที่จะท้าเป่ายิ้งฉุบ'); this.onChange(); return;
    }
    this.pend = null; this._advance();
  };

  Game.prototype._advance = function () {
    this.turn++;
    if (this.turn >= this.order.length) { this._expireDoom(); return this._miniStub(); }
    this._startTurn();
  };

  Game.prototype._intro = function () { this.phase = 'intro'; this.timer = this.round > 1 ? G.INTRO_FAST : G.INTRO_TIME; this.skips = {}; this.onChange(); };
  Game.prototype.skipIntro = function (slot) {
    if (this.phase !== 'intro' || this.order.indexOf(slot) < 0) return false;
    this.skips[slot] = true; var self = this;
    if (this.order.every(function (o) { return self.skips[o]; })) this._startTurn(); else this.onChange();
    return true;
  };

  Game.prototype._startTurn = function () {
    var cur = this.order[this.turn];
    if (cur !== undefined && this.skip[cur] > 0) {
      this.skip[cur]--; this.next = 'turn'; this.phase = 'busy'; this.timer = 1.6;
      this._say(this.names[cur] + ' ถูกแช่แข็ง ข้ามตานี้'); this.onChange(); return;
    }
    this._toRoll();
  };

  Game.prototype._toRoll = function () { this.phase = 'roll'; this.timer = tm('TURN_TIME'); this.onChange(); };

  // ครบรอบทอยแล้วเริ่มมินิเกม (ถ้าไม่มีชุดมินิเกมให้ ใช้การสุ่มอันดับแทน เพื่อการทดสอบ)
  Game.prototype._miniStub = function () {
    var games = this.minis || {}, sh = this.sharedDefs || {}, pool = [], k;
    for (k in games) pool.push({ id: k, kind: 'solo' });
    for (k in sh) pool.push({ id: k, kind: 'shared' });
    if (!pool.length) {
      var rank = this._shuffle(this.order);
      return this._giveRewards(rank.map(function (s, i) { return { slot: s, score: 100 - i }; }), '(มินิเกมจำลอง) ');
    }
    // สับไพ่: ใช้ทุกมินิเกมให้ครบก่อนถึงจะวนซ้ำ (ไม่ซ้ำกันในรอบเดียวกัน)
    var self = this, byId = {}; pool.forEach(function (e) { byId[e.id] = e; });
    this.mgDeck = (this.mgDeck || []).filter(function (id) { return byId[id]; });
    if (!this.mgDeck.length) {
      var ids = this._shuffle(pool.map(function (e) { return e.id; }));
      if (ids.length > 1 && ids[0] === this.lastMg) { var sw = ids.shift(); ids.push(sw); }
      this.mgDeck = ids;
    }
    var pick = byId[this.mgDeck.shift()]; this.lastMg = pick.id;
    var seed = 1 + Math.floor(this.rng() * 1e9), def, dur;
    if (pick.kind === 'shared') {
      def = sh[pick.id]; this.sim = def.make(this.order.slice(), seed); this.mgT = -3; this.simEnd = 0; dur = this.sim.dur * 1000;
    } else { def = games[pick.id]; dur = def.dur; this.sim = null; }
    this.mg = { id: pick.id, kind: pick.kind, seed: seed, dur: dur, scores: [0, 0, 0, 0], pk: [-1, -1, -1, -1], fin: [false, false, false, false] };
    this.mg.ready = [false, false, false, false];
    this.phase = 'mgprep'; this.timer = G.PREP_TIME;     // ห้องฝึกซ้อม: ทุกคนซ้อมและกดพร้อมก่อนแข่งจริง
    this._say('มินิเกม: ' + def.name + ' — ซ้อมแล้วกดพร้อม');
    this.onChange();
  };

  Game.prototype.mgReady = function (slot) {
    if (this.phase !== 'mgprep' || !this.mg || this.order.indexOf(slot) < 0) return false;
    this.mg.ready[slot] = true;
    var self = this;
    if (this.order.every(function (o) { return self.mg.ready[o]; })) this._beginMg(); else this.onChange();
    return true;
  };

  Game.prototype._beginMg = function () {
    if (this.phase !== 'mgprep' || !this.mg) return;
    this.phase = 'mg'; this.timer = 3 + this.mg.dur / 1000 + 3 + (this.sim ? 2 : 0);
    this.onChange();
  };

  Game.prototype.simInput = function (slot, i) { if (this.sim && this.phase === 'mg') this.sim.input(slot, i); };
  Game.prototype.simSnapshot = function () { return this.sim ? this.sim.snapshot() : null; };

  Game.prototype.mgScore = function (slot, score, final, pk) {
    if (this.phase !== 'mg' || !this.mg || this.sim || this.order.indexOf(slot) < 0) return false;
    if (typeof score !== 'number' || !isFinite(score)) return false;
    this.mg.scores[slot] = Math.max(0, Math.min(9999, Math.floor(score)));
    if (typeof pk === 'number' && pk >= 0 && pk < 400) this.mg.pk[slot] = Math.floor(pk);
    if (final) this.mg.fin[slot] = true;
    var self = this;
    if (this.order.every(function (o) { return self.mg.fin[o]; })) this._endMini(); else this.onChange();
    return true;
  };

  Game.prototype._endMini = function () {
    var self = this, mg = this.mg;
    if (this.sim) { this.sim.scores().forEach(function (r) { mg.scores[r[0]] = r[1]; }); this.sim = null; }
    var list = this.order.map(function (o) { return { slot: o, score: mg.scores[o] }; });
    this.mg = null; this.resShowScore = true;
    this._giveRewards(list, 'ผลมินิเกม: ');
  };

  // list: [{slot,score}] คะแนนเท่ากันได้รางวัลของอันดับที่สูงกว่าร่วมกัน
  Game.prototype._giveRewards = function (list, prefix) {
    var self = this, parts = [];
    list = list.slice().sort(function (a, b) { return b.score - a.score; });
    list.forEach(function (e, i) {
      var j = i; while (j > 0 && list[j - 1].score === e.score) j--;
      var tbl = list.length === 2 ? G.MINI_REWARDS_2 : list.length === 3 ? G.MINI_REWARDS_3 : G.MINI_REWARDS, r = tbl[j] || 0; if (self.rev === 'mgbonus') r = Math.round(r * 1.5);
      if (self.ticket[e.slot]) { r = Math.max(r * 2, 16); self.ticket[e.slot] = false; }
      self.coins[e.slot] += r; self.stats.mgcoins[e.slot] += r; if (j === 0 && list.length > 1) { self.stats.cur[e.slot]++; if (self.stats.cur[e.slot] > self.stats.streak[e.slot]) self.stats.streak[e.slot] = self.stats.cur[e.slot]; } else self.stats.cur[e.slot] = 0; e.reward = r; self.stats.earned[e.slot] += r; if (j === 0 && list.length > 1) self.stats.win[e.slot]++; if (j === 1 && list.length > 2) self.stats.second[e.slot]++;
      parts.push((j + 1) + '. ' + self.names[e.slot] + (e.score !== undefined && prefix.indexOf('จำลอง') < 0 ? ' (' + e.score + ')' : '') + ' +' + r);
    });
    this._peak();
    var lastSc = list.length ? list[list.length - 1].score : 0;
    if (list.length > 1 && list[0].score !== lastSc) list.forEach(function (e) { if (e.score === lastSc) self.stats.loser[e.slot]++; });
    this.results = parts;
    this.resList = list.map(function (e) { var j = list.indexOf(e); while (j > 0 && list[j - 1].score === e.score) j--; return { slot: e.slot, score: e.score, reward: e.reward, rank: j + 1 }; });
    this.phase = 'mini'; this.timer = 5;
    this._say(prefix + parts.join('  '));
    this.onChange();
  };

  // หมุนเค้กแบบรูบิก: แต่ละวงหมุนไม่เท่ากัน คนกับช่องพิเศษกับลิฟต์หมุนตามวงไปด้วย
  Game.prototype._randRotKs = function () {
    var ks = [], nz = 0, r;
    for (r = 0; r < 6; r++) {
      var c = Board.ringSize(r), k = 0;
      { k = 1 + Math.floor(this.rng() * Math.max(1, Math.floor(c / 2) - 1)); if (this.rng() < 0.5) k = -k; }
      ks.push(k); if (k) nz++;
    }
    while (nz < 3) { r = Math.floor(this.rng() * 6); if (!ks[r]) { ks[r] = this.rng() < 0.5 ? 1 : -1; nz++; } }
    return ks;
  };
  // จบรอบมินิเกม: ไม่หมุนเค้กอัตโนมัติแล้ว (การหมุนย้ายไปเป็นหายนะ/ไอเทมรูบิก) ไปตาถัดไปเลย
  Game.prototype._rotateBoard = function () {
    if (this._endKinds) { var kk = this._endKinds; this._endKinds = null; this.doomEnd = { seq: (this.doomEnd ? this.doomEnd.seq : 0) + 1, kinds: kk.kinds, fires: kk.fires, prices: kk.prices }; this.phase = 'busy'; this.timer = G.DOOM_END_D; this.next = 'startturn'; this.onChange(); return; }   // หายนะหมดฤทธิ์: ขึ้นคัตซีนก่อนเริ่มตาใหม่
    this.turn = 0; this._startTurn();
  };
  Game.prototype._applyRot = function (ks) {
    var self = this, r;
    var lay = this.layout.slice(), nStairs = {}, nTraps = {}, mv = {};
    for (r = 0; r < 6; r++) {
      var L = Board.ringNodes(r), cc = L.length, kk = ks[r];
      for (var i = 0; i < cc; i++) {
        var o = L[i], n = L[(((i + kk) % cc) + cc) % cc];
        lay[n] = this.layout[o]; mv[o] = n;
        if (this.stairs[o]) nStairs[n] = 1;
        if (this.traps[o] !== undefined) nTraps[n] = this.traps[o];
      }
    }
    // ช่องเริ่ม (โหนด 0) ต้องเป็นป้าย start เสมอ: สลับกับช่องที่ได้ป้าย start มา
    var si = lay.indexOf('start'); if (si > 0) { lay[si] = lay[0]; lay[0] = 'start'; }
    // ประตูหายนะ: วงนอกกับวงในหมุนไม่เท่ากัน ต้องจัดช่องคู่ให้กลับมาอยู่มุมเดียวกัน (สลับป้ายกับช่องข้างเคียง ไม่ทับลิฟต์/จุดเริ่ม)
    [0, 1].forEach(function (t) {
      var oa = -1, ib = -1, k, b = Board.BASE[t], no = Board.NO[t];
      for (k = 0; k < no; k++) { if (lay[b + k] === 'doom') oa = k; if (lay[b + no + k] === 'doom') ib = k; }
      if (oa < 0 || ib < 0 || oa === ib) return;
      var okT = function (n) { return !nStairs[n] && lay[n] !== 'start' && lay[n] !== 'cherry' && lay[n] !== 'doom'; };
      var ti = b + no + oa;
      if (okT(ti)) { var tmp = lay[ti]; lay[ti] = 'doom'; lay[b + no + ib] = tmp; }
      else if (okT(b + ib)) { var tm2 = lay[b + ib]; lay[b + ib] = 'doom'; lay[b + oa] = tm2; }
    });
    this.layout = lay; this.stairs = nStairs; this.traps = nTraps;
    this.slots.forEach(function (s) { if (mv[self.pos[s.slot]] !== undefined) self.pos[s.slot] = mv[self.pos[s.slot]]; });
    this.rotEv = { seq: this.rotEv.seq + 1, k: ks };
  };

  Game.prototype._orderForRound = function () {
    var self = this, rest = this.order.filter(function (s) { return s !== self.buyer; });
    var keyed = this._shuffle(rest);
    keyed.sort(function (a, b) { return self.coins[a] - self.coins[b]; });   // sort เสถียร: เสมอกันคงลำดับสุ่ม
    if (this.slots.some(function (s) { return s.slot === self.buyer; })) keyed.push(this.buyer);
    return keyed;
  };

  Game.prototype._newRound = function () {
    if (this.cherries >= this.rounds) return this._finish();
    var self = this;
    this.order = this._orderForRound(); this.turn = 0; this.buyer = -1;
    this.round++; this.layout = this._makeLayout(); this.traps = {}; this.pend = null; this.shop = null; this.rev = this.revDeck.pop(); this._roundStart();
    this.slots.forEach(function (s) { self.pos[s.slot] = 0; self.mod[s.slot] = null; });
    this._say('รอบที่ ' + this.round + ' เริ่มแล้ว · ' + REV[this.rev].name + ': ' + REV[this.rev].desc);
    if (this.useIntro) this._intro(); else this._startTurn();
  };

  Game.prototype._finish = function () {
    var self = this, slots = this.slots.map(function (s) { return s.slot; });
    this._peak(); slots.forEach(function (sl) { self.stats.hoard[sl] = self.items[sl].length; self.stats.think[sl] = Math.floor(self.stats.think[sl]); });
    var cherry = this.points.slice(), cands = [];
    AWARDS.forEach(function (a) {
      var v = a.id === 'rich' ? self.coins : self.stats[a.id], best = 0, w = [];
      if (a.f) { v = [0, 0, 0, 0]; slots.forEach(function (sl) { v[sl] = a.f(self, sl) | 0; }); }
      slots.forEach(function (sl) { if (v[sl] > best) { best = v[sl]; w = [sl]; } else if (v[sl] === best && best > 0) w.push(sl); });
      if (w.length === slots.length && slots.length > 1) w = [];   // เท่ากันหมด ไม่มีใครเด่น
      if (w.length) cands.push({ id: a.id, slots: w, val: best, vals: slots.map(function (sl) { return v[sl]; }), pts: Array.isArray(a.pts) ? a.pts[0] + Math.floor(self.rng() * (a.pts[1] - a.pts[0] + 1)) : a.pts });
    });
    var awards = this._shuffle(cands).slice(0, G.AWARD_COUNT);   // สุ่มมา AWARD_COUNT รางวัล
    awards.sort(function (a, b) { return a.pts - b.pts; });        // แต้มน้อยก่อน แต้มสูงประกาศท้ายๆ ให้ลุ้น
    awards.forEach(function (a) { a.slots.forEach(function (sl) { self.points[sl] += a.pts; }); });
    var list = slots.slice();
    list.sort(function (a, b) { return self.points[b] - self.points[a] || self.coins[b] - self.coins[a]; });
    this.final = { slots: slots, cherry: cherry, awards: awards, total: this.points.slice(), coins: this.coins.slice() };
    this.winners = list; this.phase = 'end'; this.timer = 0;
    this._say('จบเกม! มาดูผลคะแนนกัน');
    this.onChange();
  };



  Game.prototype.tick = function (dt) {
    if (!(dt > 0) || this.phase === 'end') return;
    dt = Math.min(dt, 0.1);
    if ((this.phase === 'roll' || this.phase === 'walk') && this.order && this.order[this.turn] !== undefined) this.stats.think[this.order[this.turn]] += dt;
    if (this.phase === 'mg' && this.sim) {
      this.mgT += dt;
      if (this.mgT > 0 && !this.sim.done) this.sim.tick(dt);
      if (this.sim.done) { this.simEnd = this.simEnd || 1.8; this.simEnd -= dt; if (this.simEnd <= 0) { this._endMini(); return; } }
    }
    this.timer -= dt;
    if (this.timer > 0) return;
    if (this.phase === 'roll') this.roll(this.order[this.turn], true);
    else if (this.phase === 'busy') this._afterBusy();
    else if (this.phase === 'shop') this._closeShop();
    else if (this.phase === 'cherry') this.cherryChoice(this.cherrySlot, true);
    else if (this.phase === 'mgprep') this._beginMg();
    else if (this.phase === 'mg') this._endMini();
    else if (this.phase === 'intro') this._startTurn();
    else if (this.phase === 'walk') { if (this.pend.rocket) this.rocketGo(this.pend.slot, this.rng() < 0.5 ? 1 : -1); else this.step(this.pend.slot, this._autoStep()); }
    else if (this.phase === 'liftask') this.liftChoice(this.pend.slot, true);
    else if (this.phase === 'witch') this.witchChoice(this.witchSlot, false);
    else if (this.phase === 'duelask') this.duelChoice(this.duel.slot, -1);
    else if (this.phase === 'rps') this._rpsTimeout();
    else if (this.phase === 'rpsres') this._rpsDone();
    else if (this.phase === 'mini') this._cherryPhase();
    else if (this.phase === 'aucroll') this._aucStart();
    else if (this.phase === 'auc') this.aucPass(this.auc.cur, true);
    else if (this.phase === 'rot') { this.turn = 0; this._startTurn(); }
  };

  Game.prototype.removePlayer = function (slot) {
    var i = this.order.indexOf(slot);
    if (i < 0) return;
    if ((this.phase === 'walk' || this.phase === 'liftask') && this.pend && this.pend.slot === slot) { this.pend = null; this.phase = 'busy'; this.timer = 0.1; this.next = 'turn'; }
    if (this.phase === 'cherry' && this.cherrySlot === slot) this.cherryChoice(slot, false);
    if (this.auc && this.auc.players.indexOf(slot) >= 0 && (this.phase === 'auc' || this.phase === 'aucroll')) { var ac = this.auc; if (this.phase === 'auc' && ac.cur === slot) this.aucPass(slot, true); else { var ai = ac.active.indexOf(slot); if (ai >= 0) ac.active.splice(ai, 1); if (ac.leader === slot) ac.leader = ac.active[0]; if (ac.active.length <= 1 && this.phase === 'auc') this._aucEnd(); } }
    if ((this.phase === 'witch' && this.witchSlot === slot) || (this.duel && (this.duel.slot === slot || this.duel.opp === slot) && /duelask|rps|rpsres/.test(this.phase))) { this.pend = null; this.duel = null; this.witchSlot = -1; this.phase = 'busy'; this.timer = 0.1; this.next = 'turn'; }
    this.order.splice(i, 1);
    this.slots = this.slots.filter(function (s) { return s.slot !== slot; });
    if (i < this.turn) this.turn--;
    else if (i === this.turn && this.phase !== 'roll' && this.phase !== 'mini' && this.phase !== 'rot') { this.turn--; if (this.next === 'shop') this.next = 'turn'; }
    if (this.shop && this.shop.slot === slot) { this.shop = null; this.phase = 'busy'; this.timer = 0.1; this.next = 'turn'; }
    if (this.buyer === slot) this.buyer = -1;
    delete this.skips[slot];
    if (this.phase === 'intro') { var s3 = this; if (this.order.length && this.order.every(function (o) { return s3.skips[o]; })) { this._startTurn(); return; } }
    if (this.sim) this.sim.remove(slot);
    if (this.phase === 'mgprep' && this.mg) {
      var self3 = this;
      if (!this.order.length) { this.mg = null; this.sim = null; this.phase = 'mini'; this.timer = 1; }
      else if (this.order.every(function (o) { return self3.mg.ready[o]; })) { this._beginMg(); return; }
    }
    if (this.phase === 'mg' && this.mg) {
      var self2 = this;
      if (!this.order.length) { this.mg = null; this.sim = null; this.phase = 'mini'; this.timer = 1; }
      else if (this.order.every(function (o) { return self2.mg.fin[o]; })) { this._endMini(); return; }
    }
    if (this.phase === 'roll') {
      if (this.turn >= this.order.length) { if (this.order.length) this._miniStub(); }
      else this.timer = tm('TURN_TIME');
    }
    this._say(this.names[slot] + ' ออกจากเกม');
    this.onChange();
  };

  Game.prototype.snapshot = function () {
    return {
      auc: this.auc && (this.phase === 'auc' || this.phase === 'aucroll' || this.auc.done) ? { players: this.auc.players.slice(), active: this.auc.active.slice(), rolls: this.auc.rolls, rounds: this.auc.rounds, first: this.auc.first, bid: this.auc.bid, leader: this.auc.leader, cur: this.auc.cur, inc: this.auc.inc, hist: this.auc.hist.slice(-6), t: G.AUC_TIME, price: this.price } : null,
      cs: this.phase === 'cherry' ? this.cherrySlot : -1, round: this.round, rounds: this.rounds, lc: this.liftCosts, doomEnd: this.doomEnd || null, price: this.price, infl: this.infl, rev: this.rev, order: this.order.slice(), turn: this.turn,
      phase: this.phase, pos: this.pos.slice(), coins: this.coins.slice(), cn: this.cn.slice(), points: this.points.slice(),
      layout: this.layout.slice(), last: this.last, stairs: Object.keys(this.stairs).map(Number), pend: this.pend ? { slot: this.pend.slot, v: this.pend.v, left: this.pend.left, mod: this.pend.mod, dice: this.pend.dice, id: this.pend.id, opts: this.pend.opts, visited: this.pend.visited, rocket: !!this.pend.rocket, steps: this.pend.steps || 0 } : null, rotEv: this.rotEv,
      items: this.items.map(function (a) { return a.slice(); }), shop: this.shop ? { slot: this.shop.slot, stock: this.shop.stock.slice() } : null,
      skips: this.order.filter(function (o) { return this.skips[o]; }, this),
      mg: this.mg ? { id: this.mg.id, kind: this.mg.kind, seed: this.mg.seed, dur: this.mg.dur, scores: this.mg.scores.slice(), pk: (this.mg.pk || []).slice(), fin: this.mg.fin.slice(), ready: (this.mg.ready || []).slice() } : null,
      res: this.phase === 'mini' && this.resList ? this.resList.map(function (e) { return { slot: e.slot, score: e.score, reward: e.reward, rank: e.rank }; }) : [],
      useFx: this.useFx, mod: this.mod.slice(), skip: this.skip.slice(), ticket: this.ticket.slice(),
      traps: (function (t) { var r = []; for (var k in t) r.push([+k, t[k]]); return r; })(this.traps), msg: this.msg, msgSeq: this.msgSeq,
      buyer: this.buyer, winners: this.winners.slice(), final: this.phase === 'end' ? this.final : null, tl: Math.max(0, Math.round(this.timer * 10) / 10),
      names: this.names, la: (this.phase === 'liftask' && this.pend) ? this._canLift(this.pend.slot, this.pos[this.pend.slot]) : true, witch: this.phase === 'witch' ? { slot: this.witchSlot, cost: G.WITCH_COST, chance: G.WITCH_CHANCE, bomb: G.WITCH_BOMB } : null,
      duel: this.duel ? { slot: this.duel.slot, opp: this.duel.opp, cands: this.duel.cands.slice(), all: (this.duel.all || []).slice(), stake: this.duel.stake, round: this.duel.round, picked: Object.keys(this.duel.picks).map(Number), wins: this.duel.wins || {}, res: this.duel.res } : null, lastDice: this.lastDice
    };
  };

  return { Board: Board, G: G, AWARDS: AWARDS, Game: Game, ITEMS: ITEMS, ITEM_IDS: ITEM_IDS, EVENTS: EVENTS, ROUND_EVENTS: ROUND_EVENTS, REV: REV, MAX_ITEMS: MAX_ITEMS };
});
