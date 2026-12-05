/* v3.4 처음부터 끝까지 한 세션 봇.
   뼈대: v2.7 무강화 밸런스 봇(qa_balance_v27 — 새 계정 0→500m 코어, 13원정)의 검증된 이동·경제 루프를
   그대로 쓰고, 상점 구매·화면 전환·승강구 이동·계약 선택은 실제 버튼 클릭으로 바꿨습니다.
   심연(500m 이후)에서는 '다음 승강구'를 목표로 한 구간씩 내려가고, 귀환은 가까운 승강구로 합니다.
   이동·굴착은 전부 D.tryInput(실제 입력)입니다. */
(function () {
  const D = window.DCM, S = D.S, K = D.K;
  const SURF = D.SKY - 1;
  let plan = [], target = null, pending = null, log = [];
  let steps = 0, stuck = 0, lastPos = "", rescues = 0, buys = 0, shopped = false, tripMark = 0;
  let liftGoal = null, wantLift = false, los = 0;

  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const passable = k => k === K.EMPTY || k === K.LIFT;
  const diggable = k => k === K.DIRT || k === K.ORE || k === K.RICH || k === K.ROCK ||
    k === K.GAS || k === K.UNSTABLE || k === K.VAULT || k === K.RUBBLE || k === K.CORE ||
    k === K.SAND || k === K.VENT || k === K.SAW;
  const digOK = k => passable(k) || diggable(k);
  const fuelUp = () => 1.7 * D.statsFor().fuelSave;
  const reserve = () => (Math.max(0, S.pod.y - SURF) * fuelUp() + 12) * 1.12;

  let _seen = null, _prev = null, _q = null;
  function bfs(start, okTile, maxNodes) {
    const g = S.grid, w = g.w, h = g.h;
    if (!_seen || _seen.length !== w * h) { _seen = new Uint8Array(w * h); _prev = new Int32Array(w * h); _q = new Int32Array(w * h); }
    const seen = _seen, prev = _prev, q = _q;
    seen.fill(0); prev.fill(-1);
    q[0] = start.y * w + start.x; let qlen = 1, head = 0;
    seen[q[0]] = 1;
    while (head < qlen && head < maxNodes) {
      const cur = q[head++];
      const cx = cur % w, cy = (cur / w) | 0;
      for (const d in DIRS) {
        const nx = cx + DIRS[d][0], ny = cy + DIRS[d][1];
        if (nx < 1 || nx >= w - 1 || ny < 0 || ny >= h) continue;
        const ni = ny * w + nx;
        if (seen[ni]) continue;
        const k = g.k[ni];
        if (!okTile(k, nx, ny)) continue;
        seen[ni] = 1; prev[ni] = cur;
        q[qlen++] = ni;
      }
    }
    return { seen, prev, w };
  }
  function pathTo(res, ti) {
    const out = [];
    let cur = ti;
    while (cur !== -1 && res.prev[cur] !== -1) {
      const cx = cur % res.w, cy = (cur / res.w) | 0;
      const pi = res.prev[cur];
      const px = pi % res.w, py = (pi / res.w) | 0;
      out.push(cx > px ? "right" : cx < px ? "left" : cy > py ? "down" : "up");
      cur = pi;
    }
    return out.reverse();
  }
  function planTo(tgt, okTile, maxNodes) {
    const res = bfs({ x: S.pod.x, y: S.pod.y }, okTile, maxNodes || 2600);
    const ti = tgt.y * res.w + tgt.x;
    if (!res.seen[ti]) return null;
    return pathTo(res, ti);
  }
  function nearestOre() {
    const g = S.grid, w = g.w, h = g.h;
    const R = 13;
    let best = null, bestScore = 1e9;
    const px = S.pod.x, py = S.pod.y;
    for (let dy = -R; dy <= R; dy++) {
      for (let dx = -R; dx <= R; dx++) {
        const x = px + dx, y = py + dy;
        if (x < 2 || x >= w - 2 || y < SURF + 1 || y >= h - 1) continue;
        const k = g.k[y * w + x];
        if (k !== K.ORE && k !== K.RICH && k !== K.VAULT) continue;
        const ore = D.ORES[g.o[y * w + x]];
        if (!ore) continue;
        const val = ore.value * (k === K.RICH ? 2.2 : 1) * (k === K.VAULT ? 3 : 1);
        if (S.deepest > 200 && val < 120 && k !== K.RICH) continue;
        const d = Math.abs(dx) + Math.abs(dy);
        const score = d * 0.75 - Math.min(9, val / 140) - (k === K.RICH ? 2.5 : 0);
        if (score < bestScore) { bestScore = score; best = { x, y }; }
      }
    }
    return best;
  }
  function click(sel) {
    const e = document.querySelector(sel);
    if (e && !e.disabled) { e.click(); return true; }
    return false;
  }
  function issue(dir) {
    pending = { dir: dir, x: S.pod.x, y: S.pod.y };
    D.ui.heldDir = dir;
    S._dt = 0.05;
    D.tryInput(dir);
  }

  // 상점 — 실제 버튼
  const UPPRI = ["fuel", "cargo", "drill", "jet", "hull", "util"];
  const AUPPRI = ["atank", "adrill", "ahull"];
  function buyOne() {
    for (const id of AUPPRI) { const b = document.querySelector('button[data-aup="' + id + '"]'); if (b && !b.disabled) { b.click(); buys++; return true; } }
    for (const id of UPPRI) { const b = document.querySelector('button[data-up="' + id + '"]'); if (b && !b.disabled) { b.click(); buys++; return true; } }
    return false;
  }
  // 심연 승강구
  function unlockedLifts() {
    return D.LIFTS.filter(l => l.abyss && l.placed && S.unlocked && S.unlocked[l.depth]).sort((a, b) => b.depth - a.depth);
  }
  function nextLockedLift() {
    return D.LIFTS.filter(l => l.abyss).sort((a, b) => a.depth - b.depth).filter(l => l.placed && !(S.unlocked && S.unlocked[l.depth]))[0] || null;
  }
  function unlockedAll() {
    return D.LIFTS.filter(l => l.placed && S.unlocked && S.unlocked[l.depth]).sort((a, b) => b.depth - a.depth);
  }
  function nearestLiftAbove() {
    return unlockedLifts().filter(l => l.row + 1 <= S.pod.y).sort((a, b) => b.row - a.row)[0] || null;
  }

  function targetFor() {
    const p = S.pod;
    if (!S.ach.core) {
      // 500m 이전 — 밸런스 봇 그대로: 광물 → 아래 → 코어.
      if (S.deepest >= 494) return { type: "core", c: S.grid.core.c, r: S.grid.core.r, label: "코어" };
      // 380m 아래로 내려왔으면 400m 승강구를 찾아 두고, 그다음 코어로 갑니다.
      if (S.deepest >= 380) {
        const l4 = D.LIFTS.find(l => l.depth === 400);
        if (l4 && l4.placed && !(S.unlocked && S.unlocked[400])) return { type: "lift", c: l4.col, r: l4.row + 2, label: "400m", depth: 400 };
        const c = S.grid.core;
        if (c) return { type: "core", c: c.c, r: c.r, label: "코어" };
      }
      return null;
    }
    const l = nextLockedLift();
    if (l) return { type: "lift", c: l.col, r: l.row + (l.depth >= D.BOTTOM_DEPTH ? 1 : 2), label: l.depth + "m", depth: l.depth };
    const b = D.LIFTS.find(x => x.depth >= D.BOTTOM_DEPTH);
    if (b && b.placed) return { type: "lift", c: b.col, r: b.row + 1, label: "바닥", depth: D.BOTTOM_DEPTH };
    return { type: "row", c: Math.floor(D.W / 2), r: S.grid.h - 10, label: "최심부" };
  }

  function step() {
    steps++;
    if (D.ui.screen === "game" && S.paused) S.paused = false;
    if (S.pod && S.pod.y <= SURF && pending) pending = null;

    if (D.ui.screen === "rescue") { rescues++; log.push("rescue @" + Math.round(D.podDepth())); click("#btnRevive"); return; }
    if (D.ui.screen === "ending") { log.push("ending @" + Math.round(D.podDepth())); click("#btnEndless"); return; }
    if (D.ui.screen === "abyss") {
      const chip = document.querySelector('#abyssRisk .rk-chip[data-risk="std"]');
      if (chip) chip.click();
      if (click("#btnAbyssGo")) log.push("enter abyss @" + Math.round(D.podDepth()));
      return;
    }
    if (D.ui.screen === "lift") {
      if (liftGoal === "down") {
        const u = unlockedLifts().concat(D.LIFTS.filter(l => !l.abyss && l.placed && S.unlocked && S.unlocked[l.depth]).sort((a, b) => b.depth - a.depth));
        const top = u.sort((a, b) => b.depth - a.depth)[0];
        if (top && click('#liftBody [data-go="' + top.depth + '"]')) { log.push("lift→" + top.depth + "m"); liftGoal = null; return; }
      }
      if (click('#liftBody [data-go="0"]')) { log.push("lift→surface"); liftGoal = null; return; }
      return;
    }
    if (D.ui.screen === "pause") {
      if (wantLift) { wantLift = false; if (click("#btnPauseLift")) { liftGoal = "down"; return; } }
      click("#btnPauseResume"); return;
    }
    if (D.ui.screen === "shop") {
      if (buyOne()) return;
      const ok = click('#scrShop [data-close="shop"]');
      log.push("shopClose " + ok + " buys " + buys);
      if (!ok) D.ui.showScreen("game");
      shopped = true;
      return;
    }
    if (D.ui.screen !== "game") return;
    if (S.paused) S.paused = false;

    const p = S.pod;
    // 같은 자리 정체 → 굴착 대상·경로를 버립니다(암반·용액에 막힘).
    const pos0 = p.x + "," + p.y;
    if (pos0 === lastPos) stuck++; else { stuck = 0; lastPos = pos0; }
    if (stuck > 90) { pending = null; plan = []; target = null; stuck = 0; log.push("stall @" + Math.round(D.podDepth())); }
    if (pending) {
      if (p.x !== pending.x || p.y !== pending.y) pending = null;
      else { issue(pending.dir); return; }
    }

    const atSurface = p.y <= SURF;
    if (atSurface) {
      plan = [];
      if (S.sellQueue) return;
      if (tripMark !== (S.trips || 0)) { tripMark = S.trips || 0; shopped = false; }
      if (!shopped) {
        if (click("#btnShop")) return;
        return;
      }
      // 지상 보급이 끝날 때까지 기다립니다.
      if (S.fuel < S.maxFuel - 1 || p.hp < p.maxHp - 1) { D.ui.heldDir = null; return; }
      // 심연이면 마지막 승강구로 바로 내려갑니다(실제 버튼).
      if (unlockedAll().length) {
        if (S.ach.core && click("[data-tcretry]")) { log.push("retry @" + Math.round(D.podDepth())); return; }
        if (click("#btnPause")) { wantLift = true; return; }
        return;
      }
    }

    // 귀환 판단 (밸런스 봇과 같은 식) — 심연에서는 가까운 승강구로.
    const needUp = !atSurface && (S.fuel < reserve() || S.cargo.length >= D.statsFor().maxCargo);
    if (needUp) {
      if (S.ach.core) {
        const here = unlockedLifts().find(l => Math.abs(p.x - l.col) <= 1 && Math.abs(p.y - (l.row + 1)) <= 1);
        if (here) { log.push("returnHome " + here.depth); liftGoal = "up"; D.returnHome(); return; }
        const lift = nearestLiftAbove();
        if (lift) {
          const lp = planTo({ x: lift.col, y: lift.row + 1 }, digOK, 9000);
          if (lp && lp.length) { plan = lp; const d0 = plan.shift(); if (d0) { issue(d0); return; } }
        }
      }
      const up = planTo({ x: Math.floor(D.W / 2), y: SURF }, passable, 6000) || [];
      plan = up.length ? up : ["up"];
      const d1 = plan.shift();
      if (d1) { issue(d1); return; }
    }

    if (!plan.length) {
      let tgt = null;
      if (S.ach.core) {
        const ore = S.cargo.length < D.statsFor().maxCargo ? nearestOre() : null;
        if (ore && Math.abs(ore.x - p.x) + Math.abs(ore.y - p.y) <= 12) tgt = ore;
        if (!tgt) target = targetFor();
        if (target) tgt = { x: target.c, y: target.r };
        if (tgt) plan = planTo(tgt, digOK, 8000) || [];
        if (!plan.length) plan = planTo({ x: Math.floor(D.W / 2), y: Math.max(SKY_ROW(), S.grid.h - 12) }, digOK, 8000) || [];
      } else {
        const ore = nearestOre();
        if (ore && Math.abs(ore.x - p.x) + Math.abs(ore.y - p.y) <= 12) tgt = ore;
        if (!tgt) { const tt = targetFor(); if (tt) { tgt = { x: tt.c, y: tt.r }; target = tt; } }
        if (tgt) plan = planTo(tgt, digOK, 4000) || [];
        // 목표 광물이 없으면 밸런스 봇처럼 그 자리에서 아래로 파 내려갑니다(새 지형을 만나 광물을 캠).
        if (!plan.length && D.depthOfRow(p.y) < Math.min(498, Math.max(60, (S.deepest || 0) + 55))) plan = ["down"];
      }
      if (!plan.length) plan = ["down"];
    }
    const dir = plan.shift();
    if (!dir) { D.ui.heldDir = null; return; }
    const nx = DIRS[dir];
    let hold = false;
    (S.saws || []).forEach(v => { if (Math.abs(v.c - (p.x + nx[0])) + Math.abs(v.r - (p.y + nx[1])) <= 1 && (v.on > 0 || v.cd < 0.45)) hold = true; });
    (S.vents || []).forEach(v => { if (Math.abs(v.c - (p.x + nx[0])) + Math.abs(v.r - (p.y + nx[1])) <= 1 && v.t < 0.8) hold = true; });
    if (hold) { D.ui.heldDir = null; return; }
    issue(dir);
  }
  function SKY_ROW() { return D.SKY + 1; }
  function _planDown() {
    // 밸런스 봇의 botTarget — 지금까지보다 55m 아래로.
    const bt = Math.max(60, (S.deepest || 0) + 55);
    const row = D.rowOfDepth(Math.min(bt, 498));
    return planTo({ x: Math.floor(D.W / 2), y: row }, digOK, 4000) || null;
  }

  window.__bot = {
    step: step,
    state: function () {
      const p = S.pod;
      return {
        steps: steps, screen: D.ui.screen, depth: Math.round(D.podDepth()), deepest: S.deepest,
        gold: Math.round(S.gold), totalGold: Math.round(S.totalGold), fuel: Math.round(S.fuel), maxFuel: Math.round(S.maxFuel),
        hp: Math.round(p.hp), maxHp: Math.round(p.maxHp), cargo: S.cargo.length, maxCargo: D.statsFor().maxCargo,
        trips: S.trips || 0, rescues: rescues, upgrades: S.upgrades, buys: buys,
        aups: { adrill: D.aupLvl("adrill"), atank: D.aupLvl("atank"), ahull: D.aupLvl("ahull") },
        core: !!S.ach.core, bottom: !!S.ach.abyss12, risk: S.riskId,
        unlocked: Object.keys(S.unlocked || {}).filter(k => S.unlocked[k]).map(Number),
        time: Math.round(S.time), log: log.slice(-10)
      };
    }
  };
})();
