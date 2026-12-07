// 絵は全部ここでコードから描く（画像ファイルなし）
(() => {
  const INK = '#3B2117', TAU = Math.PI * 2;
  let x; // 描画先
  const F = '"Hiragino Kaku Gothic ProN","Hiragino Sans","Noto Sans JP","Noto Sans CJK JP","Yu Gothic",Meiryo,sans-serif';
  const el = (cx, cy, rx, ry, c, a = 0) => { x.fillStyle = c; x.beginPath(); x.ellipse(cx, cy, rx, ry, a, 0, TAU); x.fill(); };
  const rr = (a, b, w, h, r, c) => { x.fillStyle = c; x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); };
  const pa = (d, c) => { x.fillStyle = c; x.fill(new Path2D(d)); };
  const ln = (d, c, w) => { x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round'; x.stroke(new Path2D(d)); };
  const tx = (s, a, b, size, c = INK, al = 'center', w = 800) => { x.font = `${w} ${size}px ${F}`; x.textAlign = al; x.textBaseline = 'middle'; x.fillStyle = c; x.fillText(s, a, b); };
  const at = (a, b, s, f) => { x.save(); x.translate(a, b); x.scale(s, s); f(); x.restore(); };
  const txo = (s, a, b, size, c, o, al = 'center') => { x.font = `900 ${size}px ${F}`; x.textAlign = al; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.strokeStyle = o; x.lineWidth = size * 0.28; x.strokeText(s, a, b); x.fillStyle = c; x.fillText(s, a, b); };

  // 材料。v=0 生、1 切った後、2 完成（半径およそ20）
  const ING = {
    egg: [() => { el(0, 1, 13, 16, '#E9CDA6'); el(-1, 0, 12, 15, '#FFF0D8'); el(-5, -6, 3, 5, '#fff', 0.5); }, null,
      () => { pa('M-17-4C-16-16-6-13-1-17C8-20 18-12 16-3C22 5 16 14 8 14C3 20-8 18-11 14C-20 14-22 4-17-4Z', '#FFF9EA'); el(0, -1, 8.5, 8, '#FFC928'); el(-3, -4, 2.4, 1.8, '#FFEFA8'); }],
    rice: [() => { rr(-16, -11, 32, 24, 5, '#D5DCE4'); rr(-16, -13, 32, 22, 5, '#F7FAFC'); rr(-10, -8, 20, 12, 3, '#D93A35'); tx('米', 0, -1.5, 10, '#fff'); }, null,
      () => { pa('M-16 8C-18-8-8-16 0-16C9-16 18-7 16 8C10 14-10 14-16 8Z', '#fff'); for (const [a, b] of [[-7, -4], [0, -10], [6, -3], [-2, 3], [9, 5], [-10, 5]]) el(a, b, 2.4, 1.3, '#DDE3E8', a); }],
    veg: [() => { pa('M-16 12C-10 0-4-6 3-9C8-9 10-5 8-1C3 6-5 12-16 12Z', '#F07F23'); ln('M4-9L3-17M6-8L12-15', '#3D9447', 4); el(9, 7, 9, 7, '#C99B5B'); el(7, 5, 1.2, 1.2, '#8B6431'); el(12, 8, 1.2, 1.2, '#8B6431'); },
      () => { for (const [a, b, c] of [[-13, -3, '#F07F23'], [-4, -10, '#F0D27A'], [5, -5, '#F07F23'], [-8, 5, '#F0D27A'], [2, 6, '#F07F23'], [11, 3, '#F0D27A']]) { rr(a - 5, b - 4, 10, 10, 2, 'rgba(80,40,10,.25)'); rr(a - 5, b - 5, 10, 9, 2, c); } },
      () => { el(0, 2, 18, 13, '#7A4118'); el(0, 0, 17, 12, '#A35B1F'); rr(-10, -5, 7, 6, 2, '#F07F23'); rr(3, -6, 7, 6, 2, '#F0D27A'); rr(-2, 2, 7, 6, 2, '#F07F23'); }],
    noodle: [() => { el(0, 3, 17, 11, '#D9A23A'); for (let i = 0; i < 4; i++) { x.strokeStyle = i % 2 ? '#F8D671' : '#EFC04E'; x.lineWidth = 3; x.beginPath(); x.ellipse(0, 0, 15 - i * 4, 9 - i * 2.3, 0.2, 0, TAU); x.stroke(); } }, null,
      () => { el(0, 2, 18, 12, '#E8B64C'); ln('M-15 0Q-8-8 0-2T15-2M-14 5Q-7-2 0 4T14 4M-10 10Q-4 4 2 9T11 9M-9-6Q-2-11 9-7', '#FFE28A', 3); }],
    negi: [() => { x.save(); x.rotate(-0.6); rr(-19, -4, 20, 8, 3, '#F4F7E8'); rr(-2, -4, 12, 8, 2, '#A9CF62'); pa('M8-4L22-9L19-2L23 3L18 5L8 4Z', '#3D9447'); x.restore(); }, null,
      () => { for (const [a, b] of [[-10, -5], [1, -10], [10, -3], [-5, 4], [5, 6], [-13, 8], [13, 9]]) { el(a, b, 5, 4, '#3D9447'); el(a, b, 3.4, 2.6, '#CFE79A'); el(a, b, 1.6, 1.2, '#6DAA46'); } }],
    shrimp: [() => { ln('M-10 10C-18-4-6-16 6-12C13-9 14-2 10 2', '#8F9AA6', 11); ln('M-10 10C-18-4-6-16 6-12', '#B5BFC8', 6); pa('M-12 6L-19 16L-10 15L-4 18L-5 8Z', '#E8573F'); el(8, -5, 2, 2, INK); ln('M12-10L19-17M12-8L21-10', '#8F9AA6', 1.5); },
      () => { x.save(); x.rotate(-0.5); rr(-13, -5, 26, 11, 5, '#F6B7A4'); for (const a of [-7, -1, 5]) rr(a, -5, 2, 11, 1, '#E98B74'); pa('M12-3L22-9L19 0L22 9L12 4Z', '#E8573F'); x.restore(); },
      () => { x.save(); x.rotate(-0.5); pa('M-17 0C-18-9-9-10-5-8C0-12 8-10 13-6L13 6C8 11 0 9-5 8C-10 11-18 8-17 0Z', '#D98B24'); pa('M-14-1C-14-6-8-7-5-5C0-9 7-7 10-4C6 0-8 2-14-1Z', '#F8BE4F'); pa('M12-3L22-9L19 0L22 9L12 4Z', '#E8472F'); x.restore(); }],
    chicken: [() => { pa('M-16 2C-16-12-2-16 8-11C18-7 19 6 9 11C0 16-16 13-16 2Z', '#EFA38F'); pa('M-12 0C-11-9-1-12 7-8C10-4 4 0-2 1C-7 3-11 4-12 0Z', '#FBC7B6'); ln('M-8 8Q0 11 9 5', '#FFE6D8', 3); },
      () => { for (const [a, b] of [[-11, -4], [0, -10], [10, -4], [-6, 6], [5, 5]]) { rr(a - 6, b - 4, 12, 10, 4, '#D98774'); rr(a - 6, b - 5, 12, 9, 4, '#FBC0AE'); } },
      () => { el(0, 2, 17, 11, '#B33A1C'); for (const [a, b] of [[-9, -2], [0, -7], [9, -2], [-4, 4], [6, 5]]) { rr(a - 5, b - 4, 11, 8, 4, '#E2662F'); el(a - 1, b - 2, 2.5, 1.2, '#FFB27D'); } }],
  };
  const form = (id, step, done) => { const r = CFG.ings[id].route.length; return step + (done ? 1 : 0) >= r ? 2 : step + (done ? 1 : 0) > 0 ? 1 : 0; };
  function ing(id, v, a, b, s = 1) { at(a, b, s, () => (ING[id][v] || ING[id][0])()); }
  function burnt(a, b, s = 1) { at(a, b, s, () => { pa('M-15 5C-19-6-8-9-5-13C3-17 12-10 13-4C20 4 12 13 4 12C-4 16-13 13-15 5Z', '#1E1715'); el(-4, -4, 4, 2.5, '#4A3A34', 0.4); el(6, 3, 3, 2, '#4A3A34'); ln('M-8 6L-3 2L1 7', '#E2502B', 1.6); }); }

  const plateBase = () => { el(0, 5, 30, 15, 'rgba(60,30,10,.22)'); el(0, 1, 30, 16, '#D7DEE6'); el(0, -1, 30, 16, '#fff'); el(0, -1, 22, 11, '#EEF2F5'); };
  const bowl = (c, d) => { pa('M-27-4C-26 14-12 20 0 20C12 20 26 14 27-4Z', d); pa('M-27-6C-25 10-12 16 0 16C12 16 25 10 27-6Z', c); el(0, -6, 27, 11, d); };
  const DISH = {
    eggset: () => { plateBase(); ing('egg', 2, -10, -4, 0.95); at(16, 0, 0.5, () => { bowl('#2F5DA8', '#234680'); ing('rice', 2, 0, -14, 1.2); }); },
    curry: () => { plateBase(); ing('rice', 2, -10, -5, 0.9); ing('veg', 2, 9, -1, 0.95); },
    ramen: () => { bowl('#D93A35', '#A82622'); el(0, -6, 23, 8.5, '#C9822F'); ing('noodle', 2, -2, -8, 0.8); ing('negi', 2, 8, -10, 0.45); rr(-19, -15, 9, 11, 1, '#22352B'); },
    tendon: () => { bowl('#2B2B33', '#17171C'); el(0, -7, 23, 8, '#fff'); ing('shrimp', 2, -6, -13, 0.95); ing('shrimp', 2, 8, -10, 0.95); },
    omurice: () => { plateBase(); pa('M-23 1C-20-18 14-22 23-3C20 10-16 12-23 1Z', '#E9A81C'); pa('M-21-2C-17-18 13-20 20-5C12 2-14 5-21-2Z', '#FFD342'); ln('M-13-5L-7-10L-2-4L4-11L9-5L14-9', '#D93A35', 3); },
  };
  function dish(id, a, b, s = 1) { at(a, b, s, DISH[id]); }
  function plate(parts, a, b, s = 1) {
    const d = parts.length && Engine.dishOf(parts);
    if (d) return dish(d, a, b, s);
    at(a, b, s, () => { plateBase(); parts.forEach((p, i) => ing(p, 2, parts.length > 1 ? (i ? 11 : -11) : 0, -5, 0.85)); });
  }

  // 機嫌の顔アイコン
  function face(m, a, b, r) {
    at(a, b, r / 10, () => {
      el(0, 0, 10, 10, ['#5DB347', '#F6B923', '#E23B2E'][m]);
      const k = m === 2 ? '#fff' : INK;
      el(-3.6, -2, 1.5, 1.8, k); el(3.6, -2, 1.5, 1.8, k);
      ln(['M-5 2.5Q0 8 5 2.5', 'M-4 4H4', 'M-4 5.5Q0 1 4 5.5M-6.5-6.5L-2.5-4.5M6.5-6.5L2.5-4.5'][m], k, 1.8);
    });
  }

  // お客さん（足もとがカウンターに隠れる）
  const SKIN = ['#FFD2AB', '#F6BE92', '#FFDDBE'], HAIR = ['#3A2A24', '#6B3F22', '#221E26', '#8C5A2B'], CLO = ['#3F87B5', '#5C9C56', '#B5567C', '#8663A8', '#D98136', '#4B9C94'];
  function person(c, a, b, s, m, t) {
    const L = c.look, sk = SKIN[L % 3], h = HAIR[L % 4], cl = CLO[L % 6], T = c.type, w = T === 'big' ? 1.35 : 1;
    const jit = m === 2 ? Math.sin(t * 30) * 1 : 0;
    at(a + jit, b + Math.sin(t * 2.4 + L) * 1, s, () => {
      const body = T === 'salary' ? '#35405E' : T === 'claimer' ? '#6A2C7A' : T === 'regular' ? '#5E7F49' : cl;
      pa(`M${-25 * w} 40C${-25 * w} 14 ${-14 * w} 9 0 9C${14 * w} 9 ${25 * w} 14 ${25 * w} 40Z`, body);
      if (T === 'salary') { pa('M-8 9L0 22L8 9Z', '#fff'); pa('M-3 11H3L4 26L0 31L-4 26Z', '#D93A35'); }
      if (T === 'claimer') for (const p of [-15, -5, 5, 15]) ln(`M${p} 16V38`, '#F0C43C', 2);
      if (T === 'regular') { pa('M-9 9L0 20L9 9L5 8H-5Z', '#E9DFC2'); }
      const hw = T === 'big' ? 23 : 18;
      el(-hw, -7, 4, 5, sk); el(hw, -7, 4, 5, sk);
      el(0, -8, hw, 19, m === 2 ? '#F28C6C' : sk);
      if (T === 'regular') { pa('M-18-12C-18-30 18-30 18-12L14-14H-14Z', '#E8E4DC'); rr(-19, -19, 38, 7, 2, '#fff'); for (const p of [-12, 0, 12]) el(p, -15.5, 2, 2, '#2F5DA8'); }
      else if (T === 'claimer') { pa('M-18-10C-26-32-8-36 0-31C10-38 27-30 18-10C14-20-12-21-18-10Z', '#D9A43B'); }
      else if (T === 'big') { pa('M-22-14C-20-32 20-32 22-14C12-21-12-21-22-14Z', h); }
      else if (T === 'salary') { pa('M-18-8C-21-30-4-31 6-29C19-29 20-17 18-8C15-17 5-19-6-20C-13-19-16-15-18-8Z', '#221E26'); }
      else if (L % 2) { pa('M-19 8C-26-32 26-32 19 8C15 6 16-10 12-16C2-12-8-13-13-17C-15-10-15 6-19 8Z', h); }
      else { pa('M-18-9C-22-30 22-32 18-9C14-18 4-17-3-21C-8-17-15-17-18-9Z', h); }
      if (T === 'claimer') { rr(-14, -12, 12, 8, 3, '#1E1A22'); rr(2, -12, 12, 8, 3, '#1E1A22'); ln('M-3-10H3', '#1E1A22', 2); }
      else { el(-6.5, -7, 2, m ? 2 : 2.4, INK); el(6.5, -7, 2, m ? 2 : 2.4, INK); if (T === 'salary') { x.strokeStyle = INK; x.lineWidth = 1.4; for (const p of [-6.5, 6.5]) { x.beginPath(); x.arc(p, -7, 5, 0, TAU); x.stroke(); } } }
      if (m === 2) ln('M-12-16L-4-12M12-16L4-12', INK, 2.4);
      if (T === 'regular') ln('M-7 0Q-3-3 0 0Q3-3 7 0', '#D8D2C6', 4);
      if (m === 0) pa('M-5.5 1Q0 9 5.5 1Z', '#8E2A1B'); else if (m === 1) ln('M-4 4H4', INK, 2); else pa('M-5 7Q0-1 5 7Z', '#6E1A12');
      if (T === 'salary' && m === 0) { pa('M21-14Q26-7 21-5Q16-7 21-14Z', '#62C1EC'); }
    });
  }

  // 調理台。a,b は左上、w,h は大きさ
  function station(s, G, a, b, w, h, t, held) {
    const cx = a + w / 2, cy = b + h * 0.42, it = s.item, cook = it && (it.state === 'cook' || it.state === 'reheat'), off = Engine.stopped(G, s);
    rr(a, b + 4, w, h - 4, 8, '#76513A');
    if (s.kind === 'stove' || s.kind === 'fryer') {
      rr(a, b, w, h - 14, 8, '#C9D1D9'); rr(a, b + h - 24, w, 16, 4, '#97A2AE');
      el(a + w * 0.3, b + h - 16, 4, 4, '#4A525C'); el(a + w * 0.7, b + h - 16, 4, 4, cook && !off ? '#F0542B' : '#4A525C');
      el(cx, cy + 5, 30, 23, '#5C6570');
      if (!off) for (let i = 0; i < 12; i++) { const q = (i / 12) * TAU, r = cook || (it && it.state !== 'cook') ? 5 + Math.sin(t * 20 + i * 2) * 1.5 : 2; el(cx + Math.cos(q) * 29, cy + 5 + Math.sin(q) * 22, 2.4, r, '#3FA9F0'); }
    }
    if (s.kind === 'stove') { ln(`M${cx + 18} ${cy + 18}L${cx + 31} ${cy + 30}`, '#5A2E18', 8); el(cx, cy + 3, 28, 24, '#17171C'); el(cx, cy, 28, 24, '#2B2B33'); el(cx, cy, 23.5, 19.5, '#454551'); }
    if (s.kind === 'fryer') { rr(cx - 34, cy - 4, 68, 8, 4, '#3A434E'); el(cx, cy + 5, 28, 24, '#5A6673'); el(cx, cy, 28, 23, '#8996A3'); el(cx, cy, 24, 19, '#DD9A22'); el(cx, cy - 1, 22, 17, '#F3B93A'); if (it && !off) for (let i = 0; i < 9; i++) { const q = i * 2.4, r = 10 + ((i * 7 + t * 14) % 10); el(cx + Math.cos(q) * r, cy + Math.sin(q) * r * 0.75, 2.2, 1.8, '#FFE9A0'); } }
    if (s.kind === 'board') { rr(a, b, w, h - 14, 8, '#B9855A'); rr(a, b + h - 24, w, 16, 4, '#94653F'); rr(cx - 31, cy - 21, 62, 46, 6, '#C79A5C'); rr(cx - 31, cy - 24, 62, 45, 6, '#F0CD93'); ln(`M${cx - 24} ${cy - 12}H${cx + 12}M${cx - 18} ${cy + 12}H${cx + 22}`, '#DDB273', 1.5); }
    if (s.kind === 'range') {
      rr(a, b, w, h - 14, 8, '#B9855A'); rr(a, b + h - 24, w, 16, 4, '#94653F');
      rr(cx - 34, cy - 23, 68, 50, 6, '#8E979F'); rr(cx - 34, cy - 26, 68, 49, 6, '#F2F4F5'); rr(cx - 29, cy - 20, 44, 37, 4, cook ? '#FFB545' : '#4A4F58'); rr(cx - 26, cy + 12, 38, 3, 1, cook ? '#FFE0A0' : '#6A707A');
      el(cx + 24, cy - 13, 4.5, 4.5, '#C2CAD1'); ln(`M${cx + 24} ${cy - 13}l${Math.cos(t * (cook ? 4 : 0)) * 3} ${Math.sin(t * (cook ? 4 : 0)) * 3}`, INK, 1.6); el(cx + 24, cy + 2, 3, 3, cook ? '#5DB347' : '#9AA3AB');
    }
    if (it && !held) {
      const ox = s.kind === 'range' ? -7 : 0, sc = s.kind === 'range' ? 0.85 : 1;
      if (it.state === 'burnt') burnt(cx + ox, cy, 1.1);
      else {
        const hop = it.state === 'done' ? Math.abs(Math.sin(t * 6)) * 2.5 : cook && s.kind === 'stove' && !off ? Math.sin(t * 24) * 0.7 : 0;
        ing(it.ing, form(it.ing, it.step, it.state !== 'cook' || it.t > it.dur * 0.65), cx + ox, cy - hop, sc);
        if (it.state === 'cold') { rr(cx + ox - 20, cy - 18, 40, 34, 4, 'rgba(120,190,235,.55)'); }
      }
      if (s.kind === 'board' && cook) { const k = Math.abs(Math.sin(t * 11)), kx = cx - 14 + (it.t / it.dur) * 28; x.save(); x.translate(kx, cy - 8 - k * 12); rr(-3, -14, 6, 26, 1.5, '#DDE4EA'); rr(-3, -14, 2, 26, 1, '#A7B2BC'); rr(-4, -28, 8, 15, 3, '#5A2E18'); x.restore(); }
      badge(G, s, it, a + w - 13, b + 12, t, off);
    }
  }
  // 残り時間の輪。調理中＝緑、完成＝チェック＋赤い残り、焦げ＝×
  function badge(G, s, it, a, b, t, off) {
    const arc = (p, c) => { x.strokeStyle = c; x.lineWidth = 4; x.lineCap = 'butt'; x.beginPath(); x.arc(a, b, 10, -TAU / 4, -TAU / 4 + TAU * Math.max(0, Math.min(1, p))); x.stroke(); };
    const S = CFG.stations[s.kind];
    if (it.state === 'cook' || it.state === 'reheat') { el(a, b, 13, 13, '#fff'); arc(1, '#E4DCCF'); arc(it.t / it.dur, off ? '#98A2AD' : '#4CA83B'); tx(String(Math.max(1, Math.ceil(it.dur - it.t))), a, b + 0.5, 11); }
    else if (it.state === 'done') {
      const lim = S.burn ? Engine.burnTime(G, s.kind) : S.cold || 0, p = lim ? 1 - it.t / lim : 1, hot = S.burn && p < 0.5, k = hot ? 1 + Math.abs(Math.sin(t * 12)) * 0.18 : 1;
      at(a, b, k, () => { x.translate(-a, -b); el(a, b, 13, 13, hot ? '#E23B2E' : '#4CA83B'); if (lim) arc(p, '#fff'); if (hot) tx('!', a, b + 0.5, 13, '#fff', 'center', 900); else ln(`M${a - 4} ${b}L${a - 1} ${b + 3.5}L${a + 4.5} ${b - 3.5}`, '#fff', 2.6); });
    } else if (it.state === 'burnt') { el(a, b, 13, 13, INK); ln(`M${a - 4} ${b - 4}l8 8m0-8l-8 8`, '#fff', 3); }
    else { rr(a - 43, b - 11, 54, 21, 10, '#2F7FB8'); tx('温め直す', a - 16, b, 11, '#fff'); }
  }
  function trash(a, b, w, h, hot) {
    const cx = a + w / 2, cy = b + h * 0.48;
    at(cx, cy, hot ? 1.12 : 1, () => { el(0, 25, 22, 6, 'rgba(0,0,0,.2)'); pa('M-19-12H19L15 25H-15Z', '#5F7F8C'); ln('M-8-6L-6 19M0-6V19M8-6L6 19', '#48646F', 3); x.save(); if (hot) { x.translate(0, -8); x.rotate(-0.25); } rr(-22, -20, 44, 9, 4, '#7FA0AD'); rr(-7, -25, 14, 6, 3, '#7FA0AD'); x.restore(); });
  }
  function rat(a, b, s, t) { at(a, b + Math.sin(t * 14) * 1.5, s, () => { ln('M18 10Q32 14 28-4', '#D58C92', 3); el(2, 5, 19, 13, '#7B7480'); el(-12, -2, 11, 10, '#7B7480'); el(-18, -11, 6, 6, '#7B7480'); el(-18, -11, 3.5, 3.5, '#E9A3A9'); el(-5, -12, 6, 6, '#7B7480'); el(-5, -12, 3.5, 3.5, '#E9A3A9'); el(-15, -3, 1.8, 2, INK); el(-23, 1, 2.6, 2.2, '#E9A3A9'); rr(-20, 4, 4, 5, 1, '#fff'); }); }
  function staff(a, b, s) { at(a, b, s, () => { pa('M-16 30C-16 10-9 8 0 8C9 8 16 10 16 30Z', '#F0542B'); rr(-9, 12, 18, 18, 2, '#fff'); el(0, -6, 13, 14, '#FFD2AB'); pa('M-14-6C-16-24 16-24 14-6C8-13-8-13-14-6Z', '#F59A23'); el(-4.5, -4, 1.7, 2, INK); el(4.5, -4, 1.7, 2, INK); pa('M-4 2Q0 7 4 2Z', '#8E2A1B'); }); }
  function finger(a, b) { at(a, b, 1, () => { pa('M-5 0C-5-7 5-7 5 0V13C12 12 19 15 19 22C19 34 13 40 4 40C-5 40-8 34-13 26C-17 20-11 16-5 21Z', '#fff'); ln('M-5 21V0C-5-7 5-7 5 0V13C12 12 19 15 19 22C19 34 13 40 4 40C-5 40-8 34-13 26C-17 20-11 16-5 21', INK, 2.4); }); }

  globalThis.Draw = { use: c => { x = c; }, el, rr, pa, ln, tx, txo, at, ing, form, burnt, dish, plate, face, person, station, trash, rat, staff, finger, INK, F };
})();
