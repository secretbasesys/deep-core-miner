/* 딥 코어 마이너 — 게임 로직 */
window.DCM = window.DCM || {};
(function (D) {
  "use strict";
  const K = D.K;

  const S = D.S = {
    screen: "title",
    grid: null, seed: 1,
    pod: null,
    fuel: 100, maxFuel: 100,
    cargo: [],
    gold: 0, totalGold: 0,
    upgrades: { drill: 1, jet: 1, fuel: 1, cargo: 1, hull: 1, util: 1 },
    dyn: 2, maxDyn: 2, dynUsed: 0,
    unlocked: {}, beacons: 1,
    cam: { x: 0, y: 0 },
    parts: [], bugs: [], golems: [], falls: [],
    damage: {}, armed: {},
    sonar: { t: 0, radius: 0 },
    time: 0, depth: 0, deepest: 0, deepestEver: 0,
    lightBoost: 1,
    bugsKilled: 0, relics: 0, noHitTrip: true,
    daily: null, mods: {}, endless: false, endingShown: false,
    savedRun: null,
    best: 0, totals: {},
    lastSell: 0, selling: null,
    paused: false, muted: false,
    moves: 0, digs: 0, trips: 0,
    codex: { ore: {}, hazard: {}, biome: {} }, ach: {},
    relicsOwned: {},
    combo: { n: 0, t: 0, mult: 1, best: 1, bestN: 0 },
    coreCracks: 0, coreFx: 0, coreFxT: 0,
    abyssBest: 0, abyssLayer: null, relicFx: null, vents: [], saws: [],
    abyssBonus: { fuel: 0, hp: 0, drill: 0, value: 0 }, gradeRewards: {},
    riskId: "std", trip: null, bestTripGold: 0,
    tripLog: [], contractSeals: {},
    guide: {}, coach: null,
    frostCount: 0, mythCount: 0,
    _dt: 0.016,
    digT: 0, digTarget: null, digTotal: 0.3,
    moveCd: 0, fallCd: 0,
    shake: 0, hurt: 0,
    liftFx: 0,
    msg: null
  };

  const UP = id => D.UPGRADES.find(u => u.id === id);
  D.upLvl = id => S.upgrades[id] || 1;
  D.upMax = id => UP(id).levels.length;
  D.hasRelic = id => !!(S.relicsOwned && S.relicsOwned[id]);
  D.relicCount = () => D.RELICS.filter(r => S.relicsOwned && S.relicsOwned[r.id]).length;
  D.abyssRelicCount = () => D.ABYSS_RELICS.filter(r => S.relicsOwned && S.relicsOwned[r.id]).length;

  D.statsFor = function () {
    const lv = S.upgrades;
    const B = D.upBase;
    const ab = S.abyssBonus || {};
    const aup = { adrill: lv.adrill || 0, atank: lv.atank || 0, ahull: lv.ahull || 0 };
    // 유물 세트 — 완성된 세트의 효과를 같은 곳에서 합산합니다.
    const se = { magnet: 0, sonar: 0, value: 0, hp: 0, fuelSave: 0, hazardCut: 0, light: 0 };
    D.activeSets().forEach(s => {
      const e = s.eff;
      se.magnet += e.magnet || 0; se.sonar += e.sonar || 0; se.value += e.value || 0;
      se.hp += e.hp || 0; se.fuelSave += e.fuelSave || 0; se.hazardCut += e.hazardCut || 0; se.light += e.light || 0;
    });
    return {
      maxFuel: B.fuel(lv.fuel) + aup.atank * 40 + (ab.fuel || 0),
      maxCargo: B.cargo(lv.cargo),
      maxHp: B.hull(lv.hull) + (D.hasRelic("hull") ? 30 : 0) + aup.ahull * 25 + (ab.hp || 0) + se.hp,
      drill: B.drill(lv.drill) * (1 + aup.adrill * 0.15 + (ab.drill || 0)) * (D.hasRelic("drill") ? 1.12 : 1),
      drillLvl: lv.drill,
      speed: B.jet(lv.jet),
      fuelSave: (0.92 ** (lv.jet - 1)) * (D.hasRelic("fuel") ? 0.88 : 1) * (1 - se.fuelSave),
      sonar: B.sonar(lv.util) + (S.mods.sonar || 0) + (D.hasRelic("sonar") ? 3 : 0) + se.sonar,
      dynMax: B.dyn(lv.util),
      valueBonus: 1 + (D.hasRelic("value") ? 0.15 : 0) + (ab.value || 0) + se.value,
      magnet: D.hasRelic("magnet") ? 1.6 + se.magnet : 0,
      hazardCut: Math.min(0.4, se.hazardCut),
      light: (D.hasRelic("lantern") ? 1.25 : 1) * (1 + se.light),
      sets: se,
      aup: aup
    };
  };

  D.aupLvl = id => (S.upgrades && S.upgrades[id]) || 0;
  D.abyssUnlocked = function () {
    return !!(S.endless || S.endingShown || (S.abyssBest || 0) > D.CORE_DEPTH || S.ach.core);
  };

  D.saveMeta = function () {
    try {
      localStorage.setItem("dcm_meta", JSON.stringify({
        gold: S.gold, totalGold: S.totalGold, upgrades: S.upgrades,
        unlocked: S.unlocked, best: S.best, totals: S.totals,
        bugsKilled: S.bugsKilled, dynUsed: S.dynUsed, relics: S.relics,
        codex: S.codex, ach: S.ach, endless: S.endless, endingShown: S.endingShown,
        relicsOwned: S.relicsOwned, abyssBest: S.abyssBest || 0,
        abyssBonus: S.abyssBonus || {}, gradeRewards: S.gradeRewards || {}, voidCount: S.voidCount || 0,
        riskId: S.riskId || "std", bestTripGold: S.bestTripGold || 0, riskBest: S.riskBest || {},
        tripLog: (S.tripLog || []).slice(0, 10), contractSeals: S.contractSeals || {},
        guide: S.guide || {},
        muted: D.audio.isMuted(), music: D.audio.isMusicOn()
      }));
    } catch (e) {}
  };
  D.loadMeta = function () {
    try {
      const raw = localStorage.getItem("dcm_meta");
      if (!raw) return;
      const m = JSON.parse(raw);
      if (typeof m.gold === "number") S.gold = m.gold;
      S.totalGold = m.totalGold || 0;
      if (m.upgrades) Object.assign(S.upgrades, m.upgrades);
      S.unlocked = m.unlocked || {};
      S.best = m.best || 0;
      S.totals = m.totals || {};
      S.bugsKilled = m.bugsKilled || 0;
      S.dynUsed = m.dynUsed || 0;
      S.relics = m.relics || 0;
      S.codex = m.codex || { ore: {}, hazard: {}, biome: {} };
      if (!S.codex.abyss) S.codex.abyss = {};
      S.ach = m.ach || {};
      S.relicsOwned = m.relicsOwned || {};
      S.abyssBest = m.abyssBest || 0;
      S.abyssBonus = m.abyssBonus || { fuel: 0, hp: 0, drill: 0, value: 0 };
      S.gradeRewards = m.gradeRewards || {};
      S.voidCount = m.voidCount || 0;
      S.riskId = m.riskId || "std";
      S.bestTripGold = m.bestTripGold || 0;
      S.riskBest = m.riskBest || {};
      S.tripLog = Array.isArray(m.tripLog) ? m.tripLog.slice(0, 10) : [];
      // 옛 저장에서 최고 정산이 0으로 남아 연대기 헤더만 0이 되던 문제 — 기록에서 되살립니다.
      S.tripLog.forEach(e => { if ((e.g || 0) > S.bestTripGold) S.bestTripGold = e.g || 0; });
      S.contractSeals = m.contractSeals || {};
      S.guide = m.guide || {};
      S.endless = !!m.endless;
      S.endingShown = !!S.endless;
      if (m.muted) D.audio.setMute(true);
      if (m.music === false) D.audio.setMusic(false);
      // 이미 변주 8종을 만난 옛 저장은 조용히 달성으로 채웁니다(다음 하강 때 다시 알리지 않게).
      checkVariantAch(true);
    } catch (e) {}
  };

  D.saveRun = function () {
    if (!S.grid || S.screen !== "game") return;
    try {
      localStorage.setItem("dcm_run", JSON.stringify({
        grid: D.gridToSave(S.grid),
        pod: { x: S.pod.x, y: S.pod.y, hp: S.pod.hp },
        fuel: S.fuel, cargo: S.cargo, dyn: S.dyn, depth: S.deepest,
        unlocked: S.unlocked, daily: S.daily, mods: S.mods, endless: S.endless,
        beacons: S.beacons, time: S.time, bugsKilled: S.bugsKilled,
        relicCount: S.relics, noHitTrip: S.noHitTrip, seed: S.seed,
        riskId: S.riskId || "std", bestTripGold: S.bestTripGold || 0, riskBest: S.riskBest || {}, trip: S.trip || null
      }));
    } catch (e) {}
  };

  D.hasSavedRun = function () {
    try { return !!localStorage.getItem("dcm_run"); } catch (e) { return false; }
  };
  D.clearSavedRun = function () {
    try { localStorage.removeItem("dcm_run"); } catch (e) {}
  };

  function tileAt(c, r) {
    if (!S.grid || c < 0 || c >= S.grid.w || r < 0 || r >= S.grid.h) return K.BEDROCK;
    return S.grid.k[r * S.grid.w + c];
  }
  D.tileAt = tileAt;
  function oreAt(c, r) {
    if (!S.grid) return null;
    return D.ORES[S.grid.o[r * S.grid.w + c]];
  }
  D.oreAt = oreAt;

  function setTile(c, r, k, ore) {
    const i = r * S.grid.w + c;
    S.grid.k[i] = k;
    S.grid.o[i] = ore === undefined ? 255 : ore;
    delete S.damage[c + "," + r];
    delete S.armed[c + "," + r];
  }

  function addPart(p) {
    S.parts.push(p);
    if (S.parts.length > 460) S.parts.splice(0, S.parts.length - 460);
  }
  D.addPart = addPart;

  function toast(text, kind, key, opts) {
    S.toast = { text: text, kind: kind || "info", t: 2.6 };
    if (D.ui) D.ui.toast(text, kind, key, opts);
  }
  D.toast = toast;

  function floatText(c, r, txt, color, size) {
    addPart({ t: "text", x: c + 0.5, y: r, txt: txt, color: color || "#ffe9a8", size: size || 15, life: 1.1, max: 1.1, vy: -0.7 });
  }
  D.floatText = floatText;

  function burst(c, r, n, color, kind, spd) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (0.5 + Math.random()) * (spd || 2.4);
      addPart({
        t: kind || "spark", x: c + 0.5, y: r + 0.5,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.6,
        color: color, size: kind === "smoke" ? 2 + Math.random() * 2.5 : 1 + Math.random() * 2,
        life: 0.5 + Math.random() * 0.5, max: 1
      });
    }
  }
  D.burst = burst;

  // ── 시작 ──────────────────────────────────────────────
  D.newGame = function (opts) {
    opts = opts || {};
    S.grid = D.makeGrid(opts.seed || (Date.now() & 0x7fffffff), opts.mods);
    S.seed = S.grid.seed;
    S.daily = opts.daily || null;
    S.mods = opts.mods || {};
    S.endless = false;
    S.pod = {
      x: Math.floor(D.W / 2), y: D.SKY - 1,
      ox: 0, oy: 0, face: "down", thrust: 0, moving: false, drilling: false,
      hp: 100, maxHp: 100, hurtFlash: 0, tilt: 0, magnet: 0
    };
    const st = D.statsFor();
    S.pod.hp = st.maxHp; S.pod.maxHp = st.maxHp;
    S.maxFuel = Math.round(st.maxFuel * (S.mods.fuel || 1));
    S.fuel = S.maxFuel;
    S.cargo = [];
    S.beacons = D.hasRelic("beacon") ? 2 : 1;
    S.beaconMax = D.hasRelic("beacon") ? 2 : 1;
    S.dyn = st.dynMax; S.maxDyn = st.dynMax;
    S.unlocked = Object.assign({}, S.unlocked);
    S.parts = []; S.falls = []; S.damage = {}; S.armed = {};
    S.sonar = { t: 0, radius: 0 };
    S.bugs = []; S.golems = [];
    S.sellQueue = null; S.digTarget = null; S.digT = 0; S.fuse = null;
    S.fuelWarned = false; S.emptyT = 0; S.rescueT = 0; S.invT = 0;
    S.time = 0; S.deepest = 0; S.depth = 0;
    S.startHint = true;
    S.bugsKilled = 0; S.relics = 0; S.noHitTrip = true;
    S.combo = { n: 0, t: 0, mult: 1, best: 1, bestN: 0 };
    S.trip = null;
    S.riskId = S.riskId || "std";
    S.lightBoost = D.statsFor().light;
    S.coreCracks = 0; S.coreFx = 0; S.coreFxT = 0; S._coreEndingShown = false;
    S.relicFx = null; S.vents = []; S.saws = []; S.abyssLayer = null; S._lastGrade = null;
    S.endingShown = false;
    S.screen = "game";
    S.lastSell = 0;
    S.cam.x = S.pod.x * 34 - 200;
    S.cam.y = 0;
    spawnEnemies();
    D.audio.bgm("surface");
    D.ui.showScreen("game");
    D.ui.syncAll();
    if (S.daily) toast("오늘의 시련 — " + (S.mods.name || ""), "info");
    D.saveMeta();
  };

  D.resumeGame = function () {
    let raw;
    try { raw = localStorage.getItem("dcm_run"); } catch (e) { return false; }
    if (!raw) return false;
    try {
      const s = JSON.parse(raw);
      S.grid = D.gridFromSave(s.grid);
      S.seed = s.seed;
      S.daily = s.daily || null;
      S.mods = s.mods || {};
      S.endless = !!s.endless;
      S.unlocked = s.unlocked || {};
      S.pod = {
        x: s.pod.x, y: s.pod.y, ox: 0, oy: 0, face: "down", thrust: 0,
        moving: false, drilling: false, hp: s.pod.hp, maxHp: D.statsFor().maxHp,
        hurtFlash: 0, tilt: 0, magnet: 0
      };
      S.fuel = s.fuel; S.maxFuel = Math.round(D.statsFor().maxFuel * (S.mods.fuel || 1));
      S.cargo = s.cargo || [];
      S.dyn = s.dyn; S.maxDyn = D.statsFor().dynMax;
      S.beaconMax = D.hasRelic("beacon") ? 2 : 1;
      S.beacons = s.beacons === undefined ? S.beaconMax : s.beacons;
      S.deepest = s.depth || 0;
      S.time = s.time || 0;
      S.bugsKilled = s.bugsKilled || 0;
      S.relics = s.relicCount || 0;
      S.noHitTrip = s.noHitTrip !== false;
      S.parts = []; S.falls = []; S.damage = {}; S.armed = {};
      S.sonar = { t: 0, radius: 0 };
      S.bugs = []; S.golems = [];
      S.lightBoost = D.statsFor().light;
      S.relicFx = null;
      S.riskId = s.riskId || S.riskId || "std";
      S.trip = s.trip || null;
      if (S.trip && !S.trip.active) S.trip = null;
      scanVents();
      if (S.endless) { D.ensureBottom(); D.ensureAbyssLifts(); }
      S.abyssChunkIdx = Math.floor((S.pod.y - D.BASE_H) / D.ABYSS_CHUNK);
      S.abyssLayer = S.abyssChunkIdx >= 0 ? D.ABYSS_LAYERS[S.abyssChunkIdx % D.ABYSS_LAYERS.length] : null;
      spawnEnemies();
      S.screen = "game";
      S.depth = Math.round(D.depthOfRow(S.pod.y));
      D.audio.bgm("cave");
      D.ui.showScreen("game");
      D.ui.syncAll();
      toast("이어서 채굴합니다 · " + Math.round(D.depthOfRow(S.pod.y)) + "m", "info");
      return true;
    } catch (e) {
      return false;
    }
  };

  function spawnEnemies() {
    const rnd = D.rng(S.seed ^ 0x9e3779b9);
    const bugCount = Math.round(11 * (S.mods.bugs || 1));
    for (let i = 0; i < bugCount; i++) {
      for (let tries = 0; tries < 60; tries++) {
        const c = 3 + ((rnd() * (D.W - 6)) | 0);
        const r = D.SKY + 8 + ((rnd() * (D.MAX_ROW - 20)) | 0);
        if (tileAt(c, r) === K.EMPTY) {
          S.bugs.push({ x: c, y: r, hp: 3, max: 3, cd: 0, face: 1, home: { x: c, y: r } });
          break;
        }
      }
    }
    for (let i = 0; i < 2; i++) {
      for (let tries = 0; tries < 80; tries++) {
        const c = 4 + ((rnd() * (D.W - 8)) | 0);
        const r = D.rowOfDepth(440) + ((rnd() * 60) | 0);
        if (r < S.grid.h - 4 && tileAt(c, r) === K.EMPTY) {
          S.golems.push({ x: c, y: r, hp: 7, max: 7, cd: 0, face: 1 });
          break;
        }
      }
    }
  }

  // ── 이동/굴착 ─────────────────────────────────────────
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

  function fuelCost(base) {
    return base * D.statsFor().fuelSave;
  }

  // 연료를 실제로 소모할 때마다 이번 원정 사용량에 함께 기록합니다(정산 리포트용).
  function spendFuel(amount) {
    const before = S.fuel;
    S.fuel = Math.max(0, S.fuel - amount);
    if (S.trip && S.trip.active) S.trip.fuelUsed = (S.trip.fuelUsed || 0) + (before - S.fuel);
  }

  // 이번 원정의 목표 — 원정을 시작한 시점에 정해 두고, 정산에서 달성 여부를 남깁니다.
  function nextGoal() {
    if (!S.ach.core && !(S.endless && (S.abyssBest || 0) > D.CORE_DEPTH)) {
      return { type: "core", target: 500, label: "500m 코어 격파" };
    }
    const lifts = D.LIFTS.filter(l => !S.unlocked[l.depth]).sort((a, b) => a.depth - b.depth);
    if (lifts.length) {
      const l = lifts[0];
      return { type: "lift", depth: l.depth, target: l.depth, label: (l.abyss ? "심연 " : "") + l.depth + "m 승강구 해금" };
    }
    // 깊이 목표는 50m 단위로 계속 올라갑니다 — 2000m 위에서도 목표가 뒤처지지 않도록.
    const nd = Math.max(500, Math.ceil(((S.best || 0) + 50) / 50) * 50);
    return { type: "depth", target: nd, label: "최고 깊이 " + nd + "m 경신" };
  }
  D.nextGoal = nextGoal;

  // ── 다음 업적 ─────────────────────────────────────────
  // 지금 가장 가까운 업적 1~2개를 셉니다. 실제로 세는 값(깊이·골드·처치·해금·도감)만 쓰고,
  // 셀 수 없는 업적은 목록에서 빠집니다 — 도감 업적 탭과 정산 카드가 같은 함수를 씁니다.
  D.nearAch = function (n) {
    const out = [];
    const push = (id, cur, need, fmt) => {
      if (S.ach && S.ach[id]) return;
      if (!(need > 0) || cur >= need) return;
      out.push({ id: id, cur: cur, need: need, ratio: cur / need, rem: fmt(need - cur), i: out.length });
    };
    const best = S.best || 0;
    [["d100", 100], ["d200", 200], ["d300", 300], ["d400", 400], ["core", 500],
      ["abyss2", 650], ["abyss3", 800], ["abyss5", 1100], ["abyss7", 2100],
      ["abyss8", 3000], ["abyss9", 3500], ["abyss10", 4000], ["abyss11", 4500], ["abyss12", 5000]]
      .forEach(pair => push(pair[0], best, pair[1], r => r + "m"));
    push("gold10k", S.totalGold || 0, 10000, r => r.toLocaleString("ko-KR") + " G");
    push("gold50k", S.totalGold || 0, 50000, r => r.toLocaleString("ko-KR") + " G");
    push("bug10", S.bugsKilled || 0, 10, r => r + "마리");
    push("dyn10", S.dynUsed || 0, 10, r => r + "번");
    push("rich10", S.richCount || 0, 10, r => r + "개");
    push("relic5", S.relics || 0, 5, r => r + "개");
    push("pilgrim", D.metVariants(S.codex && S.codex.abyssVar).length, D.ABYSS_LAYER_VARIANTS.length, r => r + "종");
    push("lift4", D.LIFTS.filter(l => S.unlocked[l.depth]).length, D.LIFTS.length, r => r + "곳");
    push("ore_all", Object.keys((S.codex && S.codex.ore) || {}).length, D.ORES.length, r => r + "종");
    out.sort((a, b) => b.ratio - a.ratio || a.i - b.i);
    return out.slice(0, Math.max(1, n || 1)).map(r => {
      const a = D.ACHIEVEMENTS.find(x => x.id === r.id) || { name: r.id, desc: "" };
      return { id: r.id, name: a.name, desc: a.desc, rem: r.rem, ratio: r.ratio, need: r.need };
    });
  };

  // 지상에서 아래로 내려가는 순간 한 번만 원정 장부를 엽니다.
  function beginTrip() {
    if (S.trip && S.trip.active) return;
    S.trip = {
      active: true, fuelUsed: 0, maxDepth: S.depth || 0,
      startBest: S.best || 0, goal: nextGoal(), riskId: S.riskId || "std"
    };
  }
  D.beginTrip = beginTrip;

  function goalDone(g, maxDepth) {
    if (!g) return false;
    if (g.type === "core") return !!(S.ach.core || (S.abyssBest || 0) > D.CORE_DEPTH);
    if (g.type === "lift") return !!S.unlocked[g.depth];
    return maxDepth >= (g.target || 0);
  }

  D.tryInput = function (dir) {
    if (S.screen !== "game" || S.paused) return;
    const p = S.pod;
    if (!p || S.selling) return;
    S.pod.face = dir;
    const d = DIRS[dir];
    const tc = p.x + d[0], tr = p.y + d[1];
    const k = tileAt(tc, tr);
    const bug = S.bugs.find(b => b.x === tc && b.y === tr);
    const golem = S.golems.find(b => b.x === tc && b.y === tr);
    if (bug) {
      if (S.moveCd > 0) return;
      bug.hp -= 2;
      S.moveCd = 0.45;
      S.pod.drilling = true;
      burst(tc, tr, 5, "#8dffc0", "spark", 2);
      D.audio.dig(true);
      S.shake = Math.max(S.shake, 3);
      if (bug.hp <= 0) killBug(bug);
      return;
    }
    if (golem) {
      if (S.moveCd > 0) return;
      S.moveCd = 0.7;
      golem.hp -= 1;
      S.shake = Math.max(S.shake, 4);
      if (golem.hp <= 0) { S.totalGold += 300; S.gold += 300; floatText(golem.x, golem.y, "+300", "#ffd76a", 18); if (!S.ach.golem1) { S.ach.golem1 = true; D.ui.achieve("golem1"); } }
      damage(18, "고대 골렘");
      return;
    }
    if (k === K.EMPTY || k === K.LIFT) {
      moveTo(tc, tr);
    } else if (k === K.BEDROCK) {
      S.digT = 0; S.pod.drilling = false;
      if (S.moveCd <= 0) { D.audio.deny(); S.moveCd = 0.3; S.shake = Math.max(S.shake, 2); }
    } else if (k === K.LAVA) {
      if (S.moveCd <= 0) {
        S.codex.hazard.lava = true;
        damage(9, "용암");
        D.audio.lava();
        S.moveCd = 0.6;
      }
    } else {
      // 굴착
      drill(tc, tr, k);
    }
  };

  function moveTo(tc, tr) {
    const p = S.pod;
    if (S.moveCd > 0) return;
    const dx = tc - p.x, dy = tr - p.y;
    const dir = dy < 0 ? "up" : dy > 0 ? "down" : (dx < 0 ? "left" : "right");
    if (dir === "up" && tr < D.SKY - 1) return;
    const st = D.statsFor();
    let cost = dir === "up" ? 1.7 : (dir === "down" ? 0.9 : 1.15);
    cost = fuelCost(cost);
    if (S.fuel <= 0 && dir !== "down") {
      toast("연료가 없습니다 — 아래로 미끄러지거나 구조를 기다리세요", "warn");
      D.audio.deny();
      S.moveCd = 1.2;
      return;
    }
    if (tr > D.SKY - 1 && !(S.trip && S.trip.active)) beginTrip();
    spendFuel(cost);
    p.x = tc; p.y = tr;
    p.ox -= dx * D.render.ts(); p.oy -= dy * D.render.ts();
    p.moving = true; p.thrust = dir === "up" ? 1 : (dir === "down" ? 0.15 : 0.45);
    S.moveCd = st.speed;
    S.moves++;
    if (dir === "up" && Math.random() < 0.5) {
      addPart({ t: "smoke", x: tc + 0.5, y: tr + 0.9, vx: (Math.random() - 0.5) * 0.4, vy: 0.8, color: "#9aa7a3", size: 2, life: 0.5, max: 0.7 });
    }
    updateDepth();
  }

  function drill(tc, tr, k) {
    const p = S.pod;
    const ore = oreAt(tc, tr);
    let hard = 1;
    if (k === K.ORE) hard = ore.hard;
    else if (k === K.RICH) hard = (ore ? ore.hard : 1.1) * 1.1;
    else if (k === K.ROCK) hard = 2.2;
    else if (k === K.GAS) hard = 0.7;
    else if (k === K.UNSTABLE) hard = 0.8;
    else if (k === K.VAULT) hard = 2.4;
    else if (k === K.CORE) hard = 2.4;
    else if (k === K.RUBBLE) hard = 1.6;
    else if (k === K.SAND) hard = 0.7;
    else if (k === K.VENT) hard = 1.5;
    else if (k === K.SAW) hard = 2.6;
    const b = D.biomeAt(D.depthOfRow(tr));
    const bIdx = D.BIOMES.indexOf(b);
    hard *= [1, 1.16, 1.3, 1.48, 1.62, 1.9][bIdx] || 1;
    hard *= S.mods.dig || 1;
    // 티타늄은 드릴 3 이상
    if (ore && ore.id === "titan" && D.upLvl("drill") < 3) {
      if (S.moveCd <= 0) { toast("티타늄은 드릴 3 이상 필요", "warn"); D.audio.deny(); S.moveCd = 0.6; }
      return;
    }
    const st = D.statsFor();
    const total = 0.62 * hard / st.drill;
    const key = tc + "," + tr;
    if (S.digTarget !== key) { S.digTarget = key; S.digT = 0; S.digTotal = total; }
    S.digTotal = total;
    S.digT += Math.min(0.05, S._dt || 0.016);
    p.drilling = true;
    p.face = tr > p.y ? "down" : tr < p.y ? "up" : (tc < p.x ? "left" : "right");
    S.damage[key] = Math.min(1, S.digT / total);
    // 드릴 연출
    D.audio.dig(hard > 1.8);
    const ang = DIRS[p.face] || [0, 1];
    for (let i = 0; i < 2; i++) {
      addPart({
        t: "spark", x: tc + 0.5 + (Math.random() - 0.5) * 0.5, y: tr + 0.5 + (Math.random() - 0.5) * 0.5,
        vx: ang[0] * (1 + Math.random()) + (Math.random() - 0.5) * 2,
        vy: ang[1] * (1 + Math.random()) + (Math.random() - 0.5) * 2 - 0.4,
        color: Math.random() < 0.4 ? "#ffe9a8" : "#c9a06a", size: 1 + Math.random() * 2,
        life: 0.25 + Math.random() * 0.3, max: 0.5
      });
    }

    if (S.digT >= total) {
      finishDig(tc, tr, k, ore);
    }
  }

  function finishDig(tc, tr, k, ore) {
    const p = S.pod;
    const st = D.statsFor();
    const dir = tr > p.y ? "down" : tr < p.y ? "up" : "side";
    const dc = (0.55 + 0.4 * (k === K.ROCK ? 2.2 : (ore ? ore.hard : 1))) * (dir === "up" ? 1.7 : dir === "side" ? 1.1 : 1);
    spendFuel(fuelCost(dc));
    S.hitstop = Math.max(S.hitstop || 0, 0.035);
    S.digT = 0; S.digTarget = null;
    S.digs++;
    S.startHint = false;
    if (k === K.GAS) {
      setTile(tc, tr, K.EMPTY);
      S.codex.hazard.gas = true;
      burst(tc, tr, 16, "#8fe8a0", "smoke", 2.6);
      setTimeout(() => {
        if (S.screen !== "game") return;
        explodeAt(tc, tr, 1.7, { gas: true, dmg: 26, silent: false });
      }, 260);
      D.audio.hurt();
      return;
    }
    if (k === K.SAND) {
      // 함몰 모래 — 파는 순간 위쪽 모래가 무너져 내립니다.
      const firstSand = !S.codex.hazard.sand;
      setTile(tc, tr, K.EMPTY);
      S.codex.hazard.sand = true;
      if (firstSand) { toast("함몰 모래 — 파면 위쪽 모래가 무너집니다", "warn", "sand", { noQueue: true }); D.audio.warn(); }
      let n = 0;
      for (let up = 1; up <= 4; up++) {
        if (tileAt(tc, tr - up) !== K.SAND) break;
        setTile(tc, tr - up, K.EMPTY);
        S.falls.push({ c: tc, r: tr - up, y: tr - up, vy: 0, sand: true });
        n++;
      }
      burst(tc, tr, 10 + n * 4, "#b89a6e", "smoke", 2.2);
      if (n) floatText(tc, tr - 1, "함몰!", "#ffcf6b", 15);
      S.shake = Math.max(S.shake, 3 + n);
      D.audio.breakRock();
      moveTo(tc, tr);
      S.moveCd = Math.max(S.moveCd, 0.05);
      updateDepth();
      return;
    }
    if (k === K.VENT) {
      // 분출구를 뚫으면 바로 터집니다.
      setTile(tc, tr, K.EMPTY);
      S.codex.hazard.vent = true;
      ventErupt(tc, tr, true);
      spendFuel(fuelCost(0.45));
      S.moveCd = Math.max(S.moveCd, 0.7);
      return;
    }
    if (k === K.SAW) {
      // 톱니를 뚫으면 금속 파편이 튑니다.
      setTile(tc, tr, K.EMPTY);
      S.codex.hazard.saw = true;
      burst(tc, tr, 12, "#cfd8e0", "spark", 3);
      S.shake = Math.max(S.shake, 5);
      D.audio.breakRock();
      moveTo(tc, tr);
      S.moveCd = Math.max(S.moveCd, 0.05);
      updateDepth();
      return;
    }
    if (k === K.CORE) {
      coreHit(tc, tr);
      return;
    }
    if (k === K.VAULT || ore) {
      collect(tc, tr, k === K.VAULT ? D.ORES.findIndex(o => o.id === "relic") : S.grid.o[tr * S.grid.w + tc], k === K.VAULT, { rich: k === K.RICH });
    }
    // 낙석 예고
    const above = tr - 1;
    if (tileAt(tc, above) === K.UNSTABLE) {
      setTile(tc, above, K.UNSTABLE);
      armRock(tc, above);
    }
    setTile(tc, tr, K.EMPTY);
    // 느슨한 모래는 받치는 게 없으면 무너져 내립니다 — 옆으로 파고들면 머리 위가 쏟아집니다.
    if (tileAt(tc, tr - 1) === K.SAND) {
      setTile(tc, tr - 1, K.EMPTY);
      S.falls.push({ c: tc, r: tr - 1, y: tr - 1, vy: 0, sand: true });
      S.codex.hazard.sand = true;
      S.shake = Math.max(S.shake, 3);
    }
    burst(tc, tr, k === K.ROCK ? 9 : 6, k === K.ROCK ? "#aab6bb" : "#b48a58", "spark", 2.2);
    // 타일 하나를 뚫는 손맛 — 암석은 조금 더 묵직하게(금방 잦아드는 작은 흔들림).
    S.shake = Math.max(S.shake, k === K.ROCK ? 2.4 : 1.2);
    D.audio.breakRock();
    if (S.mods.rocks && Math.random() < 0.12 * S.mods.rocks) {
      // 균열 지대: 추가 낙석
      if (tileAt(tc, tr - 2) === K.DIRT) armRock(tc, tr - 2);
    }
    moveTo(tc, tr);
    S.moveCd = Math.max(S.moveCd, 0.05);
    updateDepth();
  }

  function comboMultFor(n) {
    let m = 1;
    D.COMBO.steps.forEach(s => { if (n >= s.n) m = s.mult; });
    return m;
  }

  function bumpCombo(tc, tr, rich) {
    const cb = S.combo;
    cb.t = D.COMBO.window * (rich ? 1.4 : 1);
    cb.n += rich ? 2 : 1;
    const m = comboMultFor(cb.n);
    if (m > cb.mult) {
      cb.mult = m;
      cb.best = Math.max(cb.best, m);
      cb.bestN = Math.max(cb.bestN, cb.n);
      D.audio.combo(m);
      S.shake = Math.max(S.shake, 4);
      S.hitstop = Math.max(S.hitstop || 0, 0.03);
      burst(tc, tr, 14, "#ffd76a", "spark", 3.4);
      floatText(tc, tr - 1.9, "연쇄 ×" + m.toFixed(1), "#ffe08a", 18);
      if (D.ui && D.ui.comboFlash) D.ui.comboFlash(m);
      if (m >= 2 && !S.ach.combo20) { S.ach.combo20 = true; D.ui.achieve("combo20"); }
    }
    cb.bestN = Math.max(cb.bestN, cb.n);
    if (D.ui && D.ui.syncCombo) D.ui.syncCombo();
  }

  function awakenRelic(type, tc, tr) {
    if (!type || S.relicsOwned[type.id]) return false;
    const beforeSets = D.activeSets().map(s => s.id);
    S.relicsOwned[type.id] = true;
    const st = D.statsFor();
    if (type.id === "hull" && S.pod) {
      const add = st.maxHp - S.pod.maxHp;
      S.pod.maxHp = st.maxHp;
      S.pod.hp = Math.min(st.maxHp, S.pod.hp + Math.max(0, add));
    }
    if (type.id === "beacon") { S.beaconMax = 2; S.beacons = Math.min(2, (S.beacons || 0) + 1); }
    if (type.id === "fuel") { S.maxFuel = Math.round(D.statsFor().maxFuel * (S.mods.fuel || 1)); S.fuel = S.maxFuel; }
    // 세트 완성 — 이번 각성으로 마지막 조각이 맞춰졌다면 한 번만 알립니다.
    D.activeSets().forEach(s => {
      if (beforeSets.indexOf(s.id) >= 0) return;
      S.setFx = { id: s.id, color: s.color, t: 2.2 };
      S.shake = Math.max(S.shake, 14);
      for (let i = 0; i < 28; i++) {
        const a = Math.random() * Math.PI * 2, rr = 0.8 + Math.random() * 2.8;
        addPart({
          t: "rune", x: (tc === undefined ? S.pod.x + 0.5 : tc + 0.5) + Math.cos(a) * rr,
          y: (tr === undefined ? S.pod.y + 0.5 : tr + 0.5) + Math.sin(a) * rr * 0.6,
          vx: 0, vy: -0.6 - Math.random(), color: s.color, size: 2.4 + Math.random() * 2.2,
          life: 1.0 + Math.random() * 0.8, max: 1.8, ang: Math.random() * Math.PI
        });
      }
      addPart({ t: "ring", x: (tc === undefined ? S.pod.x + 0.5 : tc + 0.5), y: (tr === undefined ? S.pod.y + 0.5 : tr + 0.5), size: D.render.ts() * 4.6, color: s.color, life: 0.7, max: 0.7, vx: 0, vy: 0 });
      D.audio.upgrade();
      if (s.ach && !S.ach[s.ach]) { S.ach[s.ach] = true; D.ui.achieve(s.ach); }
      if (D.ui && D.ui.setBanner) D.ui.setBanner(s);
    });
    if (D.relicCount() >= D.RELICS.length && !S.ach.relic_all) { S.ach.relic_all = true; D.ui.achieve("relic_all"); }
    if (D.abyssRelicCount() >= D.ABYSS_RELICS.length && !S.ach.abyss_relic4) { S.ach.abyss_relic4 = true; D.ui.achieve("abyss_relic4"); }
    // 각성 연출 — 빛 기둥·룬 흡수·전용 SFX·배너
    S.relicFx = {
      id: type.id, color: type.color, name: type.name, t: 1.9, dur: 1.9,
      x: tc === undefined ? S.pod.x + 0.5 : tc + 0.5,
      y: tr === undefined ? S.pod.y + 0.5 : tr + 0.5
    };
    for (let i = 0; i < 22; i++) {
      const a = Math.random() * Math.PI * 2, rr = 1 + Math.random() * 2.4;
      addPart({
        t: "rune", x: (tc === undefined ? S.pod.x + 0.5 : tc + 0.5) + Math.cos(a) * rr,
        y: (tr === undefined ? S.pod.y + 0.5 : tr + 0.5) + Math.sin(a) * rr * 0.6,
        vx: 0, vy: -0.4 - Math.random(), color: type.color, size: 2 + Math.random() * 2,
        life: 0.9 + Math.random() * 0.7, max: 1.6, ang: Math.random() * Math.PI
      });
    }
    D.audio.relicAwaken(type.id);
    S.shake = Math.max(S.shake, 10);
    S.hitstop = Math.max(S.hitstop || 0, 0.09);
    if (D.ui && D.ui.relicBanner) D.ui.relicBanner(type, D.relicAwakenLine[type.id] || "");
    D.saveMeta();
    if (D.ui && D.ui.syncAll) D.ui.syncAll();
    return true;
  }
  D.awakenRelic = awakenRelic;

  function collect(tc, tr, oi, vault, opt) {
    opt = opt || {};
    const ore = D.ORES[oi] || D.ORES[0];
    const st = D.statsFor();
    const rich = !!opt.rich;
    const room = st.maxCargo - S.cargo.length;
    S.codex.ore[ore.id] = true;
    if (vault) S.codex.hazard.vault = true;
    if (ore.id === "relic") {
      S.relics++;
      if (S.relics >= 5 && !S.ach.relic5) { S.ach.relic5 = true; D.ui.achieve("relic5"); }
    }
    if (ore.id === "void") {
      S.voidCount = (S.voidCount || 0) + ore.w;
      if (S.voidCount >= 20 && !S.ach.void20) { S.ach.void20 = true; D.ui.achieve("void20"); }
    }
    if (ore.id === "frost") {
      S.frostCount = (S.frostCount || 0) + ore.w;
      if (S.frostCount >= 10 && !S.ach.frost10) { S.ach.frost10 = true; D.ui.achieve("frost10"); }
    }
    if (ore.id === "myth") {
      S.mythCount = (S.mythCount || 0) + ore.w;
      if (S.mythCount >= 5 && !S.ach.myth5) { S.ach.myth5 = true; D.ui.achieve("myth5"); }
    }
    if (ore.id === "heart") {
      S.heartCount = (S.heartCount || 0) + ore.w;
      if (S.heartCount >= 3 && !S.ach.heart3) { S.ach.heart3 = true; D.ui.achieve("heart3"); }
    }
    if (ore.id === "deepheart") {
      S.deepheartCount = (S.deepheartCount || 0) + ore.w;
      if (S.deepheartCount >= 3 && !S.ach.deepheart3) { S.ach.deepheart3 = true; D.ui.achieve("deepheart3"); }
    }
    if (S.daily) {
      try {
        const k = "dcm_daily_best_" + D.dailySeed();
        if (S.deepest > (+localStorage.getItem(k) || 0)) localStorage.setItem(k, S.deepest);
      } catch (e) {}
    }
    if (room < ore.w) {
      floatText(tc, tr, "가방 가득", "#ff8a6a", 13);
      D.audio.deny();
      if (vault) S.cargo.push({ id: ore.id, value: ore.value }); // 금고는 강제 회수(가방 초과 허용)
      return;
    }
    if (!opt.silent) bumpCombo(tc, tr, rich);
    const mult = opt.silent ? 1 : S.combo.mult;
    const richMult = rich ? 2.2 : 1;
    // 심도 곡선 — 500m 아래 300m마다 광물 가치 +6% (최대 +72%).
    const depthMult = D.abyssValueMult(D.depthOfRow(tr));
    // 심연 계약 — 심연에서만 고른 위험 등급만큼 광물 값이 추가로 오릅니다.
    const riskMult = D.depthOfRow(tr) > D.CORE_DEPTH ? D.riskNow().value : 1;
    const val = Math.round(ore.value * mult * richMult * st.valueBonus * depthMult * riskMult);
    for (let i = 0; i < ore.w; i++) S.cargo.push({ id: ore.id, value: val });
    const n = S.cargo.length;
    // 첫 채굴·첫 가방 가득 — 한 줄 코치(계정당 한 번).
    if (D.ui && D.ui.coach) {
      D.ui.coach("mine", "광물을 캤습니다 — 가방이 차면 지상으로 돌아오세요", "#cargoChip", 14000);
      if (S.cargo.length >= st.maxCargo) D.ui.coach("home", "가방이 가득 찼습니다 — 지상으로 돌아가면 자동으로 팔립니다", ".act-btn.home");
    }
    addPart({
      t: "gem", x: tc + 0.5, y: tr + 0.5, ore: ore,
      tx: S.pod.x + 0.5, ty: S.pod.y + 0.5, life: 0.45, max: 0.45, size: D.render.ts() * 0.5
    });
    D.audio.collect(n);
    if (rich) {
      S.richCount = (S.richCount || 0) + 1;
      if (S.richCount >= 10 && !S.ach.rich10) { S.ach.rich10 = true; D.ui.achieve("rich10"); }
      const rare = D.depthOfRow(tr) >= 1400;
      floatText(tc, tr - 0.6, (rare ? "희귀 광맥 +" : "황금 광맥 +") + val, rare ? "#ffb0f0" : "#ffe08a", 16);
      burst(tc, tr, 12, rare ? "#ff8ad8" : "#ffd76a", "spark", 3);
      S.pod.magnet = 1;
    } else if (mult > 1) {
      floatText(tc, tr + 0.1, ore.name + " ×" + mult.toFixed(1), "#ffe08a", 14);
    } else {
      floatText(tc, tr + 0.1, "+" + ore.name, ore.light, 14);
    }
    S.pod.magnet = Math.max(S.pod.magnet || 0, 1);
    if (vault) {
      const vi = S.grid.v[tr * S.grid.w + tc];
      const type = D.relicAt(vi);
      awakenRelic(type, tc, tr);
    }
    D.ui.syncHud();
    // 자석 인장 — 주변 광맥을 함께 빨아들입니다.
    if (!opt.noMagnet && st.magnet > 0) magnetPull(tc, tr, st.magnet);
  }

  function magnetPull(c, r, radius) {
    const R2 = radius * radius;
    const picks = [];
    for (let dr = -2; dr <= 2 && picks.length < 2; dr++) {
      for (let dc = -2; dc <= 2 && picks.length < 2; dc++) {
        if (!dc && !dr) continue;
        if (dc * dc + dr * dr > R2) continue;
        const cc = c + dc, rr = r + dr;
        const k = tileAt(cc, rr);
        if (k !== K.ORE && k !== K.RICH) continue;
        picks.push([cc, rr, k]);
      }
    }
    picks.forEach(p => {
      const i = p[1] * S.grid.w + p[0];
      setTile(p[0], p[1], K.EMPTY);
      collect(p[0], p[1], S.grid.o[i], false, { rich: p[2] === K.RICH, silent: true, noMagnet: true });
      addPart({ t: "ring", x: p[0] + 0.5, y: p[1] + 0.5, size: D.render.ts() * 1.6, color: "#7ce8ff", life: 0.36, max: 0.36, vx: 0, vy: 0 });
    });
  }
  D.collect = collect;

  // HUD 깊이는 항상 포드 좌표에서 바로 계산합니다 — 좌표 변경 경로가 무엇이든 어긋나지 않도록.
  D.podDepth = function () {
    return Math.round(D.depthOfRow(S.pod ? S.pod.y : 0));
  };

  function updateDepth() {
    const d = D.podDepth();
    const bNow = D.biomeAt(d);
    if (S._biome !== bNow.id) {
      if (S._biome && d > 0) {
        // 지층 이름은 고정 HUD 칩이 이미 보여 줍니다 — 토스트를 쌓지 않고 칩을 짧게 점멸.
        if (D.ui.biomeFlash) D.ui.biomeFlash();
        if (D.ui.layerNote) D.ui.layerNote(bNow.name + " — " + bNow.desc);
        D.audio.warn();
      }
      S._biome = bNow.id;
    }
    // 심연 지층(함몰·둥지·분출구…)은 이름이 길어 칩에 다 못 들어갑니다 — 바뀰 때만 한 줄로.
    if (d > D.CORE_DEPTH) {
      const lnow = D.abyssLayerAt(d);
      // 바닥은 배너와 목표 줄이 이미 말합니다 — 지층 안내를 겹쳐 띄우지 않습니다.
      // 변주 지층은 이름만 바뀌던 때와 달리 위험 구성까지 다르므로, 그 변주에 섞인 위험을 한 줄로 알립니다.
      if (S._layerId && S._layerId !== lnow.id && D.ui.layerNote && !lnow.bottom) {
        const hzNote = (lnow.variantIdx !== undefined) ? D.layerHazNote(lnow.layerIdx) : "";
        // 두 번째 바퀴의 마지막 구간은 바닥 배너가 구간 소개 토스트를 대신합니다 —
        // 그때만 목표 줄이 한 바퀴가 돌았다는 것을 앞에 붙습니다(한 줄에 한 번만).
        const loop = (lnow.variantIdx !== undefined && D.variantRound(lnow.layerIdx) > 1 && D.chunkHasBottom(lnow.layerIdx))
          ? D.LOOP_LINE + " · " : "";
        D.ui.layerNote("심연 — " + loop + lnow.name + (hzNote ? " · " + hzNote : ""));
      }
      S._layerId = lnow.id;
    } else S._layerId = null;
    S.depth = d;
    if (S.trip && S.trip.active && d > (S.trip.maxDepth || 0)) S.trip.maxDepth = d;
    // 원정 목표는 달성하는 순간 다음 목표로 넘어갑니다(정산에는 마지막 달성 목표를 남깁니다).
    if (S.trip && S.trip.active && S.trip.goal && goalDone(S.trip.goal, S.trip.maxDepth || 0)) {
      S.trip.doneGoal = { label: S.trip.goal.label, type: S.trip.goal.type };
      const ng = nextGoal();
      if (ng.label !== S.trip.goal.label) S.trip.goal = ng;
    }
    if (d > S.deepest) {
      S.deepest = d;
      if (d > (S.best || 0)) S.best = d;
      checkDepthAch(d);
      if (S.daily) {
        try {
          const k = "dcm_daily_best_" + D.dailySeed();
          if (d > (+localStorage.getItem(k) || 0)) localStorage.setItem(k, d);
        } catch (e) {}
      }
    }
    if (S.pod.y > D.SKY + 1) {
      const b = D.biomeAt(d);
      S.codex.biome[b.id] = true;
    }
    if (d > D.CORE_DEPTH && S.pod.y > D.SKY + 1) {
      S.codex.abyss = S.codex.abyss || {};
      const ln = D.abyssLayerAt(d);
      S.codex.abyss[ln.id] = true;
      // 변주 지층도 만난 이름 그대로 기록합니다 — 도감과 HUD가 같은 이름을 보여 주도록.
      if (ln.variantIdx !== undefined) {
        S.codex.abyssVar = S.codex.abyssVar || {};
        S.codex.abyssVar[ln.id + "." + ln.variantIdx] = true;
        checkVariantAch(false);
      }
    }
    // 심연 기록·등급
    if (d >= D.CORE_DEPTH) {
      if (d > (S.abyssBest || 0)) { S.abyssBest = d; D.saveMeta(); }
      const gr = D.abyssGrade(d);
      if (S._gradeTag !== gr.tag) {
        S._gradeTag = gr.tag;
        // 업적
        const achMap = { II: "abyss2", III: "abyss3", V: "abyss5", VII: "abyss7", VIII: "abyss8", IX: "abyss9", X: "abyss10", XI: "abyss11", XII: "abyss12" };
        if (achMap[gr.tag] && !S.ach[achMap[gr.tag]]) { S.ach[achMap[gr.tag]] = true; D.ui.achieve(achMap[gr.tag]); }
        const granted = S.gradeRewards || (S.gradeRewards = {});
        if (gr.rew && !granted[gr.tag]) {
          granted[gr.tag] = true;
          const ab = S.abyssBonus || (S.abyssBonus = { fuel: 0, hp: 0, drill: 0, value: 0 });
          Object.keys(gr.rew).forEach(k => { ab[k] = (ab[k] || 0) + gr.rew[k]; });
          const st2 = D.statsFor();
          if (gr.rew.fuel) { S.maxFuel = Math.round(st2.maxFuel * (S.mods.fuel || 1)); S.fuel = S.maxFuel; }
          if (gr.rew.hp && S.pod) { S.pod.maxHp = st2.maxHp; S.pod.hp = Math.min(st2.maxHp, S.pod.hp + gr.rew.hp); }
          toast("심연 " + gr.tag + " 달성 — " + gr.rewText, "good", "grade");
          D.audio.upgrade();
          D.saveMeta();
          D.ui.syncHud();
        } else if (d > D.CORE_DEPTH + 2) {
          // 등급 통과만으로는 토스트를 쓰지 않습니다 — HUD 등급 칩을 점멸시킵니다.
          if (D.ui.gradeFlash) D.ui.gradeFlash();
          D.audio.warn();
        }
      }
      // 심연에서는 계약별로 다른 낮고 느린 BGM
      const mood = D.riskMood(S.riskId);
      if (D.audio._mood !== mood) D.audio.bgm(mood);
    } else if (d > 0 && D.audio._mood && D.audio._mood.indexOf("abyss") === 0) {
      D.audio.bgm(d > D.CORE_DEPTH ? D.riskMood(S.riskId) : "cave");
    }
    // 심연의 바닥 — 더 내려갈 곳이 없는 5000m. 계정당 한 번 배너로 알리고 기록을 남깁니다.
    if (d >= D.BOTTOM_DEPTH) {
      S.bottomReached = true;
      S.note = null;   // 지나온 지층 안내가 바닥 화면을 가리지 않게
      if (S.guide && !S.guide.bottom) {
        S.guide.bottom = 1;
        D.saveMeta();
        if (D.ui && D.ui.bottomBanner) D.ui.bottomBanner();
        if (!S.ach.abyss12) { S.ach.abyss12 = true; D.ui.achieve("abyss12"); }
        toast("심연의 바닥 5000m — 기록을 남겼습니다 · 승강구에서 지상으로", "good", "bottom");
        D.audio.warn();
      }
    }
    if (d < S.deepest) { /* descending back */ }
    D.ui.syncHud();
    // 승강구 해금
    D.LIFTS.forEach(l => {
      if (!S.unlocked[l.depth] && Math.abs(S.pod.x - l.col) <= 1 && Math.abs(S.pod.y - (l.row + 1)) <= 1) {
        S.unlocked[l.depth] = true;
        toast(l.name + " 해금 — 여기서 지상으로 바로 오를 수 있습니다", "good", "lift");
        D.audio.lift();
        D.ui.syncHud();
        D.saveMeta();
      }
    });
    // 심연 확장
    if (S.endless && S.pod.y > S.grid.h - 10) extendGrid();
  }
  D.updateDepth = updateDepth;

  // 변주 8종 완주 — 도감에 기록된 변주 키에서 셉니다. 옛 저장도 키만 있으면 그대로 판정됩니다.
  // silent는 저장을 읽은 직후(이미 8종을 만난 계정)용 — 토스트 없이 달성만 채웁니다.
  function checkVariantAch(silent) {
    if (S.ach.pilgrim) return;
    if (D.metVariants(S.codex && S.codex.abyssVar).length < D.ABYSS_LAYER_VARIANTS.length) return;
    S.ach.pilgrim = true;
    if (silent) { D.saveMeta(); return; }
    // 이 구간 소개(한 바퀴)를 업적 한 줄에 합칩니다 — 같은 순간의 두 소식이 차례로 뜨지 않게.
    const here = S._pilgrimChunk;
    const extra = (here === S.abyssChunkIdx)
      ? (D.variantRound(S.abyssChunkIdx) > 1 ? D.LOOP_LINE : "")
      : "";
    S._pilgrimChunk = undefined;
    D.ui.achieve("pilgrim", extra);
  }
  D.checkVariantAch = checkVariantAch;

  function checkDepthAch(d) {
    const unlock = (id) => { if (!S.ach[id]) { S.ach[id] = true; D.ui.achieve(id); } };
    if (d >= 100) unlock("d100");
    if (d >= 200) unlock("d200");
    if (d >= 300) unlock("d300");
    if (d >= 400) unlock("d400");
    if (Object.keys(S.unlocked).filter(k => S.unlocked[k]).length >= 4) unlock("lift4");
    if (Object.keys(S.codex.ore).length >= D.ORES.length) unlock("ore_all");
    D.saveMeta();
  }

  function armRock(c, r) {
    const key = c + "," + r;
    if (S.armed[key]) return;
    S.armed[key] = { t: 0.9 };
    if (!S._rockToast || S.time - S._rockToast > 4) {
      toast("낙석이 흔들립니다 — 물러나세요", "warn", "rock");
      S._rockToast = S.time;
    }
    D.audio.warn();
  }

  function explodeAt(c, r, radius, opt) {
    opt = opt || {};
    const R2 = radius * radius;
    const destroyed = [];
    for (let dr = -3; dr <= 3; dr++) {
      for (let dc = -3; dc <= 3; dc++) {
        if (dc * dc + dr * dr > R2 + 0.6) continue;
        const cc = c + dc, rr = r + dr;
        if (cc < 2 || cc >= S.grid.w - 2 || rr < D.SKY || rr >= S.grid.h - 1) continue;
        const k = tileAt(cc, rr);
        if (k === K.BEDROCK || k === K.CORE || k === K.LIFT) continue;
        const ore = oreAt(cc, rr);
        if (k === K.ORE || k === K.RICH || k === K.VAULT) {
          collect(cc, rr, k === K.VAULT ? D.ORES.findIndex(o => o.id === "relic") : S.grid.o[rr * S.grid.w + cc], k === K.VAULT, { rich: k === K.RICH, noMagnet: true });
        }
        destroySilent(cc, rr);
        destroyed.push([cc, rr]);
      }
    }
    // 연출
    S.shake = 14;
    S.hitstop = 0.11;
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * Math.PI * 2, v = Math.random() * 5 + 1;
      addPart({
        t: "spark", x: c + 0.5, y: r + 0.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        color: opt.gas ? "#a8ffb8" : (Math.random() < 0.5 ? "#ffd06b" : "#ff7a3a"),
        size: 2 + Math.random() * 3, life: 0.4 + Math.random() * 0.5, max: 0.9
      });
    }
    for (let i = 0; i < 10; i++) {
      addPart({ t: "smoke", x: c + 0.5, y: r + 0.5, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 2, color: "#5a5750", size: 4 + Math.random() * 5, life: 0.8 + Math.random() * 0.6, max: 1.4 });
    }
    addPart({ t: "ring", x: c + 0.5, y: r + 0.5, size: radius * 2.4 * D.render.ts(), color: "#ffd06b", life: 0.45, max: 0.45, vx: 0, vy: 0 });
    D.audio.explode();
    // 피해
    const dist = Math.sqrt((S.pod.x - c) ** 2 + (S.pod.y - r) ** 2);
    if (dist < radius + 0.8) damage(opt.dmg || 18, opt.gas ? "가스 폭발" : "폭발");
    S.bugs.forEach(b => {
      const bd = Math.sqrt((b.x - c) ** 2 + (b.y - r) ** 2);
      if (bd < radius + 0.8) {
        b.hp -= 4;
        if (b.hp <= 0) killBug(b);
      }
    });
    S.golems.forEach(b => {
      const bd = Math.sqrt((b.x - c) ** 2 + (b.y - r) ** 2);
      if (bd < radius + 0.8) b.hp -= 5;
    });
    // 낙석 유발
    destroyed.forEach(([cc, rr]) => {
      if (tileAt(cc, rr - 1) === K.UNSTABLE) armRock(cc, rr - 1);
      if (tileAt(cc, rr - 1) === K.ROCK && Math.random() < 0.3) armRock(cc, rr - 1);
    });
  }
  D.explodeAt = explodeAt;

  function destroySilent(c, r) {
    setTile(c, r, K.EMPTY);
  }

  const HAZARD_DMG = { "용암": 1, "모래 함몰": 1, "낙석": 1, "용암 분출": 1, "회전 톱니": 1, "가스 폭발": 1, "딱정벌레": 1, "고대 골렘": 1 };
  function damage(n, src) {
    if (n <= 0) return;
    const p = S.pod;
    if (S.screen !== "game" || S.rescueT > 0) return;
    if (S.invT > 0) return;
    if (src === "용암" && D.hasRelic("lava")) n = n * 0.4;
    if ((src === "모래 함몰" || src === "낙석") && D.hasRelic("anchor")) n = n * 0.5;
    if (src === "용암 분출" && D.hasRelic("cooler")) n = n * 0.5;
    // 세트 효과 — 위험 피해 감소는 자연 피해에만 적용됩니다(자기 폭약 제외).
    const cut = D.statsFor().hazardCut || 0;
    if (cut > 0 && HAZARD_DMG[src]) n = n * (1 - cut);
    S.invT = 0.55;
    p.hp = Math.max(0, p.hp - n);
    p.hurtFlash = 0.35;
    S.noHitTrip = false;
    S.shake = Math.max(S.shake, 8);
    D.audio.hurt();
    floatText(p.x, p.y - 0.3, "-" + Math.round(n), "#ff6a5a", 16);
    D.ui.syncHud();
    if (p.hp <= 0) rescue(src || "선체 파손");
  }
  D.damage = damage;

  function rescue(reason) {
    if (S.rescueT > 0) return;
    S.rescueT = 1;
    D.audio.rescue();
    D.saveMeta();
    const lost = Math.ceil(S.cargo.length * 0.4);
    for (let i = 0; i < lost; i++) S.cargo.pop();
    // 화면 흔들림 + 암전
    D.ui.showRescue(reason, lost);
    S.pod.hp = Math.max(1, Math.round(S.pod.maxHp * 0.5));
    S.fuel = Math.max(0, Math.round(S.maxFuel * 0.4));
    S.bugs.forEach(b => { b.cd = Math.max(b.cd, 4); });
  }
  D.rescue = rescue;

  // 카메라를 포드에 즉시 맞춥니다 — 승강구·귀환처럼 순간이동할 때 화면이 흘러가지 않도록.
  function snapCam() {
    if (!S.grid || !S.pod) return;
    const ts = D.render.ts(), sz = D.render.size();
    const p = S.pod;
    let tx = (p.x + 0.5) * ts - sz.w / 2;
    let ty = (p.y + 0.5) * ts - sz.h * 0.52;
    const worldW = S.grid.w * ts;
    if (worldW <= sz.w) tx = (worldW - sz.w) / 2;
    else tx = Math.max(0, Math.min(worldW - sz.w, tx));
    ty = Math.max(-ts * 2.2, Math.min(S.grid.h * ts - sz.h, ty));
    S.cam.x = tx; S.cam.y = ty;
  }
  D.snapCam = snapCam;

  D.reviveAtSurface = function () {
    const p = S.pod;
    p.x = Math.floor(D.W / 2); p.y = D.SKY - 1;
    p.hp = p.maxHp; p.hurtFlash = 0;
    S.fuel = S.maxFuel;
    S.rescueT = 0;
    S.paused = false;
    S.screen = "game";
    snapCam();
    updateDepth();
    D.ui.showScreen("game");
    D.ui.syncAll();
    D.audio.bgm("surface");
  };

  function killBug(b) {
    S.bugs = S.bugs.filter(x => x !== b);
    S.bugsKilled++;
    S.totalGold += 40; S.gold += 40;
    floatText(b.x, b.y, "+40", "#8dffc0", 14);
    burst(b.x, b.y, 8, "#3fd07a", "spark", 2);
    D.audio.coin();
    if (S.bugsKilled >= 10 && !S.ach.bug10) { S.ach.bug10 = true; D.ui.achieve("bug10"); }
    D.ui.syncHud();
  }

  // ── 코어 ───────────────────────────────────────────────
  function coreHit(c, r) {
    S.coreCracks = Math.min(3, (S.coreCracks || 0) + 1);
    const stage = S.coreCracks;
    S.shake = 12 + stage * 6;
    S.hitstop = Math.max(S.hitstop || 0, 0.06 + stage * 0.02);
    const col = ["#ffe9a8", "#ffd06b", "#ff9a4a"][stage - 1] || "#ffe9a8";
    burst(c, r, 18 + stage * 9, col, "spark", 3.2 + stage);
    addPart({ t: "ring", x: c + 0.5, y: r + 0.5, size: D.render.ts() * (3.4 + stage * 3.6), color: "#ffd06b", life: 0.55, max: 0.55, vx: 0, vy: 0 });
    D.audio.coreHit(stage);
    S.corePos = { x: c + 0.5, y: r + 0.5 };
    if (stage >= 3) {
      setTile(c, r, K.EMPTY);
      S.ach.core = true;
      S.endingShown = true;
      S.endless = true;
      S.best = Math.max(S.best, 500);
      S.coreFx = 2.8; S.coreFxT = 0;
      S.shake = 30;
      D.audio.ending();
      D.saveMeta();
    } else {
      floatText(c, r, "코어 균열 " + stage + "/3", "#ffe9a8", 17);
      toast("태양의 심장에 균열 " + stage + "/3 — 한 번 더!", "warn", "core");
    }
  }

  // 심연 진입 보장 — 코어를 깬 직후 바로 첫 구간을 열어 둡니다.
  D.ensureAbyss = function () {
    if (!S.grid) return;
    S.endless = true;
    let guard = 0;
    while (S.pod.y > S.grid.h - 30 && guard++ < 30 && S.grid.h <= D.rowOfDepth(D.BOTTOM_DEPTH)) extendGrid();
    // 코어가 무너지며 심연으로 통하는 수직 굴이 열립니다 —
    // 500m 경계의 암반 벽에 갇히지 않도록 코어 바로 아래를 뚫어 둡니다(여러 번 불러도 안전).
    const c0 = S.grid.core ? S.grid.core.c : Math.floor(D.W / 2);
    const r0 = D.rowOfDepth(D.CORE_DEPTH) + 4;
    for (let r = r0; r <= D.BASE_H + 2; r++)
      for (let c = c0 - 1; c <= c0 + 1; c++)
        if (S.grid.k[r * S.grid.w + c] !== K.EMPTY) setTile(c, r, K.EMPTY);
    D.ensureBottom();
    D.ensureAbyssLifts();
  };

  function extendGrid() {
    const botRow = D.rowOfDepth(D.BOTTOM_DEPTH);
    if (S.grid.h > botRow) return;   // 심연의 바닥까지 생성했습니다 — 더 이상 늘리지 않습니다.
    const add = D.ABYSS_CHUNK;
    const W = S.grid.w, H = S.grid.h;
    const nk = new Uint8Array(W * (H + add));
    const no = new Uint8Array(W * (H + add)).fill(255);
    const nv = new Uint8Array(W * (H + add));
    nk.set(S.grid.k); no.set(S.grid.o); nv.set(S.grid.v);
    const g2 = { w: W, h: H + add, k: nk, o: no, v: nv, liftCol: (S.grid.liftCol || []).slice() };
    const chunkIdx = Math.max(0, Math.round((H - D.BASE_H) / add));
    const rnd = D.rng((S.grid.seed ^ ((H + 1) * 7919)) >>> 0);
    const res = D.makeAbyssChunk(g2, rnd, H, chunkIdx);
    S.grid.k = nk; S.grid.o = no; S.grid.v = nv; S.grid.h = H + add;
    S.grid.liftCol = g2.liftCol;
    S.abyssChunkIdx = chunkIdx;
    S.abyssLayer = res.layer;

    // 새 구간의 벌레·골렘·분출구
    res.spawns.forEach(sp => {
      if (sp.type === "bug") S.bugs.push({ x: sp.c, y: sp.r, hp: 4, max: 4, cd: 0, face: 1, home: { x: sp.c, y: sp.r }, abyss: true });
    });
    if (chunkIdx % 2 === 1) {
      for (let tries = 0; tries < 40; tries++) {
        const c = 4 + ((rnd() * (W - 8)) | 0);
        const r = H + 4 + ((rnd() * (add - 8)) | 0);
        if (S.grid.k[r * W + c] === K.EMPTY) {
          S.golems.push({ x: c, y: r, hp: 11, max: 11, cd: 0, face: 1, abyss: true });
          break;
        }
      }
    }
    for (let r = H; r < H + add; r++) {
      for (let c = 0; c < W; c++) {
        if (S.grid.k[r * W + c] === K.VENT) {
          S.vents.push({ c: c, r: r, t: 1.2 + ((c * 7 + r) % 10) * 0.42, ph: ((c * 13 + r) % 5) / 5 });
        } else if (S.grid.k[r * W + c] === K.SAW) {
          S.saws.push({ c: c, r: r, on: 0, cd: 1.4 + ((c * 5 + r) % 8) * 0.3, ph: ((c * 11 + r) % 6) / 6 });
        }
      }
    }
    const depth = D.depthOfRow(H);
    const cyc = D.abyssCycle(depth);
    // 구간 소개 한 줄 — 변주 구간은 그 변주가 섞는 위험을 목표 줄과 같은 문구로 답니다(토스트는 한 줄 유지).
    // 지층 이름은 HUD·목표 줄과 같은 D.abyssLayerAt을 씁니다(변주 구간이면 뒤틀린 모래 골처럼 변주 이름).
    const hzNote = D.layerHazNote(chunkIdx);
    const layerName = D.abyssLayerAt(depth + 1).name;
    // 두 번째 바퀴부터는 한 바퀴가 돌았다는 것을 먼저 알립니다 — 위험 안내는 목표 줄(S.note)이 이어받습니다.
    const loop = (D.variantRound(chunkIdx) > 1) ? D.LOOP_LINE + " · " : "";
    let line = "심연 " + (chunkIdx + 1) + "구간 — " + loop + layerName +
      (loop ? "" : (hzNote ? " · " + hzNote : " · " + depth + "m부터"));
    // 이번 구간에 바닥이 들어 있으면 구간 소개 대신 바닥을 알립니다.
    const _bot = D.rowOfDepth(D.BOTTOM_DEPTH);
    if (_bot >= H && _bot < H + add) line = "심연의 바닥 — " + D.BOTTOM_DEPTH + "m · 더 내려갈 곳이 없습니다";
    // 같은 key의 토스트는 새 줄을 쌓지 않고 내용만 갱신합니다(구간 여러 개가 한꺼번에 열려도 한 줄).
    // 마지막 변주를 이 구간에서 처음 만나 업적이 될 때는, 업적 한 줄이 이 구간 소개(한 바퀴)까지 안고 나옵니다 —
    // 토스트 세 줄(업적·한 바퀴·첫 조우)이 5초 이어지며 목표 줄을 가리던 자리를 한 줄로 끝냅니다.
    if (pilgrimHere(chunkIdx)) S._pilgrimChunk = chunkIdx;
    else toast(line, cyc > 0 ? "warn" : "info", "abyss-layer");
    if (D.ui && D.ui.rebuildRail) D.ui.rebuildRail();
    D.audio.warn();
  }

  // 이 구간에 들어서는 순간 '심연 순례자'가 달성되는지 — 8종 중 이 구간의 변주 하나만 남았을 때입니다.
  function pilgrimHere(chunkIdx) {
    if (S.ach.pilgrim) return false;
    const vi = D.variantIdxOf(chunkIdx);
    if (!(vi >= 0)) return false;
    const met = D.metVariants(S.codex && S.codex.abyssVar);
    return met.length === D.ABYSS_LAYER_VARIANTS.length - 1 && met.indexOf(vi) < 0;
  }

  // 옛 저장의 지형이 이미 바닥 아래까지 펼쳐져 있으면, 그 자리에 바닥 홀과 암반을 다시 새깁니다.
  // (v2.9 이전에 4000m 아래까지 내려간 저장도 심연의 바닥을 만날 수 있게.)
  D.ensureBottom = function () {
    const g = S.grid;
    if (!g) return;
    const botRow = D.rowOfDepth(D.BOTTOM_DEPTH);
    if (g.h <= botRow) return;
    // 이미 놓인 승강구 타일은 지우지 않습니다.
    const keep = {};
    D.LIFTS.forEach(l => { if (l.placed) keep[(l.row + 1) + "," + l.col] = true; });
    for (let r = Math.max(1, botRow - 3); r <= botRow; r++) {
      for (let c = 2; c < D.W - 2; c++) {
        if (keep[r + "," + c]) continue;
        const i = r * D.W + c;
        if (g.k[i] !== K.BEDROCK) { g.k[i] = K.EMPTY; g.o[i] = 255; }
      }
    }
    for (let r = botRow + 1; r < g.h; r++) {
      for (let c = 0; c < D.W; c++) { const i = r * D.W + c; g.k[i] = K.BEDROCK; g.o[i] = 255; }
    }
  };

  // 이전 저장에서 생성된 심연에 새 승강구(1100·1300m)가 없을 때 그 자리에 놓아 줍니다.
  D.ensureAbyssLifts = function () {
    if (!S.grid) return;
    const g = S.grid;
    D.LIFTS.forEach((l, i) => {
      if (!l.abyss || l.placed) return;
      const atBottom = l.depth >= D.BOTTOM_DEPTH;
      const row = D.rowOfDepth(l.depth) + (atBottom ? 0 : 1);
      if (row + 1 >= g.h) return;              // 아직 그 깊이의 지형이 생성되지 않음
      let col = i % 2 === 0 ? 4 : D.W - 6;
      if (col < 3 || col > D.W - 4) col = D.W - 6;
      for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 1; dr++) {
        const c2 = col + dc, r2 = row + dr;
        if (c2 > 1 && c2 < D.W - 2 && r2 > D.SKY && r2 < g.h - 1) setTile(c2, r2, K.EMPTY);
      }
      // 승강구로 이어지는 수직 통로(옛 저장 이전 처리에서도 동일).
      for (let rr = row - 8; rr <= row + 2; rr++) {
        if (rr <= D.SKY + 1 || rr >= g.h - 2) continue;
        if (tileAt(col, rr) !== K.BEDROCK) setTile(col, rr, K.EMPTY);
      }
      setTile(col, row, K.LIFT);
      l.row = row - 1; l.col = col; l.placed = true;
      g.liftCol = g.liftCol || []; g.liftCol[i] = col;
    });
  };

  function scanVents() {
    S.vents = [];
    S.saws = [];
    if (!S.grid) return;
    const W = S.grid.w;
    for (let r = 0; r < S.grid.h; r++) {
      for (let c = 0; c < W; c++) {
        const k = S.grid.k[r * W + c];
        if (k === K.VENT) {
          S.vents.push({ c: c, r: r, t: 1.2 + ((c * 7 + r) % 10) * 0.42, ph: ((c * 13 + r) % 5) / 5 });
        } else if (k === K.SAW) {
          S.saws.push({ c: c, r: r, on: 0, cd: 1.4 + ((c * 5 + r) % 8) * 0.3, ph: ((c * 11 + r) % 6) / 6 });
        }
      }
    }
  }
  D.scanVents = scanVents;

  // 용암 분출구 — 경고 뒤 불기둥, 위 3칸 안에 피해.
  function ventErupt(c, r, forced) {
    const firstVent = !S.codex.hazard.vent;
    S.codex.hazard.vent = true;
    if (firstVent) { toast("용암 분출구 — 붉게 달아오르면 곧 터집니다", "warn", "vent", { noQueue: true }); D.audio.ventWarn(); }
    const ts = D.render.ts();
    for (let i = 1; i <= 3; i++) {
      if (tileAt(c, r - i) !== K.EMPTY) break;
      for (let k = 0; k < 5; k++) {
        addPart({
          t: "spark", x: c + 0.5 + (Math.random() - 0.5) * 0.5, y: r - i + 0.8,
          vx: (Math.random() - 0.5) * 1.2, vy: -(2 + Math.random() * 2.4),
          color: i === 1 ? "#ffd08a" : "#ff7a2a", size: 2 + Math.random() * 2,
          life: 0.4 + Math.random() * 0.4, max: 0.8
        });
      }
    }
    addPart({ t: "ring", x: c + 0.5, y: r + 0.5, size: ts * 2.4, color: "#ff9a4a", life: 0.45, max: 0.45, vx: 0, vy: 0 });
    D.audio.lava();
    S.shake = Math.max(S.shake, forced ? 10 : 6);
    if (S.pod && S.pod.x === c && S.pod.y >= r - 3 && S.pod.y <= r) damage(forced ? 10 : 12, "용암 분출");
  }
  D.ventErupt = ventErupt;

  // ── 소나/폭약/귀환 ───────────────────────────────────
  D.sonar = function () {
    if (S.screen !== "game" || S.paused) return;
    const st = D.statsFor();
    const cost = D.hasRelic("echo") ? 3 : (D.hasRelic("sonar") ? 5 : 10);
    if (S.fuel < cost) { toast("연료가 부족합니다", "warn"); D.audio.deny(); return; }
    if (S.sonar.t > 0.4) return;
    spendFuel(cost);
    S.sonar = { t: D.hasRelic("echo") ? 1.6 : 1, radius: st.sonar };
    D.audio.sonar();
    S.lightBoost = D.statsFor().light;
    D.ui.syncHud();
  };

  D.dynamite = function () {
    if (S.screen !== "game" || S.paused) return;
    if (S.dyn <= 0) { toast("다이너마이트가 없습니다 — 지상에서 보급하세요", "warn"); D.audio.deny(); return; }
    const p = S.pod;
    S.dyn--;
    S.dynUsed++;
    if (S.dynUsed >= 10 && !S.ach.dyn10) { S.ach.dyn10 = true; D.ui.achieve("dyn10"); }
    addPart({ t: "spark", x: p.x + 0.5, y: p.y + 0.5, vx: 0, vy: 0, color: "#ffcf6b", size: 3, life: 1.1, max: 1.1 });
    floatText(p.x, p.y - 0.4, "3", "#ffcf6b", 16);
    const c = p.x, r = p.y;
    S.fuse = { c: c, r: r, t: 1.15 };
    D.audio.tick(1);
    S.dynCd = 1.3;
    D.ui.syncHud();
  };

  D.returnHome = function () {
    if (S.screen !== "game" || S.paused) return;
    const p = S.pod;
    if (p.y <= D.SKY - 1) { toast("이미 지상 기지입니다", "info"); return; }
    // 승강구 위인가?
    let atLift = 0;
    D.LIFTS.forEach(l => {
      if (S.unlocked[l.depth] && Math.abs(p.x - l.col) <= 1 && Math.abs(p.y - (l.row + 1)) <= 1) atLift = l.depth;
    });
    if (atLift) {
      S.liftFx = 1;
      D.audio.lift();
      S.paused = true;
      D.ui.openLift(atLift);
      return;
    }
    if (S.beacons <= 0) {
      toast("비콘을 이미 사용했습니다 — 승강구를 찾거나 직접 올라오세요", "warn");
      D.audio.deny();
      return;
    }
    const lossN = Math.ceil(S.cargo.length * (D.hasRelic("beacon") ? 0.15 : 0.3));
    for (let i = 0; i < lossN; i++) S.cargo.pop();
    S.beacons--;
    D.audio.lift();
    teleportHome("긴급 귀환" + (lossN ? " · 화물 " + lossN + "칸 손실" : ""));
  };

  D.liftTravel = function (depth) {
    const p = S.pod;
    if (!depth) {
      p.x = Math.floor(D.W / 2); p.y = D.SKY - 1;
    } else {
      const l = D.LIFTS.find(x => x.depth === depth);
      if (!l || !S.unlocked[depth]) return;
      // 이번 지형에 아직 그 깊이가 없으면(새 채굴 시작 직후) 엉뚱한 좌표로 보내지 않습니다.
      if (!l.placed) { toast("아직 그 깊이의 지형이 열리지 않았습니다 — 직접 내려가며 찾으세요", "warn"); D.audio.deny(); return; }
      p.x = l.col; p.y = l.row + 1;
    }
    p.ox = 0; p.oy = 0;
    S.parts.push({ t: "ring", x: p.x + 0.5, y: p.y + 0.5, size: 300, color: "#fff3c0", life: 0.7, max: 0.7, vx: 0, vy: 0 });
    if (!depth) { S.fuel = S.maxFuel; D.audio.bgm("surface"); }
    else if (depth >= D.CORE_DEPTH && !(S.trip && S.trip.active)) beginTrip();
    snapCam();
    updateDepth();
    D.ui.syncAll();
    toast(depth ? "승강구 " + depth + "m로 이동" : "지상 기지로 복귀", "good");
  };

  function teleportHome(label) {
    const p = S.pod;
    p.x = Math.floor(D.W / 2); p.y = D.SKY - 1;
    p.ox = 0; p.oy = 0; p.face = "down";
    S.fuel = S.maxFuel;
    S.parts.push({ t: "ring", x: p.x + 0.5, y: p.y + 1, size: 400, color: "#fff3c0", life: 0.7, max: 0.7, vx: 0, vy: 0 });
    toast(label, "good");
    D.audio.bgm("surface");
    snapCam();
    updateDepth();
    D.ui.syncAll();
  }

  // ── 정산/상점 ─────────────────────────────────────────
  function surfaceTick(dt) {
    const p = S.pod;
    const atSurface = p.y <= D.SKY - 1;
    if (!atSurface) return;
    if (S.cargo.length && !S.sellQueue) {
      S.sellQueue = S.cargo.slice();
      S.cargo = [];
      S.sellIdx = 0;
      S.saleTotal = 0;
      S.saleCount = S.sellQueue.length;
      S.sellTimer = 0.15;
      D.ui.syncHud();
    }
    if (S.sellQueue) {
      S.sellTimer -= dt;
      if (S.sellTimer <= 0) {
        if (S.sellIdx < S.sellQueue.length) {
          const ore = D.ORES.find(o => o.id === S.sellQueue[S.sellIdx].id) || { value: 20, name: "광물", light: "#ffe9a8" };
          const val = Math.round(S.sellQueue[S.sellIdx].value * (S.mods.value || 1));
          S.gold += val; S.totalGold += val; S.saleTotal = (S.saleTotal || 0) + val;
          D.audio.sell(S.sellIdx);
          D.audio.coin();
          addPart({ t: "text", x: p.x + 0.5, y: p.y - 0.2 - (S.sellIdx % 3) * 0.1, txt: "+" + val + "G", color: "#ffd76a", size: 16, life: 1.1, max: 1.1, vy: -0.9 });
          addPart({ t: "spark", x: p.x + 0.5, y: p.y, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 2, color: "#ffd76a", size: 2, life: 0.6, max: 0.6 });
          S.sellIdx++;
          S.sellTimer = 0.16;
          if (S.sellIdx === 1 && !S.ach.first_sale) { S.ach.first_sale = true; D.ui.achieve("first_sale"); }
          if (S.totalGold >= 10000 && !S.ach.gold10k) { S.ach.gold10k = true; D.ui.achieve("gold10k"); }
          if (S.totalGold >= 50000 && !S.ach.gold50k) { S.ach.gold50k = true; D.ui.achieve("gold50k"); }
          D.ui.syncHud();
        } else {
          S.sellQueue = null;
          const tr = S.trip && S.trip.active ? S.trip : null;
          const tripDepth = tr ? Math.max(tr.maxDepth || 0, S.depth || 0) : (S.deepest || 0);
          const goal = tr ? (tr.doneGoal || tr.goal) : null;
          const goalOk = tr ? (!!tr.doneGoal || goalDone(tr.goal, tr.maxDepth || 0)) : false;
          const risk = D.riskMeta(tr ? tr.riskId : (S.riskId || "std"));
          // 계약은 심연 원정에서만 효력을 가집니다 — 짧은 지상 원정에 '미달'을 붙이지 않습니다.
          const riskInPlay = tripDepth > D.CORE_DEPTH;
          const riskOk = riskInPlay && tripDepth >= risk.target;
          // 계약 인장 — 목표를 채운 계약마다 한 번만 남는 영구 보상.
          S.contractSeals = S.contractSeals || {};
          let seal = null;
          const sealDef = D.CONTRACT_SEALS[risk.id];
          if (riskOk && sealDef && !S.contractSeals[risk.id]) {
            S.contractSeals[risk.id] = true;
            const ab = S.abyssBonus || (S.abyssBonus = { fuel: 0, hp: 0, drill: 0, value: 0 });
            ab.value = (ab.value || 0) + sealDef.value;
            ab.fuel = (ab.fuel || 0) + sealDef.fuel;
            const st2 = D.statsFor();
            S.maxFuel = Math.round(st2.maxFuel * (S.mods.fuel || 1));
            if (S.pod) { S.pod.maxHp = st2.maxHp; S.pod.hp = Math.min(st2.maxHp, S.pod.hp); }
            seal = sealDef;
          }
          // 목표를 못 채웠으면 다음 원정 목표가 그 계약의 재도전으로 이어집니다.
          const next = (!riskInPlay || riskOk) ? nextGoal() : D.contractRetry(risk, tripDepth);
          S.tripSummary = {
            t: 7.2, gold: S.saleTotal || 0, count: S.saleCount || 0, depth: tripDepth,
            compact: tripDepth <= 50,
            bonus: D.abyssValuePct(tripDepth), combo: S.combo.best || 1, comboN: S.combo.bestN || 0,
            fuel: Math.round((tr && tr.fuelUsed) || 0),
            goal: goal ? { label: goal.label, ok: goalOk, type: goal.type } : null,
            risk: { id: risk.id, name: risk.name, tag: risk.tag, target: risk.target, ok: riskOk, color: risk.color, inPlay: riskInPlay },
            seal: seal ? { id: seal.id, name: seal.name, line: seal.line, color: seal.color } : null,
            record: false,
            next: { label: next.label, remain: Math.max(0, (next.target || 0) - tripDepth), target: next.target || 0, type: next.type }
          };
          // 계약별 최고 도달 깊이 — 도감 계약 탭의 진행 바가 이 숫자를 씁니다.
          S.riskBest = S.riskBest || {};
          S.riskBest[risk.id] = Math.max(S.riskBest[risk.id] || 0, tripDepth);
          if (tr) tr.active = false;
          // 계약 이행 업적 — 서명한 계약의 목표 깊이에 닿았을 때 한 번만.
          if (riskOk) {
            if (risk.id === "hard" && !S.ach.contract_hard) { S.ach.contract_hard = true; D.ui.achieve("contract_hard"); }
            if (risk.id === "deep" && !S.ach.contract_deep) { S.ach.contract_deep = true; D.ui.achieve("contract_deep"); }
          }
          // 바닥의 화물 — 심연의 바닥까지 내려갔다가 화물을 싣고 돌아온 원정.
          if (tripDepth >= D.BOTTOM_DEPTH && (S.saleCount || 0) > 0 && !S.ach.bottom_return) {
            S.ach.bottom_return = true; D.ui.achieve("bottom_return");
          }
          // 한 원정 최고 정산 기록 — 이전 기록이 있을 때만 '경신'으로 표시합니다.
          const prevBest = S.bestTripGold || 0;
          if ((S.tripSummary.gold || 0) > prevBest) {
            S.bestTripGold = S.tripSummary.gold || 0;
            if (prevBest > 0) {
              S.tripSummary.record = true;
              if (!S.ach.trip_best) { S.ach.trip_best = true; D.ui.achieve("trip_best"); }
            }
          }
          // 원정 연대기 — 최근 10회의 깊이·정산·계약·시각을 남깁니다.
          S.tripLog = [{ d: tripDepth, g: S.tripSummary.gold || 0, r: risk.id, ok: riskOk, at: Date.now() }]
            .concat(S.tripLog || []).slice(0, 10);
          S.tripSummary.recent = S.tripLog.length;
          S.tripSummary.best = S.bestTripGold || 0;
          S.trips = (S.trips || 0) + 1;
          // 첫 판매 — 정산이 끝난 뒤 보급소로 이어지는 한 줄 코치(계정당 한 번).
          if (D.ui && D.ui.coach) {
            D.ui.coach("sale", "정산 +" + (S.saleTotal || 0).toLocaleString("ko-KR") + " G — 보급소에서 장비를 강화해 보세요", "#btnShop", 20000);
          }
          if (S.daily) saveDailyRecord(S.saleTotal || 0);
          D.saveMeta();
          D.ui.syncAll();
          if (seal && D.ui.sealBanner) D.ui.sealBanner(seal);
        }
      }
    }
    // 보급/수리
    if (S.fuel < S.maxFuel) S.fuel = Math.min(S.maxFuel, S.fuel + 40 * dt);
    if (S.pod.hp < S.pod.maxHp) S.pod.hp = Math.min(S.pod.maxHp, S.pod.hp + 22 * dt);
    if (S.dyn < D.statsFor().dynMax && S.dyn < S.maxDyn) S.dyn = Math.min(S.maxDyn, S.dyn + 0.6 * dt);
    if (S.beacons < (S.beaconMax || 1)) S.beacons = Math.min(S.beaconMax || 1, S.beacons + 0.2 * dt);
    if (S.beaconMax === undefined) S.beaconMax = D.hasRelic("beacon") ? 2 : 1;
    if (!S.sellQueue && S.cargo.length === 0 && S.deepest >= 150 && S.noHitTrip && !S.ach.nohit) {
      S.ach.nohit = true; D.ui.achieve("nohit");
    }
    if (S.deepest >= 300 && !S.ach.deep_trip) { S.ach.deep_trip = true; D.ui.achieve("deep_trip"); }
    S.dyn = Math.round(S.dyn * 10) / 10;
    if (S.dyn > S.maxDyn) S.dyn = S.maxDyn;
    S.dynIts = true;
  }

  // 오늘의 시련 기록 — 깊이·정산 골드·연쇄를 날짜별로 남깁니다.
  function saveDailyRecord(tripGold) {
    if (!S.daily) return;
    try {
      const key = "dcm_daily_rec_" + D.dailySeed();
      const prev = JSON.parse(localStorage.getItem(key) || "null") || {};
      const bestDepth = Math.max(prev.depth || 0, S.deepest || 0, +((localStorage.getItem("dcm_daily_best_" + D.dailySeed())) || 0));
      const bestGold = Math.max(prev.gold || 0, tripGold || 0);
      const bestCombo = Math.max(prev.combo || 1, S.combo.best || 1);
      localStorage.setItem(key, JSON.stringify({ depth: bestDepth, gold: bestGold, combo: bestCombo, trips: (prev.trips || 0) + 1 }));
    } catch (e) {}
  }
  D.dailyRecord = function () {
    try {
      const seed = D.dailySeed();
      const rec = JSON.parse(localStorage.getItem("dcm_daily_rec_" + seed) || "null") || {};
      const legacy = +((localStorage.getItem("dcm_daily_best_" + seed)) || 0);
      return { depth: Math.max(rec.depth || 0, legacy), gold: rec.gold || 0, combo: rec.combo || 1, trips: rec.trips || 0 };
    } catch (e) { return { depth: 0, gold: 0, combo: 1, trips: 0 }; }
  };

  // ── 업데이트 ─────────────────────────────────────────
  D.update = function (dt) {
    if (S.screen !== "game") return;
    if (S.paused) return;
    S.time += dt;
    S._dt = dt;
    const p = S.pod;
    if (!p) return;

    // 트윈/연출
    p.ox *= Math.max(0, 1 - dt * 26);
    p.oy *= Math.max(0, 1 - dt * 26);
    p.moving = Math.abs(p.ox) + Math.abs(p.oy) > 1.2;
    p.thrust = Math.max(0, p.thrust - dt * 3.2);
    p.hurtFlash = Math.max(0, p.hurtFlash - dt);
    S.shake = Math.max(0, S.shake - dt * 26);
    p.magnet = Math.max(0, p.magnet - dt * 2.6);
    S.moveCd = Math.max(0, S.moveCd - dt);
    if (S.invT > 0) S.invT -= dt;
    if (S.dynCd > 0) S.dynCd -= dt;

    // 연쇄 콤보 타이머
    if (S.combo.t > 0) {
      S.combo.t -= dt;
      if (S.combo.t <= 0) {
        S.combo.t = 0; S.combo.n = 0; S.combo.mult = 1;
        if (D.ui.syncCombo) D.ui.syncCombo();
      }
    }

    // 바이옴 분위기 — 용암은 불티, 고대 코어층은 떠오르는 빛가루
    const bId = D.biomeAt(D.podDepth()).id;
    if (bId === "lava" || bId === "core") {
      S._ambT = (S._ambT || 0) - dt;
      if (S._ambT <= 0) {
        S._ambT = bId === "lava" ? 0.07 : 0.11;
        const ts = D.render.ts(), sz = D.render.size();
        const wx = (S.cam.x + Math.random() * sz.w) / ts;
        const wy = (S.cam.y + sz.h + Math.random() * ts * 2) / ts;
        addPart({
          t: "ember", x: wx, y: wy,
          vx: (Math.random() - 0.5) * 0.5, vy: -(0.5 + Math.random() * 0.9),
          color: bId === "lava" ? (Math.random() < 0.5 ? "#ffb347" : "#ff6a2a") : (Math.random() < 0.5 ? "#ffe08a" : "#8ff0d8"),
          size: 2, life: 1.4 + Math.random(), max: 1.4 + Math.random()
        });
      }
    }

    // 500m 코어 발굴 연출 — 3단 균열 → 충격파 → 엔딩
    if (S.coreFx > 0) {
      S.coreFx -= dt;
      S.coreFxT = (S.coreFxT || 0) + dt;
      if (S.coreFx <= 0) {
        S.coreFx = 0;
        if (!S._coreEndingShown) { S._coreEndingShown = true; D.ui.showEnding(); }
      }
    }

    // 입력 유지
    if (D.ui && D.ui.heldDir) {
      if (p.drilling) {
        // 같은 방향 유지 시 계속 굴착
        D.tryInput(D.ui.heldDir);
      } else {
        D.tryInput(D.ui.heldDir);
      }
    } else {
      p.drilling = false;
      if (S.digTarget) { S.digT = 0; S.digTarget = null; }
    }

    // 자동 낙하
    if (!D.ui.heldDir && !S.selling) {
      S.fallCd -= dt;
      if (S.fallCd <= 0 && p.y > D.SKY - 1) {
        const bk = tileAt(p.x, p.y + 1);
        if (bk === K.EMPTY) {
          if (p.y + 1 > D.SKY - 1 && !(S.trip && S.trip.active)) beginTrip();
          spendFuel(fuelCost(0.18));
          p.y += 1; p.oy -= D.render.ts(); p.face = "down";
          S.fallCd = 0.14;
          updateDepth();
        } else {
          S.fallCd = 0.1;
        }
      }
    }

    // 연료 소진
    if (S.fuel <= 0.01) {
      S.fuel = 0;
      S.emptyT = (S.emptyT || 0) + dt;
      if (S.emptyT > 2.2) {
        S.pod.hp = Math.max(0, S.pod.hp - 9 * dt);
        S.pod.hurtFlash = Math.max(S.pod.hurtFlash, 0.06);
        D.ui.syncHud();
        if (S.pod.hp <= 0) rescue("연료 고갈");
      }
      if (S.emptyT > 0.05 && !S.fuelWarned) { S.fuelWarned = true; toast("연료 고갈 — 선체가 손상됩니다", "warn", "fuel"); D.audio.warn(); }
    } else {
      S.emptyT = 0; S.fuelWarned = false;
    }

    // 낙석
    for (const key in S.armed) {
      const a = S.armed[key];
      a.t -= dt;
      if (a.t <= 0) {
        const [c, r] = key.split(",").map(Number);
        if (tileAt(c, r) === K.UNSTABLE) {
          setTile(c, r, K.EMPTY);
          S.falls.push({ c: c, r: r, y: r, vy: 0 });
          D.audio.breakRock();
        }
        delete S.armed[key];
      }
    }
    S.falls.forEach(f => {
      f.vy += dt * (f.sand ? 15 : 22);
      f.y += f.vy * dt;
      const below = Math.floor(f.y + 1);
      if (below >= S.grid.h || tileAt(f.c, below) !== K.EMPTY) {
        f.done = true;
        const podThere = (f.c === S.pod.x && below === S.pod.y);
        if (!podThere && tileAt(f.c, below) !== K.BEDROCK) setTile(f.c, below, f.sand ? K.SAND : K.RUBBLE);
        if (Math.abs(S.pod.x - f.c) <= 0 && Math.abs(S.pod.y - below) <= 1) damage(f.sand ? 6 : 14, f.sand ? "모래 함몰" : "낙석");
        burst(f.c, below, f.sand ? 10 : 8, f.sand ? "#c9a56e" : "#9a8a7a", f.sand ? "smoke" : "spark", 2);
        S.shake = Math.max(S.shake, f.sand ? 4 : 6);
      }
    });
    S.falls = S.falls.filter(f => !f.done);

    // 용암 분출구 — 가까이 있을 때만 타이머를 돌립니다.
    if (S.vents && S.vents.length) {
      for (let i = 0; i < S.vents.length; i++) {
        const v = S.vents[i];
        if (Math.abs(v.r - S.pod.y) > 16) { if (v.t < 1.4) v.t = 1.4; continue; }
        v.t -= dt;
        if (v.t <= 0) {
          v.t = 4 + (v.ph || 0) * 2.2;
          ventErupt(v.c, v.r, false);
        }
      }
    }

    // 회전 톱니 — 가까이 있을 때만 돌아갑니다.
    if (S.saws && S.saws.length) {
      for (let i = 0; i < S.saws.length; i++) {
        const v = S.saws[i];
        if (Math.abs(v.r - S.pod.y) > 14) { v.on = 0; if (v.cd < 0.8) v.cd = 0.8; continue; }
        if (v.on > 0) {
          v.on -= dt;
          if (v.on <= 0) { v.on = 0; v.cd = 2.3 + (v.ph || 0); }
          else if (Math.abs(v.c - S.pod.x) + Math.abs(v.r - S.pod.y) === 1) {
            S.codex.hazard.saw = true;
            damage(8, "회전 톱니");
          }
        } else {
          v.cd -= dt;
          if (v.cd <= 0) {
            v.on = 1.0;
            D.audio.saw();
            S.shake = Math.max(S.shake, 2);
          } else if (v.cd < 0.5 && !v.warned) {
            v.warned = true;
            D.audio.sawWarn();
            if (!S.sawSeen) {
              S.sawSeen = true;
              S.codex.hazard.saw = true;
              toast("회전 톱니 — 붉게 경고한 뒤 돌며, 맞닿은 칸에 8 피해", "warn", "saw", { noQueue: true });
              D.audio.warn();
            }
          } else if (v.cd > 0.6) v.warned = false;
        }
      }
    }

    // 유물 상시 연출 — 연료 정제기의 배기, 풍요의 눈 금가루
    if (S.pod) {
      S.relicAmbT = (S.relicAmbT || 0) - dt;
      if (S.relicAmbT <= 0) {
        S.relicAmbT = 0.55;
        if (D.hasRelic("fuel")) {
          addPart({ t: "smoke", x: S.pod.x + 0.5, y: S.pod.y + 0.85, vx: (Math.random() - 0.5) * 0.4, vy: 0.55, color: "#8ff0cf", size: 1.6 + Math.random() * 1.4, life: 0.55, max: 0.8 });
        }
        if (D.hasRelic("value")) {
          addPart({ t: "ember", x: S.pod.x + 0.2 + Math.random() * 0.6, y: S.pod.y + 0.6, vx: (Math.random() - 0.5) * 0.5, vy: 0.5 + Math.random() * 0.5, color: "#ffe08a", size: 1.4, life: 0.9, max: 1.1 });
        }
      }
    }

    // 유물 각성 연출 타이머
    if (S.relicFx) {
      S.relicFx.t -= dt;
      if (S.relicFx.t <= 0) S.relicFx = null;
    }

    // 폭약
    if (S.fuse) {
      S.fuse.t -= dt;
      if (S.fuse.t <= 0) {
        const f = S.fuse; S.fuse = null;
        explodeAt(f.c, f.r, 2.15, { dmg: 12 });
      }
    }

    // 딱정벌레
    S.bugs.forEach(b => {
      const dist = Math.max(Math.abs(b.x - p.x), Math.abs(b.y - p.y));
      if (dist > 6) return;
      S.codex.hazard.bug = true;
      b.cd -= dt;
      if (b.cd > 0) return;
      b.cd = 0.95;
      const dx = p.x - b.x, dy = p.y - b.y;
      if (Math.abs(dx) + Math.abs(dy) <= 1) {
        damage(7, "딱정벌레");
        return;
      }
      let mx = 0, my = 0;
      if (Math.abs(dx) > Math.abs(dy)) mx = Math.sign(dx); else my = Math.sign(dy);
      if (tileAt(b.x + mx, b.y + my) === K.EMPTY) { b.x += mx; b.y += my; b.face = mx || b.face; }
      else {
        const alt = Math.random() < 0.5;
        const ax = alt ? Math.sign(dx) : 0, ay = alt ? 0 : Math.sign(dy);
        if ((ax || ay) && tileAt(b.x + ax, b.y + ay) === K.EMPTY) { b.x += ax; b.y += ay; b.face = ax || b.face; }
      }
    });

    // 골렘
    S.golems.forEach(b => {
      const dist = Math.max(Math.abs(b.x - p.x), Math.abs(b.y - p.y));
      if (dist > 7) return;
      S.codex.hazard.golem = true;
      if (b.hp <= 0) { b.dead = true; return; }
      b.cd -= dt;
      if (b.cd > 0) return;
      b.cd = 1.9;
      const dx = p.x - b.x, dy = p.y - b.y;
      if (Math.abs(dx) + Math.abs(dy) <= 1) {
        damage(20, "고대 골렘");
        return;
      }
      const mx = Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : 0;
      const my = mx === 0 ? Math.sign(dy) : 0;
      if (tileAt(b.x + mx, b.y + my) === K.EMPTY) { b.x += mx; b.y += my; b.face = mx || b.face; }
    });
    S.golems.forEach(b => {
      if (b.hp <= 0 && !b.dead) {
        b.dead = true;
        S.totalGold += 300; S.gold += 300;
        floatText(b.x, b.y, "+300", "#ffd76a", 18);
        burst(b.x, b.y, 18, "#f0c060", "spark", 3);
        if (!S.ach.golem1) { S.ach.golem1 = true; D.ui.achieve("golem1"); }
        D.audio.coin();
      }
    });
    S.golems = S.golems.filter(b => !b.dead);

    // 드릴 중 대상 확인
    if (S.digTarget) {
      const [c, r] = S.digTarget.split(",").map(Number);
      const k = tileAt(c, r);
      if (k === K.EMPTY) { S.digTarget = null; S.digT = 0; p.drilling = false; }
    }

    // 파티클
    S.parts.forEach(q => {
      q.life -= dt;
      if (q.t === "gem") {
        const t = 1 - Math.max(0, q.life / q.max);
        const ease = t * t;
        q.x = q.x + ((S.pod.x + 0.5) - q.x) * Math.min(1, dt * 14);
        q.y = q.y + ((S.pod.y + 0.5) - q.y) * Math.min(1, dt * 14);
        q.size = D.render.ts() * 0.5 * (1 - ease * 0.5);
      } else if (q.t === "rune") {
        // 각성 룬이 포드로 빨려듭니다
        q.x += ((S.pod.x + 0.5) - q.x) * Math.min(1, dt * 1.9);
        q.y += ((S.pod.y + 0.5) - q.y) * Math.min(1, dt * 1.9);
        q.ang = (q.ang || 0) + dt * 2.4;
      } else if (q.t === "ring") {
        // 크기만
      } else if (q.t === "text") {
        q.y += q.vy * dt;
      } else {
        q.x += (q.vx || 0) * dt;
        q.y += (q.vy || 0) * dt;
        q.vy = (q.vy || 0) + dt * 3;
        q.vx = (q.vx || 0) * (1 - dt * 1.4);
      }
    });
    S.parts = S.parts.filter(q => q.life > 0);

    // 소나
    if (S.sonar.t > 0) S.sonar.t = Math.max(0, S.sonar.t - dt * 0.5);

    // 표면 정산
    surfaceTick(dt);
    if (S.tripSummary && S.tripSummary.t > 0) S.tripSummary.t -= dt;

    // 카메라
    const ts = D.render.ts();
    const sz = D.render.size();
    const pxc = (p.x + 0.5) * ts, pyc = (p.y + 0.5) * ts;
    let tx = pxc - sz.w / 2;
    let ty = pyc - sz.h * 0.52;
    const worldW = S.grid.w * ts;
    if (worldW <= sz.w) tx = (worldW - sz.w) / 2;
    else tx = Math.max(0, Math.min(worldW - sz.w, tx));
    ty = Math.max(-ts * 2.2, Math.min(S.grid.h * ts - sz.h, ty));
    // 승강구 이동처럼 포드가 화면 밖으로 크게 점프하면 카메라를 바로 붙입니다 —
    // 따라가는 동안 HUD 깊이와 화면의 깊이 눈금이 서로 다른 구간을 보이던 문제를 없앱니다.
    const jumpX = Math.abs(tx - S.cam.x) > sz.w * 1.2;
    const jumpY = Math.abs(ty - S.cam.y) > sz.h * 0.6;
    if (jumpX || jumpY) { S.cam.x = tx; S.cam.y = ty; }
    else {
      S.cam.x += (tx - S.cam.x) * Math.min(1, dt * 7.5);
      S.cam.y += (ty - S.cam.y) * Math.min(1, dt * 7.5);
    }

    if (!S.screenShake) S.screenShake = 0;
    S.screenShake = S.shake;

    // 자동 저장
    S.saveT = (S.saveT || 0) + dt;
    if (S.saveT > 6) { S.saveT = 0; D.saveRun(); }
  };

  D.buyUpgrade = function (id) {
    const lv = D.upLvl(id);
    const def = UP(id);
    if (lv >= def.levels.length) return false;
    const cost = def.cost[lv - 1];
    if (S.gold < cost) { D.audio.deny(); toast("골드가 부족합니다 · " + (cost - S.gold) + "G 남음", "warn"); return false; }
    S.gold -= cost;
    S.upgrades[id] = lv + 1;
    const st = D.statsFor();
    if (id === "hull") { const d = st.maxHp - S.pod.maxHp; S.pod.maxHp = st.maxHp; S.pod.hp = Math.min(st.maxHp, S.pod.hp + Math.max(0, d)); }
    if (id === "fuel") { S.maxFuel = st.maxFuel; S.fuel = Math.min(S.maxFuel, S.fuel + 20); }
    if (id === "util") { S.maxDyn = st.dynMax; S.dyn = Math.min(S.maxDyn, S.dyn + 1); }
    D.audio.upgrade();
    D.saveMeta();
    D.ui.syncHud();
    D.ui.renderShop();
    toast(def.name + " 강화 — " + def.levels[lv].label, "good");
    // 첫 강화 — 상점을 닫고 다시 내려가는 다음 동작을 한 줄로 알려 줍니다.
    if (D.ui && D.ui.coach) D.ui.coach("upgrade", "강화 완료 — '돌아가기'를 누르고 다시 내려가 보세요", ".sheet-foot .btn[data-close='shop']", 20000);
    return true;
  };

  D.refillDyn = function () {
    const st = D.statsFor();
    S.dyn = st.dynMax;
    S.maxDyn = st.dynMax;
    D.ui.syncHud();
  };

  // 심연 강화 구매 — 500m 코어를 캔 뒤에만 열립니다.
  D.buyAbyssUpgrade = function (id) {
    const def = D.ABYSS_UPGRADES.find(u => u.id === id);
    if (!def) return false;
    if (!D.abyssUnlocked()) { toast("심연 강화는 500m 코어를 깬 뒤 열립니다", "warn"); D.audio.deny(); return false; }
    const lv = D.aupLvl(id);
    if (lv >= def.cost.length) return false;
    const cost = def.cost[lv];
    if (S.gold < cost) { D.audio.deny(); toast("골드가 부족합니다 · " + (cost - S.gold) + "G 남음", "warn"); return false; }
    S.gold -= cost;
    S.upgrades[id] = lv + 1;
    const st = D.statsFor();
    if (id === "ahull") { const d = st.maxHp - S.pod.maxHp; S.pod.maxHp = st.maxHp; S.pod.hp = Math.min(st.maxHp, S.pod.hp + Math.max(0, d)); }
    if (id === "atank") { S.maxFuel = Math.round(st.maxFuel * (S.mods.fuel || 1)); S.fuel = Math.min(S.maxFuel, S.fuel + 40); }
    D.audio.upgrade();
    D.saveMeta();
    D.ui.syncHud();
    D.ui.renderShop();
    toast(def.name + " 강화 — " + D.aupNoteText(id, lv + 1), "good");
    return true;
  };

  D.todayKey = function () {
    const d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  };
  D.dailySeed = function () {
    const d = new Date();
    const s = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
    return (s ^ 0x5f3759df) >>> 0;
  };
  D.dailyMods = function () {
    return D.dailyModsFor(D.todayKey());
  };
  // 날짜 키('YYYY-MM-DD')로 그날의 시련 조건을 계산합니다 — 같은 날은 항상 같은 조건, 날이 바뀌면 새 조건.
  D.dailyModsFor = function (key) {
    const [y, mo, da] = String(key).split("-").map(Number);
    const s = (y || 1970) * 10000 + (mo || 1) * 100 + (da || 1);
    const seed = (s ^ 0x5f3759df) >>> 0;
    const rnd = D.rng(seed);
    const mods = {};
    const picks = [];
    const pool = D.DAILY_MODS.slice();
    for (let i = 0; i < 2; i++) {
      const idx = Math.floor(rnd() * pool.length);
      picks.push(pool.splice(idx, 1)[0]);
    }
    picks.forEach(p => {
      if (p.value) mods.value = p.value;
      if (p.fuel) mods.fuel = p.fuel;
      if (p.rocks) mods.rocks = p.rocks;
      if (p.bugs) mods.bugs = p.bugs;
      if (p.sonar) mods.sonar = p.sonar;
      if (p.dig) mods.dig = p.dig;
    });
    mods.list = picks;
    mods.name = picks.map(p => p.name).join(" · ");
    mods.desc = picks.map(p => p.desc).join(" / ");
    return mods;
  };
})(window.DCM);
