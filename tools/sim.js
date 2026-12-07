// 自動プレイで難しさを見る： node tools/sim.js
require('../js/config.js'); require('../js/engine.js');
function rngOf(s) { return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function play(day, up, sec, rng) {
  const G = Engine.newDay(day, up, rng); let w = 1;
  while (!G.over && G.t < 400) {
    Engine.step(G, 0.05); G.ev.length = 0; w -= 0.05;
    if (w > 0) continue;
    if (G.event && G.event.on && G.event.id === 'rat') { Engine.tapRat(G); w = 0.4; continue; }
    const s = Engine.suggest(G); if (!s) continue;
    s[1].k === 'tap' ? Engine.tapStation(G, s[0].i) : Engine.drop(G, s[0], s[1]);
    w = sec * (0.8 + rng() * 0.4);
  }
  if (!G.over) throw new Error('終わらない day' + day);
  return G;
}
const N = 200, names = { 0.9: '速い人', 1.4: '普通の人', 2.2: 'ゆっくり' };
for (const sec of [0.9, 1.4, 2.2]) {
  console.log(`\n■ ${names[sec]}（1操作 ${sec}秒）`);
  // 営業を続け、閉店しても強化は残す。安い順に買う
  const runs = [];
  for (let r = 0; r < N; r++) {
    const rng = rngOf(r * 77 + 1); let money = 0; const up = {}; const res = []; 
    for (let k = 0; k < 8; k++) {
      let d = 1;
      for (; d < 60; d++) {
        const G = play(d, up, sec, rng); money += G.money;
        for (;;) { const c = Object.keys(CFG.upgrades).map(u => [u, CFG.upgrades[u].cost[up[u] || 0]]).filter(x => x[1] && x[1] <= money).sort((a, b) => a[1] - b[1])[0]; if (!c) break; money -= c[1]; up[c[0]] = (up[c[0]] || 0) + 1; }
        if (G.over === 'closed') break;
      }
      res.push(d - 1);
    }
    runs.push(res);
  }
  const med = a => a.sort((x, y) => x - y)[a.length >> 1];
  console.log('続いた日数の中央値（1回目〜8回目の挑戦）:', [...Array(8).keys()].map(k => med(runs.map(r => r[k]))).join(' '));
  for (const up of [{}, { stove: 2, board: 1, range: 1, fryer: 1, pot: 3, staff: 1 }])
    console.log(Object.keys(up).length ? '全強化' : '強化なし', [1, 2, 3, 5, 7, 10, 13, 16, 20].map(d => { let ok = 0, m = 0; for (let i = 0; i < 100; i++) { const G = play(d, up, sec, rngOf(i + d * 999)); ok += G.over === 'clear'; m += G.money; } return `${d}日目${ok}%(${Math.round(m / 100)}円)`; }).join(' '));
}
