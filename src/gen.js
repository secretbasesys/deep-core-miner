/* 딥 코어 마이너 — 광산 생성 */
window.DCM = window.DCM || {};
(function (D) {
  "use strict";

  D.K = {
    EMPTY: 0, DIRT: 1, ROCK: 2, ORE: 3, LAVA: 4, GAS: 5,
    UNSTABLE: 6, BEDROCK: 7, LIFT: 8, VAULT: 9, CORE: 10, RUBBLE: 11, RICH: 12
  };

  D.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a += 0x6D2B79F5;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  D.biomeAt = function (depth) {
    for (let i = 0; i < D.BIOMES.length; i++) {
      const b = D.BIOMES[i];
      if (depth >= b.from && depth < b.to) return b;
    }
    return D.BIOMES[D.BIOMES.length - 1];
  };

  D.depthOfRow = function (r) {
    return Math.max(0, (r - D.SKY + 1) * 5);
  };
  D.rowOfDepth = function (d) {
    return D.SKY - 1 + Math.ceil(d / 5);
  };

  D.makeGrid = function (seed, mod) {
    mod = mod || {};
    const W = D.W, H = D.MAX_ROW + 7;
    const rnd = D.rng(seed);
    const g = {
      w: W, h: H,
      k: new Uint8Array(W * H),
      o: new Uint8Array(W * H).fill(255),
      v: new Uint8Array(W * H),
      front: new Uint8Array(W * H) // 1 = 이미 드러난 면(밝게)
    };
    const idx = (c, r) => r * W + c;
    const inb = (c, r) => c >= 0 && c < W && r >= 0 && r < H;
    const set = (c, r, k, ore) => {
      if (!inb(c, r)) return;
      g.k[idx(c, r)] = k;
      g.o[idx(c, r)] = ore === undefined ? 255 : ore;
    };
    const get = (c, r) => inb(c, r) ? g.k[idx(c, r)] : D.K.BEDROCK;

    for (let r = 0; r < H; r++) {
      for (let c = 0; c < W; c++) {
        set(c, r, r < D.SKY ? D.K.EMPTY : D.K.DIRT);
        g.v[idx(c, r)] = (rnd() * 4) | 0;
      }
    }

    // 지형 경계
    for (let r = 0; r < H; r++) { set(0, r, D.K.BEDROCK); set(1, r, D.K.BEDROCK); set(W - 1, r, D.K.BEDROCK); set(W - 2, r, D.K.BEDROCK); }
    for (let c = 0; c < W; c++) { set(c, H - 1, D.K.BEDROCK); set(c, 0, D.K.EMPTY); }

    // 암반(ROCK) 덩어리 — 깊을수록 많고 단단
    for (let i = 0; i < 95; i++) {
      let c = 3 + ((rnd() * (W - 6)) | 0);
      let r = D.SKY + 2 + ((rnd() * (H - D.SKY - 6)) | 0);
      const len = 4 + ((rnd() * 14) | 0);
      for (let s = 0; s < len; s++) {
        if (get(c, r) === D.K.DIRT) set(c, r, D.K.ROCK);
        c += (rnd() * 3 | 0) - 1; r += (rnd() * 3 | 0) - 1;
        c = Math.max(3, Math.min(W - 4, c)); r = Math.max(D.SKY + 1, Math.min(H - 3, r));
      }
    }

    // 단단한 지층 띠 — 25m마다 암반 층
    for (let r = D.SKY + 7; r < H - 6; r += 12) {
      const gap = 4 + ((rnd() * (W - 10)) | 0);
      for (let c = 3; c < W - 3; c++) {
        if (get(c, r) === D.K.DIRT && (c < gap - 4 || c > gap + 4 || rnd() < 0.2)) set(c, r, D.K.ROCK);
      }
    }

    // 동굴 — 구불구불한 빈 공간
    const caves = 13;
    for (let i = 0; i < caves; i++) {
      const deep = rnd();
      let c = 3 + ((rnd() * (W - 6)) | 0);
      let r = D.SKY + 3 + ((rnd() * (H - D.SKY - 8)) | 0);
      const len = 7 + ((rnd() * 15) | 0);
      let ang = rnd() * Math.PI * 2;
      for (let s = 0; s < len; s++) {
        const rad = 1 + (rnd() < 0.3 ? 1 : 0);
        for (let dc = -rad; dc <= rad; dc++) {
          for (let dr = -rad; dr <= rad; dr++) {
            if (dc * dc + dr * dr > rad * rad + 0.2) continue;
            const cc = c + dc, rr = r + dr;
            if (cc > 2 && cc < W - 3 && rr > D.SKY && rr < H - 3) set(cc, rr, D.K.EMPTY);
          }
        }
        ang += (rnd() - 0.5) * 1.1;
        c += Math.round(Math.cos(ang)); r += Math.round(Math.sin(ang));
        c = Math.max(3, Math.min(W - 4, c)); r = Math.max(D.SKY + 1, Math.min(H - 4, r));
      }
    }

    // 광맥 — 광물별 깊이대에 덩어리로
    D.ORES.forEach((ore, oi) => {
      let count;
      if (ore.id === "copper") count = 7;
      else if (ore.id === "coal") count = 6;
      else if (ore.id === "relic") count = 5;
      else count = [0, 0, 7, 6, 5, 6, 4, 4, 3, 0][oi] || 5;
      for (let i = 0; i < count; i++) {
        let c = 3 + ((rnd() * (W - 6)) | 0);
        const rTop = D.rowOfDepth(ore.from), rBot = D.rowOfDepth(ore.to);
        let r = rTop + ((rnd() * Math.max(1, rBot - rTop)) | 0);
        r = Math.max(D.SKY + 1, Math.min(H - 4, r));
        const len = 3 + ((rnd() * 4) | 0);
        for (let s = 0; s < len; s++) {
          if (get(c, r) === D.K.DIRT || get(c, r) === D.K.ROCK) set(c, r, D.K.ORE, oi);
          if (rnd() < 0.5) c += (rnd() < 0.5 ? -1 : 1);
          else r += (rnd() < 0.5 ? -1 : 1);
          c = Math.max(3, Math.min(W - 4, c));
          r = Math.max(D.SKY + 1, Math.min(H - 4, r));
        }
      }
    });

    // 위험 요소
    for (let i = 0; i < 34; i++) {
      const c = 3 + ((rnd() * (W - 6)) | 0);
      const r = D.SKY + 2 + ((rnd() * (H - D.SKY - 8)) | 0);
      if (D.depthOfRow(r) > 105 && get(c, r) === D.K.DIRT) set(c, r, D.K.GAS);
    }
    for (let i = 0; i < 46; i++) {
      const c = 3 + ((rnd() * (W - 6)) | 0);
      const r = D.rowOfDepth(290) + ((rnd() * 115) | 0);
      if (r < H - 4 && get(c, r) !== D.K.EMPTY && get(c, r) !== D.K.BEDROCK) set(c, r, D.K.LAVA);
    }
    for (let i = 0; i < 40; i++) {
      const c = 3 + ((rnd() * (W - 6)) | 0);
      const r = D.SKY + 6 + ((rnd() * (H - D.SKY - 12)) | 0);
      if (get(c, r) === D.K.DIRT) set(c, r, D.K.UNSTABLE);
    }

    // 승강구 — 깊이별로 좌우 번갈아
    D.LIFTS.forEach((lift, i) => {
      const r = D.rowOfDepth(lift.depth);
      const c = i % 2 === 0 ? 4 : W - 6;
      lift.row = r; lift.col = c;
      for (let dc = -1; dc <= 1; dc++) {
        for (let dr = -1; dr <= 1; dr++) {
          if (get(c + dc, r + dr) !== D.K.BEDROCK) set(c + dc, r + dr, D.K.EMPTY);
        }
      }
      set(c, r + 1, D.K.LIFT);
      g.liftCol = g.liftCol || [];
      g.liftCol[i] = c;
    });

    // 유물 금고 — 유물 종류를 타일 변형값(g.v)에 담습니다.
    for (let i = 0; i < 8; i++) {
      for (let tries = 0; tries < 40; tries++) {
        const c = 4 + ((rnd() * (W - 8)) | 0);
        const r = D.rowOfDepth(415) + ((rnd() * 80) | 0);
        if (r > H - 6) continue;
        if (get(c, r) === D.K.EMPTY || get(c, r) === D.K.BEDROCK || get(c, r) === D.K.LIFT) continue;
        set(c, r, D.K.VAULT, D.ORES.findIndex(o => o.id === "relic"));
        g.v[idx(c, r)] = i % D.RELICS.length;
        break;
      }
    }

    // 황금 광맥 — 지층마다 2~3줄, 값 2.5배 · 연쇄 가속
    [[95, 185, 1], [195, 295, 2], [305, 405, 6], [415, 495, 8]].forEach(band => {
      for (let i = 0; i < 2; i++) {
        let c = 4 + ((rnd() * (W - 8)) | 0);
        const rTop = D.rowOfDepth(band[0]), rBot = D.rowOfDepth(band[1]);
        let r = rTop + ((rnd() * Math.max(1, rBot - rTop)) | 0);
        const len = 2 + ((rnd() * 3) | 0);
        for (let s = 0; s < len; s++) {
          const k = get(c, r);
          if (k === D.K.DIRT || k === D.K.ROCK || k === D.K.ORE) set(c, r, D.K.RICH, band[2]);
          if (rnd() < 0.55) c += (rnd() < 0.5 ? -1 : 1);
          else r += (rnd() < 0.5 ? -1 : 1);
          c = Math.max(3, Math.min(W - 4, c));
          r = Math.max(D.SKY + 1, Math.min(H - 4, r));
        }
      }
    });

    // 태양의 심장 — 500m 중앙
    const cr = D.rowOfDepth(D.CORE_DEPTH);
    const cc = Math.floor(W / 2);
    for (let dc = -4; dc <= 4; dc++) {
      for (let dr = -3; dr <= 2; dr++) {
        const c = cc + dc, r = cr + dr;
        if (inb(c, r) && get(c, r) !== D.K.BEDROCK) set(c, r, D.K.EMPTY);
      }
    }
    for (let dc = -1; dc <= 1; dc++) {
      set(cc + dc, cr + 2, D.K.CORE);
      set(cc + dc, cr + 1, D.K.EMPTY);
    }
    g.core = { c: cc, r: cr + 2 };

    // 시작 지점 근처 확정 광맥 — 첫 굴착에서 바로 보이도록
    const sc = Math.floor(W / 2);
    for (let i = 0; i < 10; i++) {
      const c = 4 + ((rnd() * (W - 8)) | 0);
      const r = D.SKY + 1 + ((rnd() * 9) | 0);
      if (get(c, r) === D.K.EMPTY || get(c, r) === D.K.BEDROCK) continue;
      set(c, r, D.K.ORE, 0);
    }
    for (let i = 0; i < 4; i++) {
      const c = 4 + ((rnd() * (W - 8)) | 0);
      const r = D.SKY + 5 + ((rnd() * 8) | 0);
      if (get(c, r) === D.K.EMPTY || get(c, r) === D.K.BEDROCK) continue;
      set(c, r, D.K.ORE, 1);
    }
    // 시작 바로 아래 첫 광맥
    set(sc, D.SKY + 2, D.K.ORE, 0);
    g.seed = seed;
    return g;
  };

  D.gridToSave = function (g) {
    return {
      w: g.w, h: g.h, seed: g.seed,
      k: Array.from(g.k), o: Array.from(g.o), v: Array.from(g.v),
      core: g.core, liftCol: g.liftCol || []
    };
  };
  D.gridFromSave = function (s) {
    const W = s.w, H = s.h;
    const g = {
      w: W, h: H, seed: s.seed,
      k: Uint8Array.from(s.k), o: Uint8Array.from(s.o), v: Uint8Array.from(s.v),
      front: new Uint8Array(W * H), core: s.core, liftCol: s.liftCol || []
    };
    return g;
  };
})(window.DCM);
