/* 딥 코어 마이너 — 광산 생성 */
window.DCM = window.DCM || {};
(function (D) {
  "use strict";

  D.K = {
    EMPTY: 0, DIRT: 1, ROCK: 2, ORE: 3, LAVA: 4, GAS: 5,
    UNSTABLE: 6, BEDROCK: 7, LIFT: 8, VAULT: 9, CORE: 10, RUBBLE: 11, RICH: 12,
    SAND: 13, VENT: 14, SAW: 15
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

    // 광맥 — 광물별 깊이대에 덩어리로 (심연 광물은 심연 생성기가 배치)
    D.ORES.forEach((ore, oi) => {
      if (ore.abyss) return;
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

    // 승강구 — 500m까지는 좌우 번갈아 (심연 승강구는 심연 구간에서 배치)
    D.LIFTS.forEach((lift, i) => {
      if (lift.depth > D.CORE_DEPTH) { lift.placed = false; return; }
      const r = D.rowOfDepth(lift.depth);
      const c = i % 2 === 0 ? 4 : W - 6;
      lift.row = r; lift.col = c; lift.placed = true;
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
    // 초반 시임 — 중앙 세로줄에 광물이 이어집니다. 처음 내려가는 사람이
    // 방향 버튼 하나만 눌러도 첫 가방을 채우고, 이어진 광물로 연쇄 배율까지 맛보게 합니다.
    // (깊이별 광물 규칙을 지켜 초반 구간의 구리·석탄만 놓습니다.)
    const seam = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (let i = 0; i < 10; i++) {
      const r = D.SKY + 3 + i * 2;
      const c = sc + seam[i];
      // 중간 두 개는 55m부터 나오는 은 — 첫 가방(8칸) 안에 반드시 들어 "깊을수록 값지다"를 배웁니다.
      // (60·70m — 가방이 일찍 차는 판에서도 두 개가 첫 가방에 들어가도록 앞당겼습니다.)
      const oi = (i === 4 || i === 5) ? 2 : (i % 4 === 1 ? 1 : 0);
      if (inb(c, r) && get(c, r) !== D.K.BEDROCK) set(c, r, D.K.ORE, oi);
      const rf = r - 1;
      if (inb(c, rf) && get(c, rf) === D.K.EMPTY) set(c, rf, D.K.DIRT);
    }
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
    // 저장된 승강구 위치 복원 — 이어하기 후 승강구 인식이 어긋나지 않도록.
    D.LIFTS.forEach((lift, i) => {
      const c = g.liftCol[i];
      if (c === undefined || c === null) return;
      lift.col = c; lift.row = D.rowOfDepth(lift.depth); lift.placed = true;
    });
    return g;
  };

  // ── 심연 구간 생성 ─────────────────────────────────
  // 60행(300m) 단위로 지층 성격이 바뀝니다: 함몰 모래 / 수정 벌레 둥지 / 용암 분출 / 심연 광맥.
  D.makeAbyssChunk = function (g, rnd, r0, layerIdx, hazardMult) {
    const K = D.K, W = g.w, H = r0 + D.ABYSS_CHUNK;
    // 심연 계약 — 위험 밀도 배율. 표준(1.0)이면 기존 생성과 완전히 같습니다.
    const hz = Math.max(1, hazardMult || 1);
    const HZC = n => Math.max(1, Math.round(n * hz));
    const inb = (c, r) => c >= 0 && c < W && r >= r0 && r < H;
    const set = (c, r, k, ore) => {
      if (!inb(c, r)) return;
      const i = r * W + c;
      g.k[i] = k; g.o[i] = ore === undefined ? 255 : ore;
    };
    const get = (c, r) => inb(c, r) ? g.k[r * W + c] : K.BEDROCK;
    const layer = D.ABYSS_LAYERS[layerIdx % D.ABYSS_LAYERS.length];
    // 변주 지층의 위험 구성 — 원래 지형은 한 칸도 건드리지 않고, 맨 뒤에서
    // 위험 타일·개체 중 일부를 '같은 수만큼' 그 변주의 위험으로 바꿉니다.
    const hzMix = D.layerHaz(layerIdx);
    const voidIdx = D.ORES.findIndex(o => o.id === "void");
    const emberIdx = D.ORES.findIndex(o => o.id === "ember");
    const frostIdx = D.ORES.findIndex(o => o.id === "frost");
    const mythIdx = D.ORES.findIndex(o => o.id === "myth");
    const dBase = D.depthOfRow(r0);
    const spawns = [];

    for (let r = r0; r < H; r++) {
      for (let c = 0; c < W; c++) {
        const i = r * W + c;
        let k = K.DIRT;
        if (c < 2 || c >= W - 2) k = K.BEDROCK;
        g.k[i] = k;
        g.o[i] = 255;
        g.v[i] = (rnd() * 4) | 0;
      }
    }

    // 동굴 — 구불구불한 빈 공간
    const caveCount = layer.id === "nest" ? 9 : 5;
    for (let i = 0; i < caveCount; i++) {
      let c = 3 + ((rnd() * (W - 6)) | 0);
      let r = r0 + 2 + ((rnd() * (D.ABYSS_CHUNK - 6)) | 0);
      let ang = rnd() * Math.PI * 2;
      const len = 6 + ((rnd() * 14) | 0);
      for (let s = 0; s < len; s++) {
        const rad = 1 + (rnd() < 0.35 ? 1 : 0);
        for (let dc = -rad; dc <= rad; dc++) {
          for (let dr = -rad; dr <= rad; dr++) {
            if (dc * dc + dr * dr > rad * rad + 0.2) continue;
            if (c + dc > 2 && c + dc < W - 3) set(c + dc, r + dr, K.EMPTY);
          }
        }
        ang += (rnd() - 0.5) * 1.1;
        c += Math.round(Math.cos(ang)); r += Math.round(Math.sin(ang));
        c = Math.max(3, Math.min(W - 4, c)); r = Math.max(r0 + 1, Math.min(H - 3, r));
      }
    }

    const blob = (count, k, fromIdx, toIdx) => {
      for (let i = 0; i < count; i++) {
        let c = 3 + ((rnd() * (W - 6)) | 0);
        let r = r0 + 2 + ((rnd() * (D.ABYSS_CHUNK - 5)) | 0);
        const len = 3 + ((rnd() * 4) | 0);
        for (let s = 0; s < len; s++) {
          const cur = get(c, r);
          if (cur === K.DIRT || cur === K.ROCK) set(c, r, k, fromIdx !== undefined ? fromIdx : undefined);
          if (rnd() < 0.55) c += (rnd() < 0.5 ? -1 : 1);
          else r += (rnd() < 0.5 ? -1 : 1);
          c = Math.max(3, Math.min(W - 4, c));
          r = Math.max(r0 + 1, Math.min(H - 3, r));
        }
      }
    };

    // 단단한 암반 덩어리
    for (let i = 0; i < 16; i++) {
      let c = 3 + ((rnd() * (W - 6)) | 0);
      let r = r0 + 2 + ((rnd() * (D.ABYSS_CHUNK - 5)) | 0);
      const len = 3 + ((rnd() * 8) | 0);
      for (let s = 0; s < len; s++) {
        if (get(c, r) === K.DIRT) set(c, r, K.ROCK);
        c += (rnd() * 3 | 0) - 1; r += (rnd() * 3 | 0) - 1;
        c = Math.max(3, Math.min(W - 4, c)); r = Math.max(r0 + 1, Math.min(H - 3, r));
      }
    }

    if (layer.id === "sink") {
      blob(HZC(9), K.SAND);
      blob(HZC(2), K.SAND);
      blob(HZC(6), K.UNSTABLE);
      for (let i = 0; i < HZC(8); i++) {
        const c = 3 + ((rnd() * (W - 6)) | 0);
        const r = r0 + ((rnd() * D.ABYSS_CHUNK) | 0);
        if (get(c, r) !== K.EMPTY) set(c, r, K.SAND);
      }
    } else if (layer.id === "nest") {
      // 수정 벌레 둥지 — 빈 공간에 벌레 떼
      for (let i = 0; i < HZC(6); i++) {
        for (let tries = 0; tries < 30; tries++) {
          const c = 3 + ((rnd() * (W - 6)) | 0);
          const r = r0 + 2 + ((rnd() * (D.ABYSS_CHUNK - 5)) | 0);
          if (get(c, r) === K.EMPTY) { spawns.push({ type: "bug", c: c, r: r }); break; }
        }
      }
    } else if (layer.id === "vent") {
      // 용암 웅덩이 + 분출구
      for (let p = 0; p < HZC(3); p++) {
        let c = 4 + ((rnd() * (W - 8)) | 0);
        let r = r0 + 8 + ((rnd() * (D.ABYSS_CHUNK - 18)) | 0);
        const len = 6 + ((rnd() * 10) | 0);
        for (let s = 0; s < len; s++) {
          if (get(c, r) !== K.BEDROCK) set(c, r, K.LAVA);
          if (get(c, r - 1) === K.DIRT && rnd() < 0.5) set(c, r - 1, K.VENT);
          c += (rnd() < 0.5 ? -1 : 1); r += (rnd() < 0.3 ? 1 : 0);
          c = Math.max(3, Math.min(W - 4, c)); r = Math.max(r0 + 2, Math.min(H - 3, r));
        }
      }
      for (let i = 0; i < HZC(5); i++) {
        const c = 3 + ((rnd() * (W - 6)) | 0);
        const r = r0 + 3 + ((rnd() * (D.ABYSS_CHUNK - 6)) | 0);
        if (get(c, r) === K.DIRT) set(c, r, K.VENT);
      }
      blob(HZC(4), K.UNSTABLE);
    } else if (layer.id === "vein") {
      blob(HZC(2), K.GAS);
    } else {
      // 고대 기계 폐허 — 회전 톱니가 광맥을 지킵니다.
      for (let p = 0; p < HZC(5); p++) {
        let c = 4 + ((rnd() * (W - 8)) | 0);
        let r = r0 + 5 + ((rnd() * (D.ABYSS_CHUNK - 12)) | 0);
        const len = 2 + ((rnd() * 3) | 0);
        for (let s = 0; s < len; s++) {
          if (get(c, r) !== K.EMPTY) set(c, r, K.SAW);
          c += (rnd() < 0.5 ? -1 : 1);
          c = Math.max(3, Math.min(W - 4, c));
        }
      }
      for (let i = 0; i < HZC(3); i++) {
        const c = 3 + ((rnd() * (W - 6)) | 0);
        const r = r0 + 3 + ((rnd() * (D.ABYSS_CHUNK - 6)) | 0);
        if (get(c, r) === K.DIRT) set(c, r, K.SAW);
      }
    }

    // 심도 곡선 — 300m 순환마다 위험 밀도와 광맥이 함께 늘어납니다(최대 6단계).
    const tier = D.abyssHazardTier(D.depthOfRow(r0));
    if (tier > 0) {
      if (layer.id === "sink") {
        blob(HZC(tier * 2), K.SAND); blob(HZC(tier), K.UNSTABLE);
      } else if (layer.id === "nest") {
        for (let i = 0; i < HZC(tier * 2); i++) {
          for (let tries = 0; tries < 20; tries++) {
            const c = 3 + ((rnd() * (W - 6)) | 0);
            const r = r0 + 2 + ((rnd() * (D.ABYSS_CHUNK - 5)) | 0);
            if (get(c, r) === K.EMPTY) { spawns.push({ type: "bug", c: c, r: r }); break; }
          }
        }
      } else if (layer.id === "vent") {
        for (let i = 0; i < HZC(tier * 2); i++) {
          const c = 3 + ((rnd() * (W - 6)) | 0);
          const r = r0 + 3 + ((rnd() * (D.ABYSS_CHUNK - 6)) | 0);
          if (get(c, r) === K.DIRT) set(c, r, K.VENT);
        }
        blob(HZC(tier), K.UNSTABLE);
      } else if (layer.id === "vein") {
        blob(HZC(tier), K.GAS); blob(HZC(tier), K.UNSTABLE);
      } else {
        for (let i = 0; i < HZC(tier * 2); i++) {
          const c = 3 + ((rnd() * (W - 6)) | 0);
          const r = r0 + 3 + ((rnd() * (D.ABYSS_CHUNK - 6)) | 0);
          if (get(c, r) === K.DIRT) set(c, r, K.SAW);
        }
      }
      // 깊은 순환일수록 광맥도 더 몰려 있습니다 — 값은 collect에서 심도 배율을 받습니다.
      blob(2 + tier, K.ORE, voidIdx);
    }

    // 지층 대표 광물 — data의 mix 표를 그대로 생성합니다(도감·안내와 같은 표).
    (layer.mix || []).forEach(m => {
      const oi = D.ORES.findIndex(o => o.id === m.id);
      if (oi >= 0) blob(m.n, m.rich ? K.RICH : K.ORE, oi);
    });

    // 깊이 해금 광물 — 광물 정의의 from을 그대로 씁니다(700m 빙정, 1000m 정동).
    D.ABYSS_DEPTH_ORES.forEach(id => {
      const o = D.ORES.find(x => x.id === id);
      if (!o || dBase < o.from) return;
      const oi = D.ORES.findIndex(x => x.id === id);
      blob((id === "frost" ? 2 : 1) + (dBase >= o.from + 200 ? 1 : 0), K.ORE, oi);
    });

    // 1500m 아래 반복감 완화 — 희귀 광맥이 무리 지어 나오고, 깊을수록 잎이 커집니다.
    if (dBase >= 1400) {
      // 그 깊이에서 실제로 나오는 가장 값진 심연 광물로 희귀 광맥을 만듭니다(정의의 from을 그대로).
      const deep = D.ABYSS_DEPTH_ORES.map(id => D.ORES.find(o => o.id === id)).filter(o => o && o.from <= dBase).pop();
      const deepIdx = deep ? D.ORES.findIndex(o => o.id === deep.id) : voidIdx;
      const rareN = 1 + Math.min(3, Math.floor((dBase - 1400) / 300) + (layer.id === "vein" ? 1 : 0));
      for (let i = 0; i < rareN; i++) blob(2, K.RICH, deepIdx);
      blob(2 + (tier >= 5 ? 1 : 0), K.ORE, deepIdx);
    }

    // 표기한 광물은 실제로 최소 한 무리 — 도감·안내와 생성이 어긋나지 않도록 보장합니다.
    const ensureOre = (oi) => {
      if (oi < 0) return;
      for (let r = r0; r < H; r++) for (let c = 0; c < W; c++) {
        const i = r * W + c;
        if (g.k[i] === K.ORE && g.o[i] === oi) return;
      }
      for (let tries = 0; tries < 90; tries++) {
        const c = 3 + ((rnd() * (W - 6)) | 0);
        const r = r0 + 2 + ((rnd() * (D.ABYSS_CHUNK - 5)) | 0);
        const k = get(c, r);
        if (k === K.DIRT || k === K.ROCK) { set(c, r, K.ORE, oi); return; }
      }
    };
    (layer.mix || []).forEach(m => ensureOre(D.ORES.findIndex(o => o.id === m.id)));
    D.ABYSS_DEPTH_ORES.forEach(id => {
      const o = D.ORES.find(x => x.id === id);
      if (o && dBase >= o.from) ensureOre(D.ORES.findIndex(x => x.id === id));
    });

    // ── 변주 위험 변환 ────────────────────────────────
    // 이 구간의 위험 타일·개체 중 1/every를 그 변주의 위험으로 '같은 수만큼' 바꿉니다.
    // 위험 단위(타일 1칸 = 개체 1마리) 수가 그대로라 위험 수·광물·계약 배율이 변하지 않습니다.
    if (hzMix.rules && hzMix.rules.length) {
      const KOF = { sand: K.SAND, gas: K.GAS, saw: K.SAW, rock: K.UNSTABLE, vent: K.VENT };
      const sig = hzMix.rules[0].kind;
      const every = Math.max(2, hzMix.rules[0].every | 0);
      const prim = hzMix.kinds[0];
      const primK = KOF[prim];
      const units = [];
      if (primK !== undefined) {
        for (let r = r0; r < H; r++) {
          for (let c = 3; c < W - 3; c++) {
            if (g.k[r * W + c] === primK) units.push({ c: c, r: r, bug: false });
          }
        }
      } else if (prim === "bug") {
        spawns.forEach(s => { if (s.type === "bug") units.push({ c: s.c, r: s.r, bug: true }); });
      }
      // 구간(300m)당 최대 10묶음까지만 — 변주가 지층 전체를 삼키지 않게 밀도에 상한을 둡니다.
      const n = units.length ? Math.min(10, Math.max(1, Math.floor(units.length / every))) : 0;
      const conv = (u) => {
        if (sig === "bug") {
          if (u.bug) return;
          set(u.c, u.r, K.EMPTY);
          spawns.push({ type: "bug", c: u.c, r: u.r });
          return;
        }
        const kk = KOF[sig];
        if (kk === undefined) return;
        if (!u.bug) { set(u.c, u.r, kk); return; }
        // 벌레 하나를 위험 타일 한 칸으로 — 옮겨 놓는 데 성공했을 때만 벌레를 뺍니다(위험 수 보존).
        let placed = false;
        for (let tries = 0; tries < 24 && !placed; tries++) {
          const c = u.c + ((rnd() * 3) | 0) - 1, r = u.r + ((rnd() * 3) | 0) - 1;
          if (c < 3 || c >= W - 3 || r < r0 + 1 || r >= H - 2) continue;
          const cur = get(c, r);
          if (cur === K.EMPTY || cur === K.DIRT) { set(c, r, kk); placed = true; }
        }
        if (!placed) return;
        for (let i = spawns.length - 1; i >= 0; i--) {
          if (spawns[i].type === "bug" && spawns[i].c === u.c && spawns[i].r === u.r) { spawns.splice(i, 1); break; }
        }
      };
      for (let i = 0; i < n; i++) conv(units[Math.floor(i * units.length / n)]);
    }

    // 심연 유물 금고 — 구간마다 2개, 심연 유물 4종이 순환합니다.
    const vRelicIdx = D.ORES.findIndex(o => o.id === "relic");
    for (let i = 0; i < 2; i++) {
      for (let tries = 0; tries < 60; tries++) {
        const c = 4 + ((rnd() * (W - 8)) | 0);
        const r = r0 + 4 + ((rnd() * (D.ABYSS_CHUNK - 8)) | 0);
        const k = get(c, r);
        if (k === K.DIRT || k === K.ROCK) {
          set(c, r, K.VAULT, vRelicIdx);
          g.v[r * W + c] = 100 + ((layerIdx * 2 + i) % D.ABYSS_RELICS.length);
          break;
        }
      }
    }

    // 심연의 바닥 — 5000m 아래는 암반입니다. 마지막 승강구가 서는 넓은 홀을 열고 바닥을 굳힙니다.
    const botRow = D.rowOfDepth(D.BOTTOM_DEPTH);
    if (botRow >= r0 && botRow < H) {
      const hallTop = Math.max(r0 + 1, botRow - 3);
      for (let r = hallTop; r <= botRow; r++) {
        for (let c = 2; c < W - 2; c++) set(c, r, K.EMPTY);
      }
      // 바닥 광장 가장자리 — 최심부 광물이 홀을 에워쌉니다(도착한 순간 눈에 보이도록).
      const li = D.ORES.findIndex(o => o.id === "lastlight");
      if (li >= 0) {
        for (let c = 4; c < W - 4; c += 5) {
          set(c, hallTop - 1, K.RICH, li);
          if (rnd() < 0.5) set(c + 2, hallTop - 1, K.RICH, li);
        }
      }
      // 5000m 아래는 단단한 암반 — 더 내려갈 곳이 없습니다.
      for (let r = botRow + 1; r < H; r++) {
        for (let c = 0; c < W; c++) set(c, r, K.BEDROCK);
      }
    }

    // 심연 승강구 — 구간 안에 들어오면 배치
    const d0 = D.depthOfRow(r0), d1 = D.depthOfRow(H - 1);    D.LIFTS.forEach((lift, i) => {
      if (!lift.abyss || lift.placed) return;
      if (lift.depth < d0 || lift.depth >= d1) return;
      // 바닥 승강구는 바닥돌 위에 바로 서도록 한 줄 위에 놓습니다(아래는 암반).
      const isBottom = lift.depth >= D.BOTTOM_DEPTH;
      const r = D.rowOfDepth(lift.depth) - r0 - (isBottom ? 1 : 0);
      const c = i % 2 === 0 ? 4 : W - 6;
      lift.row = r0 + r; lift.col = c; lift.placed = true;
      g.liftCol = g.liftCol || [];
      g.liftCol[i] = c;
      for (let dc = -1; dc <= 1; dc++) {
        for (let dr = -1; dr <= 1; dr++) {
          if (get(c + dc, r0 + r + dr) !== K.BEDROCK) set(c + dc, r0 + r + dr, K.EMPTY);
        }
      }
      // 승강구로 이어지는 수직 통로 — 용암·암반에 갇혀 승강구를 못 찾는 일이 없도록.
      // 승강구가 구간 맨 위에 놓이면 통로가 앞 구간까지 이어져야 걸어서 닿을 수 있습니다.
      for (let rr = r0 + r - 7; rr <= r0 + r + 2; rr++) {
        if (rr <= 1 || rr >= H - 2) continue;
        if (rr < r0) {
          const gi = rr * W + c;
          if (g.k[gi] !== K.BEDROCK) { g.k[gi] = K.EMPTY; g.o[gi] = 255; }
          continue;
        }
        if (rr <= r0 + 1) continue;
        if (get(c, rr) !== K.BEDROCK) set(c, rr, K.EMPTY);
      }
      set(c, r0 + r + 1, K.LIFT);
    });

    for (let r = r0; r < H; r++) for (let c = 0; c < 2; c++) { set(c, r, K.BEDROCK); }
    return { layer: layer, spawns: spawns };
  };
})(window.DCM);
