(() => {
  const $ = id => document.getElementById(id), D = Draw, E = Engine, W = 390;
  const cv = $('cv'), ctx = cv.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const yen = n => n.toLocaleString('ja-JP');

  // ---- 保存 ----
  const KEY = 'chubo-panic:v1';
  const save = { money: 0, up: {}, day: 1, bestDay: 0, bestScore: 0, sound: true, learned: 0 };
  try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* 読めないときは最初から */ }
  // ゼニス共和国（国家運営ゲーム）の「国営食堂」として呼ばれたとき：強化なしの5日目を1回だけ。ふだんのセーブには触らない
  const REP = parent !== window && /[?&]republic=1/.test(location.search), tell = o => parent.postMessage(Object.assign({ game: 'chubo-panic' }, o), '*');
  let repSent = false; if (REP) { save.day = 5; save.up = {}; }
  const store = () => { if (REP) return; try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* 保存できない端末でも遊べる */ } };

  // ---- 画面の大きさと配置 ----
  let H = 700, S = 1, L = {};
  function resize() {
    const b = $('stage').getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    if (!b.width || !b.height) return;
    const k = Math.min(b.width / W, b.height / 556); H = Math.min(b.height / k, 830);
    cv.style.width = W * k + 'px'; cv.style.height = H * k + 'px';
    cv.width = Math.round(W * k * dpr); cv.height = Math.round(H * k * dpr); S = cv.width / W;
    const ex = H - 556, sh = 84 + Math.min(24, ex * 0.12), gap = 6;
    const tray = { y: H - 78 - Math.min(16, ex * 0.08), h: 70 };
    const r2 = tray.y - gap - 6 - sh, r1 = r2 - gap - sh, pl = { y: r1 - 72 - Math.min(14, ex * 0.08), h: 66 };
    const counter = pl.y - 8, ps = Math.max(1, Math.min(1.5, (counter - 130) / 72));
    L = { sh, r1, r2, tray, pl, counter, ps, top: 50, tk: Math.max(52, counter - 12 - 64 * ps - 76) };
  }
  const CW = 72, colX = i => 7 + i * (CW + 4);
  function stRect(i) {
    const s = G.stations[i];
    return s.kind === 'stove' ? [colX(s.n), L.r1, CW, L.sh] : s.kind === 'fryer' ? [colX(3 + s.n), L.r1, CW, L.sh] : s.kind === 'board' ? [colX(s.n), L.r2, CW, L.sh] : [colX(2 + s.n), L.r2, CW, L.sh];
  }
  const trashRect = () => [colX(4), L.r2, CW, L.sh];
  const plRect = i => [24 + i * 118, L.pl.y, 106, L.pl.h];
  const seatRect = i => [5 + i * 95.5, L.top, 93, L.counter - L.top];
  const ingRect = i => { const n = G.ings.length, w = Math.min(84, (W - 12) / n); return [W / 2 - (n * w) / 2 + i * w, L.tray.y, w, L.tray.h]; };
  const mid = r => [r[0] + r[2] / 2, r[1] + r[3] / 2];
  const rectOf = a => (a.k === 'ing' ? ingRect(G.ings.indexOf(a.id)) : a.k === 'st' ? stRect(a.i) : a.k === 'pl' ? plRect(a.i) : a.k === 'seat' ? seatRect(a.i) : trashRect());

  // ---- 状態 ----
  let G = null, mode = 'title', clock = 0, drag = null, parts = [], pops = [], gone = [], run = null, shake = 0, banner = null, endT = 0, last = 0, idle = 0;

  // ---- 操作 ----
  const pos = e => { const b = cv.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * W, ((e.clientY - b.top) / b.height) * H]; };
  const inside = (p, r, m = 0) => p[0] >= r[0] - m && p[0] <= r[0] + r[2] + m && p[1] >= r[1] - m && p[1] <= r[1] + r[3] + m;
  function targets() { return [...G.seats.map((_, i) => ({ k: 'seat', i })), ...G.plates.map((_, i) => ({ k: 'pl', i })), ...G.stations.map((_, i) => ({ k: 'st', i })), { k: 'trash' }]; }
  function findTarget(d) {
    // 指の位置と、指の上に浮いている絵の位置の両方で判定する
    let best = null, bd = 1e9;
    for (const t of targets()) {
      if ((t.k === d.src.k && t.i === d.src.i) || !E.canDrop(G, d.src, t)) continue;
      const r = rectOf(t), m = mid(r);
      for (const p of [[d.x, d.y - 34], [d.x, d.y]]) if (inside(p, r, 12)) { const q = Math.hypot(p[0] - m[0], p[1] - m[1]); if (q < bd) { bd = q; best = t; } }
    }
    return best;
  }
  cv.addEventListener('pointerdown', e => {
    Sound.init(); if (mode !== 'play' || drag || G.over) return; e.preventDefault();
    const p = pos(e);
    if (inside(p, [W - 46, 0, 46, 46])) return pause();
    if (G.event && G.event.on && G.event.id === 'rat' && inside(p, ingRect(G.ings.indexOf(G.event.ing)), 8)) { E.tapRat(G); return; }
    for (const s of [...G.stations.map((_, i) => ({ k: 'st', i })), ...G.plates.map((_, i) => ({ k: 'pl', i })), ...G.ings.map(id => ({ k: 'ing', id }))]) {
      if (!inside(p, rectOf(s), 1)) continue;
      if (s.k === 'st' && E.tapStation(G, s.i)) return;
      if (E.canDrag(G, s)) { drag = { src: s, id: e.pointerId, x: p[0], y: p[1], sx: p[0], sy: p[1] }; idle = 0; try { cv.setPointerCapture(e.pointerId); } catch (_) { /* 古い端末 */ } Sound.sfx('pick'); }
      return;
    }
  });
  cv.addEventListener('pointermove', e => { if (drag && e.pointerId === drag.id) { [drag.x, drag.y] = pos(e); } });
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return;
    [drag.x, drag.y] = pos(e);
    const t = findTarget(drag), d = drag; drag = null;
    if (t) E.drop(G, d.src, t); else if (Math.hypot(d.x - d.sx, d.y - d.sy) > 30) Sound.sfx('no');
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', e => { if (drag && e.pointerId === drag.id) drag = null; });

  // ---- 効果 ----
  function puff(a, b, n, kind) { for (let i = 0; i < n; i++) { const q = Math.random() * 6.3, v = kind === 'star' ? 60 + Math.random() * 90 : 12 + Math.random() * 20; parts.push({ x: a + (Math.random() - 0.5) * 18, y: b + (Math.random() - 0.5) * 8, vx: Math.cos(q) * v * (kind === 'steam' ? 0.4 : 1), vy: kind === 'star' ? Math.sin(q) * v - 60 : kind === 'oil' ? -60 - Math.random() * 60 : -30 - Math.random() * 22, t: 0, life: kind === 'smoke' ? 1.5 : kind === 'oil' ? 0.5 : 0.9, kind, r: 4 + Math.random() * 5 }); } if (parts.length > 220) parts.splice(0, parts.length - 220); }
  const pop = (s, a, b, c = '#fff', size = 17) => pops.push({ s, x: Math.max(48, Math.min(W - 48, a)), y: b, t: 0, c, size });
  function handle(ev) {
    const seat = i => { const r = seatRect(i); return [r[0] + r[2] / 2, L.counter - 40]; };
    switch (ev.e) {
      case 'put': Sound.sfx(ev.kind); if (ev.kind === 'fryer') puff(...mid(stRect(ev.i)), 12, 'oil'); break;
      case 'done': case 'cold': Sound.sfx(ev.e); break;
      case 'burn': { const m = mid(stRect(ev.i)); Sound.sfx('burn'); puff(m[0], m[1] - 10, 16, 'smoke'); pop('焦げた！', m[0], m[1] - 30, '#FF8A66'); shake = 0.35; break; }
      case 'plate': { const m = mid(plRect(ev.i)); Sound.sfx(ev.full ? 'full' : 'plate'); if (ev.full) puff(m[0], m[1], 7, 'star'); break; }
      case 'trash': case 'mood': case 'sit': case 'rathit': Sound.sfx(ev.e); break;
      case 'half': { const m = seat(ev.i); Sound.sfx('half'); pop('もう1杯！', m[0], m[1] - 20, '#FFE27A'); break; }
      case 'redo': { const m = seat(ev.i); Sound.sfx('redo'); pop('作り直し！', m[0], m[1] - 20, '#FF8A66'); break; }
      case 'serve': {
        const m = seat(ev.i); Sound.sfx('serve'); puff(m[0], m[1], 12, 'star');
        pop('+' + yen(ev.pts) + '点', m[0], m[1] - 26, '#FFE27A', 18); if (ev.combo > 1 || ev.tv > 1) pop((ev.combo > 1 ? '同時×' + ev.combo : '') + (ev.tv > 1 ? ' 取材×2' : ''), m[0], m[1] - 4, '#fff', 13);
        gone.push({ c: ev.c, i: ev.i, t: 0, m: 0 }); if (save.learned < 3) { save.learned++; store(); } break;
      }
      case 'angry': { Sound.sfx('angry'); shake = 0.3; if (ev.i >= 0) { const m = seat(ev.i); gone.push({ c: ev.c, i: ev.i, t: 0, m: 2 }); pop('もういい！', m[0], m[1] - 20, '#FF8A66'); } else pop('外の客が帰った！', W / 2, L.top + 40, '#FF8A66'); break; }
      case 'warn': Sound.sfx('warn'); banner = { s: '何か来る…！', t: 2 }; break;
      case 'event': { const v = CFG.events.list[ev.id]; Sound.sfx(ev.id === 'rat' ? 'warn' : ev.id); banner = { s: v.name + '！ ' + v.text, t: 3 }; break; }
      case 'eventend': if (ev.id === 'blackout') banner = { s: '電気が戻った！', t: 1.5 }; break;
      case 'staff': { run = { from: mid(plRect(ev.from)), to: seat(ev.to), t: 0 }; break; }
      case 'clear': case 'closed': drag = null; endT = 1.5; Sound.bgm(false); Sound.sfx(ev.e); banner = { s: ev.e === 'clear' ? '本日の営業、終了！' : '閉店…', t: 9 }; break;
    }
  }

  // ---- 1コマ進める ----
  let wasRush = false;
  function update(dt) {
    clock += dt; shake = Math.max(0, shake - dt);
    for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.kind === 'star' || p.kind === 'oil') p.vy += 220 * dt; }
    parts = parts.filter(p => p.t < p.life);
    pops.forEach(p => { p.t += dt; p.y -= 26 * dt; }); pops = pops.filter(p => p.t < 1.2);
    gone.forEach(g => { g.t += dt; }); gone = gone.filter(g => g.t < 0.8);
    if (banner && (banner.t -= dt) <= 0) banner = null;
    if (run && (run.t += dt) > 0.6) run = null;
    if (mode !== 'play') return;
    if (G.over) { if ((endT -= dt) <= 0) finish(); return; }
    idle += dt;
    E.step(G, dt, drag && drag.src.k === 'st' ? drag.src.i : -1);
    const ev = G.ev; G.ev = []; ev.forEach(handle);
    if (drag && !E.canDrag(G, drag.src)) drag = null;
    const rush = CFG.day.rush.some(([a, b]) => G.t >= a && G.t < b);
    if (rush !== wasRush && !G.over) { wasRush = rush; Sound.fast(rush); if (rush) { banner = { s: (G.t < 80 ? '昼' : '夜') + 'のラッシュ！', t: 2.2 }; } }
    G.stations.forEach((s, i) => {
      if (!s.item || E.stopped(G, s)) return; const r = stRect(i), m = [r[0] + r[2] / 2, r[1] + r[3] * 0.3], st = s.item.state;
      if (st === 'burnt' && Math.random() < dt * 9) puff(...m, 1, 'smoke');
      else if (s.kind === 'fryer' && st === 'cook' && Math.random() < dt * 7) puff(...m, 1, 'oil');
      else if (s.kind !== 'board' && (st === 'cook' || st === 'done') && Math.random() < dt * (st === 'done' ? 6 : 3.5)) puff(...m, 1, st === 'done' && s.kind !== 'range' && s.item.t > E.burnTime(G, s.kind) * 0.5 ? 'smoke' : 'steam');
    });
  }

  // ---- 描く ----
  function room() {
    D.rr(0, 0, W, H, 0, '#F4E3C0');
    const night = G.t / CFG.day.length;
    for (let y = 46; y < L.counter; y += 22) D.rr(0, y, W, 1.2, 0, '#E5CFA4');
    for (let a = 0; a < W; a += 32) D.rr(a, 46, 1.2, L.counter - 46, 0, '#E5CFA4');
    // 窓の色で時間がわかる
    const sky = night < 0.55 ? '#9ED8EE' : night < 0.75 ? '#F6A55E' : '#2B3563';
    for (const a of [34, 232]) { const h = Math.max(70, L.counter - L.top - 70); D.rr(a - 4, L.top + 10, 128, h, 5, '#8A5A36'); D.rr(a, L.top + 14, 58, h - 8, 2, sky); D.rr(a + 62, L.top + 14, 58, h - 8, 2, sky); }
  }
  function hud() {
    D.rr(0, 0, W, 45, 0, '#3B2117'); D.rr(0, 43, W, 3, 0, '#F59A23');
    D.tx(G.day + '日目', 10, 15, 16, '#FFC928', 'left', 900);
    D.tx(yen(G.score) + '点', 172, 15, 17, '#fff', 'right', 900);
    const bx = 10, bw = 162; D.rr(bx, 29, bw, 8, 4, '#6B4632');
    for (const [a, b] of CFG.day.rush) D.rr(bx + (a / CFG.day.length) * bw, 29, ((b - a) / CFG.day.length) * bw, 8, 0, '#B8452A');
    const p = Math.min(1, G.t / CFG.day.length); D.rr(bx, 31, Math.max(4, bw * p), 4, 2, '#FFE27A'); D.el(bx + bw * p, 33, 6, 6, '#FFC928');
    D.tx('¥' + yen(G.money), 262, 15, 14, '#FFF0D8', 'right'); const a = E.active(G), m = CFG.combo[Math.min(a, 4)];
    D.tx('同時' + a + '台' + (m > 1 ? ' ×' + m : ''), 262, 33, 12, m > 1 ? '#FFC928' : '#C9AE96', 'right');
    for (let i = 0; i < CFG.angryLimit; i++) { x1(282 + i * 24, 21, i < G.angry); }
    D.rr(W - 40, 7, 32, 32, 8, '#6B4632'); D.rr(W - 30, 15, 4, 16, 1, '#fff'); D.rr(W - 22, 15, 4, 16, 1, '#fff');
  }
  function x1(a, b, on) { if (on) D.face(2, a, b, 10); else { ctx.strokeStyle = '#8C6A54'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(a, b, 9, 0, 7); ctx.stroke(); } }
  function glow(r, strong) { ctx.strokeStyle = strong ? '#FF5A2B' : '#FFC928'; ctx.lineWidth = strong ? 5 : 3; ctx.beginPath(); ctx.roundRect(r[0], r[1], r[2], r[3], 9); ctx.stroke(); }
  function seats() {
    const py = L.counter - 10 - 28 * L.ps;
    for (const g of gone) { const r = seatRect(g.i); ctx.globalAlpha = 1 - g.t / 0.8; D.person(g.c, r[0] + r[2] / 2, py - (g.m ? 0 : Math.abs(Math.sin(g.t * 12)) * 10) + g.t * 10, L.ps, g.m, clock); ctx.globalAlpha = 1; }
    G.seats.forEach((c, i) => {
      if (!c) return; const r = seatRect(i), m = E.mood(c), inn = Math.min(1, (G.t - c.sat) / 0.25);
      D.person(c, r[0] + r[2] / 2, py + (1 - inn) * 50 * L.ps, L.ps, m, clock);
    });
    D.rr(0, L.counter - 8, W, H, 0, '#8A5A36'); D.rr(0, L.counter - 12, W, 10, 0, '#C98B52'); D.rr(0, L.counter - 2, W, 3, 0, '#6B4226');
    G.seats.forEach((c, i) => {
      const r = seatRect(i), X = r[0]; if (!c) return;
      // 伝票
      const y = L.tk, d = CFG.dishes[c.dish]; D.rr(X + 2, y + 3, 90, 62, 4, 'rgba(70,35,10,.3)'); D.rr(X + 1, y, 90, 62, 4, '#FFFDF4'); D.rr(X + 1, y, 90, 4, 2, '#D93A35');
      D.tx(d.name, X + 46, y + 12, d.name.length > 5 ? 11.5 : 12.5); D.dish(c.dish, X + 26, y + (c.dish === 'tendon' ? 41 : 37), c.dish === 'tendon' ? 0.62 : 0.72);
      const P = [[60, 29], [80, 29], [70, 46]]; d.parts.forEach((p, k) => D.ing(p, 0, X + P[k][0], y + P[k][1], 0.46));
      if (c.need > 1) { D.rr(X + 60, y + 41, 30, 15, 7, '#D93A35'); D.tx('あと' + (c.need - c.got), X + 75, y + 49, 10, '#fff'); }
      if (c.redone) { D.rr(X + 50, y + 41, 41, 15, 7, '#6A2C7A'); D.tx('作り直し', X + 70.5, y + 49, 9.5, '#fff'); }
      const m = E.mood(c), p = Math.max(0, c.left / c.max); D.rr(X + 18, y + 59, 73, 9, 4.5, '#3B2117'); D.rr(X + 20, y + 61, Math.max(3, 69 * p), 5, 2.5, ['#5DB347', '#F6B923', '#E23B2E'][m]); D.face(m, X + 11, y + 63, m === 2 ? 10 + Math.sin(clock * 12) : 9);
    });
    if (G.queue.length) { D.rr(W - 88, L.counter - 24, 84, 18, 9, '#D93A35'); D.tx('外に' + G.queue.length + '人待ち', W - 46, L.counter - 15, 11.5, '#fff'); }
  }
  function kitchen() {
    G.plates.forEach((p, i) => { const r = plRect(i), m = mid(r), hold = drag && drag.src.k === 'pl' && drag.src.i === i; D.plate(hold ? [] : p.parts, m[0], m[1], 1.15); });
    D.rr(0, L.r1 - 6, W, H, 0, '#5F3D29');
    for (let i = 0; i < 5; i++) for (const y of [L.r1, L.r2]) { if (y === L.r2 && i === 4) continue; D.rr(colX(i), y, CW, L.sh, 8, '#6D4833'); }
    G.stations.forEach((s, i) => { const hold = drag && drag.src.k === 'st' && drag.src.i === i; D.station(s, G, ...stRect(i), clock, hold); });
    D.trash(...trashRect(), drag && drag.over && drag.over.k === 'trash');
    D.rr(0, L.tray.y - 5, W, H, 0, '#E7C48D'); D.rr(0, L.tray.y - 5, W, 4, 0, '#F7DDB0');
    G.ings.forEach((id, i) => {
      const r = ingRect(i), m = mid(r), B = E.blocked(G, id); D.rr(r[0] + 3, r[1] + 3, r[2] - 6, r[3] - 5, 9, '#C99B5F'); D.rr(r[0] + 3, r[1] + 2, r[2] - 6, r[3] - 8, 9, '#FFF4DC');
      if (B) D.rat(m[0] + 3, m[1] - 7, 0.95, clock); else D.ing(id, 0, m[0], m[1] - 10, 1); D.tx(B ? 'あと' + (CFG.events.list.rat.taps - G.event.taps) + '回' : CFG.ings[id].name, m[0], r[1] + r[3] - 15, 12, B ? '#C3271B' : D.INK);
    });
  }
  function carried(src, a, b) {
    if (src.k === 'ing') D.ing(src.id, 0, a, b, 1.35); else if (src.k === 'pl') D.plate(G.plates[src.i].parts, a, b, 1.2);
    else { const it = G.stations[src.i].item; if (!it) return; if (it.state === 'burnt') D.burnt(a, b, 1.3); else D.ing(it.ing, D.form(it.ing, it.step, true), a, b, 1.35); }
  }
  function hint() {
    if (save.learned >= 3 || G.day > 1 || drag || G.over || idle < 0.6) return;
    const s = E.suggest(G); if (!s) return;
    const a = mid(rectOf(s[0])), b = s[1].k === 'tap' ? a : mid(rectOf(s[1])), q = (clock % 1.6) / 1.6, k = q < 0.2 ? 0 : q > 0.8 ? 1 : (q - 0.2) / 0.6, e = k * k * (3 - 2 * k);
    glow(rectOf(s[0])); if (s[1].k !== 'tap') glow(rectOf(s[1]));
    const X = a[0] + (b[0] - a[0]) * e, Y = a[1] + (b[1] - a[1]) * e; ctx.globalAlpha = 0.75; carried(s[0], X, Y - 12); ctx.globalAlpha = 1; D.finger(X, Y);
    const n = { ing: () => CFG.ings[s[0].id].name + 'を' + CFG.stations[G.stations[s[1].i].kind].name + 'へ', pl: () => (s[1].k === 'seat' ? 'できた料理をお客さんへ' : 'ゴミ箱へ'), st: () => (s[1].k === 'pl' ? '皿に盛る' : s[1].k === 'st' ? CFG.stations[G.stations[s[1].i].kind].name + 'へ移す' : s[1].k === 'tap' ? 'タップで温め直す' : '焦げたらゴミ箱へ') }[s[0].k]();
    D.rr(W / 2 - 112, L.r1 - 22, 224, 30, 15, '#3B2117'); D.tx(n, W / 2, L.r1 - 6.5, 15, '#FFE27A');
  }
  function render() {
    D.use(ctx); ctx.setTransform(S, 0, 0, S, 0, 0); ctx.clearRect(0, 0, W, H); if (!G) return;
    if (shake && !calm) ctx.translate(Math.sin(clock * 70) * shake * 12, Math.cos(clock * 57) * shake * 8);
    room(); seats(); kitchen();
    if (drag) { drag.over = findTarget(drag); for (const t of targets()) if (t.k !== 'trash' && !(t.k === drag.src.k && t.i === drag.src.i) && E.canDrop(G, drag.src, t)) glow(rectOf(t)); if (drag.over) glow(rectOf(drag.over), true); }
    for (const p of parts) { const k = p.t / p.life; ctx.globalAlpha = (1 - k) * (p.kind === 'steam' ? 0.75 : 0.9); if (p.kind === 'star') D.el(p.x, p.y, 3.4, 3.4, '#FFC928'); else if (p.kind === 'oil') D.el(p.x, p.y, 2.2, 2.2, '#FFE07A'); else D.el(p.x, p.y, p.r * (1 + k * 1.3), p.r * (1 + k * 1.3), p.kind === 'smoke' ? '#2A2422' : '#fff'); } ctx.globalAlpha = 1;
    const ev = G.event && G.event.on && G.event.id;
    if (ev === 'blackout') D.rr(0, 46, W, H, 0, 'rgba(15,15,45,.5)');
    if (ev === 'tv') { ctx.strokeStyle = '#E23B2E'; ctx.lineWidth = 6; ctx.strokeRect(3, 49, W - 6, H - 52); D.rr(W / 2 - 46, L.counter - 27, 92, 22, 5, '#E23B2E'); D.tx('● 取材中 ×2', W / 2, L.counter - 16, 12.5, '#fff'); }
    hud();
    if (run) { const k = run.t / 0.6; D.staff(run.from[0] + (run.to[0] - run.from[0]) * k, run.from[1] + (run.to[1] - run.from[1]) * k - Math.abs(Math.sin(k * 12)) * 6, 1); }
    hint();
    if (drag) carried(drag.src, drag.x, drag.y - 34);
    for (const p of pops) { ctx.globalAlpha = Math.min(1, (1.2 - p.t) * 3); D.txo(p.s, p.x, p.y, p.size, p.c, '#3B2117'); } ctx.globalAlpha = 1;
    if (banner) { const y = L.counter - 2; D.rr(0, y - 18, W, 36, 0, '#D93A35'); D.rr(0, y - 18, W, 3, 0, '#FFC928'); D.rr(0, y + 15, W, 3, 0, '#FFC928'); D.tx(banner.s, W / 2, y, 17, '#fff', 'center', 900); }
  }
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    if (mode === 'play') { update(dt); render(); }
    requestAnimationFrame(frame);
  }

  // ---- 画面の切り替え ----
  function show(id) { document.querySelectorAll('.scr').forEach(s => { s.hidden = s.id !== id; }); document.body.classList.toggle('playing', !id); const s = id && $(id); if (s) s.scrollTop = 0; }
  function open() {
    Sound.init(); G = E.newDay(save.day, save.up); G.ev = []; parts = []; pops = []; gone = []; drag = null; run = null; wasRush = false; idle = 0; shake = 0; mode = 'play'; show(null); resize();
    const nd = Object.values(CFG.dishes).find(d => d.day === save.day && d.day > 1), nt = Object.values(CFG.types).find(d => d.day === save.day && d.day > 1);
    banner = { s: nd ? '新メニュー「' + nd.name + '」！' : nt ? '新しいお客：' + (save.day === 2 ? 'サラリーマンと常連' : nt.name) : save.day + '日目、開店！', t: 2.4 };
    Sound.fast(false); Sound.bgm(true);
  }
  function title() {
    if (REP) { mode = 'title'; G = null; Sound.bgm(false); document.querySelector('#title h1').innerHTML = '国営<br>食堂'; $('go').textContent = '昼の営業を始める'; $('rec').innerHTML = '<div><dt>任務</dt><dd style="font-size:15px">強化なしの店で1日。点数が国の評価になる</dd></div>'; $('ts').hidden = true; $('snd').textContent = '音：' + (save.sound ? 'あり' : 'なし'); show('title'); tell({ type: 'zenith-ready' }); return; }
    mode = 'title'; G = null; Sound.bgm(false); applyUpdate();
    $('go').textContent = save.day + '日目を開店する'; $('rec').innerHTML = `<div><dt>最高記録</dt><dd>${save.bestDay}<small>日</small></dd></div><div><dt>1日の最高点</dt><dd>${yen(save.bestScore)}<small>点</small></dd></div>`;
    $('snd').textContent = '音：' + (save.sound ? 'あり' : 'なし'); show('title');
  }
  function finish() {
    if (REP) {
      const ok = G.over === 'clear'; mode = 'result';
      if (!repSent) { repSent = true; tell({ type: 'zenith-result', score: G.score, text: `${G.score.toLocaleString('ja-JP')}点・${G.served}人が満足${ok ? '' : '（閉店）'}` }); }
      $('rt').textContent = ok ? '本日の営業、終了' : '閉店しました'; $('result').classList.toggle('bad', !ok); $('rs').textContent = '国営食堂の評判が国じゅうに届きます';
      $('rl').innerHTML = [['点数', G.score.toLocaleString('ja-JP') + '点'], ['売上', '¥' + G.money.toLocaleString('ja-JP')], ['満足したお客', G.served + '人'], ['怒って帰ったお客', G.angry + '人'], ['焦がした数', G.burnt + '回']].map(r => `<div><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join('');
      $('rn').hidden = true; $('rb').hidden = $('rh').hidden = true; $('rg').textContent = '国へ報告する'; $('rg').onclick = () => tell({ type: 'zenith-close' }); show('result'); return;
    }
    const ok = G.over === 'clear', d = G.day, nb = ok && d > save.bestDay, ns = G.score > save.bestScore;
    save.money += G.money; if (ok) save.bestDay = Math.max(save.bestDay, d); save.bestScore = Math.max(save.bestScore, G.score); save.day = ok ? d + 1 : 1; store();
    mode = 'result'; $('rt').textContent = ok ? d + '日目、完売御礼' : '閉店しました'; $('result').classList.toggle('bad', !ok);
    $('rs').textContent = ok ? (nb ? '最高記録を更新！' : '明日も店を開けられます') : `${d - 1}日続きました。強化とお金は残ります`;
    $('rl').innerHTML = [['点数', yen(G.score) + '点' + (ns ? '（最高！）' : '')], ['売上', '¥' + yen(G.money)], ['満足したお客', G.served + '人'], ['怒って帰ったお客', G.angry + '人'], ['焦がした数', G.burnt + '回']].map(r => `<div><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join('');
    const nx = [...Object.values(CFG.dishes), ...Object.values(CFG.types)].filter(v => v.day === save.day && save.day > 1).map(v => v.name + (v.note ? '（' + v.note + '）' : '')); $('rn').hidden = !ok || !nx.length; $('rn').textContent = '明日から：' + nx.join('、');
    $('rb').textContent = '店を強化する'; $('rg').textContent = save.day + '日目を開店する'; show('result'); applyUpdate();
  }
  let back = title;
  function shop(from) {
    if (from) back = from; mode = 'shop'; $('sm').textContent = '¥' + yen(save.money); const box = $('sl'); box.textContent = '';
    for (const [k, u] of Object.entries(CFG.upgrades)) {
      const lv = save.up[k] || 0, cost = u.cost[lv], b = document.createElement('button'); b.className = 'item'; b.dataset.k = k; b.disabled = !cost || cost > save.money;
      b.innerHTML = `<span class="nm">${u.name}</span><span class="lv">${u.cost.map((_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</span><span class="ds">${u.desc}</span><span class="pr">${cost ? '¥' + yen(cost) : '完了'}</span>`;
      b.setAttribute('aria-label', `${u.name}、${u.desc}、${cost ? yen(cost) + '円' : '完了'}、${lv}段階目`);
      b.onclick = () => { if (!cost || cost > save.money) return; save.money -= cost; save.up[k] = lv + 1; store(); Sound.sfx('buy'); const y = $('shop').scrollTop; shop(); $('shop').scrollTop = y; }; box.append(b);
    }
    $('sg').textContent = save.day + '日目を開店する'; show('shop');
  }
  function pause() { if (mode !== 'play') return; mode = 'pause'; drag = null; Sound.hold(true); $('psnd').textContent = '音：' + (save.sound ? 'あり' : 'なし'); $('pause').hidden = false; }
  function resume() { Sound.init(); $('pause').hidden = true; mode = 'play'; last = performance.now(); Sound.hold(false); }
  function sound() { save.sound = !save.sound; store(); Sound.init(); Sound.set(save.sound); $('snd').textContent = $('psnd').textContent = '音：' + (save.sound ? 'あり' : 'なし'); }
  $('go').onclick = $('rg').onclick = $('sg').onclick = open; $('ts').onclick = () => shop(title); $('rb').onclick = () => shop(() => show('result')); $('sb').onclick = () => back(); $('rh').onclick = title;
  $('th').onclick = () => show('how'); $('hb').onclick = title; $('snd').onclick = $('psnd').onclick = sound; $('pr').onclick = resume; $('pq').onclick = () => { $('pause').hidden = true; if (REP) { G.over = 'closed'; finish(); return; } title(); };
  // 開いたらすぐ音を用意し、スマホでも最初のタッチで鳴るように（スマホは「指を離したとき」しか音を許さないので pointerup・touchend・click も見る）
  ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach(ev => document.addEventListener(ev, () => { if (!document.hidden) Sound.init(); }, { capture: true, passive: true }));
  if (!document.hidden) Sound.init();
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); Sound.sleep(); } else if (mode !== 'pause') Sound.init(); });
  addEventListener('resize', () => { resize(); if (G) render(); }); addEventListener('contextmenu', e => e.preventDefault());

  // ---- 更新が確実に届く仕組み ----
  let pending = false; function applyUpdate() { if (pending) location.reload(); }
  if ('serviceWorker' in navigator && !REP && location.protocol !== 'file:') {
    let had = !!navigator.serviceWorker.controller;
    // 営業中に読み込み直すと途中の日が消えるので、営業が終わってから入れ替える
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had) { had = true; return; } pending = true; if (mode !== 'play' && mode !== 'pause') applyUpdate(); });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { const chk = () => r.update().catch(() => {}); chk(); document.addEventListener('visibilitychange', () => { if (!document.hidden) chk(); }); }).catch(() => {});
  }
  // メニュー表と客の説明は設定から作る
  $('menu').innerHTML = Object.values(CFG.dishes).map(d => `<li><b>${d.name}</b><span>${d.parts.map(p => CFG.ings[p].name + '：' + CFG.ings[p].route.map(r => CFG.stations[r[0]].name).join('→')).join('／')}</span><em>${d.day}日目から</em></li>`).join('');
  $('cust').innerHTML = Object.values(CFG.types).filter(t => t.note).map(t => `<li><b>${t.name}</b><span>${t.note}</span><em>${t.day}日目から</em></li>`).join('');
  $('ver').textContent = 'v' + CFG.version; Sound.set(save.sound); resize(); title(); requestAnimationFrame(frame);
  globalThis.Game = { get G() { return G; }, get mode() { return mode; }, save, rectOf, mid, open, title, update, render, get H() { return H; } };
})();
