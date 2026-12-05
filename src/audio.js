/* 딥 코어 마이너 — WebAudio 칩튠 */
window.DCM = window.DCM || {};
(function (D) {
  "use strict";
  let ctx = null, master = null, sfx = null, mus = null;
  let muted = false, musicOn = true;
  try { muted = localStorage.getItem("dcm_mute") === "1"; musicOn = localStorage.getItem("dcm_music") !== "0"; } catch (e) {}

  function ensure() {
    if (ctx) return ctx;
    try {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
      master = ctx.createGain(); master.gain.value = muted ? 0 : 0.85; master.connect(ctx.destination);
      sfx = ctx.createGain(); sfx.gain.value = 0.55; sfx.connect(master);
      mus = ctx.createGain(); mus.gain.value = musicOn ? 0.115 : 0; mus.connect(master);
      // 잔향
      const dl = ctx.createDelay(0.4); dl.delayTime.value = 0.17;
      const fb = ctx.createGain(); fb.gain.value = 0.22;
      const wet = ctx.createGain(); wet.gain.value = 0.22;
      dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(master);
      A.rev = dl;
    } catch (e) { ctx = null; }
    return ctx;
  }

  function tone(freq, dur, type, vol, slide, dest, when) {
    const c = ensure(); if (!c) return;
    if (c.state === "suspended") c.resume();
    const t0 = when || c.currentTime;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || "triangle";
    o.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.18, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(dest || sfx);
    o.start(t0); o.stop(t0 + dur + 0.03);
  }

  function noise(dur, vol, freq, q, type) {
    const c = ensure(); if (!c) return;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.6);
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = type || "bandpass";
    f.frequency.value = freq || 900; f.Q.value = q || 0.8;
    const g = c.createGain(); g.gain.value = vol || 0.2;
    src.connect(f); f.connect(g); g.connect(sfx);
    src.start();
  }

  const PENTA = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.7, 1318.5, 1567.98, 1760];

  const A = D.audio = {
    unlock() {
      ensure();
      if (ctx && ctx.state === "suspended") ctx.resume();
      if (A._pending) { const m = A._pending; A._pending = null; A._mood = null; A.bgm(m); }
    },
    isMuted() { return muted; },
    isMusicOn() { return musicOn; },
    setMute(m) { muted = m; try { localStorage.setItem("dcm_mute", m ? "1" : "0"); } catch (e) {} if (master) master.gain.value = m ? 0 : 0.85; },
    setMusic(m) { musicOn = m; try { localStorage.setItem("dcm_music", m ? "1" : "0"); } catch (e) {} if (mus) mus.gain.value = m ? 0.115 : 0; },

    tick(step) { tone(150 + (step % 3) * 20, 0.05, "square", 0.05, 0.7); },
    dig(tough) { noise(0.09, tough ? 0.16 : 0.11, tough ? 420 : 760, 0.9); },
    breakRock() { noise(0.18, 0.2, 520, 0.6); tone(120, 0.12, "square", 0.07, 0.6); },
    collect(i) {
      const f = PENTA[Math.min(PENTA.length - 1, 3 + (i % 11))];
      tone(f, 0.13, "triangle", 0.13, 1.0);
      tone(f * 2, 0.16, "sine", 0.06, 1.0, A.rev);
    },
    sell(i) {
      const f = PENTA[Math.min(PENTA.length - 1, 5 + (i % 8))];
      tone(f, 0.1, "square", 0.1);
      tone(f * 1.5, 0.14, "triangle", 0.08);
    },
    coin() { tone(880, 0.07, "square", 0.1); tone(1320, 0.12, "square", 0.08); },
    hurt() { tone(330, 0.22, "sawtooth", 0.18, 0.4); noise(0.18, 0.16, 320, 0.7); },
    lava() { noise(0.3, 0.13, 240, 0.5, "lowpass"); tone(90, 0.3, "sawtooth", 0.09, 0.7); },
    explode() { noise(0.55, 0.34, 170, 0.4, "lowpass"); tone(70, 0.5, "sine", 0.28, 0.4); },
    sonar() {
      tone(1240, 0.5, "sine", 0.11, 0.55, A.rev);
      tone(620, 0.6, "sine", 0.05, 0.55, A.rev);
    },
    lift() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, "triangle", 0.1, 1, null, ctx ? ctx.currentTime + i * 0.07 : 0)); },
    upgrade() { [523, 784, 1046, 1318].forEach((f, i) => tone(f, 0.22, "square", 0.09, 1, null, ctx ? ctx.currentTime + i * 0.08 : 0)); },
    deny() { tone(150, 0.14, "square", 0.11, 0.85); },
    combo(mult) {
      const lv = mult >= 2 ? 3 : mult >= 1.5 ? 2 : 1;
      const base = [523.25, 659.25, 783.99][lv - 1];
      [0, 1, 2].forEach(i => tone(base * Math.pow(1.26, i), 0.12, "triangle", 0.12, 1.02, null, ctx ? ctx.currentTime + i * 0.055 : 0));
      tone(base * 2, 0.26, "sine", 0.07, 1.0, A.rev);
    },
    relic() {
      const seq = [392, 523.25, 659.25, 783.99, 1046.5];
      seq.forEach((f, i) => tone(f, i === seq.length - 1 ? 0.9 : 0.3, "triangle", 0.11, 1, A.rev, ctx ? ctx.currentTime + i * 0.11 : 0));
      tone(196, 0.8, "sine", 0.08);
    },
    relicAwaken(id) {      const c0 = ctx ? ctx.currentTime : 0;
      // 낮은 울림 → 솟는 빛줄기 → 반짝임
      tone(73.42, 1.5, "sine", 0.26, 0.9);
      tone(110, 1.1, "triangle", 0.12, 1.0, A.rev);
      const rise = id === "sonar" ? [523, 784, 1046, 1568] : [392, 587, 784, 1175];
      rise.forEach((f, i) => tone(f, 0.5, "triangle", 0.1, 1.02, A.rev, c0 + 0.16 + i * 0.1));
      [2093, 2637, 3136].forEach((f, i) => tone(f, 0.28, "sine", 0.05, 1.0, A.rev, c0 + 0.62 + i * 0.07));
      noise(0.6, 0.08, 1800, 0.9);
    },
    ventWarn() { tone(300, 0.16, "sawtooth", 0.08, 1.4); noise(0.2, 0.09, 260, 0.5, "lowpass"); },
    saw() { noise(0.3, 0.13, 2100, 1.5); tone(170, 0.26, "sawtooth", 0.07, 0.75); },
    sawWarn() { tone(420, 0.05, "square", 0.05); tone(360, 0.05, "square", 0.04, 1, null, ctx ? ctx.currentTime + 0.09 : 0); },
    coreHit(stage) {
      const s = stage || 1;
      noise(0.35 + s * 0.12, 0.24 + s * 0.06, 180 - s * 20, 0.5, "lowpass");
      tone(120 - s * 12, 0.4 + s * 0.1, "sine", 0.22, 0.5);
      tone(520 + s * 90, 0.22, "triangle", 0.1, 1.4);
    },
    click() { tone(520, 0.04, "square", 0.06); },
    warn() { tone(680, 0.12, "square", 0.1); tone(520, 0.14, "square", 0.09, 1, null, ctx ? ctx.currentTime + 0.14 : 0); },
    rescue() { tone(220, 0.7, "sine", 0.14, 0.5); noise(0.8, 0.1, 300, 0.5, "lowpass"); },
    // 계약 인장 — 묵직한 도장 소리 → 금속 울림 → 반짝임. 유물 각성과 구분됩니다.
    seal() {
      const c0 = ctx ? ctx.currentTime : 0;
      tone(58, 0.5, "sine", 0.3, 0.72);
      noise(0.2, 0.24, 230, 0.6, "lowpass");
      tone(174.6, 0.9, "triangle", 0.07, 1.0, A.rev);
      [523.25, 783.99, 1046.5].forEach((f, i) => tone(f, i === 2 ? 0.7 : 0.28, "triangle", 0.09, 1.0, A.rev, c0 + 0.08 + i * 0.05));
      [1568, 2093].forEach((f, i) => tone(f, 0.3, "sine", 0.045, 1.0, A.rev, c0 + 0.42 + i * 0.08));
    },
    ending() {
      const seq = [523, 659, 784, 1046, 1318, 1046, 1318, 1568];
      seq.forEach((f, i) => tone(f, i === seq.length - 1 ? 1.1 : 0.28, "triangle", 0.13, 1, null, ctx ? ctx.currentTime + i * 0.15 : 0));
    },

    // ── BGM ──────────────────────────────────────────────
    bgm(mood) {
      if (A._mood === mood) return;
      A._mood = mood;
      A.stopBgm();
      if (!musicOn) return;
      if (!ctx) { A._pending = mood; return; }
      const c = ctx;
      if (c.state === "suspended") c.resume();
      A._step = 0;
      const bassSurf = [98, 98, 130.81, 130.81, 110, 110, 146.83, 146.83];
      const arpSurf = [392, 523.25, 659.25, 523.25, 440, 587.33, 698.46, 587.33];
      const bassDeep = [65.41, 65.41, 77.78, 77.78, 58.27, 58.27, 87.31, 87.31];
      const arpDeep = [261.63, 311.13, 392, 311.13, 233.08, 293.66, 349.23, 293.66];
      const bassAbyss = [55, 55, 61.74, 61.74, 49, 49, 73.42, 73.42];
      const arpAbyss = [220, 261.63, 329.63, 261.63, 196, 233.08, 293.66, 246.94];
      // 계약 변주 — 험난은 단단한 장3도, 심연은 반음 어긋난 불협으로 더 깊게 깔립니다.
      const bassHard = [55, 55, 65.41, 65.41, 55, 55, 82.41, 82.41];
      const arpHard = [220, 277.18, 329.63, 277.18, 220, 261.63, 329.63, 293.66];
      const bassDeepC = [49, 49, 58.27, 58.27, 46.25, 46.25, 69.3, 69.3];
      const arpDeepC = [196, 233.08, 311.13, 246.94, 185, 220, 277.18, 233.08];
      const abyssMood = mood === "abyss" || mood === "abyss_hard" || mood === "abyss_deep";
      const bassSet = abyssMood ? (mood === "abyss_deep" ? bassDeepC : mood === "abyss_hard" ? bassHard : bassAbyss) : (mood === "surface" ? bassSurf : bassDeep);
      const arpSet = abyssMood ? (mood === "abyss_deep" ? arpDeepC : mood === "abyss_hard" ? arpHard : arpAbyss) : (mood === "surface" ? arpSurf : arpDeep);
      const stepMs = abyssMood ? (mood === "abyss_deep" ? 330 : mood === "abyss_hard" ? 285 : 300) : 250;
      A._timer = setInterval(() => {
        if (!musicOn) return;
        const s = A._step++;
        const surf = mood === "surface";
        const bass = bassSet[s % 8];
        const arp = arpSet[s % 8];
        if (s % 2 === 0) tone(bass, 0.34, "triangle", 0.09, 1, mus);
        if (s % 2 === 1) tone(arp, 0.2, "square", 0.03, 1, mus);
        if (s % 8 === 4) tone(arp * 2, 0.3, "sine", 0.03, 1, mus);
        if (!surf && s % 4 === 0) noise(0.3, 0.02, 200, 0.4, "lowpass");
        if (abyssMood && s % 8 === 0) { tone(41.2, 1.4, "sine", 0.05, 1, mus); noise(0.9, 0.02, 120, 0.4, "lowpass"); }
        if (mood === "abyss_deep" && s % 8 === 4) tone(38.9, 1.1, "sine", 0.04, 1, mus);
      }, stepMs);
    },
    stopBgm() { if (A._timer) { clearInterval(A._timer); A._timer = null; } }
  };
})(window.DCM);
