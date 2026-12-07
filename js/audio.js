// 音はその場で合成する（音声ファイルなし）
(() => {
  let ac, out, bgmG, nbuf, on = true, timer = 0, next = 0, beat = 0, playing = false, fast = false;
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  function init() {
    if (ac) { if (ac.state !== 'running' && !document.hidden) ac.resume().catch(() => {}); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A(); out = ac.createGain(); out.gain.value = on ? 0.8 : 0;
    const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination);
    bgmG = ac.createGain(); bgmG.gain.value = 0.5; bgmG.connect(out);
    nbuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function tone(f, t, d, v, type = 'triangle', to = out, f2) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(to); o.start(t); o.stop(t + d + 0.02);
  }
  function noise(t, d, v, f, q = 1, to = out, type = 'bandpass') {
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nbuf; b.type = type; b.frequency.value = f; b.Q.value = q;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b); b.connect(g); g.connect(to); s.start(t, Math.random() * 0.4, Math.min(d + 0.02, 0.6));
  }
  const SFX = {
    pick: t => tone(620, t, 0.05, 0.12), no: t => tone(190, t, 0.12, 0.16, 'square', out, 130),
    stove: t => { noise(t, 0.5, 0.28, 5200, 0.6); }, fryer: t => { noise(t, 0.55, 0.36, 6800, 0.5); }, range: t => { tone(980, t, 0.07, 0.14, 'square'); },
    board: t => { for (let i = 0; i < 3; i++) { noise(t + i * 0.1, 0.05, 0.4, 1300, 2); tone(210, t + i * 0.1, 0.05, 0.25); } },
    done: t => { tone(1318, t, 0.22, 0.2); tone(1760, t + 0.08, 0.3, 0.2); }, plate: t => { tone(2100, t, 0.12, 0.1, 'sine'); tone(3150, t, 0.08, 0.05, 'sine'); },
    full: t => [784, 988, 1318].forEach((f, i) => tone(f, t + i * 0.05, 0.18, 0.16)),
    serve: t => { [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, t + i * 0.055, 0.22, 0.17)); noise(t + 0.16, 0.12, 0.14, 8000); },
    half: t => { tone(880, t, 0.12, 0.16); tone(1175, t + 0.08, 0.16, 0.16); }, redo: t => { tone(330, t, 0.16, 0.2, 'sawtooth', out, 260); tone(294, t + 0.18, 0.28, 0.2, 'sawtooth', out, 190); },
    burn: t => { noise(t, 0.5, 0.45, 900, 0.5); tone(160, t, 0.35, 0.25, 'sawtooth', out, 60); }, cold: t => tone(700, t, 0.3, 0.12, 'sine', out, 320),
    sit: t => { tone(1175, t, 0.16, 0.1, 'sine'); tone(880, t + 0.13, 0.24, 0.1, 'sine'); }, mood: t => tone(300, t, 0.12, 0.14, 'square', out, 240),
    angry: t => { [392, 330, 262, 196].forEach((f, i) => tone(f, t + i * 0.09, 0.16, 0.2, 'sawtooth')); }, trash: t => { noise(t, 0.16, 0.35, 500, 1); tone(120, t, 0.1, 0.25); },
    warn: t => { for (let i = 0; i < 4; i++) tone(i % 2 ? 740 : 990, t + i * 0.14, 0.12, 0.15, 'square'); }, rathit: t => tone(1500, t, 0.14, 0.2, 'square', out, 2600), blackout: t => tone(400, t, 0.7, 0.3, 'sawtooth', out, 40),
    tv: t => [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.1, 0.25, 0.18, 'square')), buy: t => { tone(1568, t, 0.1, 0.18); tone(2093, t + 0.08, 0.3, 0.18); },
    clear: t => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, t + i * 0.13, 0.32, 0.2)), closed: t => [392, 370, 349, 330].forEach((f, i) => tone(f, t + i * 0.28, 0.4, 0.22, 'sawtooth')),
  };
  // 食堂のドタバタした曲（8小節、8分音符64個）
  const MEL = [72, 0, 74, 76, 0, 79, 76, 0, 81, 79, 0, 76, 74, 0, 0, 0, 72, 0, 74, 76, 0, 79, 81, 0, 84, 0, 81, 79, 76, 0, 0, 0, 77, 0, 77, 81, 0, 84, 81, 0, 79, 76, 0, 72, 76, 0, 0, 0, 74, 74, 0, 76, 78, 0, 74, 0, 79, 0, 83, 0, 79, 77, 76, 74];
  const BASS = [48, 45, 48, 55, 53, 48, 50, 43], CH = [[64, 67], [60, 64], [64, 67], [62, 65], [60, 69], [64, 67], [66, 69], [65, 71]];
  function sched() {
    if (!ac || !playing || ac.state !== 'running') return;
    if (next < ac.currentTime) next = ac.currentTime + 0.05;
    while (next < ac.currentTime + 0.25) {
      const i = beat % 64, bar = i >> 3, e = i % 8, len = 60 / (fast ? 176 : 132) / 2;
      if (MEL[i]) tone(hz(MEL[i]), next, 0.17, 0.13, 'square', bgmG);
      if (e % 4 === 0) tone(hz(BASS[bar] + (e ? 7 : 0) - (BASS[bar] > 50 && e ? 12 : 0)), next, 0.2, 0.36, 'triangle', bgmG);
      if (e % 2 === 1) CH[bar].forEach(n => tone(hz(n), next, 0.07, 0.07, 'triangle', bgmG));
      if (e % 4 === 2) noise(next, 0.08, 0.13, 2200, 0.7, bgmG);
      if (fast || e % 2 === 0) noise(next, 0.03, 0.07, 9000, 1, bgmG, 'highpass');
      next += len; beat++;
    }
  }
  globalThis.Sound = {
    init, sfx(n) { if (ac && on && ac.state === 'running' && SFX[n]) SFX[n](ac.currentTime + 0.005); },
    set(v) { on = v; if (ac) out.gain.value = v ? 0.8 : 0; },
    bgm(v) { playing = v; clearInterval(timer); if (v) { beat = 0; next = 0; timer = setInterval(sched, 60); } }, hold(v) { playing = !v; }, fast(v) { fast = v; },
    sleep() { if (ac) ac.suspend().catch(() => {}); },
  };
})();
