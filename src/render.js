/* 딥 코어 마이너 — 캔버스 렌더러 */
window.DCM = window.DCM || {};
(function (D) {
  "use strict";
  const K = D.K;
  const R = D.render = {};
  let cv, g, lightCv, lg, TS = 34, dpr = 1;
  let W = 0, H = 0;
  let time = 0;

  R.init = function (canvas) {
    cv = canvas;
    g = cv.getContext("2d");
    lightCv = document.createElement("canvas");
    lg = lightCv.getContext("2d");
  };

  R.resize = function (tile) {
    TS = tile;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    // 큰 화면은 픽셀 상한을 둡니다 — 데스크톱 고해상도에서 프레임이 무너지지 않도록(픽셀 아트라 손해가 적습니다).
    const MAX_PX = 1.6e6;
    if (W * H * dpr * dpr > MAX_PX) dpr = Math.max(1, Math.sqrt(MAX_PX / (W * H)));
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    lightCv.width = Math.max(1, Math.round(cv.width / 2));
    lightCv.height = Math.max(1, Math.round(cv.height / 2));
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    lg.setTransform(dpr / 2, 0, 0, dpr / 2, 0, 0);
    g.imageSmoothingEnabled = false;
  };
  R.ts = () => TS;
  R.size = () => ({ w: W, h: H });

  const img = {};
  R.images = img;

  function drawCover(ctx, im, x, y, w, h, alpha) {
    if (!im) return;
    const s = Math.max(w / im.width, h / im.height);
    const iw = im.width * s, ih = im.height * s;
    ctx.globalAlpha = alpha === undefined ? 1 : alpha;
    ctx.drawImage(im, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
    ctx.globalAlpha = 1;
  }

  const dirtTex = {}, glowTex = {};
  function makeDirtTex(biome) {
    const cv2 = document.createElement("canvas");
    cv2.width = cv2.height = 64;
    const x = cv2.getContext("2d");
    x.fillStyle = biome.dirt[0]; x.fillRect(0, 0, 64, 64);
    const tk = biome.texKey || biome.id;
    const rnd = D.rng((tk.charCodeAt(0) * 7919 + tk.length * 13 + (biome.variantIdx || 0) * 977) >>> 0);
    for (let i = 0; i < 26; i++) {
      const hx = rnd() * 64, hy = rnd() * 64, rx = 8 + rnd() * 16, ry = 6 + rnd() * 12;
      x.fillStyle = i % 2 ? biome.dirt[1] : biome.dirt[2];
      x.globalAlpha = 0.22;
      x.beginPath(); x.ellipse(hx, hy, rx, ry, rnd() * 3, 0, Math.PI * 2); x.fill();
    }
    x.globalAlpha = 1;
    for (let i = 0; i < 90; i++) {
      const hx = (rnd() * 62) | 0, hy = (rnd() * 62) | 0, sz = 1 + ((rnd() * 2) | 0);
      x.fillStyle = rnd() > 0.5 ? "rgba(255,240,210,0.10)" : "rgba(0,0,0,0.16)";
      x.fillRect(hx, hy, sz, sz);
    }
    for (let i = 0; i < 10; i++) {
      const hx = (rnd() * 56) | 0, hy = (rnd() * 56) | 0;
      x.fillStyle = "rgba(0,0,0,0.24)"; x.fillRect(hx, hy + 1, 4, 3);
      x.fillStyle = shade(biome.dirt[0], 24); x.fillRect(hx, hy, 4, 2);
    }
    if (biome.id === "soil") {
      for (let i = 0; i < 3; i++) {
        const hx = (rnd() * 50) | 0, hy = (rnd() * 40) | 0;
        x.fillStyle = "rgba(40,24,12,0.5)";
        x.fillRect(hx, hy, 2, 12); x.fillRect(hx + 2, hy + 7, 6, 2);
      }
    } else if (biome.id === "amethyst") {
      for (let i = 0; i < 4; i++) {
        const hx = (rnd() * 58) | 0, hy = (rnd() * 58) | 0;
        x.fillStyle = "rgba(190,150,240,0.5)"; x.fillRect(hx, hy, 3, 3);
        x.fillStyle = "rgba(240,225,255,0.8)"; x.fillRect(hx, hy, 1, 1);
      }
    } else if (biome.id === "lava") {
      for (let i = 0; i < 3; i++) {
        const hx = (rnd() * 50) | 0, hy = (rnd() * 50) | 0;
        x.fillStyle = "rgba(226,102,44,0.4)"; x.fillRect(hx, hy, 14, 1);
      }
    } else if (biome.id === "core") {
      for (let i = 0; i < 3; i++) {
        const hx = (rnd() * 50) | 0, hy = (rnd() * 50) | 0;
        x.fillStyle = "rgba(240,192,96,0.35)"; x.fillRect(hx, hy, 12, 1); x.fillRect(hx + 5, hy, 1, 6);
      }
    } else if (biome.id === "lime") {
      for (let i = 0; i < 3; i++) {
        const hx = (rnd() * 58) | 0, hy = (rnd() * 50) | 0;
        x.fillStyle = "rgba(200,222,230,0.22)"; x.fillRect(hx, hy, 2, 10);
      }
    } else if (biome.id === "abyss") {
      // 심연 — 보랏빛 수정 알갱이와 검은 광맥
      for (let i = 0; i < 6; i++) {
        const hx = (rnd() * 56) | 0, hy = (rnd() * 56) | 0;
        x.fillStyle = "rgba(154,107,255,0.34)"; x.fillRect(hx, hy, 3, 2);
        x.fillStyle = "rgba(232,206,255,0.55)"; x.fillRect(hx, hy, 1, 1);
      }
      for (let i = 0; i < 4; i++) {
        const hx = (rnd() * 54) | 0, hy = (rnd() * 54) | 0;
        x.strokeStyle = "rgba(10,5,18,0.55)"; x.lineWidth = 1;
        x.beginPath(); x.moveTo(hx, hy); x.lineTo(hx + 6, hy + 4); x.lineTo(hx + 4, hy + 11); x.stroke();
      }
      for (let i = 0; i < 2; i++) {
        const hx = (rnd() * 58) | 0, hy = (rnd() * 58) | 0;
        x.fillStyle = "rgba(240,190,255,0.20)"; x.fillRect(hx, hy, 12, 1);
      }
    }
    return cv2;
  }
  function texFor(biome) {
    const key = biome.texKey || biome.id;
    if (!dirtTex[key]) dirtTex[key] = makeDirtTex(biome);
    return dirtTex[key];
  }
  function glowFor(ore) {
    if (!glowTex[ore.id]) {
      const c = document.createElement("canvas");
      c.width = c.height = 64;
      const x = c.getContext("2d");
      const gr = x.createRadialGradient(32, 32, 1, 32, 32, 30);
      gr.addColorStop(0, ore.color + "55");
      gr.addColorStop(1, ore.color + "00");
      x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
      glowTex[ore.id] = c;
    }
    return glowTex[ore.id];
  }
  const RICH_GLOW = { id: "richglow", color: "#ffd76a" };

  function hash(a, b) {
    let h = (a * 374761393 + b * 668265263) | 0;
    h = (h ^ (h >>> 13)) * 1274126177 | 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  // ── 타일 색 유틸 ─────────────────────────────────────
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255, gg = (n >> 8) & 255, b = n & 255;
    r = Math.max(0, Math.min(255, r + amt));
    gg = Math.max(0, Math.min(255, gg + amt));
    b = Math.max(0, Math.min(255, b + amt));
    return "rgb(" + r + "," + gg + "," + b + ")";
  }

  function rgba(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
  }

  // ── 광물 그리기 ──────────────────────────────────────
  function drawGem(ctx, ore, cx, cy, size, a) {
    const s = size;
    ctx.save();
    ctx.globalAlpha = a === undefined ? 1 : a;
    ctx.translate(Math.round(cx), Math.round(cy));
    const lw = Math.max(1, s * 0.08);
    ctx.lineJoin = "miter";
    if (ore.shape === "cluster") {
      const spots = [[-0.2, 0.12, 0.5], [0.16, 0.2, 0.44], [0.0, -0.2, 0.6]];
      spots.forEach((sp, si) => {
        ctx.save();
        ctx.translate(sp[0] * s, sp[1] * s);
        ctx.rotate((si - 1) * 0.22);
        const ss = sp[2] * s;
        const poly = [[0, -0.5], [0.3, -0.16], [0.22, 0.4], [0, 0.5], [-0.22, 0.4], [-0.3, -0.16]];
        ctx.beginPath();
        poly.forEach((p, i) => (i ? ctx.lineTo(p[0] * ss, p[1] * ss) : ctx.moveTo(p[0] * ss, p[1] * ss)));
        ctx.closePath();
        ctx.fillStyle = si === 2 ? ore.light : ore.color; ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0, -0.5 * ss); ctx.lineTo(-0.3 * ss, -0.16 * ss); ctx.lineTo(-0.22 * ss, 0.4 * ss); ctx.lineTo(0, 0.5 * ss);
        ctx.closePath(); ctx.fillStyle = ore.dark; ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.8)";
        ctx.fillRect(-ss * 0.06, -ss * 0.4, Math.max(1, ss * 0.08), Math.max(1, ss * 0.18));
        ctx.strokeStyle = "rgba(6,10,12,0.85)"; ctx.lineWidth = lw; ctx.stroke();
        ctx.restore();
      });
    } else if (ore.shape === "star") {
      const pts = [];
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5;
        const rr = (i % 2 === 0 ? 0.5 : 0.22) * s;
        pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
      }
      ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.closePath();
      const gr = ctx.createRadialGradient(0, 0, 1, 0, 0, s * 0.5);
      gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.45, ore.light); gr.addColorStop(1, ore.color);
      ctx.fillStyle = gr; ctx.fill();
      ctx.strokeStyle = "rgba(6,10,12,0.8)"; ctx.lineWidth = lw; ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-s * 0.04, -s * 0.16, Math.max(1, s * 0.08), Math.max(2, s * 0.32));
    } else if (ore.shape === "crystal") {
      const poly = [[0, -0.52], [0.3, -0.2], [0.24, 0.34], [0.08, 0.5], [-0.1, 0.5], [-0.26, 0.32], [-0.3, -0.2]];
      // 어두운 받침
      ctx.fillStyle = "rgba(6,10,12,0.55)";
      ctx.beginPath();
      poly.forEach((p, i) => (i ? ctx.lineTo(p[0] * s * 1.1, p[1] * s * 1.1 + 2) : ctx.moveTo(p[0] * s * 1.1, p[1] * s * 1.1 + 2)));
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      poly.forEach((p, i) => (i ? ctx.lineTo(p[0] * s, p[1] * s) : ctx.moveTo(p[0] * s, p[1] * s)));
      ctx.closePath();
      ctx.fillStyle = ore.color; ctx.fill();
      // 왼쪽 어두운 면
      ctx.beginPath();
      ctx.moveTo(0, -0.52 * s); ctx.lineTo(-0.3 * s, -0.2 * s); ctx.lineTo(-0.26 * s, 0.32 * s); ctx.lineTo(-0.1 * s, 0.5 * s); ctx.lineTo(0, 0.5 * s);
      ctx.closePath(); ctx.fillStyle = ore.dark; ctx.fill();
      // 위 밝은 면
      ctx.beginPath();
      ctx.moveTo(0, -0.52 * s); ctx.lineTo(0.3 * s, -0.2 * s); ctx.lineTo(0.08 * s, 0.06 * s); ctx.lineTo(-0.14 * s, 0.02 * s); ctx.lineTo(-0.3 * s, -0.2 * s);
      ctx.closePath(); ctx.fillStyle = ore.light; ctx.fill();
      // 중앙 하이라이트
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.fillRect(-0.06 * s, -0.4 * s, Math.max(1, s * 0.07), Math.max(2, s * 0.16));
      ctx.strokeStyle = "rgba(6,10,12,0.85)"; ctx.lineWidth = lw; ctx.stroke();
    } else if (ore.shape === "relic") {
      ctx.fillStyle = "rgba(6,10,12,0.5)";
      ctx.fillRect(-0.4 * s, -0.38 * s + 2, 0.8 * s, 0.76 * s);
      ctx.fillStyle = ore.dark; ctx.fillRect(-0.36 * s, -0.36 * s, 0.72 * s, 0.72 * s);
      ctx.fillStyle = ore.color; ctx.fillRect(-0.28 * s, -0.28 * s, 0.56 * s, 0.56 * s);
      ctx.fillStyle = ore.light; ctx.fillRect(-0.16 * s, -0.16 * s, 0.3 * s, 0.3 * s);
      ctx.fillStyle = "#1a1204";
      ctx.fillRect(-0.05 * s, -0.36 * s, 0.1 * s, 0.72 * s);
      ctx.fillRect(-0.36 * s, -0.05 * s, 0.72 * s, 0.1 * s);
      ctx.strokeStyle = "rgba(6,10,12,0.9)"; ctx.lineWidth = lw;
      ctx.strokeRect(-0.36 * s, -0.36 * s, 0.72 * s, 0.72 * s);
    } else {
      // 너겟: 불규칙한 덩어리
      const pts = [[-0.34, 0.02], [-0.26, -0.26], [-0.05, -0.36], [0.2, -0.3], [0.34, -0.08], [0.3, 0.2], [0.12, 0.34], [-0.14, 0.32], [-0.3, 0.2]];
      ctx.fillStyle = "rgba(6,10,12,0.5)";
      ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(p[0] * s * 1.08, p[1] * s * 1.08 + 2) : ctx.moveTo(p[0] * s * 1.08, p[1] * s * 1.08 + 2)));
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(p[0] * s, p[1] * s) : ctx.moveTo(p[0] * s, p[1] * s)));
      ctx.closePath();
      ctx.fillStyle = ore.color; ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-0.3 * s, 0.12 * s); ctx.lineTo(-0.22 * s, -0.2 * s); ctx.lineTo(0, 0.02 * s); ctx.lineTo(0.14 * s, 0.26 * s);
      ctx.closePath(); ctx.fillStyle = ore.dark; ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-0.24 * s, -0.24 * s); ctx.lineTo(-0.02 * s, -0.32 * s); ctx.lineTo(0.04 * s, -0.1 * s); ctx.lineTo(-0.16 * s, 0.0 * s);
      ctx.closePath(); ctx.fillStyle = ore.light; ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.fillRect(-0.16 * s, -0.26 * s, Math.max(1, s * 0.09), Math.max(1, s * 0.09));
      ctx.strokeStyle = "rgba(6,10,12,0.85)"; ctx.lineWidth = lw; ctx.stroke();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  R.drawGem = drawGem;

  // ── 배경 ─────────────────────────────────────────────
  R.drawBackground = function (st) {
    const pod = st.pod;
    const depth = st.depth;
    const biome = D.sceneBiome(depth);
    const groundScreenY = (D.SKY * TS) - st.cam.y;

    // 지하 배경
    const bg = img[biome.bg];
    if (bg) {
      const par = (st.cam.y * 0.12) % 60;
      drawCover(g, bg, 0, -par - 30, W, H + 90, 0.95);
    } else {
      g.fillStyle = biome.dirt[2]; g.fillRect(0, 0, W, H);
    }
    g.fillStyle = biome.fog; g.fillRect(0, 0, W, H);
    // 깊을수록 조금씩 더 가라앉습니다 — 2000m 아래부터 5000m까지 완만하게 어두워집니다.
    const sunk = Math.max(0, Math.min(1, (depth - 2000) / 3000));
    g.fillStyle = "rgba(3,6,8," + (0.34 + sunk * 0.15).toFixed(3) + ")"; g.fillRect(0, 0, W, H);
    // 심연 변주 색 — 배경 사진 위에 변주 틴트를 옅게 얹어 구간 색이 갈라져 보이게 합니다.
    if (biome.bgTint) { g.fillStyle = rgba(biome.bgTint, 0.11); g.fillRect(0, 0, W, H); }

    // 지상 하늘
    if (groundScreenY > -20) {
      const sky = img.bg_surface;
      const skyH = Math.max(120, groundScreenY + TS * 0.6);
      const grad = g.createLinearGradient(0, 0, 0, skyH);
      grad.addColorStop(0, "#f6c46a");
      grad.addColorStop(0.55, "#e79a54");
      grad.addColorStop(1, "#a86a43");
      g.fillStyle = grad;
      g.fillRect(0, 0, W, skyH);
      if (sky) {
        const s = Math.max(W / sky.width, skyH / (sky.height * 0.78));
        const iw = sky.width * s, ih = sky.height * s;
        g.drawImage(sky, (W - iw) / 2, skyH - ih + TS * 0.2, iw, ih);
      }
      // 지평선 안개
      const hz = g.createLinearGradient(0, skyH - 40, 0, skyH);
      hz.addColorStop(0, "rgba(240,180,110,0)");
      hz.addColorStop(1, "rgba(240,180,110,0.35)");
      g.fillStyle = hz; g.fillRect(0, skyH - 40, W, 40);
    }

    // 다이너마이트는 게임 쪽에서 그림
  };

  // ── 바이옴 분위기 ────────────────────────────────
  function drawBiomeFx(st) {
    const biome = D.sceneBiome(st.depth);
    if (biome.id === "lava") {
      // 열기 아지랑이 — 흔들리는 열선 (성능을 위해 6줄·굵은 간격)
      for (let i = 0; i < 6; i++) {
        const baseY = ((i * 128 + time * 26) % (H + 160)) - 80;
        const a = 0.07 + 0.05 * Math.sin(time * 1.9 + i * 1.3);
        g.strokeStyle = "rgba(255,160,70," + Math.max(0.02, a) + ")";
        g.lineWidth = 2;
        g.beginPath();
        for (let x = 0; x <= W; x += 18) {
          const y = baseY + Math.sin(x * 0.031 + time * 2.2 + i) * 5;
          if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
        }
        g.stroke();
      }
      g.fillStyle = "rgba(255,90,24,0.045)";
      g.fillRect(0, 0, W, H);
      const vg = g.createLinearGradient(0, H * 0.55, 0, H);
      vg.addColorStop(0, "rgba(180,40,10,0)");
      vg.addColorStop(1, "rgba(220,80,18,0.22)");
      g.fillStyle = vg; g.fillRect(0, H * 0.55, W, H * 0.45);
    } else if (biome.id === "abyss") {
      // 심연 — 포자 같은 보랏빛 부유물과 떠다니는 수정 파편
      const par = (st.cam.y * 0.28) % 260;
      for (let i = 0; i < 6; i++) {
        const x = ((i * 173 + 40) % (W + 200)) - 60;
        const y = ((i * 311 + par) % (H + 200)) - 60;
        const swing = Math.sin(time * 0.7 + i * 1.9) * 10;
        g.globalAlpha = 0.13 + 0.1 * Math.sin(time * 1.1 + i);
        g.fillStyle = i % 2 ? (biome.accent || "#9a6bff") : (biome.bgTint || "#d47bff");
        g.beginPath();
        g.moveTo(x + swing, y);
        g.lineTo(x + swing + 9, y + 16);
        g.lineTo(x + swing + 2, y + 34);
        g.lineTo(x + swing - 7, y + 15);
        g.closePath(); g.fill();
        g.globalAlpha = 0.09 + 0.06 * Math.sin(time * 0.8 + i * 2);
        g.fillStyle = "#ff9ae8";
        g.beginPath(); g.arc(x + swing + 2, y + 40, 24 + Math.sin(time + i) * 4, 0, Math.PI * 2); g.fill();
      }
      g.globalAlpha = 1;
      const warm = g.createLinearGradient(0, 0, 0, H);
      warm.addColorStop(0, "rgba(60,20,80,0.22)");
      warm.addColorStop(0.55, "rgba(10,4,18,0.1)");
      warm.addColorStop(1, "rgba(140,40,120,0.16)");
      g.fillStyle = warm; g.fillRect(0, 0, W, H);
      // 아래에서 오르는 잔불
      for (let i = 0; i < 4; i++) {
        const yy = H - ((time * (20 + i * 9) + i * 140) % (H + 80));
        const xx = ((i * 137 + Math.sin(time * 0.5 + i) * 40) % W);
        g.fillStyle = "rgba(212,123,255," + (0.10 + 0.06 * Math.sin(time * 2 + i)) + ")";
        g.fillRect(xx, yy, 3, 3);
      }
    } else if (biome.id === "core") {
      // 발광 유적 — 패럴럭스로 떼 있는 룬 기둥
      const par = (st.cam.y * 0.35) % 220;
      for (let i = 0; i < 7; i++) {
        const x = ((i * 149 + 50) % (W + 220)) - 70;
        const y = ((i * 271 + par) % (H + 220)) - 70;
        const pulse = 0.5 + 0.5 * Math.sin(time * 1.2 + i * 1.7);
        g.globalAlpha = 0.14 + 0.12 * pulse;
        g.fillStyle = i % 2 ? "#f0c060" : "#5fe0c0";
        g.fillRect(x, y, 10, 130);
        g.globalAlpha = 0.2 + 0.24 * pulse;
        g.strokeStyle = i % 2 ? "#ffd76a" : "#8ff0d8"; g.lineWidth = 2;
        g.beginPath(); g.arc(x + 5, y + 28, 12 + pulse * 3, 0, Math.PI * 2); g.stroke();
        g.beginPath(); g.moveTo(x + 5, y + 10); g.lineTo(x + 5, y + 46); g.moveTo(x - 7, y + 28); g.lineTo(x + 17, y + 28); g.stroke();
      }
      g.globalAlpha = 1;
      // 아래쪽 심장부의 온기
      const warm = g.createLinearGradient(0, H * 0.45, 0, H);
      warm.addColorStop(0, "rgba(255,190,80,0)");
      warm.addColorStop(1, "rgba(255,170,60,0.14)");
      g.fillStyle = warm; g.fillRect(0, 0, W, H);
      const vg = g.createLinearGradient(0, 0, 0, H);
      vg.addColorStop(0, "rgba(20,80,70,0.14)");
      vg.addColorStop(0.5, "rgba(0,0,0,0)");
      vg.addColorStop(1, "rgba(90,60,15,0.18)");
      g.fillStyle = vg; g.fillRect(0, 0, W, H);
    }
  }

  // ── 타일 ─────────────────────────────────────────────
  function tileRect(c, r) {
    return [Math.round(c * TS - R.camX), Math.round(r * TS - R.camY), TS, TS];
  }

  function drawDirt(x, y, c, r, biome, tileSeed) {
    const tex = texFor(biome);
    const ox = (c * 13 + r * 7 + tileSeed * 5) % (64 - TS);
    const oy = (c * 5 + r * 11) % (64 - TS);
    g.drawImage(tex, ox, oy, TS, TS, x, y, TS, TS);
    const tone = hash(c * 37 + 5, r * 41 + 7);
    g.fillStyle = tone > 0.5 ? "rgba(255,235,200,0.035)" : "rgba(0,0,0,0.05)";
    g.fillRect(x, y, TS, TS);
    g.fillStyle = "rgba(0,0,0,0.06)";
    g.fillRect(x, y + TS - 1, TS, 1);
  }

  function drawTileEdges(x, y, c, r, st, colTop) {
    const gr = st.grid;
    const emptyAt = (cc, rr) => {
      if (cc < 0 || cc >= gr.w || rr < 0 || rr >= gr.h) return false;
      const k = gr.k[rr * gr.w + cc];
      return k === K.EMPTY || k === K.LIFT || k === K.LAVA;
    };
    const rim = Math.max(2, Math.round(TS * 0.08));
    const soft = Math.max(4, Math.round(TS * 0.16));
    if (emptyAt(c, r - 1)) {
      g.fillStyle = colTop || "rgba(255,240,205,0.30)";
      g.fillRect(x, y, TS, rim);
      g.fillStyle = "rgba(255,235,190,0.10)";
      g.fillRect(x, y + rim, TS, rim);
    }
    if (emptyAt(c, r + 1)) {
      g.fillStyle = "rgba(0,0,0,0.45)";
      g.fillRect(x, y + TS - soft, TS, soft);
    }
    if (emptyAt(c - 1, r)) {
      g.fillStyle = "rgba(255,240,205,0.12)";
      g.fillRect(x, y, rim, TS);
      g.fillStyle = "rgba(0,0,0,0.16)";
      g.fillRect(x + rim, y, rim, TS);
    }
    if (emptyAt(c + 1, r)) {
      g.fillStyle = "rgba(0,0,0,0.34)";
      g.fillRect(x + TS - soft, y, soft, TS);
    }
  }

  function drawOreTile(x, y, c, r, st, ore) {
    const B = D.sceneBiome(D.depthOfRow(r));
    drawDirt(x, y, c, r, B, 1);
    const pulse = 0.82 + 0.18 * Math.sin(time * 2.2 + (c + r) * 0.7);
    // 광맥 빛무리
    g.globalAlpha = 0.55 * pulse;
    g.drawImage(glowFor(ore), x - TS * 0.28, y - TS * 0.28, TS * 1.56, TS * 1.56);
    g.globalAlpha = 1;
    const gs = TS * (0.6 + hash(c * 7, r * 3) * 0.12);
    g.save();
    g.translate(x + TS / 2, y + TS / 2);
    g.rotate((hash(c * 3, r * 5) - 0.5) * 0.36);
    drawGem(g, ore, 0, 0, gs, 1);
    g.restore();
    // 반짝임
    if (Math.sin(time * 3 + c * 2.1 + r) > 0.93) {
      g.fillStyle = "rgba(255,255,255,0.9)";
      g.fillRect(x + TS * 0.62, y + TS * 0.24, 2, 2);
      g.fillRect(x + TS * 0.66, y + TS * 0.2, 1, 5);
    }
  }

  function drawRock(x, y, c, r, st, biome, tough) {
    const base = biome.rock || (biome.id === "lava" ? "#2e2a2b" : biome.id === "amethyst" ? "#3a3550" : biome.id === "core" ? "#24413e" : biome.id === "lime" ? "#3f4d55" : "#463d35");
    const v = hash(c * 9 + 3, r * 5 + 1);
    g.fillStyle = shade(base, -6 + v * 12);
    g.fillRect(x, y, TS, TS);
    // 뒤집힌 각진 면 — 타일마다 모양이 달라지도록
    const fx = v > 0.5 ? -1 : 1;
    const j = (k) => (0.05 + hash(c * 7 + k, r * 13 + k) * 0.14) * fx;
    g.fillStyle = shade(base, 13);
    g.beginPath();
    g.moveTo(x + TS * (fx > 0 ? 0.03 : 0.97), y + TS * 0.06);
    g.lineTo(x + TS * (fx > 0 ? 0.66 + j(1) : 0.34 - j(1)), y + TS * 0.03);
    g.lineTo(x + TS * (fx > 0 ? 0.54 : 0.46), y + TS * (0.44 + j(2)));
    g.lineTo(x + TS * (fx > 0 ? 0.08 : 0.92), y + TS * (0.6 + j(3)));
    g.closePath(); g.fill();
    g.fillStyle = shade(base, -15);
    g.beginPath();
    g.moveTo(x + TS * (fx > 0 ? 0.62 : 0.38), y + TS * (0.3 + j(4)));
    g.lineTo(x + TS * (fx > 0 ? 0.98 : 0.02), y + TS * 0.14);
    g.lineTo(x + TS * (fx > 0 ? 0.98 : 0.02), y + TS * 0.98);
    g.lineTo(x + TS * (fx > 0 ? 0.3 : 0.7), y + TS * 0.98);
    g.closePath(); g.fill();
    g.fillStyle = "rgba(255,255,255,0.08)";
    g.fillRect(x + 4, y + 3, Math.round(TS * 0.28), 2);
    if (v > 0.7) {
      g.strokeStyle = "rgba(0,0,0,0.32)"; g.lineWidth = 1;
      g.beginPath();
      g.moveTo(x + TS * 0.42, y + TS * 0.2); g.lineTo(x + TS * 0.52, y + TS * 0.44); g.lineTo(x + TS * 0.44, y + TS * 0.66);
      g.stroke();
    }
    g.strokeStyle = "rgba(0,0,0,0.22)"; g.lineWidth = 1;
    g.strokeRect(x + 0.5, y + 0.5, TS - 1, TS - 1);
    const dmg = st.damage && st.damage[c + "," + r];
    if (dmg) {
      g.strokeStyle = "rgba(10,8,6,0.8)"; g.lineWidth = Math.max(2, TS * 0.07);
      g.beginPath();
      g.moveTo(x + TS * 0.3, y + TS * 0.12);
      g.lineTo(x + TS * 0.48, y + TS * 0.45);
      g.lineTo(x + TS * 0.34, y + TS * 0.72);
      if (dmg > 0.45) { g.moveTo(x + TS * 0.74, y + TS * 0.22); g.lineTo(x + TS * 0.6, y + TS * 0.52); g.lineTo(x + TS * 0.8, y + TS * 0.78); }
      if (dmg > 0.8) { g.moveTo(x + TS * 0.18, y + TS * 0.5); g.lineTo(x + TS * 0.52, y + TS * 0.4); }
      g.stroke();
    }
  }

  function drawTile(x, y, c, r, st) {
    const gr = st.grid;
    const i = r * gr.w + c;
    const k = gr.k[i];
    const B = D.sceneBiome(D.depthOfRow(r));
    if (k === K.EMPTY) {
      if (r < D.SKY) return;
      const v2 = hash(c * 4 + 1, r * 9 + 3);
      g.fillStyle = "rgba(2,4,5,0.2)";
      g.fillRect(x, y, TS, TS);
      // 굴착된 공간의 희미한 바닥 얼룩
      const ev = hash(c * 6 + 2, r * 8 + 5);
      if (ev > 0.55) {
        g.fillStyle = rgba(B.dirt[1], 0.16);
        g.fillRect(x + 2 + ev * (TS - 10), y + TS * 0.55, TS * 0.35, 3);
      }
      g.fillStyle = rgba("#000000", 0.26);
      g.fillRect(x, y, TS, 2);
      if (v2 > 0.72) {
        g.fillStyle = rgba(B.dirt[2], 0.5);
        g.fillRect(x + 4 + v2 * (TS - 12), y + TS - 7, 5, 3);
        g.fillRect(x + 9 + v2 * (TS - 18), y + TS - 10, 3, 2);
      }
      if (v2 > 0.93) {
        const gl = 0.35 + 0.35 * Math.sin(time * 2 + c * 3 + r);
        g.fillStyle = "rgba(140,230,255," + gl + ")";
        g.fillRect(x + TS * 0.3 + v2 * 5, y + TS * 0.35, 2, 2);
        g.fillStyle = "rgba(140,230,255," + (gl * 0.25) + ")";
        g.fillRect(x + TS * 0.22 + v2 * 5, y + TS * 0.27, 8, 8);
      }
      const belowK = (r + 1 < gr.h) ? gr.k[(r + 1) * gr.w + c] : K.BEDROCK;
      if (belowK !== K.EMPTY) {
        g.fillStyle = rgba("#000000", 0.26);
        g.fillRect(x, y + TS - 4, TS, 4);
        g.fillStyle = rgba(B.dirt[2], 0.5);
        g.fillRect(x + 4, y + TS - 5, 3, 2);
        g.fillRect(x + TS * 0.55, y + TS - 7, 4, 2);
      }
      return;
    }
    if (k === K.DIRT) {
      drawDirt(x, y, c, r, B, gr.v[i]);
      // 심연 암반에 박힌 보랏빛 수정 조각 — 단조로움을 덜어 줍니다.
      if (B.id === "abyss" && hash(c * 5 + 3, r * 9 + 1) > 0.84) {
        const hx = x + TS * (0.2 + hash(c, r) * 0.58);
        const hy = y + TS * (0.25 + hash(r, c) * 0.5);
        g.fillStyle = "rgba(154,107,255,0.6)";
        g.beginPath();
        g.moveTo(hx, hy - 4); g.lineTo(hx + 3, hy); g.lineTo(hx, hy + 4); g.lineTo(hx - 3, hy);
        g.closePath(); g.fill();
        g.fillStyle = "rgba(244,226,255,0.8)";
        g.fillRect(hx - 1, hy - 2, 1, 2);
      }
      drawTileEdges(x, y, c, r, st);
    } else if (k === K.ORE) {
      const ore = D.ORES[gr.o[i]] || D.ORES[0];
      drawOreTile(x, y, c, r, st, ore);
      drawTileEdges(x, y, c, r, st);
    } else if (k === K.RICH) {
      const ore = D.ORES[gr.o[i]] || D.ORES[0];
      drawDirt(x, y, c, r, B, gr.v[i]);
      drawTileEdges(x, y, c, r, st, "rgba(255,214,120,0.55)");
      const pulse = 0.62 + 0.38 * Math.sin(time * 3.2 + (c + r) * 0.9);
      g.globalAlpha = 0.62 * pulse;
      g.drawImage(glowFor(RICH_GLOW), x - TS * 0.42, y - TS * 0.42, TS * 1.84, TS * 1.84);
      g.globalAlpha = 1;
      // 금빛 광맥 균열
      g.strokeStyle = "rgba(255,214,107," + (0.45 + 0.4 * pulse) + ")";
      g.lineWidth = Math.max(1.5, TS * 0.06);
      g.beginPath();
      g.moveTo(x + TS * 0.05, y + TS * 0.28);
      g.lineTo(x + TS * 0.34, y + TS * 0.42);
      g.lineTo(x + TS * 0.26, y + TS * 0.68);
      g.lineTo(x + TS * 0.6, y + TS * 0.86);
      g.moveTo(x + TS * 0.62, y + TS * 0.16);
      g.lineTo(x + TS * 0.74, y + TS * 0.46);
      g.stroke();
      g.save();
      g.translate(x + TS / 2, y + TS / 2);
      g.rotate((hash(c * 3, r * 5) - 0.5) * 0.3);
      drawGem(g, ore, 0, 0, TS * 0.72, 1);
      g.restore();
      // 별 반짝임
      const tw = 0.6 + 0.4 * Math.sin(time * 5 + c * 1.7 + r);
      g.fillStyle = "rgba(255,248,200," + (0.55 + 0.45 * tw) + ")";
      g.fillRect(x + TS * 0.16, y + TS * 0.14, 2, 6);
      g.fillRect(x + TS * 0.13, y + TS * 0.19, 8, 2);
    } else if (k === K.ROCK || k === K.RUBBLE) {
      drawRock(x, y, c, r, st, B, false);
      if (k === K.RUBBLE) {
        g.fillStyle = "rgba(0,0,0,0.25)";
        for (let q = 0; q < 3; q++) g.fillRect(x + 4 + q * TS * 0.3, y + TS * 0.6 - q * 3, TS * 0.22, TS * 0.18);
      }
      drawTileEdges(x, y, c, r, st);
    } else if (k === K.GAS) {
      drawDirt(x, y, c, r, B, 2);
      drawTileEdges(x, y, c, r, st);
      const p = 0.5 + 0.5 * Math.sin(time * 3 + c * 1.7 + r * 2.3);
      g.fillStyle = "rgba(120,230,150," + (0.35 + p * 0.4) + ")";
      for (let q = 0; q < 4; q++) {
        const hx = hash(c * 5 + q, r * 9 + q);
        g.beginPath();
        g.arc(x + 5 + hx * (TS - 12), y + 6 + hash(c + q, r * 3) * (TS - 14), 2 + p * 2.6, 0, Math.PI * 2);
        g.fill();
      }
      g.strokeStyle = "rgba(90,200,120,0.5)"; g.lineWidth = 1;
      g.strokeRect(x + 1, y + 1, TS - 2, TS - 2);
    } else if (k === K.LAVA) {
      const grad = g.createLinearGradient(x, y, x, y + TS);
      grad.addColorStop(0, "#ff8a2a");
      grad.addColorStop(0.45, "#e8401c");
      grad.addColorStop(1, "#8f1508");
      g.fillStyle = grad; g.fillRect(x, y, TS, TS);
      g.fillStyle = "rgba(255,220,120,0.7)";
      for (let q = 0; q < 3; q++) {
        const ox = Math.sin(time * 1.6 + c + q * 2 + r) * 5;
        g.fillRect(x + 4 + q * (TS / 3) + ox, y + TS * 0.35 + q * 2, TS * 0.22, 2);
      }
      g.fillStyle = "rgba(30,4,2,0.55)";
      g.fillRect(x, y, TS, 4);
    } else if (k === K.UNSTABLE) {
      drawDirt(x, y, c, r, B, 2);
      const armed = st.armed && st.armed[c + "," + r];
      if (armed) {
        const sh = Math.sin(time * 26 + c) * 1.6;
        g.globalAlpha = 0.5;
        g.fillStyle = "#ffcf6b"; g.fillRect(x + 2 + sh, y, TS - 4, 3);
        g.globalAlpha = 1;
      }
      g.strokeStyle = "rgba(20,14,10,0.7)"; g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x + TS * 0.25, y + TS * 0.2); g.lineTo(x + TS * 0.5, y + TS * 0.5); g.lineTo(x + TS * 0.35, y + TS * 0.8);
      g.moveTo(x + TS * 0.7, y + TS * 0.3); g.lineTo(x + TS * 0.6, y + TS * 0.6);
      g.stroke();
      g.fillStyle = "rgba(255,210,120,0.25)";
      g.fillRect(x + 3, y + 3, 2, 2); g.fillRect(x + TS - 6, y + TS - 7, 2, 2);
      drawTileEdges(x, y, c, r, st);
    } else if (k === K.SAND) {
      // 함몰 모래 — 보랏빛 암반과 구분되는 따뜻한 모래 결
      g.fillStyle = "#5e4a39"; g.fillRect(x, y, TS, TS);
      g.fillStyle = "rgba(196,160,116,0.28)";
      for (let q = 0; q < 3; q++) {
        const yy = y + TS * (0.22 + q * 0.28) + Math.sin(time * 1.4 + c + q) * 1.5;
        g.fillRect(x, yy, TS, 2);
      }
      const ph = (time * 0.7 + hash(c * 3, r * 7)) % 1;
      g.fillStyle = "rgba(240,216,180,0.75)";
      g.fillRect(x + TS * 0.2 + hash(c, r) * TS * 0.5, y + TS * (0.1 + ph * 0.7), 2, 3);
      g.fillStyle = "rgba(16,8,10,0.4)";
      g.fillRect(x, y + TS - 2, TS, 2);
      g.strokeStyle = "rgba(40,24,16,0.55)"; g.lineWidth = 1;
      g.strokeRect(x + 0.5, y + 0.5, TS - 1, TS - 1);
      g.fillStyle = "rgba(210,180,140,0.35)";
      g.fillRect(x, y + 1, TS, 2);
      drawTileEdges(x, y, c, r, st);
    } else if (k === K.VENT) {
      // 용암 분출구 — 달아오를수록 밝게
      const v = R.ventMap && R.ventMap[c + "," + r];
      const hot = v ? Math.max(0, Math.min(1, 1 - Math.max(0, v.t) / 1.1)) : 0;
      g.fillStyle = "#241512"; g.fillRect(x, y, TS, TS);
      g.fillStyle = "#341c16"; g.fillRect(x + 2, y + 2, TS - 4, TS - 4);
      const cx = x + TS / 2, cy = y + TS * 0.62;
      const gr2 = g.createRadialGradient(cx, cy, 1, cx, cy, TS * 0.6);
      gr2.addColorStop(0, "rgba(255," + Math.round(180 + hot * 70) + ",90," + (0.55 + hot * 0.45) + ")");
      gr2.addColorStop(0.5, "rgba(240,90,26," + (0.35 + hot * 0.5) + ")");
      gr2.addColorStop(1, "rgba(120,24,8,0)");
      g.fillStyle = gr2;
      g.fillRect(x, y, TS, TS);
      g.strokeStyle = "rgba(12,6,4,0.85)"; g.lineWidth = Math.max(1, TS * 0.06);
      g.beginPath();
      g.moveTo(x + TS * 0.2, y + TS * 0.2); g.lineTo(x + TS * 0.46, y + TS * 0.5); g.lineTo(x + TS * 0.36, y + TS * 0.8);
      g.moveTo(x + TS * 0.78, y + TS * 0.3); g.lineTo(x + TS * 0.58, y + TS * 0.58);
      g.stroke();
      if (hot > 0.02) {
        g.globalAlpha = hot;
        g.fillStyle = "#ffcf6b";
        g.fillRect(cx - 1, y + TS * 0.1 + (1 - hot) * TS * 0.4, 2, TS * 0.3);
        g.globalAlpha = 1;
      }
      g.strokeStyle = "rgba(255,140,60," + (0.3 + hot * 0.5) + ")"; g.lineWidth = 1;
      g.strokeRect(x + 1.5, y + 1.5, TS - 3, TS - 3);
    } else if (k === K.SAW) {
      // 회전 톱니 — 대기/경고/회전 세 상태를 색·형태로 분명히 구분합니다.
      const v = R.sawMap && R.sawMap[c + "," + r];
      const on = v ? Math.max(0, v.on) : 0;
      const warn = v && v.on <= 0 && v.cd < 0.55;
      const cx = x + TS / 2, cy = y + TS / 2;

      // 회전 중에는 맞닿는 네 칸이 실제 피해 범위입니다 — 그 칸을 붉게 물들여 예고합니다.
      if (on > 0) {
        const za = 0.11 + 0.06 * Math.sin(time * 16);
        g.fillStyle = "rgba(255,58,36," + za + ")";
        [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(dd => {
          const cc = c + dd[0], rr = r + dd[1];
          if (!st.grid || cc < 0 || cc >= st.grid.w || rr < 0 || rr >= st.grid.h) return;
          const kk = st.grid.k[rr * st.grid.w + cc];
          if (kk === K.EMPTY || kk === K.LIFT) g.fillRect(x + dd[0] * TS, y + dd[1] * TS, TS, TS);
        });
      }

      // 베이스 — 보랏빛 지층과 갈리는 어두운 강철 판
      g.fillStyle = "#070d10"; g.fillRect(x, y, TS, TS);
      g.fillStyle = warn ? "#45230f" : (on > 0 ? "#4d2708" : "#182a31");
      g.fillRect(x + 1, y + 1, TS - 2, TS - 2);
      // 열기 — 경고/회전 시 판 전체가 달아오릅니다.
      if (warn || on > 0) {
        const gl = g.createRadialGradient(cx, cy, 1, cx, cy, TS * 0.75);
        gl.addColorStop(0, on > 0 ? "rgba(255,200,90,0.32)" : "rgba(255,150,60,0.24)");
        gl.addColorStop(1, "rgba(255,120,40,0)");
        g.fillStyle = gl; g.fillRect(x, y, TS, TS);
      }
      // 테두리 — 대기 강철 → 경고 점멸 주황 → 회전 적색
      const edge = warn ? "rgba(255,92,52," + (0.6 + 0.35 * Math.sin(time * 20)) + ")"
        : (on > 0 ? "#ff7a36" : "#3f6e76");
      g.strokeStyle = edge; g.lineWidth = on > 0 ? 2.5 : (warn ? 2 : 1.5);
      g.strokeRect(x + 1.5, y + 1.5, TS - 3, TS - 3);

      // 기어 본체 — 이빨 10개, 상태별 색
      g.save();
      g.translate(cx, cy);
      g.rotate(on > 0 ? time * 14 : time * 0.45);
      const toothCol = on > 0 ? "#ffe9a8" : (warn ? "#ffbe78" : "#9db2ba");
      g.fillStyle = toothCol;
      for (let i = 0; i < 10; i++) {
        g.save(); g.rotate(i * Math.PI / 5);
        g.fillRect(-TS * 0.055, -TS * 0.46, TS * 0.11, TS * 0.17);
        g.restore();
      }
      g.beginPath(); g.arc(0, 0, TS * 0.31, 0, Math.PI * 2);
      g.fillStyle = on > 0 ? "#ffce62" : (warn ? "#e8a05a" : "#8ba0a8");
      g.fill();
      g.strokeStyle = "#0d171b"; g.lineWidth = Math.max(1.5, TS * 0.05); g.stroke();
      g.beginPath(); g.arc(0, 0, TS * 0.105, 0, Math.PI * 2);
      g.fillStyle = "#18242a"; g.fill();
      // 중앙 볼트 십자
      g.fillStyle = "#4c6068";
      g.fillRect(-TS * 0.055, -1, TS * 0.11, 2);
      g.fillRect(-1, -TS * 0.055, 2, TS * 0.11);
      g.restore();

      // 회전 잔상 호 — 도는 중임을 한눈에
      if (on > 0) {
        g.strokeStyle = "rgba(255,236,170," + (0.32 + 0.24 * Math.sin(time * 30)) + ")";
        g.lineWidth = 2;
        g.beginPath(); g.arc(cx, cy, TS * 0.5, time * 9, time * 9 + 1.4); g.stroke();
        g.beginPath(); g.arc(cx, cy, TS * 0.5, time * 9 + Math.PI, time * 9 + Math.PI + 1.4); g.stroke();
      }
      // 경고 — 우상단 주황 느낌표 배지
      if (warn) {
        const bx = x + TS - TS * 0.2, by = y + TS * 0.2;
        g.globalAlpha = 0.65 + 0.35 * Math.sin(time * 18);
        g.fillStyle = "#1a0c06";
        g.beginPath(); g.arc(bx, by, TS * 0.15, 0, Math.PI * 2); g.fill();
        g.strokeStyle = "#ff8a3a"; g.lineWidth = 1; g.stroke();
        g.fillStyle = "#ffd9a0";
        g.fillRect(bx - 1, by - TS * 0.075, 2, TS * 0.095);
        g.fillRect(bx - 1, by + TS * 0.04, 2, 2);
        g.globalAlpha = 1;
      }
    } else if (k === K.BEDROCK) {
      g.fillStyle = "#141b1e"; g.fillRect(x, y, TS, TS);
      g.fillStyle = "#20302f"; g.fillRect(x + 2, y + 2, TS - 4, TS - 4);
      g.fillStyle = "#2b403c"; g.fillRect(x + 3, y + 3, TS - 6, 3);
      g.fillStyle = "rgba(0,0,0,0.4)"; g.fillRect(x + TS - 4, y + 3, 2, TS - 6);
      g.fillStyle = "#0c1112";
      g.fillRect(x + 5, y + 5, 3, 3); g.fillRect(x + TS - 8, y + TS - 8, 3, 3);
    } else if (k === K.LIFT) {
      g.fillStyle = "#2a3a3a"; g.fillRect(x, y, TS, TS);
      g.fillStyle = "#c98a3c"; g.fillRect(x + 2, y + TS * 0.55, TS - 4, 4);
      g.fillStyle = "#f0c060"; g.fillRect(x + 3, y + TS * 0.55, TS - 6, 2);
      g.fillStyle = "rgba(255,205,90," + (0.25 + 0.15 * Math.sin(time * 3)) + ")";
      g.fillRect(x + 3, y, TS - 6, TS * 0.55);
      g.strokeStyle = "#8a5a24"; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x + 4, y + 4); g.lineTo(x + 4, y + TS * 0.55); g.moveTo(x + TS - 4, y + 4); g.lineTo(x + TS - 4, y + TS * 0.55); g.stroke();
    } else if (k === K.VAULT) {
      g.fillStyle = "#243331"; g.fillRect(x, y, TS, TS);
      g.fillStyle = "#314643"; g.fillRect(x + 3, y + 3, TS - 6, TS - 6);
      g.fillStyle = "#1c2a28";
      g.fillRect(x + 3, y + 3, TS * 0.3, TS * 0.28);
      g.fillRect(x + TS * 0.62, y + TS * 0.5, TS * 0.3, TS * 0.36);
      const p = 0.55 + 0.45 * Math.sin(time * 2 + c);
      g.fillStyle = "rgba(255,205,90," + (0.5 + 0.4 * p) + ")";
      g.fillRect(x + TS * 0.45, y + TS * 0.38, TS * 0.1, TS * 0.24);
      g.beginPath(); g.arc(x + TS / 2, y + TS * 0.34, TS * 0.1, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "rgba(255,210,110,0.45)"; g.lineWidth = 1; g.strokeRect(x + 2.5, y + 2.5, TS - 5, TS - 5);
    } else if (k === K.CORE) {
      // 3칸 코어 — 개별 타일 위에 큰 발광
      g.fillStyle = "#0a1414"; g.fillRect(x, y, TS, TS);
      const cx = x + TS / 2, cy = y + TS / 2;
      const grd = g.createRadialGradient(cx, cy, 1, cx, cy, TS * 1.1);
      grd.addColorStop(0, "rgba(255,245,190,1)");
      grd.addColorStop(0.35, "rgba(255,200,90,0.95)");
      grd.addColorStop(0.7, "rgba(240,120,40,0.6)");
      grd.addColorStop(1, "rgba(240,120,40,0)");
      g.fillStyle = grd;
      g.fillRect(x - TS * 0.2, y - TS * 0.2, TS * 1.4, TS * 1.4);
      g.fillStyle = "#fff6cf";
      g.beginPath(); g.arc(cx, cy, TS * 0.3, 0, Math.PI * 2); g.fill();
    }
  }

  // ── 엔티티 ────────────────────────────────────────────
  function drawPod(st) {
    const pod = st.pod;
    const sx = Math.round(((pod.x + 0.5) * TS) - R.camX + (pod.ox || 0));
    const sy = Math.round(((pod.y + 0.5) * TS) - R.camY + (pod.oy || 0));
    const im = img.pod;
    const size = TS * 1.66;
    // 제트 불꽃
    if (pod.thrust > 0.02) {
      const len = TS * (0.55 + pod.thrust * 0.8) * (0.85 + Math.random() * 0.3);
      const fx = sx, fy = sy + TS * 0.5;
      const grad = g.createLinearGradient(fx, fy, fx, fy + len);
      grad.addColorStop(0, "rgba(255,245,180,0.95)");
      grad.addColorStop(0.4, "rgba(255,170,60,0.8)");
      grad.addColorStop(1, "rgba(240,90,30,0)");
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(fx - TS * 0.22, fy);
      g.lineTo(fx + TS * 0.22, fy);
      g.lineTo(fx + Math.sin(time * 30) * 3, fy + len);
      g.closePath(); g.fill();
    }
    // 조명
    const lamp = g.createRadialGradient(sx, sy, 2, sx, sy, TS * 5.2);
    lamp.addColorStop(0, "rgba(255,235,170,0.22)");
    lamp.addColorStop(1, "rgba(255,235,170,0)");
    g.fillStyle = lamp;
    g.beginPath(); g.arc(sx, sy, TS * 5.2, 0, Math.PI * 2); g.fill();

    g.save();
    g.translate(sx, sy);
    if (pod.face === "left") g.scale(-1, 1);
    let rot = 0;
    if (pod.face === "down") rot = Math.PI / 2;
    if (pod.face === "up") rot = -0.18;
    const bob = pod.moving ? Math.sin(time * 22) * 0.02 : Math.sin(time * 2) * 0.012;
    // 굴착 중에는 드릴이 물린 듯 짧게 떨립니다 — 손맛만큼만.
    const jit = pod.drilling ? Math.sin(time * 62) * 0.012 : 0;
    g.rotate(rot + (pod.tilt || 0) + bob + jit);
    if (pod.hurtFlash > 0) g.globalAlpha = 0.55 + 0.45 * Math.sin(time * 40);
    if (im) {
      g.drawImage(im, -size * 0.52, -size * 0.4, size, size * 0.8);
    } else {
      g.fillStyle = "#c98a3c"; g.beginPath(); g.arc(0, 0, size * 0.3, 0, Math.PI * 2); g.fill();
    }
    if (pod.drilling) {
      // 드릴 회전 불꽃
      g.fillStyle = "rgba(255,240,180," + (0.5 + Math.random() * 0.4) + ")";
      for (let i = 0; i < 3; i++) {
        const a = Math.random() * Math.PI * 2;
        const rr = size * (0.28 + Math.random() * 0.2);
        g.fillRect(Math.cos(a) * rr + size * 0.28, Math.sin(a) * rr * 0.5, 2, 2);
      }
    }
    g.globalAlpha = 1;
    g.restore();

    // 굴착 접점 — 드릴 끝에서 돌가루가 튀는 한 줄기
    if (pod.drilling) {
      const tip = { down: [0, 0.52], up: [0, -0.36], left: [-0.46, 0.1], right: [0.46, 0.1] }[pod.face] || [0, 0.5];
      g.fillStyle = "rgba(226,206,170,0.55)";
      for (let i = 0; i < 2; i++) {
        const a = Math.random() * Math.PI * 2, rr = TS * (0.1 + Math.random() * 0.16);
        g.fillRect(sx + tip[0] * TS + Math.cos(a) * rr, sy + tip[1] * TS + Math.sin(a) * rr, 2, 2);
      }
    }

    // 피격 표시
    if (pod.hurtFlash > 0) {
      g.strokeStyle = "rgba(255,80,60,0.55)"; g.lineWidth = 2;
      g.beginPath(); g.arc(sx, sy, TS * 0.62, 0, Math.PI * 2); g.stroke();
    }

    // 자기장 링 (가방 여유)
    if (pod.magnet > 0) {
      g.strokeStyle = "rgba(120,230,255," + (0.25 * pod.magnet) + ")";
      g.lineWidth = 2;
      g.beginPath(); g.arc(sx, sy, TS * (1.1 + (1 - pod.magnet) * 2.2), 0, Math.PI * 2); g.stroke();
    }

    // 연쇄 콤보 오라 — 배율이 붙은 동안 포드 주위에 금빛 광륜
    const cb = st.combo;
    if (cb && cb.mult > 1 && cb.t > 0) {
      const lv = cb.mult >= 2 ? 3 : cb.mult >= 1.5 ? 2 : 1;
      const col = ["#ffd76a", "#ffb347", "#ff8a4a"][lv - 1];
      g.save();
      g.translate(sx, sy);
      g.rotate(time * (0.9 + lv * 0.5));
      g.globalAlpha = 0.42 + 0.24 * Math.sin(time * 6);
      g.strokeStyle = col;
      g.lineWidth = 2 + lv * 0.6;
      for (let i = 0; i < 3; i++) {
        g.beginPath(); g.arc(0, 0, TS * (0.9 + i * 0.17), i * 2.1, i * 2.1 + 1.25); g.stroke();
      }
      g.restore();
      g.globalAlpha = 1;
    }

    // ── 유물 상시 연출 — 각성한 유물이 몸 주위에 맴돕니다 ──
    drawRelicAura(st, sx, sy);

    // 화면을 누르고 있는 동안 방향 표시 (터치 손맛)
    const hd = st.heldDir;
    if (hd) {
      const dirA = { right: 0, left: Math.PI, down: Math.PI / 2, up: -Math.PI / 2 }[hd] || 0;
      const rr = TS * 0.78 + Math.sin(time * 10) * 1.5;
      g.save();
      g.translate(sx, sy);
      g.rotate(dirA);
      g.globalAlpha = 0.55;
      g.fillStyle = "#ffe9a8";
      g.beginPath();
      g.moveTo(rr, 0);
      g.lineTo(rr - TS * 0.26, -TS * 0.16);
      g.lineTo(rr - TS * 0.26, TS * 0.16);
      g.closePath(); g.fill();
      g.restore();
      g.globalAlpha = 1;
    }
  }

  function drawRelicAura(st, sx, sy) {
    const owned = D.RELICS.filter(r => st.relicsOwned && st.relicsOwned[r.id]);
    if (!owned.length) return;
    // 포드 주위를 도는 유물 룬 (최대 8개)
    g.save();
    g.translate(sx, sy);
    owned.forEach((r, i) => {
      const a = time * 0.55 + i * (Math.PI * 2 / owned.length);
      const rad = TS * 1.22;
      const x = Math.cos(a) * rad;
      const y = Math.sin(a) * rad * 0.62 + Math.sin(time * 1.6 + i) * 2;
      const front = Math.sin(a) > -0.2;
      g.globalAlpha = front ? 0.95 : 0.45;
      g.save();
      g.translate(x, y);
      g.rotate(a + Math.PI / 4 + time * 0.4);
      g.fillStyle = r.color;
      g.fillRect(-2.2, -2.2, 4.4, 4.4);
      g.restore();
      g.globalAlpha = front ? 0.3 : 0.14;
      g.fillStyle = r.color;
      g.beginPath(); g.arc(x, y, 6.5, 0, Math.PI * 2); g.fill();
    });
    g.restore();
    g.globalAlpha = 1;

    // 화염 수호 부적 — 열 차단막
    if (st.relicsOwned && st.relicsOwned.lava) {
      const hot = st.depth >= 300;
      const pulse = 0.25 + 0.15 * Math.sin(time * 3.2);
      g.save();
      g.translate(sx, sy);
      g.rotate(time * 0.35);
      g.strokeStyle = "rgba(255,140,74," + (hot ? pulse + 0.25 : pulse * 0.6) + ")";
      g.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.arc(0, 0, TS * (0.72 + i * 0.06), i * 2.4, i * 2.4 + 1.5);
        g.stroke();
      }
      g.restore();
    }
    // 강철 외골격 — 판금 테두리
    if (st.relicsOwned && st.relicsOwned.hull) {
      g.strokeStyle = "rgba(190,214,228,0.4)";
      g.lineWidth = 2;
      g.beginPath();
      g.arc(sx, sy, TS * 0.58, 0.25, Math.PI - 0.25);
      g.stroke();
    }
    // 별의 나침반 — 바깥을 도는 소나 눈금과 주기적인 파동
    if (st.relicsOwned && st.relicsOwned.sonar) {
      g.save();
      g.translate(sx, sy);
      g.rotate(-time * 0.25);
      g.strokeStyle = "rgba(180,140,232,0.18)";
      g.lineWidth = 1;
      g.beginPath(); g.arc(0, 0, TS * 2.5, 0, Math.PI * 2); g.stroke();
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2;
        g.beginPath();
        g.moveTo(Math.cos(a) * TS * 2.3, Math.sin(a) * TS * 2.3);
        g.lineTo(Math.cos(a) * TS * 2.7, Math.sin(a) * TS * 2.7);
        g.stroke();
      }
      g.restore();
      // 5.5초마다 옅은 파동 — 나침반이 광맥을 더듬는 느낌
      const ph = (time % 5.5) / 5.5;
      if (ph < 0.55) {
        const k = ph / 0.55;
        g.strokeStyle = "rgba(180,140,232," + (0.28 * (1 - k)) + ")";
        g.lineWidth = 2;
        g.beginPath(); g.arc(sx, sy, TS * (1 + k * 3.2), 0, Math.PI * 2); g.stroke();
      }
    }
    // 승강구 열쇠 — 비콘 준비 상태 표시
    if (st.relicsOwned && st.relicsOwned.beacon) {
      const b = 0.3 + 0.25 * Math.sin(time * 2.4);
      g.strokeStyle = "rgba(159,216,255," + b + ")";
      g.lineWidth = 1.5;
      g.beginPath(); g.arc(sx, sy - TS * 0.7, TS * 0.22, 0, Math.PI * 2); g.stroke();
    }
  }

  function drawEnemies(st) {
    st.bugs.forEach(b => {
      const x = (b.x + 0.5) * TS - R.camX, y = (b.y + 0.5) * TS - R.camY;
      if (x < -TS || x > W + TS || y < -TS || y > H + TS) return;
      const im = img.beetle;
      const s = TS * 0.92;
      g.save();
      g.translate(Math.round(x), Math.round(y + Math.sin(time * 8 + b.x) * 1.5));
      if (b.face < 0) g.scale(-1, 1);
      if (im) g.drawImage(im, -s / 2, -s * 0.4, s, s * 0.72);
      else { g.fillStyle = "#3fd07a"; g.fillRect(-s / 2, -s / 4, s, s / 2); }
      if (b.hp < b.max) {
        g.fillStyle = "rgba(0,0,0,0.6)"; g.fillRect(-s * 0.32, -s * 0.52, s * 0.64, 3);
        g.fillStyle = "#ff5a5a"; g.fillRect(-s * 0.32, -s * 0.52, s * 0.64 * (b.hp / b.max), 3);
      }
      g.restore();
    });
    st.golems.forEach(b => {
      const x = (b.x + 0.5) * TS - R.camX, y = (b.y + 0.5) * TS - R.camY;
      if (x < -TS * 2 || x > W + TS * 2 || y < -TS * 2 || y > H + TS * 2) return;
      const im = img.golem;
      const s = TS * 1.7;
      g.save();
      g.translate(Math.round(x), Math.round(y + Math.sin(time * 2.4) * 2));
      if (b.face < 0) g.scale(-1, 1);
      g.globalAlpha = 0.18;
      g.fillStyle = "#ffd06b";
      g.fillRect(-s * 0.3, -s * 0.3, s * 0.6, s * 0.6);
      g.globalAlpha = 1;
      if (im) g.drawImage(im, -s / 2, -s * 0.58, s, s * 0.95);
      g.fillStyle = "rgba(0,0,0,0.65)"; g.fillRect(-s * 0.3, -s * 0.62, s * 0.6, 3);
      g.fillStyle = "#ffb347"; g.fillRect(-s * 0.3, -s * 0.62, s * 0.6 * (b.hp / b.max), 3);
      g.restore();
    });
  }

  function drawParticles(st) {
    st.parts.forEach(p => {
      const x = p.x * TS - R.camX, y = p.y * TS - R.camY;
      if (x < -40 || x > W + 40 || y < -40 || y > H + 40) return;
      const a = Math.max(0, p.life / p.max);
      if (p.t === "gem") {
        drawGem(g, p.ore, x, y, p.size || TS * 0.42, Math.min(1, a * 2));
      } else if (p.t === "text") {
        g.globalAlpha = Math.min(1, a * 1.6);
        g.font = "700 " + Math.round(p.size || 15) + "px Galmuri11, monospace";
        g.textAlign = "center";
        g.fillStyle = "rgba(10,12,16,0.7)";
        g.fillText(p.txt, x + 1, y + 13);
        g.fillStyle = p.color || "#ffe9a8";
        g.fillText(p.txt, x, y + 12);
        g.globalAlpha = 1;
      } else if (p.t === "spark") {
        g.globalAlpha = a;
        g.fillStyle = p.color;
        g.fillRect(x, y, p.size, p.size);
        g.globalAlpha = 1;
      } else if (p.t === "smoke") {
        g.globalAlpha = a * 0.4;
        g.fillStyle = p.color;
        g.beginPath(); g.arc(x, y, p.size * (2 - a), 0, Math.PI * 2); g.fill();
        g.globalAlpha = 1;
      } else if (p.t === "ring") {
        g.globalAlpha = a * 0.8;
        g.strokeStyle = p.color; g.lineWidth = 2;
        g.beginPath(); g.arc(x, y, (1 - a) * p.size, 0, Math.PI * 2); g.stroke();
        g.globalAlpha = 1;
      } else if (p.t === "ember") {
        g.globalAlpha = a * 0.35;
        g.fillStyle = p.color;
        g.fillRect(Math.round(x) - 2, Math.round(y) - 2, 6, 6);
        g.globalAlpha = a * 0.95;
        g.fillRect(Math.round(x), Math.round(y), 2, 2);
        g.globalAlpha = 1;
      } else if (p.t === "rune") {
        g.save();
        g.translate(x, y);
        g.rotate((p.ang || 0) + time * 3);
        g.globalAlpha = Math.min(1, a * 1.4);
        g.fillStyle = p.color;
        g.fillRect(-2.4, -2.4, 4.8, 4.8);
        g.globalAlpha = Math.min(1, a * 0.4);
        g.beginPath(); g.arc(0, 0, 7, 0, Math.PI * 2); g.fill();
        g.restore();
        g.globalAlpha = 1;
      }
    });
  }

  function drawFog(st) {
    // 어둠 + 포드 주변 광원
    lg.setTransform(dpr / 2, 0, 0, dpr / 2, 0, 0);
    lg.globalCompositeOperation = "source-over";
    lg.clearRect(0, 0, W, H);
    lg.fillStyle = "rgba(4,7,10,0.6)";
    lg.fillRect(0, 0, W, H);
    lg.globalCompositeOperation = "destination-out";
    const px = (st.pod.x + 0.5) * TS - R.camX;
    const py = (st.pod.y + 0.5) * TS - R.camY;
    const rad = TS * (st.depth < 20 ? 14 : 11.5) * (st.lightBoost || 1);
    let grd = lg.createRadialGradient(px, py, rad * 0.18, px, py, rad);
    grd.addColorStop(0, "rgba(0,0,0,1)");
    grd.addColorStop(0.55, "rgba(0,0,0,0.92)");
    grd.addColorStop(1, "rgba(0,0,0,0)");
    lg.fillStyle = grd;
    lg.beginPath(); lg.arc(px, py, rad, 0, Math.PI * 2); lg.fill();
    // 드릴 방향 부채꼴
    lg.save();
    lg.translate(px, py);
    const ang = { right: 0, left: Math.PI, down: Math.PI / 2, up: -Math.PI / 2 }[st.pod.face] || 0;
    lg.rotate(ang);
    const cone = lg.createRadialGradient(0, 0, rad * 0.3, 0, 0, rad * 1.5);
    cone.addColorStop(0, "rgba(0,0,0,0.5)");
    cone.addColorStop(1, "rgba(0,0,0,0)");
    lg.fillStyle = cone;
    lg.beginPath(); lg.moveTo(0, 0); lg.arc(0, 0, rad * 1.5, -0.5, 0.5); lg.closePath(); lg.fill();
    lg.restore();
    // 승강구 불빛
    st.grid && D.LIFTS.forEach(l => {
      if (!st.unlocked[l.depth]) return;
      const lx = (l.col + 0.5) * TS - R.camX, ly = (l.row + 1.5) * TS - R.camY;
      if (lx < -80 || lx > W + 80 || ly < -80 || ly > H + 80) return;
      const g2 = lg.createRadialGradient(lx, ly, 2, lx, ly, TS * 3.2);
      g2.addColorStop(0, "rgba(0,0,0,0.85)");
      g2.addColorStop(1, "rgba(0,0,0,0)");
      lg.fillStyle = g2; lg.beginPath(); lg.arc(lx, ly, TS * 3.2, 0, Math.PI * 2); lg.fill();
    });
    lg.globalCompositeOperation = "source-over";
    g.globalAlpha = 1;
    g.drawImage(lightCv, 0, 0, W, H);
    g.globalAlpha = 1;
  }

  function drawSonar(st) {
    if (!st.sonar || st.sonar.t <= 0) return;
    const px = (st.pod.x + 0.5) * TS - R.camX;
    const py = (st.pod.y + 0.5) * TS - R.camY;
    const t = st.sonar.t;
    const maxR = st.sonar.radius * TS;
    const ring = (1 - t) * maxR;
    g.strokeStyle = "rgba(120,232,255," + (0.5 * t) + ")";
    g.lineWidth = 2;
    g.beginPath(); g.arc(px, py, ring, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = "rgba(120,232,255," + (0.2 * t) + ")";
    g.beginPath(); g.arc(px, py, ring * 0.7, 0, Math.PI * 2); g.stroke();

    // 스캔된 광물/유물 표시
    const c0 = Math.floor(R.camX / TS), c1 = Math.ceil((R.camX + W) / TS);
    const r0 = Math.floor(R.camY / TS), r1 = Math.ceil((R.camY + H) / TS);
    for (let r = Math.max(0, r0); r < Math.min(st.grid.h, r1); r++) {
      for (let c = Math.max(0, c0); c < Math.min(st.grid.w, c1); c++) {
        const k = st.grid.k[r * st.grid.w + c];
        if (k !== K.ORE && k !== K.VAULT) continue;
        const dx = c - st.pod.x, dy = r - st.pod.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > st.sonar.radius + 0.5) continue;
        if (dist > ring / TS + 0.6) continue;
        const x = c * TS - R.camX, y = r * TS - R.camY;
        const pulse = 0.6 + 0.4 * Math.sin(time * 7 + c + r);
        g.globalAlpha = Math.min(1, t * 2) * pulse;
        const col = k === K.VAULT ? "#ffd06b" : "#8ff0ff";
        g.strokeStyle = col; g.lineWidth = 2;
        g.strokeRect(x + 2.5, y + 2.5, TS - 5, TS - 5);
        g.fillStyle = col;
        g.fillRect(x + TS / 2 - 1, y + 2, 2, 4);
        g.fillRect(x + TS / 2 - 1, y + TS - 6, 2, 4);
        if (k === K.VAULT) {
          g.fillRect(x + 2, y + TS / 2 - 1, 4, 2);
          g.fillRect(x + TS - 6, y + TS / 2 - 1, 4, 2);
        } else {
          const ore = D.ORES[st.grid.o[r * st.grid.w + c]] || D.ORES[0];
          drawGem(g, ore, x + TS / 2, y + TS / 2, TS * 0.44, 1);
        }
        g.globalAlpha = 1;
      }
    }
  }

  function drawLiftHints(st) {
    D.LIFTS.forEach(l => {
      if (st.unlocked[l.depth] || !l.placed) return;
      const x = (l.col + 0.5) * TS - R.camX;
      const y = (l.row + 1.5) * TS - R.camY;
      if (x < -60 || x > W + 60 || y < -60 || y > H + 60) return;
      const pulse = 0.5 + 0.5 * Math.sin(time * 3);
      g.globalAlpha = 0.25 + pulse * 0.25;
      g.fillStyle = "#ffd06b";
      g.beginPath(); g.arc(x, y, TS * 0.9, 0, Math.PI * 2); g.fill();
      g.globalAlpha = 1;
    });
  }

  function drawCoreCracks(st) {
    const n = st.coreCracks || 0;
    // 1·2단계 균열만 코어 타일 위에 남깁니다 — 3단계에서 코어가 부서진 뒤에는
    // 폭발 연출만 남기고, 심연으로 내려간 뒤에도 금이 화면에 걸려 있지 않게 합니다.
    if (!n || n >= 3 || !st.grid) return;
    const core = st.grid.core;
    const cc = core ? core.c : st.pod.x, cr = core ? core.r : st.pod.y;
    const x = (cc + 0.5) * TS - R.camX, y = (cr + 0.5) * TS - R.camY;
    if (x < -TS * 6 || x > W + TS * 6 || y < -TS * 6 || y > H + TS * 6) return;
    const lvl = n / 3;
    g.save();
    g.translate(x, y);
    g.strokeStyle = "rgba(255,242,195," + (0.5 + 0.4 * lvl) + ")";
    g.lineWidth = 2 + lvl * 2.4;
    const arms = 3 + n * 3;
    for (let i = 0; i < arms; i++) {
      const a = (i / arms) * Math.PI * 2 + n * 0.23;
      const len = TS * (1.3 + lvl * 2.8) * (0.7 + hash(i, n) * 0.7);
      g.beginPath();
      g.moveTo(0, 0);
      for (let s = 1; s <= 3; s++) {
        const d = len * s / 3;
        g.lineTo(Math.cos(a + (hash(i, s) - 0.5) * 0.55) * d, Math.sin(a + (hash(i, s) - 0.5) * 0.55) * d);
      }
      g.stroke();
    }
    g.restore();
  }

  function drawCoreFx(st) {
    if (!(st.coreFx > 0)) return;
    const dur = 2.8;
    const t = Math.min(1, (st.coreFxT || 0) / dur);
    const p = st.corePos || { x: st.pod.x + 0.5, y: st.pod.y + 0.5 };
    const x = p.x * TS - R.camX, y = p.y * TS - R.camY;
    const flash = Math.max(0, 1 - t * 2.4);
    if (flash > 0) { g.fillStyle = "rgba(255,246,214," + (flash * 0.9) + ")"; g.fillRect(0, 0, W, H); }
    for (let i = 0; i < 4; i++) {
      const rt = (t - i * 0.13) / 0.72;
      if (rt <= 0 || rt >= 1) continue;
      const rr = rt * Math.max(W, H) * 1.25;
      g.strokeStyle = "rgba(255,214,107," + ((1 - rt) * 0.85) + ")";
      g.lineWidth = Math.max(2, 14 * (1 - rt));
      g.beginPath(); g.arc(x, y, rr, 0, Math.PI * 2); g.stroke();
    }
    const gl = g.createRadialGradient(x, y, 2, x, y, TS * 14);
    gl.addColorStop(0, "rgba(255,248,214," + (0.9 * (1 - t)) + ")");
    gl.addColorStop(0.4, "rgba(255,190,80," + (0.5 * (1 - t)) + ")");
    gl.addColorStop(1, "rgba(240,120,40,0)");
    g.fillStyle = gl; g.beginPath(); g.arc(x, y, TS * 14, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 20; i++) {
      const a = hash(i, 3) * Math.PI * 2;
      const sp = 60 + hash(i, 7) * 280;
      const d = sp * t * 1.7;
      g.fillStyle = i % 3 ? "rgba(255,214,107," + (1 - t) + ")" : "rgba(255,150,60," + (1 - t) + ")";
      g.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d + t * t * 130, 3, 3);
    }
  }

  // ── 깊이 눈금 — 라벨이 D패드·가방 칩 같은 HUD 요소 뒤로 숨지 않게 자리를 골라 그립니다 ──
  // HUD 요소가 덮는 화면 사각형을 0.4초마다 다시 재어 둡니다(읽기만 하므로 레이아웃 비용 없음).
  const RAIL_OCCLUDERS = ["#hud .hud-top", "#hud #cargoChip", "#hud #tripChip", "#hud #comboChip",
    "#hud #btnShop", "#hud .pad", "#hud .actions", "#hud .depth-rail", "#hud #objective", "#hud #toasts .toast"];
  let railBoxes = [], railBoxesAt = -1e9;
  R.depthLabels = [];
  R.railBoxes = () => railBoxes;
  R.measureRailOccluders = function (force) {
    const now = performance.now();
    if (!force && now - railBoxesAt < 800) return;
    railBoxesAt = now;
    const out = [];
    for (const sel of RAIL_OCCLUDERS) {
      for (const e of document.querySelectorAll(sel)) {
        // offsetParent가 없으면 display:none·display:contents (스타일 계산을 매번 하지 않도록)
        if (!e.offsetParent && getComputedStyle(e).position !== "fixed") continue;
        const b = e.getBoundingClientRect();
        if (b.width < 1 || b.height < 1 || +getComputedStyle(e).opacity < 0.02) continue;
        out.push({ x: b.left, y: b.top, w: b.width, h: b.height });
      }
    }
    railBoxes = out;
  };
  function railHit(x, y, w, h) {
    for (const b of railBoxes) {
      if (!(x + w <= b.x - 3 || x >= b.x + b.w + 3 || y + h <= b.y - 3 || y >= b.y + b.h + 3)) return b;
    }
    return null;
  }

  function drawDepthMarks(st) {
    R.measureRailOccluders(false);
    const step = 50;
    const d0 = Math.floor((R.camY / TS - D.SKY + 1) * 5 / step) * step;
    const curD = Math.max(0, Math.floor((st.depth || 0) / step) * step);
    R.depthLabels.length = 0;
    g.font = "700 11px Galmuri11, monospace";
    g.textAlign = "left";
    g.textBaseline = "alphabetic";
    const lh = 13, lx0 = 8;
    // 라벨 자리 — 자기 선 위 → 조금 위 → 조금 아래 순서로, 왼쪽 여백과 오른쪽 여백을 번갈아 찾습니다.
    // 화면 양쪽 끝이 모두 HUD에 가려도 한 칸만 비키면 숫자가 살아남고, 선과 라벨은 1px 지시선으로 이어 집니다.
    const DY = [0, -14, 14, -28, 28, -42, 42];
    const findSlot = (y, tw) => {
      for (let i = 0; i < DY.length; i++) {
        const ly = y - 15 + DY[i];
        if (ly < 18 || ly + lh > H - 3) continue;
        if (!railHit(lx0, ly, tw, lh)) return { x: lx0, ly: ly, dy: DY[i] };
        if (!railHit(W - 8 - tw, ly, tw, lh)) return { x: W - 8 - tw, ly: ly, dy: DY[i] };
      }
      return null;
    };
    for (let d = d0; d <= d0 + 560; d += step) {
      if (d < 0) continue;
      const y = (D.rowOfDepth(d) * TS) - R.camY;
      // HUD 상단 띠(8~68) 뒤로 들어간 선은 라벨을 붙일 곳이 없습니다 — 그 아래 72부터는 다시 보입니다.
      if (y < 72 || y > H + 20) continue;
      const abyss = d > D.CORE_DEPTH;
      const cur = d === curD;
      g.globalAlpha = cur ? (abyss ? 0.34 : 0.3) : (abyss ? 0.2 : 0.16);
      g.strokeStyle = abyss ? "#c79bff" : "#cfe8e4";
      g.setLineDash(cur ? [7, 5] : [4, 8]);
      g.lineWidth = cur ? 1.5 : 1;
      g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
      g.setLineDash([]);
      const txt = d + "m";
      const tw = Math.ceil(g.measureText(txt).width);
      const slot = findSlot(y, tw);
      R.depthLabels.push({ d: d, y: Math.round(y), LY: slot ? slot.ly : -1, cur: cur, w: tw, x: slot ? slot.x : -1 });
      if (!slot) {
        // 라벨을 놓을 자리가 없을 때만: 현재 깊이 기준선을 왼쪽 가장자리 눈금으로 남깁니다.
        if (cur) {
          g.globalAlpha = abyss ? 0.7 : 0.6;
          g.fillStyle = abyss ? "#e6d2ff" : "#dceee9";

          g.fillRect(0, y - 1.5, 9, 3);
        }
        g.globalAlpha = 1; continue;
      }
      // 자기 선에서 비켜 놓은 라벨은 1px 지시선으로 선과 이어 둘 — 어느 눈금의 숫자인지 헷갈리지 않게.
      if (slot.dy !== 0) {
        const anchor = slot.x < W / 2 ? slot.x + 3 : slot.x + tw - 3;
        const from = slot.dy > 0 ? slot.ly : slot.ly + lh;
        g.globalAlpha = cur ? 0.5 : 0.3;
        g.strokeStyle = abyss ? "#c79bff" : "#cfe8e4";
        g.lineWidth = 1;
        g.beginPath(); g.moveTo(anchor + 0.5, y); g.lineTo(anchor + 0.5, from); g.stroke();
      }
      // 어두운 바탕을 한 번 깔아 지층 텍스처 위에서도 또렷하게 (픽셀 그대로 1px 그림자)
      g.globalAlpha = cur ? 0.55 : 0.34;
      g.fillStyle = "#050e10";
      g.fillText(txt, slot.x + 1, slot.ly + lh - 1);
      g.globalAlpha = cur ? 0.92 : 0.62;
      g.fillStyle = abyss ? "#e6d2ff" : "#e6f7f3";
      g.fillText(txt, slot.x, slot.ly + lh - 2);
      g.globalAlpha = 1;
    }
    // 현재 깊이의 50m 선이 HUD 뒤로 들어갔을 때 — 포드가 있는 줄에 지금 깊이를 적어 둡니다.
    // (선은 화면 위로 지나가 버렸지만, '지금 몇 m'은 화면 안에서 읽혀야 합니다.)
    R.currentTag = null;
    const podY = st.pod ? (st.pod.y + 0.5) * TS - R.camY : 0;
    const nearLabel = R.depthLabels.some(L => L.x >= 0 && Math.abs(L.y - podY) < 90);
    // 현재 50m 선이 HUD 위로 올라가 라벨을 붙일 수 없을 때는, 주변에 숫자가 있어도 지금 깊이를 적습니다.
    const curLineY = (D.rowOfDepth(Math.max(0, Math.floor((st.depth || 0) / 50) * 50)) * TS) - R.camY;
    if (st.pod && !R.depthLabels.some(L => L.cur && L.x >= 0) && (!nearLabel || curLineY < 72)) {
      const py = (st.pod.y + 0.5) * TS - R.camY;
      const dtxt = Math.round(st.depth || 0) + "m";
      const dtw = Math.ceil(g.measureText(dtxt).width);
      const dslot = findSlot(py, dtw);
      if (dslot && py > 70 && py < H - 4) {
        R.currentTag = { x: dslot.x, ly: dslot.ly, w: dtw, y: Math.round(py) };
        const ab = (st.depth || 0) > D.CORE_DEPTH;
        // 지금 위치 표시 — 라벨 오른쪽에 작은 점 하나.
        g.globalAlpha = 0.75;
        g.fillStyle = ab ? "#e6d2ff" : "#e6f7f3";
        g.fillRect(dslot.x < W / 2 ? dslot.x + dtw - 1 : dslot.x - 5, dslot.ly + 5, 3, 3);
        g.globalAlpha = 0.55;
        g.fillStyle = "#050e10";
        g.fillText(dtxt, dslot.x + 1, dslot.ly + lh - 1);
        g.globalAlpha = 0.9;
        g.fillStyle = ab ? "#e6d2ff" : "#e6f7f3";
        g.fillText(dtxt, dslot.x, dslot.ly + lh - 2);
        g.globalAlpha = 1;
      }
    }
  }

  // ── 유물 각성 연출 — 빛 기둥·충격 링·포드로 빨려드는 룬 ──
  function drawRelicFx(st) {
    const fx = st.relicFx;
    if (!fx) return;
    const t = 1 - Math.max(0, fx.t / (fx.dur || 1.9));
    const x = fx.x * TS - R.camX;
    const y = fx.y * TS - R.camY;
    const px = (st.pod.x + 0.5) * TS - R.camX;
    const py = (st.pod.y + 0.5) * TS - R.camY;
    if (x < -TS * 3 || x > W + TS * 3) return;
    g.save();
    // 빛 기둥 — 위로 솟았다가 잦아듭니다
    const beamA = Math.sin(Math.min(1, t * 1.6) * Math.PI) * 0.9;
    const bw = TS * (0.5 + t * 0.45);
    const grad = g.createLinearGradient(x, y - TS * 10, x, y + TS);
    grad.addColorStop(0, "rgba(255,255,255,0)");
    grad.addColorStop(0.5, rgba(fx.color || "#ffd06b", 0.28 * beamA));
    grad.addColorStop(1, rgba(fx.color || "#ffd06b", 0.7 * beamA));
    g.fillStyle = grad;
    g.fillRect(x - bw / 2, y - TS * 10, bw, TS * 11);
    g.fillStyle = rgba(fx.color || "#ffd06b", 0.22 * beamA);
    g.fillRect(x - bw, y - TS * 10, bw * 2, TS * 11);
    // 충격 링
    for (let i = 0; i < 3; i++) {
      const rt = (t - i * 0.12) / 0.7;
      if (rt <= 0 || rt >= 1) continue;
      g.strokeStyle = rgba(fx.color || "#ffd06b", (1 - rt) * 0.8);
      g.lineWidth = Math.max(1.5, 5 * (1 - rt));
      g.beginPath(); g.arc(x, y, rt * TS * 6, 0, Math.PI * 2); g.stroke();
    }
    // 포드로 흡수되는 빛줄기
    const a2 = Math.max(0, 1 - Math.abs(t - 0.55) * 2.2);
    if (a2 > 0.02) {
      g.strokeStyle = rgba(fx.color || "#ffd06b", a2 * 0.55);
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo((x + px) / 2 + Math.sin(time * 6) * 14, (y + py) / 2 - TS * 1.2, px, py);
      g.stroke();
    }
    // 둘레 룬
    for (let i = 0; i < 8; i++) {
      const a = time * 1.4 + i * Math.PI / 4;
      const rr = TS * (1.2 + t * 2.4);
      g.globalAlpha = Math.max(0, 1 - t) * 0.8;
      g.fillStyle = fx.color || "#ffd06b";
      g.fillRect(x + Math.cos(a) * rr - 2, y + Math.sin(a) * rr - 2, 4, 4);
    }
    // 유물별 고유 연출
    const k = Math.max(0, 1 - Math.abs(t - 0.5) * 1.8);
    const col = fx.color || "#ffd06b";
    if (fx.id === "magnet") {
      g.strokeStyle = rgba(col, 0.55 * k);
      g.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        for (let s = 0; s <= 18; s++) {
          const a = s * 0.18 + i * 2.1 + t * 5;
          const rr = TS * (3.4 - s * 0.15);
          const px2 = x + Math.cos(a) * rr, py2 = y + Math.sin(a) * rr * 0.7;
          if (s === 0) g.moveTo(px2, py2); else g.lineTo(px2, py2);
        }
        g.stroke();
      }
    } else if (fx.id === "lava") {
      g.strokeStyle = rgba("#ff8a4a", 0.6 * k);
      g.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        for (let s = 0; s <= 20; s++) {
          const a = s / 20 * Math.PI * 2;
          const rr = TS * (1.6 + i * 0.3) + Math.sin(s * 1.7 + time * 8 + i) * 5;
          const px2 = x + Math.cos(a) * rr, py2 = y + Math.sin(a) * rr * 0.8;
          if (s === 0) g.moveTo(px2, py2); else g.lineTo(px2, py2);
        }
        g.stroke();
      }
      for (let i = 0; i < 10; i++) {
        const a = hash(i, 9) * Math.PI * 2, rr = TS * (1 + hash(i, 4) * 2);
        g.fillStyle = rgba(i % 2 ? "#ffd08a" : "#ff7a2a", (1 - t) * 0.9);
        g.fillRect(x + Math.cos(a) * rr, y + Math.sin(a) * rr - t * TS * 2, 3, 3);
      }
    } else if (fx.id === "sonar") {
      for (let i = 0; i < 4; i++) {
        const rt = (t - i * 0.1) / 0.9;
        if (rt <= 0 || rt >= 1) continue;
        g.strokeStyle = rgba("#b48ce8", (1 - rt) * 0.75);
        g.lineWidth = 2;
        g.beginPath(); g.arc(x, y, rt * TS * 9, 0, Math.PI * 2); g.stroke();
      }
      g.save();
      g.translate(x, y);
      g.rotate(t * 6.5);
      g.fillStyle = rgba("#dcc4ff", 0.9 * k);
      g.beginPath(); g.moveTo(0, -TS * 1.5); g.lineTo(TS * 0.22, 0); g.lineTo(-TS * 0.22, 0); g.closePath(); g.fill();
      g.restore();
    } else if (fx.id === "value") {
      for (let i = 0; i < 14; i++) {
        const rx = x + (hash(i, 2) - 0.5) * TS * 6;
        const ry = y - TS * 3 + ((t * 6 + hash(i, 5)) % 1) * TS * 6;
        g.globalAlpha = 0.9 * (1 - t) + 0.1;
        g.fillStyle = i % 3 ? "#ffd76a" : "#fff3c4";
        g.fillRect(rx, ry, 4, 4);
      }
      g.globalAlpha = 1;
    } else if (fx.id === "hull") {
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2 + 0.4;
        const rr = TS * (5 - t * 4);
        g.save();
        g.translate(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
        g.rotate(a);
        g.fillStyle = rgba("#c3d6e2", 0.85 * k);
        g.fillRect(-6, -4, 12, 8);
        g.fillStyle = rgba("#5b6c7c", 0.9 * k);
        g.fillRect(-6, 2, 12, 2);
        g.restore();
      }
    } else if (fx.id === "drill") {
      g.strokeStyle = rgba("#f0c060", 0.7 * k);
      g.lineWidth = 2;
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * Math.PI * 2 + time * 2;
        g.beginPath();
        g.moveTo(x + Math.cos(a) * TS * 0.4, y + Math.sin(a) * TS * 0.4);
        g.lineTo(x + Math.cos(a) * TS * (0.9 + t), y + Math.sin(a) * TS * (0.9 + t));
        g.stroke();
      }
    } else if (fx.id === "fuel") {
      for (let i = 0; i < 9; i++) {
        const rx = x + (hash(i, 3) - 0.5) * TS * 2.4;
        const ry = y - ((t * 3 + hash(i, 6)) % 1) * TS * 3;
        g.strokeStyle = rgba("#8ff0cf", 0.6 * k);
        g.lineWidth = 1.5;
        g.beginPath(); g.arc(rx, ry, 3 + hash(i, 1) * 3, 0, Math.PI * 2); g.stroke();
      }
    } else if (fx.id === "beacon") {
      [-1, 1].forEach(sgn => {
        const bx = x + sgn * TS * 1.1;
        const gr3 = g.createLinearGradient(bx, y - TS * 9, bx, y + TS);
        gr3.addColorStop(0, "rgba(159,216,255,0)");
        gr3.addColorStop(1, rgba("#9fd8ff", 0.55 * k));
        g.fillStyle = gr3;
        g.fillRect(bx - TS * 0.12, y - TS * 9, TS * 0.24, TS * 10);
      });
    }
    g.globalAlpha = 1;
    g.restore();
  }

  R.frame = function (st, dt) {
    time = st.time;
    R.camX = st.cam.x;
    R.camY = st.cam.y;
    st.heldDir = D.ui && D.ui.heldDir;
    R.ventMap = {};
    if (st.vents) st.vents.forEach(v => { R.ventMap[v.c + "," + v.r] = v; });
    R.sawMap = {};
    if (st.saws) st.saws.forEach(v => { R.sawMap[v.c + "," + v.r] = v; });
    g.clearRect(0, 0, W, H);
    R.drawBackground(st);
    drawBiomeFx(st);

    const c0 = Math.max(0, Math.floor(st.cam.x / TS) - 1);
    const c1 = Math.min(st.grid.w, Math.ceil((st.cam.x + W) / TS) + 1);
    const r0 = Math.max(0, Math.floor(st.cam.y / TS) - 1);
    const r1 = Math.min(st.grid.h, Math.ceil((st.cam.y + H) / TS) + 1);
    for (let r = r0; r < r1; r++) {
      for (let c = c0; c < c1; c++) {
        const x = Math.round(c * TS - st.cam.x);
        const y = Math.round(r * TS - st.cam.y);
        drawTile(x, y, c, r, st);
      }
    }
    drawDepthMarks(st);
    drawLiftHints(st);
    drawCoreCracks(st);
    drawRelicFx(st);
    drawEnemies(st);
    drawParticles(st);
    drawPod(st);
    drawStartHint(st);
    drawFog(st);
    drawMotes(st);
    drawSonar(st);
    drawCoreFx(st);

    // 손상 비네트
    if (st.pod.hp / st.pod.maxHp < 0.35) {
      const p = 1 - st.pod.hp / st.pod.maxHp;
      const vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.72);
      vg.addColorStop(0, "rgba(180,20,20,0)");
      vg.addColorStop(1, "rgba(180,20,20," + (0.16 + p * 0.32) + ")");
      g.fillStyle = vg; g.fillRect(0, 0, W, H);
    }
  };

  function drawStartHint(st) {
    if (!st.startHint) return;
    const p = st.pod;
    if (p.y > D.SKY + 1) return;
    const x = (p.x + 0.5) * TS - R.camX;
    const y = (p.y + 1.6) * TS - R.camY + Math.sin(time * 4) * 5;
    const a = 0.55 + 0.25 * Math.sin(time * 4);
    g.globalAlpha = a;
    g.fillStyle = "#ffe9a8";
    g.beginPath();
    g.moveTo(x - TS * 0.32, y);
    g.lineTo(x + TS * 0.32, y);
    g.lineTo(x, y + TS * 0.42);
    g.closePath(); g.fill();
    g.globalAlpha = a * 0.35;
    g.fillRect(x - 1, y - TS * 0.9, 2, TS * 0.8);
    g.globalAlpha = 1;
  }

  const motes = [];
  function drawMotes(st) {
    if (motes.length < 26) {
      for (let i = motes.length; i < 26; i++) motes.push({ x: Math.random(), y: Math.random(), s: Math.random(), v: 0.05 + Math.random() * 0.12 });
    }
    const px = (st.pod.x + 0.5) * TS - R.camX, py = (st.pod.y + 0.5) * TS - R.camY;
    motes.forEach(m => {
      m.y -= m.v * 0.004;
      if (m.y < 0) m.y += 1;
      const x = ((m.x * W + time * 6 * (0.2 + m.s)) % W);
      const y = ((m.y * H + Math.sin(time + m.s * 8) * 8) % H);
      const d = Math.hypot(x - px, y - py);
      const a = Math.max(0, 1 - d / (TS * 7)) * 0.35;
      if (a <= 0.01) return;
      g.fillStyle = "rgba(255,235,180," + a + ")";
      g.fillRect(Math.round(x), Math.round(y), 1 + (m.s > 0.7 ? 1 : 0), 1 + (m.s > 0.7 ? 1 : 0));
    });
  }

  R.screenToWorld = function (sx, sy) {
    return { x: (sx + R.camX) / TS, y: (sy + R.camY) / TS };
  };
  R.camX = 0; R.camY = 0;
})(window.DCM);
