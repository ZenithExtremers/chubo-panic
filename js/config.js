// 調整する数値は全部ここ。時間は秒、お金は円。
globalThis.CFG = {
  version: '1.0.1',
  day: { length: 150, lastOrder: 135, rush: [[40, 65], [105, 130]], rushWeight: 2.6 },
  customers: { first: 8, perDay: 1.2, max: 26, patience: 45, patienceDown: 0.02, patienceMin: 0.6, queueRate: 0.4, seats: 4 },
  angryLimit: 3,
  plates: 3,
  burnPenalty: 5,
  // 調理台。burn：完成から焦げるまで／cold：完成から冷めるまで
  stations: {
    stove: { name: 'コンロ', burn: 5 },
    fryer: { name: '揚げ鍋', burn: 4 },
    board: { name: 'まな板' },
    range: { name: 'レンジ', cold: 10, reheat: 3 },
  },
  // 材料と手順（調理台, 秒）
  ings: {
    egg: { name: '卵', route: [['stove', 6]] },
    rice: { name: 'ごはん', route: [['range', 5]] },
    veg: { name: '野菜', route: [['board', 4], ['stove', 10]] },
    noodle: { name: '麺', route: [['stove', 8]] },
    negi: { name: 'ねぎ', route: [['board', 3]] },
    shrimp: { name: 'えび', route: [['board', 3], ['fryer', 8]] },
    chicken: { name: '鶏肉', route: [['board', 4], ['stove', 7]] },
  },
  dishes: {
    eggset: { name: '目玉焼き定食', day: 1, price: 450, parts: ['egg', 'rice'] },
    curry: { name: 'カレー', day: 1, price: 700, parts: ['veg', 'rice'] },
    ramen: { name: 'ラーメン', day: 3, price: 800, parts: ['noodle', 'negi'] },
    tendon: { name: '天丼', day: 5, price: 950, parts: ['shrimp', 'rice'] },
    omurice: { name: 'オムライス', day: 7, price: 1000, parts: ['chicken', 'egg', 'rice'] },
  },
  types: {
    normal: { name: '普通のお客', day: 1, weight: 5, patience: 1 },
    salary: { name: '急ぎのサラリーマン', day: 2, weight: 2, patience: 0.65, note: '待てる時間が短い' },
    regular: { name: '常連', day: 2, weight: 2, patience: 1, tip: 0.3, note: 'チップが3割つく' },
    big: { name: '大食い', day: 4, weight: 1.3, patience: 1.5, count: 2, note: '同じ品を2人前たのむ' },
    claimer: { name: 'クレーマー', day: 6, weight: 1, patience: 1, redo: true, note: '1回だけ作り直しを要求' },
  },
  combo: [1, 1, 1.1, 1.2, 1.3], // 渡した瞬間に動いている調理台の数 → 点数の倍率
  events: {
    fromDay: 3, chance: 0.4, warn: 2,
    list: {
      blackout: { name: '停電', text: 'コンロが止まった！', dur: 8 },
      rat: { name: 'ネズミ', text: '3回タップで追い払え！', dur: 10, taps: 3 },
      tv: { name: 'テレビ取材', text: '今だけ点数2倍！', dur: 20, mult: 2 },
    },
  },
  upgrades: {
    pot: { name: '焦げにくい鍋', desc: '焦げるまで +1.5秒（コンロと揚げ鍋）', cost: [4000, 12000, 30000], sec: 1.5 },
    stove: { name: 'コンロを増やす', desc: '同時に焼ける数が増える', cost: [6000, 25000] },
    board: { name: 'まな板を増やす', desc: '2つ同時に切れる', cost: [8000] },
    range: { name: 'レンジを増やす', desc: '2つ同時に温められる', cost: [8000] },
    fryer: { name: '揚げ鍋を増やす', desc: '天丼が出る5日目から使える', cost: [20000] },
    staff: { name: 'バイトを雇う', desc: '6秒に1回、できた皿を運んでくれる', cost: [30000], every: 6 },
  },
};
