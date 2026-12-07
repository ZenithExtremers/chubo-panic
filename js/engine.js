// ゲームの計算だけ（画面なし）。tools/sim.js からも使う。
(() => {
  const C = CFG;
  const keys = Object.keys;
  function weighted(rng, arr, w) {
    let r = rng() * arr.reduce((a, x) => a + w(x), 0);
    for (const x of arr) if ((r -= w(x)) < 0) return x;
    return arr[arr.length - 1];
  }
  const dishesOn = d => keys(C.dishes).filter(k => C.dishes[k].day <= d);
  const typesOn = d => keys(C.types).filter(k => C.types[k].day <= d);
  const ingsOn = d => keys(C.ings).filter(i => dishesOn(d).some(k => C.dishes[k].parts.includes(i)));

  function newDay(day, up = {}, rng = Math.random) {
    const G = {
      day, up, rng, t: 0, stations: [], plates: [], seats: Array(C.customers.seats).fill(null), queue: [], arrivals: [],
      angry: 0, money: 0, score: 0, served: 0, burnt: 0, event: null, nextEvent: null, over: null, staffT: 0, ev: [], ings: ingsOn(day), dishes: dishesOn(day), uid: 1,
    };
    const n = { stove: 1 + (up.stove || 0), fryer: G.dishes.includes('tendon') ? 1 + (up.fryer || 0) : 0, board: 1 + (up.board || 0), range: 1 + (up.range || 0) };
    for (const k of keys(n)) for (let i = 0; i < n[k]; i++) G.stations.push({ kind: k, n: i, item: null });
    for (let i = 0; i < C.plates; i++) G.plates.push({ parts: [] });
    const c = C.customers, total = Math.min(c.max, Math.round(c.first + c.perDay * (day - 1)));
    // ラッシュの重みをつけた時間軸を等分し、少しずらす
    const dens = t => (C.day.rush.some(([a, b]) => t >= a && t < b) ? C.day.rushWeight : 1);
    const cum = []; let s = 0;
    for (let t = 2; t < C.day.lastOrder; t += 0.5) { s += dens(t); cum.push([t, s]); }
    for (let i = 0; i < total; i++) {
      const u = i === 0 ? 0 : ((i + (rng() - 0.5) * 0.7) / total) * s;
      const type = weighted(rng, typesOn(day), k => C.types[k].weight);
      const T = C.types[type];
      const max = c.patience * Math.max(c.patienceMin, 1 - c.patienceDown * (day - 1)) * T.patience;
      G.arrivals.push({ id: G.uid++, at: cum.find(x => x[1] >= u)[0], type, dish: G.dishes[Math.floor(rng() * G.dishes.length)], max, left: max, need: T.count || 1, got: 0, look: Math.floor(rng() * 1000) });
    }
    if (day === 1) { G.arrivals[0].dish = 'eggset'; }
    G.arrivals.sort((a, b) => a.at - b.at);
    if (day >= C.events.fromDay && rng() < C.events.chance) {
      const l = keys(C.events.list);
      G.nextEvent = { id: l[Math.floor(rng() * l.length)], at: 20 + rng() * 90 };
    }
    return G;
  }

  const mood = c => (c.left / c.max > 0.6 ? 0 : c.left / c.max > 0.3 ? 1 : 2);
  const active = G => G.stations.filter(s => s.item && (s.item.state === 'cook' || s.item.state === 'reheat') && !stopped(G, s)).length;
  const stopped = (G, s) => s.kind === 'stove' && !!G.event && G.event.id === 'blackout' && G.event.on;
  const burnTime = (G, kind) => C.stations[kind].burn + (G.up.pot || 0) * C.upgrades.pot.sec;
  const dishOf = parts => keys(C.dishes).find(k => C.dishes[k].parts.length === parts.length && C.dishes[k].parts.every(p => parts.includes(p)));
  const fits = (G, parts, ing) => !parts.includes(ing) && G.dishes.some(k => [...parts, ing].every(p => C.dishes[k].parts.includes(p)));
  const blocked = (G, ing) => !!G.event && G.event.on && G.event.id === 'rat' && G.event.ing === ing;

  // src：{k:'ing',id} {k:'st',i} {k:'pl',i}　dst：{k:'st',i} {k:'pl',i} {k:'seat',i} {k:'trash'}
  function canDrag(G, a) {
    if (a.k === 'ing') return !blocked(G, a.id);
    if (a.k === 'pl') return G.plates[a.i].parts.length > 0;
    const it = G.stations[a.i].item;
    return !!it && (it.state === 'done' || it.state === 'burnt');
  }
  function canDrop(G, a, b) {
    if (!canDrag(G, a)) return false;
    if (a.k === 'ing') return b.k === 'st' && !G.stations[b.i].item && G.stations[b.i].kind === C.ings[a.id].route[0][0];
    if (b.k === 'trash') return true;
    if (a.k === 'pl') {
      const c = b.k === 'seat' && G.seats[b.i];
      return !!c && dishOf(G.plates[a.i].parts) === c.dish;
    }
    const it = G.stations[a.i].item;
    if (it.state !== 'done') return false;
    const next = C.ings[it.ing].route[it.step + 1];
    if (next) return b.k === 'st' && !G.stations[b.i].item && G.stations[b.i].kind === next[0];
    return b.k === 'pl' && fits(G, G.plates[b.i].parts, it.ing);
  }
  function drop(G, a, b) {
    if (G.over || !canDrop(G, a, b)) return false;
    if (a.k === 'ing') put(G, b.i, a.id, 0);
    else if (b.k === 'trash') {
      if (a.k === 'pl') G.plates[a.i].parts = []; else G.stations[a.i].item = null;
      G.ev.push({ e: 'trash' });
    } else if (a.k === 'pl') { G.plates[a.i].parts = []; serve(G, b.i); } else {
      const it = G.stations[a.i].item;
      G.stations[a.i].item = null;
      if (b.k === 'st') put(G, b.i, it.ing, it.step + 1);
      else { G.plates[b.i].parts.push(it.ing); G.ev.push({ e: 'plate', i: b.i, full: !!dishOf(G.plates[b.i].parts) }); }
    }
    return true;
  }
  function put(G, i, ing, step) {
    G.stations[i].item = { ing, step, state: 'cook', t: 0, dur: C.ings[ing].route[step][1] };
    G.ev.push({ e: 'put', i, kind: G.stations[i].kind });
  }
  function serve(G, i, staff) {
    const c = G.seats[i], T = C.types[c.type];
    c.got++;
    if (c.got < c.need) { c.left = Math.min(c.max, c.left + c.max * 0.25); G.ev.push({ e: 'half', i }); return; }
    if (T.redo && !c.redone) { c.redone = true; c.got = 0; c.left = c.max; G.ev.push({ e: 'redo', i }); return; }
    const pay = Math.round((C.dishes[c.dish].price * c.need * (1 + (T.tip || 0))) / 10) * 10;
    const combo = C.combo[Math.min(active(G), C.combo.length - 1)];
    const tv = G.event && G.event.on && G.event.id === 'tv' ? C.events.list.tv.mult : 1;
    const pts = Math.round(pay * combo * tv);
    G.money += pay; G.score += pts; G.served++;
    G.seats[i] = null;
    G.ev.push({ e: 'serve', i, pay, pts, combo, tv, c, staff });
  }
  function tapStation(G, i) {
    const it = G.stations[i].item;
    if (!it || it.state !== 'cold') return false;
    it.state = 'reheat'; it.t = 0; it.dur = C.stations.range.reheat;
    G.ev.push({ e: 'put', i, kind: 'range' });
    return true;
  }
  function tapRat(G) {
    if (!(G.event && G.event.on && G.event.id === 'rat')) return false;
    G.event.taps++;
    G.ev.push({ e: 'rathit' });
    if (G.event.taps >= C.events.list.rat.taps) { G.event = null; G.ev.push({ e: 'eventend', id: 'rat' }); }
    return true;
  }
  function leave(G, c, i) {
    G.angry++;
    G.ev.push({ e: 'angry', i, c });
    if (G.angry >= C.angryLimit) { G.over = 'closed'; G.ev.push({ e: 'closed' }); }
  }

  // held：いま指で持っている調理台の番号（持っている間は焦げない）
  function step(G, dt, held = -1) {
    if (G.over) return;
    G.t += dt;
    while (G.arrivals.length && G.arrivals[0].at <= G.t) G.queue.push(G.arrivals.shift());
    for (let i = 0; i < G.seats.length; i++) if (!G.seats[i] && G.queue.length) { G.seats[i] = G.queue.shift(); G.seats[i].sat = G.t; G.ev.push({ e: 'sit', i }); }
    // 事件
    if (G.nextEvent && G.t >= G.nextEvent.at) {
      const id = G.nextEvent.id;
      G.event = { id, on: false, t: 0, taps: 0, ing: G.ings[Math.floor(G.rng() * G.ings.length)] };
      G.nextEvent = null; G.ev.push({ e: 'warn', id });
    } else if (G.event) {
      const E = G.event; E.t += dt;
      if (!E.on && E.t >= C.events.warn) { E.on = true; E.t = 0; G.ev.push({ e: 'event', id: E.id }); }
      else if (E.on && E.t >= C.events.list[E.id].dur) { G.event = null; G.ev.push({ e: 'eventend', id: E.id }); }
    }
    // 調理
    G.stations.forEach((s, i) => {
      const it = s.item;
      if (!it || i === held || stopped(G, s)) return;
      it.t += dt;
      const S = C.stations[s.kind];
      if ((it.state === 'cook' || it.state === 'reheat') && it.t >= it.dur) { it.state = 'done'; it.t = 0; G.ev.push({ e: 'done', i }); }
      else if (it.state === 'done' && S.burn && it.t >= burnTime(G, s.kind)) {
        it.state = 'burnt'; it.t = 0; G.burnt++;
        const c = G.seats.find(x => x && C.dishes[x.dish].parts.includes(it.ing));
        if (c) c.left -= C.burnPenalty;
        G.ev.push({ e: 'burn', i });
      } else if (it.state === 'done' && S.cold && it.t >= S.cold) { it.state = 'cold'; it.t = 0; G.ev.push({ e: 'cold', i }); }
    });
    // バイト
    if (G.up.staff) {
      G.staffT += dt;
      if (G.staffT >= C.upgrades.staff.every) {
        const b = bestServe(G);
        if (b) { G.staffT = 0; G.plates[b[0]].parts = []; G.ev.push({ e: 'staff', from: b[0], to: b[1] }); serve(G, b[1], true); }
      }
    }
    // 待ち時間
    for (let i = 0; i < G.seats.length && !G.over; i++) {
      const c = G.seats[i]; if (!c) continue;
      const m = mood(c); c.left -= dt;
      if (c.left <= 0) { G.seats[i] = null; leave(G, c, i); } else if (mood(c) > m) G.ev.push({ e: 'mood', i, m: mood(c) });
    }
    for (const c of [...G.queue]) { c.left -= dt * C.customers.queueRate; if (c.left <= 0 && !G.over) { G.queue.splice(G.queue.indexOf(c), 1); leave(G, c, -1); } }
    if (!G.over && !G.arrivals.length && !G.queue.length && G.seats.every(x => !x)) { G.over = 'clear'; G.ev.push({ e: 'clear' }); }
  }
  function bestServe(G) {
    let best = null, bl = 1e9;
    G.plates.forEach((p, pi) => {
      const d = p.parts.length && dishOf(p.parts); if (!d) return;
      G.seats.forEach((c, si) => { if (c && c.dish === d && c.left < bl) { best = [pi, si]; bl = c.left; } });
    });
    return best;
  }

  // 次にやるとよい操作。遊び方の案内と自動プレイに使う。[src, dst] か null
  function suggest(G) {
    const b = bestServe(G);
    if (b) return [{ k: 'pl', i: b[0] }, { k: 'seat', i: b[1] }];
    const want = G.seats.map((c, i) => c && { c, i }).filter(Boolean).sort((x, y) => x.c.left - y.c.left);
    // 皿を注文に割り当てる
    const used = new Set(), jobs = [];
    for (const { c } of want) for (let n = c.got; n < c.need; n++) {
      const P = C.dishes[c.dish].parts;
      let pi = -1, best = 0;
      G.plates.forEach((p, i) => { if (!used.has(i) && p.parts.length > best && p.parts.every(x => P.includes(x))) { pi = i; best = p.parts.length; } });
      if (pi < 0) pi = G.plates.findIndex((p, i) => !used.has(i) && !p.parts.length);
      if (pi >= 0) used.add(pi);
      jobs.push({ pi, miss: P.filter(x => pi < 0 || !G.plates[pi].parts.includes(x)) });
    }
    const st = G.stations.map((s, i) => ({ s, i })).filter(x => x.s.item);
    const order = st.filter(x => x.s.item.state === 'done').sort((x, y) => (C.stations[y.s.kind].burn ? 1 : 0) - (C.stations[x.s.kind].burn ? 1 : 0) || y.s.item.t - x.s.item.t);
    for (const { s, i } of order) {
      const next = C.ings[s.item.ing].route[s.item.step + 1];
      if (next) { const j = G.stations.findIndex(x => x.kind === next[0] && !x.item); if (j >= 0) return [{ k: 'st', i }, { k: 'st', i: j }]; continue; }
      const job = jobs.find(j => j.pi >= 0 && j.miss.includes(s.item.ing));
      if (job) return [{ k: 'st', i }, { k: 'pl', i: job.pi }];
    }
    const bad = st.find(x => x.s.item.state === 'burnt');
    if (bad) return [{ k: 'st', i: bad.i }, { k: 'trash' }];
    const cold = st.find(x => x.s.item.state === 'cold');
    if (cold) return [{ k: 'st', i: cold.i }, { k: 'tap' }];
    const have = {}; st.forEach(x => { have[x.s.item.ing] = (have[x.s.item.ing] || 0) + 1; });
    for (const j of jobs) for (const ing of [...j.miss].sort((p, q) => C.ings[q].route.length - C.ings[p].route.length)) {
      if (have[ing] > 0) { have[ing]--; continue; }
      if (blocked(G, ing)) continue;
      const k = G.stations.findIndex(x => x.kind === C.ings[ing].route[0][0] && !x.item);
      if (k >= 0) return [{ k: 'ing', id: ing }, { k: 'st', i: k }];
    }
    if (jobs.some(j => j.pi < 0)) { const p = G.plates.findIndex((x, i) => !used.has(i) && x.parts.length); if (p >= 0) return [{ k: 'pl', i: p }, { k: 'trash' }]; }
    return null;
  }
  globalThis.Engine = { newDay, step, canDrag, canDrop, drop, tapStation, tapRat, mood, active, stopped, burnTime, dishOf, blocked, suggest, dishesOn, typesOn, ingsOn };
})();
