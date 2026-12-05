/* 딥 코어 마이너 — UI/입력 */
window.DCM = window.DCM || {};
(function (D) {
  "use strict";
  const S = D.S;
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const el = {};
  const UI = D.ui = { heldDir: null };

  const ICONS = {
    drill: '<svg viewBox="0 0 24 24" fill="none"><rect x="2" y="9" width="7" height="6" rx="1" fill="#c98a3c" stroke="#0a1517" stroke-width="2"/><path d="M9 8h5v8H9z" fill="#e8c088" stroke="#0a1517" stroke-width="2"/><path d="M14 9l7 3-7 3z" fill="#ffe0a0" stroke="#0a1517" stroke-width="2"/><path d="M4 11h3M4 13h3" stroke="#6b3d10" stroke-width="1.6"/></svg>',
    jet: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 2c3 3 5 6 5 9a5 5 0 11-10 0c0-3 2-6 5-9z" fill="#5fd8bd" stroke="#0a1517" stroke-width="2"/><path d="M12 7c1.4 1.6 2.2 2.9 2.2 4.2a2.2 2.2 0 11-4.4 0C9.8 9.9 10.6 8.6 12 7z" fill="#d6fff4"/><path d="M9 22l3-4 3 4z" fill="#ffb347" stroke="#0a1517" stroke-width="1.6"/></svg>',
    fuel: '<svg viewBox="0 0 24 24" fill="none"><rect x="5" y="4" width="12" height="17" rx="2" fill="#d8a34e" stroke="#0a1517" stroke-width="2"/><rect x="8" y="8" width="6" height="7" rx="1" fill="#2a1c08"/><path d="M8 18h6" stroke="#ffe6ad" stroke-width="2"/><path d="M17 8h2v6a2 2 0 01-2 2" stroke="#0a1517" stroke-width="2"/><rect x="8" y="1" width="6" height="3" rx="1" fill="#7a4a18" stroke="#0a1517" stroke-width="1.6"/></svg>',
    cargo: '<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="8" width="18" height="12" rx="2" fill="#b97c33" stroke="#0a1517" stroke-width="2"/><path d="M3 12h18" stroke="#6b3d10" stroke-width="2"/><path d="M8 8V6a4 4 0 018 0v2" stroke="#0a1517" stroke-width="2"/><circle cx="9" cy="15" r="1.6" fill="#9fe6d2"/><circle cx="15" cy="16" r="1.4" fill="#ffd06b"/></svg>',
    hull: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 2l8 3v7c0 5-4 8-8 10-4-2-8-5-8-10V5z" fill="#4fbfa0" stroke="#0a1517" stroke-width="2"/><path d="M8.5 12l2.3 2.3 4.7-5" stroke="#06201a" stroke-width="2.4" stroke-linecap="round"/></svg>',
    util: '<svg viewBox="0 0 24 24" fill="none"><path d="M3 19a9 9 0 019-9" stroke="#7fe3ff" stroke-width="2"/><path d="M3 19a5 5 0 015-5" stroke="#7fe3ff" stroke-width="2"/><circle cx="5" cy="17" r="1.6" fill="#d6faff"/><path d="M15 6l2.4 2.4M18.6 3.4L21 5.8" stroke="#ffcf6b" stroke-width="2"/><rect x="13" y="8.5" width="4" height="9" rx="1.4" transform="rotate(45 15 13)" fill="#e8792e" stroke="#0a1517" stroke-width="1.8"/></svg>'
  };

  UI.init = function () {
    el.cv = $("#cv");
    el.hud = $("#hud");
    cache();
    D.loadMeta();
    if (!S.codex) S.codex = { ore: {}, hazard: {}, biome: {} };
    if (!S.codex.abyss) S.codex.abyss = {};
    if (!S.ach) S.ach = {};

    // 이미지
    const A = window.DCM_ASSETS || {};
    const pick = (k, p) => A[k] || p;
    D.render.init(el.cv);
    const imgs = {
      pod: pick("pod", "assets/pod.webp"),
      beetle: pick("beetle", "assets/beetle.webp"),
      golem: pick("golem", "assets/golem.webp"),
      npc: pick("npc", "assets/npc.webp"),
      key_title: pick("key_title", "assets/key_title.webp"),
      key_wide: pick("key_wide", "assets/key_wide.webp"),
      bg_surface: pick("bg_surface", "assets/bg_surface.webp"),
      bg_soil: pick("bg_soil", "assets/bg_soil.webp"),
      bg_lime: pick("bg_lime", "assets/bg_lime.webp"),
      bg_amethyst: pick("bg_amethyst", "assets/bg_amethyst.webp"),
      bg_lava: pick("bg_lava", "assets/bg_lava.webp"),
      bg_core: pick("bg_core", "assets/bg_core.webp")
    };
    Object.keys(imgs).forEach(k => {
      const im = new Image();
      im.onload = () => { D.render.images[k] = im; };
      im.src = imgs[k];
    });
    UI.keys = imgs;
    applyTitleArt();
    $("#npcImg").src = imgs.npc;

    buildRail();
    el.hint.classList.add("hidden");
    bind();
    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("orientationchange", () => setTimeout(resize, 180));
    if (window.visualViewport) window.visualViewport.addEventListener("resize", resize);

    $("#verLabel").textContent = "v" + D.VER;
    $("#btnResume").hidden = !D.hasSavedRun();
    refreshTitle();
    UI.showScreen("title");
    D.audio.setMute(D.audio.isMuted());
    syncSoundLabels();
    loop(0);

    document.addEventListener("visibilitychange", () => {
      if (document.hidden && S.screen === "game") { S.paused = true; pauseMenu(true); }
      if (!document.hidden && S.screen === "game") { /* 수동 재개 */ }
    });
  };

  function cache() {
    el.fuelFill = $("#gFuel .g-fill"); el.fuelVal = $("#gFuel .g-val");
    el.hullFill = $("#gHull .g-fill"); el.hullVal = $("#gHull .g-val");
    el.gold = $("#goldNum"); el.depth = $("#depthNum"); el.biome = $("#biomeName");
    el.depthTag = $("#depthTag");
    el.railPod = $("#railPod"); el.railMarks = $("#railMarks");
    el.cargoNum = $("#cargoNum"); el.cargoVal = $("#cargoVal"); el.cargoSlots = $("#cargoSlots");
    el.toasts = $("#toasts"); el.objective = $("#objective");
    el.dynCount = $("#dynCount"); el.homeState = $("#homeState");
    el.comboChip = $("#comboChip");
    el.shopBtn = $("#btnShop");
    el.tripChip = $("#tripChip");
    if (el.tripChip) el.tripChip.onclick = e => {
      const log = e.target.closest && e.target.closest("[data-tclog]");
      if (log) { e.stopPropagation(); UI.openChronicle(); return; }
      const retry = e.target.closest && e.target.closest("[data-tcretry]");
      if (retry) { e.stopPropagation(); UI.retryDescent(); return; }
      if (S.tripSummary) { S.tripSummary.t = 0; UI.syncHud(); }
    };
    el.hint = $("#hintFirst");
    el.rail = $(".depth-rail");
    el.railBands = $("#railBands");
    el.relicBanner = $("#relicBanner");
    el.pad = $("#pad");
    el.actions = $(".actions");
    el.abyssRisk = $("#abyssRisk");
    el.liftRisk = $("#liftRisk");
    el.liftBody = $("#liftBody");
  }

  function buildRail() {
    const bands = $("#railBands");
    bands.innerHTML = D.BIOMES.slice(0, 5).map(b => {
      const h = (Math.min(b.to, 500) - b.from) / 500 * 100;
      return '<i style="height:' + h + '%;background:' + (b.id === "soil" ? "#6b4327" : b.id === "lime" ? "#46555e" : b.id === "amethyst" ? "#473a60" : b.id === "lava" ? "#3d2f31" : "#274845") + '"></i>';
    }).join("");
    el.railMarks.innerHTML = D.LIFTS.filter(l => l.depth <= D.CORE_DEPTH).map(l => '<u style="bottom:' + Math.min(100, l.depth / 500 * 100) + '%"></u>').join("");
  }
  UI.rebuildRail = buildRail;

  // 깊이 레일 모드 — 심연에서는 500~1300m 구간을 보여 줍니다.
  let railMode = null, railMax = 1300;
  // 심연 레일은 내려간 만큼 늘어납니다 — 2100m 아래에서도 포드가 바닥에 붙어 있지 않도록.
  UI.setRailMax = function (max) {
    railMax = Math.max(1300, max || 1300);
    if (railMode !== "abyss") return;
    el.railMarks.innerHTML = D.ABYSS_GRADES.slice(1).filter(g => g.min <= railMax).map(g =>
      '<u style="bottom:' + Math.min(100, (g.min - D.CORE_DEPTH) / (railMax - D.CORE_DEPTH) * 100) + '%"></u>').join("");
  };
  UI.setRailMode = function (mode) {
    if (railMode === mode) return;
    railMode = mode;
    if (mode === "abyss") {
      el.railBands.innerHTML = '<i style="height:100%;background:linear-gradient(#4b2a6b,#2a1a3d 45%,#8a3fa0)"></i>';
      UI.setRailMax(railMax);
    } else {
      buildRail();
    }
  };

  function applyTitleArt() {
    const wide = window.innerWidth >= 900 && UI.keys && UI.keys.key_wide;
    $(".title-art").style.backgroundImage = "url('" + (wide ? UI.keys.key_wide : UI.keys.key_title) + "')";
  }

  function resize() {
    _ctrlRects = null;
    _ctrlAt = 0;
    const vw = window.innerWidth, vh = window.innerHeight;
    UI.narrow = vw <= 420;
    applyTitleArt();
    const ts = Math.max(26, Math.min(42, Math.round(Math.min(vw / 10.6, vh / 17))));
    D.render.resize(ts);
    if (S.pod) {
      // 카메라 즉시 재클램프
      S.cam.x = Math.max(0, Math.min(S.grid.w * ts - el.cv.clientWidth, (S.pod.x + 0.5) * ts - el.cv.clientWidth / 2));
    }
  }

  // ── 화면 전환 ────────────────────────────────────────
  const SCREENS = { title: "#scrTitle", shop: "#scrShop", codex: "#scrCodex", pause: "#scrPause", rescue: "#scrRescue", ending: "#scrEnding", daily: "#scrDaily", lift: "#scrLift", abyss: "#scrAbyss", chronicle: "#scrChronicle" };
  UI.showScreen = function (name) {
    Object.keys(SCREENS).forEach(k => $(SCREENS[k]).classList.toggle("on", k === name));
    el.hud.classList.toggle("hidden", !(name === "game" || name === "shop" || name === "pause" || name === "codex" || name === "daily"));
    if (name === "title") {
      refreshTitle();
      $("#btnResume").hidden = !D.hasSavedRun();
      D.audio.bgm("surface");
    }
    if (name === "shop") renderShop();
    if (name === "codex") renderCodex(UI.codexTab || "ore");
    if (name === "daily") renderDaily();
    if (name === "lift") renderLift(UI.liftAt);
    if (name === "abyss") renderAbyssIntro();
    if (name === "chronicle") UI.renderChronicle();
    UI.screen = name;
  };

  function refreshTitle() {
    $("#bestDepth").textContent = (S.best || 0).toLocaleString("ko-KR");
    $("#totalGold").textContent = (S.totalGold || 0).toLocaleString("ko-KR");
    const ab = $("#abyssMeta");
    if (ab) {
      if (S.abyssBest > D.CORE_DEPTH) {
        const gr = D.abyssGrade(S.abyssBest);
        ab.innerHTML = "심연 최고 <b>" + S.abyssBest.toLocaleString("ko-KR") + "m</b> · " + gr.tag + " " + gr.name;
      } else {
        ab.textContent = "심연 미개척 · 500m 코어를 깨면 열립니다";
      }
    }
    // 버튼 위계 — 저장된 원정이 있으면 '이어서 채굴'이 주 버튼, '새 채굴 시작'은 보조 버튼입니다.
    const saved = D.hasSavedRun();
    $("#btnResume").hidden = !saved;
    const bn = $("#btnNew");
    bn.classList.toggle("brass", !saved);
    bn.classList.toggle("line", saved);
    bn.classList.remove("danger-line");
    resetNewArm();
    $("#verLabel").textContent = "v" + D.VER;
  }

  // ── 이벤트 ───────────────────────────────────────────
  // 저장된 원정을 지우는 '새 채굴 시작'은 한 번 더 눌러야 실행됩니다 — 잘못 눌러 원정을 잃지 않게.
  let newArmAt = 0, newArmTimer = 0;
  function resetNewArm() {
    clearTimeout(newArmTimer); newArmAt = 0;
    const bn = $("#btnNew");
    if (!bn || bn.hidden) return;
    if (bn.dataset.armText) { bn.textContent = bn.dataset.armText; delete bn.dataset.armText; bn.style.whiteSpace = ""; }
    bn.classList.toggle("brass", !D.hasSavedRun());
    bn.classList.toggle("line", D.hasSavedRun());
    bn.classList.remove("danger-line");
  }
  function armNewBtn() {
    const bn = $("#btnNew");
    if (!bn) return;
    D.audio.deny && D.audio.deny();
    bn.dataset.armText = bn.dataset.armText || bn.textContent;
    bn.textContent = "다시 누르면 저장 삭제"; bn.style.whiteSpace = "nowrap";
    bn.classList.remove("line"); bn.classList.add("danger-line");
    newArmAt = Date.now();
    clearTimeout(newArmTimer);
    newArmTimer = setTimeout(resetNewArm, 4000);
  }
  function stop(e) { e.preventDefault(); e.stopPropagation(); }

  function bind() {
    // 타이틀
    $("#btnNew").onclick = () => {
      D.audio.unlock();
      if (D.hasSavedRun() && !newArmAt) { armNewBtn(); return; }
      D.audio.click(); startNew(false);
    };
    $("#btnResume").onclick = () => { D.audio.unlock(); D.audio.click(); if (!D.resumeGame()) startNew(false); };
    $("#btnDaily").onclick = () => { D.audio.click(); UI.showScreen("daily"); };
    $("#btnCodexTitle").onclick = () => { D.audio.click(); UI.codexFrom = "title"; UI.showScreen("codex"); };
    $("#btnSoundTitle").onclick = () => { D.audio.setMute(!D.audio.isMuted()); syncSoundLabels(); };
    $("#btnHintOk").onclick = () => { el.hint.classList.add("hidden"); S.paused = false; D.audio.click(); };

    // HUD
    $("#btnPause").onclick = () => { pauseMenu(true); };
    el.shopBtn.onclick = () => { D.audio.click(); S.paused = true; UI.showScreen("shop"); };
    $("#btnSonar").onpointerdown = e => { stop(e); D.audio.unlock(); D.sonar(); };
    $("#btnDyn").onpointerdown = e => { stop(e); D.audio.unlock(); D.dynamite(); };
    $("#btnHome").onpointerdown = e => { stop(e); D.audio.unlock(); D.returnHome(); };

    // 패드
    $$(".pad-btn").forEach(b => {
      const dir = b.dataset.dir;
      b.addEventListener("pointerdown", e => {
        stop(e); D.audio.unlock();
        UI.heldDir = dir; UI.padDir = dir;
        b.classList.add("on");
        try { b.setPointerCapture && b.setPointerCapture(e.pointerId); } catch (err) {}
      });
      const up = e => { if (UI.padDir === dir) { UI.heldDir = UI.touchDir || null; UI.padDir = null; b.classList.remove("on"); } };
      b.addEventListener("pointerup", e => { stop(e); up(e); });
      b.addEventListener("pointercancel", e => { stop(e); up(e); });
      b.addEventListener("pointerleave", e => { stop(e); up(e); });
      b.addEventListener("pointermove", stop);
    });

    // 화면 4분면 터치 이동 — 누른 뒤 끌면 방향을 바꿀 수 있습니다.
    el.cv.addEventListener("pointerdown", e => {
      if (S.screen !== "game" || S.paused) return;
      D.audio.unlock();
      const r = el.cv.getBoundingClientRect();
      const px = e.clientX - r.left, py = e.clientY - r.top;
      UI.touchId = e.pointerId;
      UI.touchAnchor = { x: px, y: py };
      touchDir(px, py, false);
    });
    el.cv.addEventListener("pointermove", e => {
      if (UI.touchId !== e.pointerId) return;
      const r = el.cv.getBoundingClientRect();
      touchDir(e.clientX - r.left, e.clientY - r.top, true);
    });
    const clearTouch = e => {
      if (UI.touchId === e.pointerId) {
        UI.touchId = null; UI.touchDir = null; UI.touchAnchor = null;
        if (!UI.padDir) UI.heldDir = null;
      }
    };
    el.cv.addEventListener("pointerup", clearTouch);
    el.cv.addEventListener("pointercancel", clearTouch);
    el.cv.addEventListener("pointerleave", clearTouch);

    // 키보드
    const keyMap = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right" };
    const keys = new Set();
    window.addEventListener("keydown", e => {
      if (e.code === "Escape") {
        if (S.screen === "game") pauseMenu(!S.paused);
        else if (S.screen === "shop" || S.screen === "codex" || S.screen === "daily") { S.paused = false; UI.showScreen("game"); }
        return;
      }
      if (S.screen !== "game") return;
      if (keyMap[e.code]) {
        e.preventDefault();
        keys.add(e.code);
        UI.heldDir = keyMap[e.code];
        return;
      }
      if (e.code === "Space") { e.preventDefault(); D.dynamite(); }
      if (e.code === "KeyE") { e.preventDefault(); D.sonar(); }
      if (e.code === "KeyR") { e.preventDefault(); D.returnHome(); }
      if (e.code === "KeyU") { if (S.pod.y <= D.SKY - 1) { S.paused = true; UI.showScreen("shop"); } }
    });
    window.addEventListener("keyup", e => {
      if (keyMap[e.code]) {
        keys.delete(e.code);
        if (keys.size) {
          const last = Array.from(keys).pop();
          UI.heldDir = keyMap[last];
        } else if (!UI.touchDir && !UI.padDir) UI.heldDir = null;
      }
    });
    window.addEventListener("blur", () => { UI.heldDir = null; keys.clear(); });

    // 닫기 버튼
    $$("[data-close]").forEach(b => {
      b.onclick = () => {
        D.audio.click();
        const which = b.dataset.close;
        if (which === "codex" && UI.codexFrom === "title") { UI.showScreen("title"); return; }
        if (which === "abyss" && UI.abyssFrom === "ending") { UI.showScreen("ending"); return; }
        if (which === "chronicle") {
          if (UI.chronFrom === "pause") { S.paused = true; UI.showScreen("pause"); return; }
          S.paused = false; UI.showScreen("game"); return;
        }
        S.paused = false;
        UI.showScreen("game");
      };
    });

    // 상점/업그레이드
    $("#shopBody").addEventListener("click", e => {
      const a = e.target.closest("[data-aup]");
      if (a) { D.buyAbyssUpgrade(a.dataset.aup); return; }
      const b = e.target.closest("[data-up]");
      if (!b) return;
      D.buyUpgrade(b.dataset.up);
    });

    // 일시정지
    $("#btnResumePause").onclick = () => pauseMenu(false);
    $("#btnPauseResume").onclick = () => pauseMenu(false);
    $("#btnPauseShop").onclick = () => { if (S.pod.y <= D.SKY - 1) { UI.showScreen("shop"); } else { UI.toast("보급소는 지상에서만 열 수 있습니다", "warn"); D.audio.deny(); } };
    $("#btnPauseCodex").onclick = () => { UI.codexFrom = "pause"; UI.showScreen("codex"); };
    $("#btnPauseLift").onclick = () => {
      const open = D.LIFTS.filter(l => S.unlocked[l.depth]);
      if (!open.length) { UI.toast("아직 해금한 승강구가 없습니다 — 지나가며 찾아 해금하세요", "info"); return; }
      D.audio.click();
      UI.openLift(D.pod && S.pod.y > D.SKY - 1 ? Math.round(D.podDepth()) : 0);
    };
    $("#btnPauseSound").onclick = () => { D.audio.setMute(!D.audio.isMuted()); syncSoundLabels(); };
    $("#btnPauseMusic").onclick = () => { D.audio.setMusic(!D.audio.isMusicOn()); if (D.audio.isMusicOn()) D.audio.bgm(S.pod.y > D.SKY ? (D.podDepth() > D.CORE_DEPTH ? D.riskMood(S.riskId) : "cave") : "surface"); syncSoundLabels(); };
    const btnLog = $("#btnPauseLog");
    if (btnLog) btnLog.onclick = () => UI.openChronicle();
    $("#btnAbandon").onclick = () => {
      D.clearSavedRun();
      S.paused = false;
      S.screen = "title";
      S.grid = null; S.lifts = null;
      D.saveMeta();
      refreshTitle();
      UI.showScreen("title");
    };

    // 구조
    $("#btnRevive").onclick = () => { D.audio.click(); D.reviveAtSurface(); };

    // 도감 탭
    $("#codexTabs").addEventListener("click", e => {
      const t = e.target.closest(".tab");
      if (!t) return;
      D.audio.click();
      UI.codexTab = t.dataset.tab;
      $$("#codexTabs .tab").forEach(x => x.classList.toggle("on", x === t));
      renderCodex(UI.codexTab);
    });

    // 심연 안내 탭 — 지층·승강구·등급을 한 번에 하나씩만 보여 줍니다.
    const abTabs = $("#abyssTabs");
    if (abTabs) abTabs.addEventListener("click", e => {
      const t = e.target.closest("[data-ab]");
      if (!t) return;
      D.audio.click();
      abTab = t.dataset.ab;
      renderAbyssIntro();
    });

    // 엔딩
    $("#btnEndless").onclick = () => {
      D.audio.click();
      let seen = false;
      try { seen = localStorage.getItem("dcm_abyss_seen") === "1"; } catch (e) {}
      if (seen) { UI.enterAbyss(); return; }
      try { localStorage.setItem("dcm_abyss_seen", "1"); } catch (e) {}
      UI.abyssFrom = "ending";
      UI.showScreen("abyss");
    };
    $("#btnAbyssGo").onclick = () => { D.audio.click(); UI.enterAbyss(); };
    $("#btnEndingTitle").onclick = () => { D.audio.click(); S.screen = "title"; D.clearSavedRun(); refreshTitle(); UI.showScreen("title"); };

    // 오늘의 시련
    $("#btnDailyStart").onclick = () => { D.audio.unlock(); D.audio.click(); startNew(true); };
  }

  // 터치 방향 — 처음 누른 지점 기준으로 끌면 방향이 바뀝니다(가상 조이스틱).
  // 조작부(패드·액션) 뒤로 위험 요소가 들어가면 조작부에 경고를 켭니다.
  // 화면 좌표로 판정하므로, 컨트롤이 시야를 가리는 순간에만 표시됩니다.
  let _ctrlAt = 0, _ctrlRects = null;
  function controlRects() {
    if (_ctrlRects) return _ctrlRects;
    const out = [];
    [el.pad, el.actions].forEach(node => {
      if (!node) return;
      const cs = getComputedStyle(node);
      if (cs.display === "none" || cs.visibility === "hidden" || +cs.opacity === 0) return;
      const r = node.getBoundingClientRect();
      if (r.width > 4 && r.height > 4) out.push({ node: node, r: r });
    });
    _ctrlRects = out;
    return out;
  }
  function clearControlDanger() {
    [el.pad, el.actions].forEach(n => { if (n) { n.classList.remove("danger", "danger-on"); } });
  }
  UI.updateControlDanger = function (force) {
    const now = performance.now();
    if (!force && now - _ctrlAt < 100) return;
    _ctrlAt = now;
    if (!S.grid || !S.pod || S.screen !== "game") { clearControlDanger(); return; }
    const rects = controlRects();
    if (!rects.length) { clearControlDanger(); return; }
    const ts = D.render.ts();
    const px = S.pod.x, py = S.pod.y;
    const list = [];
    (S.saws || []).forEach(v => {
      if (Math.abs(v.r - py) > 10) return;
      if (v.on > 0 || v.cd < 0.8) list.push({ c: v.c, r: v.r, urgent: v.on > 0 });
    });
    (S.vents || []).forEach(v => {
      if (Math.abs(v.r - py) > 10) return;
      if (v.t < 1.4) list.push({ c: v.c, r: v.r, urgent: v.t < 1.1 });
    });
    [[0, 1], [1, 0], [-1, 0], [0, -1]].forEach(d => {
      if (D.tileAt(px + d[0], py + d[1]) === D.K.LAVA) list.push({ c: px + d[0], r: py + d[1], urgent: true });
    });
    const flags = new Map();
    list.forEach(h => {
      const x = (h.c + 0.5) * ts - S.cam.x, y = (h.r + 0.5) * ts - S.cam.y;
      rects.forEach(item => {
        const r = item.r;
        if (x >= r.left - 10 && x <= r.right + 10 && y >= r.top - 10 && y <= r.bottom + 10) {
          const cur = flags.get(item.node) || { urgent: false };
          cur.urgent = cur.urgent || h.urgent;
          flags.set(item.node, cur);
        }
      });
    });
    [el.pad, el.actions].forEach(node => {
      if (!node) return;
      const f = flags.get(node);
      node.classList.toggle("danger", !!f);
      node.classList.toggle("danger-on", !!(f && f.urgent));
    });
  };

  function touchDir(px, py, moving) {
    const ts = D.render.ts();
    let dx, dy;
    if (moving && UI.touchAnchor) {
      dx = px - UI.touchAnchor.x; dy = py - UI.touchAnchor.y;
      if (Math.abs(dx) + Math.abs(dy) < 16) return;
    } else {
      const podX = (S.pod.x + 0.5) * ts - S.cam.x;
      const podY = (S.pod.y + 0.5) * ts - S.cam.y;
      dx = px - podX; dy = py - podY;
      if (Math.abs(dx) + Math.abs(dy) < 9) return;
    }
    const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up");
    UI.heldDir = dir; UI.touchDir = dir;
  }

  function pauseMenu(on) {
    S.paused = on;
    if (on) {
      D.saveRun();
      const d = Math.round(D.depthOfRow(S.pod.y));
      const abyss = d > D.CORE_DEPTH;
      const parts = ["현재 " + d + "m"];
      if (abyss) { const gr = D.abyssGrade(d); parts.push(gr.tag + " " + gr.name); }
      if ((S.best || 0) > 0 && (!abyss || (S.best || 0) > d)) parts.push("최고 " + (S.best || 0) + "m");
      if (abyss) parts.push(D.riskNow().tag);
      $("#pauseDepth").textContent = parts.join(" · ");
      // 오늘의 시련 — 메뉴에서 오늘 기록이 한 줄로 보입니다(재방문 동기).
      const pd = $("#pauseDaily");
      if (pd) {
        const dr = D.dailyRecord ? D.dailyRecord() : null;
        const mods = D.dailyMods ? D.dailyMods() : null;
        // 한 줄 — 조건 이름은 오늘의 시련 화면에 있고, 메뉴에는 오늘 기록만 남깁니다.
        pd.textContent = dr && dr.depth > 0
          ? "오늘의 시련 · 최고 " + dr.depth + "m · 정산 " + (dr.gold || 0).toLocaleString("ko-KR") + "\u00a0G · " + (dr.trips || 0) + "회"
          : "오늘의 시련 · 아직 기록 없음";
      }
      UI.showScreen("pause");
    }
    else UI.showScreen("game");
  }

  function startNew(daily) {
    let mods = null, seed = null;
    if (daily) {
      mods = D.dailyMods();
      seed = D.dailySeed();
    }
    D.newGame({ daily: daily ? D.todayKey() : null, mods: mods, seed: seed });
    UI.syncAll();
    if (!localStorage.getItem("dcm_hint")) {
      el.hint.classList.remove("hidden");
      S.paused = true;
      try { localStorage.setItem("dcm_hint", "1"); } catch (e) {}
    } else {
      el.hint.classList.add("hidden");
    }
    // 첫 원정 — 타이틀에서 바로 굴착까지 두 번의 누름(새 채굴 시작 → 바로 시작).
    UI.coach("dig", window.innerWidth >= 900 ? "아래 방향키(↓·S)로 파면 광물이 나옵니다" : "▼ 버튼으로 아래를 파면 광물이 나옵니다", "#pad .pad-btn.down");
  }

  // ── HUD ──────────────────────────────────────────────
  let lastHud = {};
  UI.syncHud = function () {
    if (!S.pod) return;
    const st = D.statsFor();
    const fp = Math.max(0, S.fuel / S.maxFuel);
    el.fuelFill.style.width = (fp * 100).toFixed(1) + "%";
    el.fuelFill.classList.toggle("low", fp < 0.25);
    el.fuelVal.textContent = Math.round(S.fuel);
    const hp = Math.max(0, S.pod.hp / S.pod.maxHp);
    el.hullFill.style.width = (hp * 100).toFixed(1) + "%";
    el.hullFill.classList.toggle("low", hp < 0.3);
    el.hullVal.textContent = Math.round(S.pod.hp);
    el.gold.textContent = Math.floor(S.gold).toLocaleString("ko-KR");
    // 깊이는 항상 포드 좌표에서 바로 계산 — 어떤 이동 경로든 HUD가 어긋나지 않도록
    const d = D.podDepth();
    S.depth = d;
    el.depth.textContent = Math.round(d);
    const abyss = d > D.CORE_DEPTH;
    // 좁은 화면에서는 지층 이름을 한 단어로 줄여 칩이 바 옆으로 밀고 나가지 않게 합니다.
    const layerNow = abyss ? D.abyssLayerAt(d) : null;
    el.biome.textContent = abyss
      ? ("심연 " + D.abyssGrade(d).tag + (UI.narrow ? "" : " · " + (layerNow.bottom ? "바닥" : layerNow.name)))
      : D.biomeAt(d).name;
    if (el.depthTag) {
      if (abyss) {
        const rk = D.riskNow();
        const pct = D.abyssValuePct(d);
        el.depthTag.innerHTML = '<u style="background:' + rk.color + '"></u>' + rk.name + ' 계약 · ' + (pct > 0 ? "심도 +" + pct + "%" : "심도 기본");
        el.depthTag.classList.remove("hidden");
        el.depthTag.style.setProperty("--rc", rk.color);
      } else {
        el.depthTag.classList.add("hidden");
      }
    }
    if (el.rail) el.rail.classList.toggle("abyss", abyss);
    if (UI.setRailMode) UI.setRailMode(abyss ? "abyss" : "mines");
    if (abyss) {
      const rMax = Math.max(1300, Math.ceil((d + 100) / 500) * 500);
      if (rMax !== railMax) UI.setRailMax(rMax);
      el.railPod.style.top = Math.max(0, Math.min(100, (d - D.CORE_DEPTH) / (rMax - D.CORE_DEPTH) * 100)) + "%";
    } else {
      el.railPod.style.top = Math.max(0, Math.min(100, d / 500 * 100)) + "%";
    }
    el.cargoNum.textContent = S.cargo.length + "/" + st.maxCargo;
    let val = 0;
    S.cargo.forEach(c => val += Math.round(c.value * (S.mods.value || 1)));
    el.cargoVal.textContent = val.toLocaleString("ko-KR") + " G";
    el.dynCount.textContent = Math.ceil(S.dyn);
    const atLift = S.pod ? D.LIFTS.some(l => S.unlocked[l.depth] && Math.abs(S.pod.x - l.col) <= 1 && Math.abs(S.pod.y - (l.row + 1)) <= 1) : false;
    el.homeState.textContent = atLift ? "승강구" : (S.beacons >= (S.beaconMax || 1) - 0.01 ? "비콘 " + (S.beaconMax || 1) : "충전 중");
    el.shopBtn.classList.toggle("hidden", !(S.pod.y <= D.SKY - 1 && S.screen === "game" && !S.paused));
    if (el.tripChip) {
      if (S.tripSummary && S.tripSummary.t > 0) {
        const ts = S.tripSummary;
        const g = ts.goal;
        const r = ts.risk;
        const gold = (ts.gold || 0).toLocaleString("ko-KR");
        const compact = !!ts.compact;
        // 다음 업적 — 계약 재도전이 걸려 있거나 다음 목표와 같은 깊이면 겹치므로 한 줄만 남깁니다.
        const na = (D.nearAch && !compact) ? D.nearAch(1)[0] : null;
        const retry = !!(r && r.inPlay && !r.ok);
        const sameAsGoal = !!(na && ts.next && ts.next.type === "depth" && Math.abs((ts.next.target || 0) - (na.need || 0)) < 1);
        const achLine = (na && !retry && !sameAsGoal)
          ? '<div class="tc-line achnext"><span>다음 업적</span> ' + na.name + ' — ' + na.rem + ' 남음</div>' : '';
        // 오늘의 시련 진행 — 시련 원정을 마쳤을 때만 한 줄로 더합니다(다른 원정에는 끼어들지 않게).
        let dailyLine = '';
        if (!compact && S.daily && D.dailyRecord) {
          const dr = D.dailyRecord();
          dailyLine = '<div class="tc-line daily"><span>오늘의 시련</span> 최고 ' + dr.depth + 'm · 최고 정산 ' +
            (dr.gold || 0).toLocaleString("ko-KR") + ' G · ' + (dr.trips || 0) + '회</div>';
        }
        el.tripChip.className = "trip-chip" + (compact ? " compact" : "") + (ts.seal ? " sealed" : "");
        el.tripChip.innerHTML =
          '<div class="tc-head"><span>원정 정산</span><b>' + ts.depth + 'm</b><em>광물 ' + ts.count + '개</em>' + (ts.record ? '<i class="tc-rec">최고 정산</i>' : '') + '<button class="tc-x" aria-label="닫기">✕</button></div>' +
          (compact
            ? '<div class="tc-mini"><span>판매</span><b>+' + gold + ' G</b><i>연료 ' + ts.fuel + ' L</i>' + (r && r.inPlay ? '<i>' + r.name + ' ' + (r.ok ? "달성" : "미달") + '</i>' : '') + '</div>'
            : '<div class="tc-grid">' +
                '<div><span>판매</span><b>+' + gold + ' G</b><i>' + (ts.bonus > 0 ? "심도 +" + ts.bonus + "%" : "심도 보정 없음") + '</i></div>' +
                '<div><span>최고 연쇄</span><b>×' + ts.combo.toFixed(1) + '</b><i>' + (ts.comboN || 0) + '연쇄</i></div>' +
                '<div><span>연료</span><b>' + ts.fuel + ' L</b><i>이번 원정</i></div>' +
                '<div><span>순이익</span><b>+' + gold + ' G</b><i>무상 보급</i></div>' +
              '</div>') +
          (g && (!compact || g.ok) && (g.ok || g.type !== "core") ? '<div class="tc-line goal">이번 목표 — ' + g.label + ' <b class="' + (g.ok ? "ok" : "no") + '">' + (g.ok ? "달성" : "미달") + '</b></div>' : '') +
          (r && r.inPlay ? '<div class="tc-line risk"' + (compact ? ' style="padding-top:2px"' : '') + '><i style="background:' + r.color + '"></i>' + r.tag + ' · ' + r.target + 'm <b class="' + (r.ok ? "ok" : "no") + '">' + (r.ok ? "달성" : "미달") + '</b></div>' : '') +
          (ts.seal ? '<div class="tc-line seal" style="--rc:' + ts.seal.color + '"><em class="tc-seal"></em>' + ts.seal.name + ' 획득 — ' + ts.seal.line + '</div>' : '') +
          '<div class="tc-line next">' + ((g && !g.ok && g.label === ts.next.label)
            ? '다음 목표 — 한 번 더 도전합니다'
            : (r && r.inPlay && !r.ok ? '다음 원정 — ' : '다음 목표 — ') + ts.next.label + (ts.next.remain > 0 ? '까지 ' + ts.next.remain + 'm' : (ts.next.type === "lift" ? ' · 지나가며 열립니다' : ''))) + '</div>' +
          achLine +
          dailyLine +
          '<div class="tc-foot"><span>지난 원정 ' + (ts.recent || 0) + '회</span><span>최고 정산 ' + (ts.best || 0).toLocaleString("ko-KR") + ' G</span>' +
            (UI.retryLabel() ? '<button class="tc-retry" data-tcretry="1">' + UI.retryLabel() + '</button>' : '') +
            '<button class="tc-log" data-tclog="1">연대기</button></div>' +
          (UI.shopReady() ? '<div class="tc-tip">보급소 강화 가능 — ' + UI.shopReady() + '종</div>' : '');
        el.tripChip.classList.remove("hidden");
        if (el.hud) el.hud.classList.add("reporting");
      } else {
        el.tripChip.classList.add("hidden");
        if (el.hud) el.hud.classList.remove("reporting");
      }
    }
    UI.syncCombo();
    // 첫 원정(정산 전)에는 층 레일·연쇄 칩을 접어 화면에 남는 정보를 줄입니다.
    if (el.hud) el.hud.classList.toggle("first-trip", !(S.guide && S.guide.sale));
    if (S.coach && S.coach.until && Date.now() > S.coach.until) UI.clearCoach();
    if (el.objective) {
      const surf = S.pod.y <= D.SKY - 1;
      const full = S.cargo.length >= st.maxCargo;
      // 아직 못 찾은 승강구가 코앞이면 먼저 알려 줍니다 — 깊은 심연의 귀환 길.
      let liftHint = "";
      if (d > D.CORE_DEPTH) {
        const near = D.LIFTS.filter(l => l.abyss && !S.unlocked[l.depth] && l.row + 1 > S.pod.y && l.row + 1 - S.pod.y <= 8)
          .sort((a, b) => a.row - b.row)[0];
        if (near) liftHint = "승강구 " + near.depth + "m가 " + Math.max(5, (near.row + 1 - S.pod.y) * 5) + "m 아래 — 지나가며 해금하세요";
      }
      let txt = "", urgent = false;
      if (surf) txt = S.sellQueue ? "광물 정산 중…" : "지상 기지 · 아래로 파고들어 광물을 캐세요";
      if (S.sellQueue) urgent = true;
      if (full) { txt = "가방이 가득 찼습니다 — 지상으로 귀환하세요"; urgent = true; }
      else if (S.fuel / S.maxFuel < 0.25) { txt = "연료가 얼마 남지 않았습니다 — 귀환을 준비하세요"; urgent = true; }
      else if (!surf && liftHint) txt = liftHint;
      else if (!surf && d > D.CORE_DEPTH) {
        // 심연에서는 지층 이름 대신 '다음 등급까지'를 보여 줍니다 — HUD 지층 표시와 겹치지 않게.
        const pr = D.abyssProgress(d);
        // 목표 줄은 한눈에 읽히는 압축형 — 숫자는 등급 카드·도달 알림과 같고 수식어만 줄입니다.
        const shortRew = t => String(t || "").replace(/최대 /g, "").replace(/광물 /g, "").replace(/선체 내구 /g, "선체 ");
        txt = pr.next
          ? "심연 " + pr.next.tag + " " + pr.next.name + "까지 " + Math.max(0, pr.next.min - d) + "m · " + shortRew(pr.next.rewText)
          : "심연의 바닥 — 더 내려갈 곳이 없습니다 · 승강구로 복귀";
      }
      // 한 줄 코치 — 급한 경고나 코앞의 승강구 안내가 없을 때만 목표 줄을 대신합니다.
      let coach = false;
      const blocked = urgent || (!!liftHint && !surf);
      if (!blocked && S.note && Date.now() < S.note.until) { txt = S.note.text; coach = true; }
      else if (!blocked && S.coach && S.coach.text) { txt = S.coach.text; coach = true; }
      el.objective.textContent = txt;
      el.objective.classList.toggle("coach", coach);
      el.objective.classList.toggle("gone", !txt || (!coach && !surf && !full && S.time > 26 && d <= D.CORE_DEPTH));
    }
    // 가방 슬롯
    if (el.cargoSlots.children.length !== st.maxCargo) {
      el.cargoSlots.innerHTML = Array.from({ length: st.maxCargo }).map(() => "<i></i>").join("");
    }
    for (let i = 0; i < el.cargoSlots.children.length; i++) {
      el.cargoSlots.children[i].className = i < S.cargo.length ? "on" : "";
    }
  };

  UI.syncAll = function () { UI.syncHud(); syncSoundLabels(); };

  // ── 한 줄 코치 ────────────────────────────────────────
  // 처음 하는 동작마다 목표 줄 자리에 한 줄만 보여 주고, 가리킬 버튼을 금빛으로 맥동시킵니다.
  // key는 계정에 한 번만(S.guide, 저장됨) — 두 번째 원정부터는 다시 뜨지 않습니다.
  UI.coach = function (key, text, sel, ms) {
    if (!S.guide) S.guide = {};
    if (key && S.guide[key]) return false;
    if (key) S.guide[key] = 1;
    UI.clearCoach();
    S.coach = { key: key, text: text, sel: sel || "", until: ms ? Date.now() + ms : 0 };
    if (sel) $$(sel).forEach(e => e.classList.add("coach-target"));
    D.saveMeta();
    UI.syncHud();
    return true;
  };
  UI.clearCoach = function () {
    if (S.coach && S.coach.sel) $$(S.coach.sel).forEach(e => e.classList.remove("coach-target"));
    S.coach = null;
  };
  // 지층이 바뀌는 순간 — 좁은 화면에서는 칩에 지층 이름이 다 들어가지 않으므로
  // 목표 줄에 잠깐 지층 이름을 띄워 줍니다(토스트를 쌓지 않고 한 줄만).
  UI.layerNote = function (text) { S.note = { text: text, until: Date.now() + 4500 }; };

  UI.syncCombo = function () {
    if (!el.comboChip) return;
    const cb = S.combo || {};
    const on = cb.t > 0 && cb.n >= 3 && S.screen === "game";
    el.comboChip.classList.toggle("hidden", !on);
    if (!on) return;
    const lv = cb.mult >= 2 ? 3 : cb.mult >= 1.5 ? 2 : 1;
    el.comboChip.classList.remove("lv1", "lv2", "lv3");
    el.comboChip.classList.add("lv" + lv);
    const b = el.comboChip.querySelector("b");
    const s = el.comboChip.querySelector("span");
    const u = el.comboChip.querySelector("u");
    if (b) b.textContent = "×" + cb.mult.toFixed(1);
    if (s) s.textContent = "연쇄 " + cb.n;
    if (u) u.style.width = Math.max(0, Math.min(100, (cb.t / D.COMBO.window) * 100)).toFixed(0) + "%";
  };

  UI.comboFlash = function () {
    if (!el.comboChip) return;
    el.comboChip.classList.remove("pop");
    void el.comboChip.offsetWidth;
    el.comboChip.classList.add("pop");
  };

  function syncSoundLabels() {
    const s = D.audio.isMuted() ? "소리 꺼짐" : "소리 켜짐";
    const m = D.audio.isMusicOn() ? "음악 켜짐" : "음악 꺼짐";
    $("#btnSoundTitle").textContent = s;
    $("#btnPauseSound").textContent = s;
    $("#btnPauseMusic").textContent = m;
  }

  function armToast(d) {
    clearTimeout(d._t1); clearTimeout(d._t2);
    d.style.transition = ""; d.style.opacity = "1";
    d._t1 = setTimeout(() => { d.style.transition = "opacity .4s"; d.style.opacity = "0"; }, 2000);
    d._t2 = setTimeout(() => d.remove(), 2500);
  }

  // 토스트 — 화면에는 한 줄만 쌓입니다(지층·깊이 안내는 고정 HUD가 맡습니다).
  // 같은 key는 새 줄을 만들지 않고 내용만 갈아 끼우고, 업적 같은 good 소식은 앞으로 당깁니다.
  const toastQ = [];
  let toastCur = null, toastT1 = 0, toastT2 = 0;
  function showToast(text, kind, key, opts) {
    if (!el.toasts) return;
    clearTimeout(toastT1); clearTimeout(toastT2);
    el.toasts.innerHTML = "";
    const d = document.createElement("div");
    d.className = "toast one " + (kind || "");
    d.textContent = text;
    if (key) d.dataset.key = key;
    if (opts && opts.noQueue) d.dataset.drop = "1";   // 양보 가능한 줄 — 밀려나면 다시 세우지 않습니다.
    el.toasts.appendChild(d);
    toastCur = d;
    if (el.hud) el.hud.classList.add("toasting");
    if (D.render && D.render.measureRailOccluders) D.render.measureRailOccluders(true);
    const life = kind === "good" ? 2200 : 1850;
    toastT1 = setTimeout(() => { d.style.transition = "opacity .35s"; d.style.opacity = "0"; }, life);
    toastT2 = setTimeout(() => {
      d.remove(); if (toastCur === d) toastCur = null;
      if (el.hud && !el.toasts.firstChild) el.hud.classList.remove("toasting");
      if (D.render && D.render.measureRailOccluders) D.render.measureRailOccluders(true);
      nextToast();
    }, life + 420);
  }
  function nextToast() {
    if (toastCur || !toastQ.length) return;
    const t = toastQ.shift();
    showToast(t.text, t.kind, t.key, t.opts);
  }
  UI.toast = function (text, kind, key, opts) {
    if (!el.toasts) return;
    if (toastCur && toastCur.isConnected) {
      if ((key && toastCur.dataset.key === key) || toastCur.textContent === text) { showToast(text, kind, key, opts); return; }
      // 첫 조우 안내처럼 '지금 줄이 있으면 양보해도 되는' 소식은 큐에 쌓지 않습니다 —
      // 같은 순간에 업적·구간 소개가 겹칠 때 토스트가 5초 넘게 이어지던 자리를 끊습니다(위험은 목표 줄이 같은 문구로 알림).
      if (opts && opts.noQueue) return;
      if (kind === "good") {
        // 급한 소식이 앞으로 나올 때, 밀려난 줄은 지우지 않고 뒤에 다시 세웁니다(같은 줄이 두 번 들어가지 않게).
        // 단 밀려난 줄도 good(업적·등급)이면 다시 세우지 않습니다 — 좋은 소식이 잇따를 때 같은 업적 줄이 몇 초 뒤 다시 뜨던 자리.
        const prevKind = toastCur.className.split(" ")[2] || "info";
        if (prevKind !== "good" && !toastCur.dataset.drop && toastQ.length < 3 && !toastQ.some(t => t.text === toastCur.textContent)) toastQ.unshift({ text: toastCur.textContent, kind: prevKind, key: toastCur.dataset.key });
        showToast(text, kind, key, opts);
        return;
      }
      if (toastQ.length < 3) toastQ.push({ text: text, kind: kind, key: key, opts: opts });
      return;
    }
    showToast(text, kind, key, opts);
  };

  // 지층·등급이 바뀌면 고정 HUD 칩을 짧게 밝힙니다 — 토스트를 대신합니다.
  UI.biomeFlash = function () {
    const c = document.querySelector(".depth-chip");
    if (!c) return;
    c.classList.remove("flash"); void c.offsetWidth; c.classList.add("flash");
    clearTimeout(UI._bioT); UI._bioT = setTimeout(() => c.classList.remove("flash"), 950);
  };
  UI.gradeFlash = function () {
    const c = document.querySelector(".depth-chip");
    if (!c) return;
    c.classList.remove("grade-flash"); void c.offsetWidth; c.classList.add("grade-flash");
    clearTimeout(UI._grT); UI._grT = setTimeout(() => c.classList.remove("grade-flash"), 1400);
  };

  // 계약 인장 획득 배너 — 유물 배너와 같은 자리, 계약 색으로.
  // 도장이 찍히는 순간: 화면 섬광 + 충격파 + 파편이 함께 터집니다.
  UI.sealBanner = function (seal) {
    const b = $("#sealBanner");
    if (!b || !seal) return;
    b.style.setProperty("--rc", seal.color);
    const n = b.querySelector(".rb-name");
    const l = b.querySelector(".rb-line");
    const c = b.querySelector(".rb-count");
    if (n) n.textContent = seal.name;
    if (l) l.textContent = seal.line;
    const total = Object.keys(D.CONTRACT_SEALS || {}).length;
    const got = Object.keys(S.contractSeals || {}).length;
    if (c) c.textContent = "인장 " + got + " / " + total + " · 영구 보상";
    b.classList.remove("hidden");
    b.classList.remove("show");
    void b.offsetWidth;
    b.classList.add("show");
    const fx = $("#sealFx");
    if (fx) {
      let sparks = "";
      for (let i = 0; i < 12; i++) sparks += '<i class="sf-spark" style="--a:' + (i * 30) + 'deg;--d:' + (i % 3) * 40 + 'ms"></i>';
      fx.innerHTML = '<span class="sf-flash"></span><span class="sf-ring"></span><span class="sf-ring b"></span>' + sparks;
      fx.style.setProperty("--rc", seal.color);
      fx.classList.remove("hidden", "run");
      void fx.offsetWidth;
      fx.classList.add("run");
      clearTimeout(UI._sfT);
      UI._sfT = setTimeout(() => { fx.classList.add("hidden"); fx.classList.remove("run"); }, 1150);
    }
    D.audio.seal();
    if (el.toasts) el.toasts.classList.add("muted");
    clearTimeout(UI._slT);
    UI._slT = setTimeout(() => {
      b.classList.remove("show"); b.classList.add("hidden");
      if (el.toasts) el.toasts.classList.remove("muted");
    }, 3100);
  };

  // 업적 토스트 — 같은 순간의 다른 소식(한 바퀴 등)은 `extra`로 한 줄에 덧붙입니다.
  UI.achieve = function (id, extra) {
    const a = D.ACHIEVEMENTS.find(x => x.id === id);
    if (!a) return;
    UI.toast("업적 달성 — " + a.name + (extra ? " · " + extra : ""), "good");
    D.audio.upgrade();
    D.saveMeta();
  };

  // 심연의 바닥 — 계정당 한 번 지나가는 배너. 더 내려갈 곳이 없다는 것을 화면이 직접 말합니다.
  UI.bottomBanner = function () {
    const b = $("#bottomCard");
    if (!b) return;
    const d = $("#bottomDepth");
    if (d) d.textContent = D.BOTTOM_DEPTH + "m";
    b.classList.remove("hidden", "show");
    void b.offsetWidth;
    b.classList.add("show");
    clearTimeout(UI._bcT);
    UI._bcT = setTimeout(() => { b.classList.remove("show"); b.classList.add("hidden"); }, 3600);
  };

  // ── 상점 렌더 ────────────────────────────────────────
  function renderShop() {
    $("#shopGold").textContent = Math.floor(S.gold).toLocaleString("ko-KR");
    const box = $("#shopBody");
    box.innerHTML = D.UPGRADES.map(u => {
      const lvl = D.upLvl(u.id);
      const maxed = lvl >= u.levels.length;
      const cost = maxed ? 0 : u.cost[lvl - 1];
      const can = !maxed && S.gold >= cost;
      const pips = u.levels.map((_, i) => '<i class="' + (i < lvl ? "on" : "") + '"></i>').join("");
      const nowTxt = D.upNowText(u.id);
      const nextTxt = maxed ? "" : D.upNoteText(u.id, lvl + 1);
      return '<div class="up-card ' + (maxed ? "max" : "") + '">' +
        '<span class="up-ico">' + ICONS[u.icon] + '</span>' +
        '<div class="up-main">' +
          '<div class="up-name">' + u.name + '</div>' +
          '<div class="up-pips">' + pips + '</div>' +
          '<div class="up-eff"><em>지금</em> ' + nowTxt +
            (maxed ? ' <span class="maxed-tag">최대</span>' : ' <span class="to">→</span> ' + nextTxt) + '</div>' +
        '</div>' +
        '<div class="up-buy">' + (maxed ? '<span class="maxed">최대</span>' :
          '<button data-up="' + u.id + '" ' + (can ? "" : "disabled") + '><span class="coin" style="width:11px;height:11px"></span><span class="cost">' + cost.toLocaleString("ko-KR") + '</span></button>') +
        '</div></div>';
    }).join("");
    // 각성한 유물 — 지금 내 수치
    const ownedRelics = D.RELICS.filter(r => S.relicsOwned && S.relicsOwned[r.id]);
    const ownedAbyss = D.ABYSS_RELICS.filter(r => S.relicsOwned && S.relicsOwned[r.id]);
    const rrow = r => '<div class="rs-row"><i style="background:' + r.color + '"></i><b>' + r.name + '</b><span>' + (D.relicNow(r.id) || "") + '</span></div>';
    const setRows = D.RELIC_SETS.map(s => {
      const n = D.setCount(s);
      if (!n) return "";
      const on = n >= s.members.length;
      return '<div class="rs-set ' + (on ? "on" : "") + '"><i style="background:' + s.color + '"></i><b>' + s.name + '</b><span>' + n + ' / ' + s.members.length + (on ? " · 발동" : "") + '</span></div>';
    }).join("");
    box.innerHTML += '<div class="relic-strip">' +
      '<div class="rs-head">각성한 유물 <b>' + ownedRelics.length + ' / ' + D.RELICS.length + '</b>' +
      (ownedAbyss.length ? '<b class="rs-ab">심연 ' + ownedAbyss.length + ' / ' + D.ABYSS_RELICS.length + '</b>' : '') +
      '<span>지금 내 수치</span></div>' +
      ((ownedRelics.length || ownedAbyss.length) ?
        ownedRelics.map(rrow).join("") +
        (ownedAbyss.length ? '<div class="rs-sub">심연 유물</div>' + ownedAbyss.map(rrow).join("") : '') +
        (setRows ? '<div class="rs-sub">유물 세트</div>' + setRows : '')
        : '<div class="rs-empty">유물 금고를 열면 그 힘이 영구히 각성합니다 — 고대 코어층 415m 아래</div>') +
      '</div>';
    // 심연 강화 — 500m 코어를 깬 뒤 열립니다.
    const aun = D.abyssUnlocked();
    let abHtml = '<div class="abyss-strip">' +
      '<div class="as-head"><span>심연 강화</span>' +
      (aun ? '<em>심연 ' + (S.abyssBest || 0) + 'm · ' + D.abyssGrade(S.abyssBest || 0).tag +
             (D.abyssValuePct(S.abyssBest || 0) ? ' · 광물 +' + D.abyssValuePct(S.abyssBest || 0) + '%' : '') + '</em>'
           : '<em>500m 코어를 깨면 열립니다</em>') + '</div>';
    if (aun) {
      abHtml += D.ABYSS_UPGRADES.map(u => {
        const lv = D.aupLvl(u.id);
        const maxed = lv >= u.cost.length;
        const cost = maxed ? 0 : u.cost[lv];
        const can = !maxed && S.gold >= cost;
        const pips = u.cost.map((_, i) => '<i class="' + (i < lv ? "on" : "") + '"></i>').join("");
        return '<div class="aup-row">' +
          '<span class="aup-ico">' + ICONS[u.icon] + '</span>' +
          '<div class="aup-main"><div class="aup-name">' + u.name + '</div>' +
            '<div class="aup-eff">' + (lv ? D.aupNoteText(u.id, lv) : "미장착") +
            (maxed ? ' <span class="maxed-tag">최대</span>' : ' <span class="to">→</span> ' + D.aupNoteText(u.id, lv + 1)) + '</div></div>' +
          '<div class="aup-pips">' + pips + '</div>' +
          '<button data-aup="' + u.id + '" ' + (can ? "" : "disabled") + '>' +
            (maxed ? '최대' : '<span class="coin" style="width:10px;height:10px"></span>' + cost.toLocaleString("ko-KR")) + '</button>' +
          '</div>';
      }).join("");
    } else {
      abHtml += '<div class="as-lock">태양의 심장을 파내면 심연 드릴·탱크·장갑이 열립니다</div>';
    }
    abHtml += '</div>';
    box.innerHTML += abHtml;
    const lines = ["“연료는 공짜일세. 장비는 안 그렇지.”", "“드릴이 울면 광맥이 가까운 거야.”", "“깊이 들어갈수록 한 번 더 생각하게 되지.”", "“승강구를 찾으면 목숨이 하나 늘어나는 셈이야.”"];
    $("#shopLine").textContent = pickShopLine(lines);
    const rn = $("#shopRelicNote");
    if (rn) rn.textContent = "각성한 유물 " + D.relicCount() + "/" + D.RELICS.length;
  }
  UI.renderShop = renderShop;

  // 상인 대사 — 깊이·유물·현재 상태에 반응합니다.
  function pickShopLine(fallback) {
    const best = S.best || 0;
    const tier = best >= 500 ? 4 : best >= 300 ? 3 : best >= 180 ? 2 : best >= 80 ? 1 : 0;
    const sets = [
      ["“처음이지? 연료는 공짜일세. 장비는 안 그렇지.”", "“드릴이 울면 광맥이 가까운 거야.”", "“올라오는 길도 연료를 먹는다네.”"],
      ["“100m 아래는 아직 봄날이야. 장비를 튼튼히 해 두게.”", "“은색 광맥을 보면 주저 말고 캐게.”", "“연료가 3분의 1이면 돌아올 때라네.”"],
      ["“자수정 맥까지 왔다면 제법인걸. 이제 폭약이 필요해.”", "“깊은 곳에선 욕심이 화물을 삼키지.”", "“승강구를 찾아 두면 목숨이 하나 늘지.”"],
      ["“용암 지대는 봄날이 아닐세. 장갑을 두르게.”", "“불티가 날리면 열기야. 선체가 익기 전에 나오게.”", "“루비는 값이 좋지. 대신 돌아오는 길이 길어.”"],
      ["“고대 코어층까지 갔다 왔나? 광부라면 한자리 하겠군.”", "“유물은 팔 수도 있지만, 지니고 있으면 힘이 되지.”", "“태양의 심장은 세 번이야. 세 번 울리면 열린다네.”"]
    ];
    let lines = sets[tier].slice();
    const rn = D.relicCount();
    if (rn > 0) lines.push("“각성한 유물 " + rn + "개라… 몸에서 힘이 흐르는 게 보이는군.”");
    if (S.cargo && S.cargo.length) lines.push("“가방이 무겁군. 정산부터 하고 오게.”");
    if (S.daily) lines.push("“오늘의 시련인가? 지반이 심술궂더군.”");
    if (S.pod && S.pod.hp < S.pod.maxHp * 0.5) lines.push("“선체가 성한 게 아니야. 조금 쉬다 가지.”");
    const seed = (S.digs || 0) + (S.trips || 0) * 3 + (S.relics || 0) * 5 + best;
    if (!lines.length) return (fallback || [""])[0];
    return lines[Math.abs(seed) % lines.length];
  }

  // ── 도감 ─────────────────────────────────────────────
  function renderCodex(tab) {
    const box = $("#codexBody");
    $$("#codexTabs .tab").forEach(x => x.classList.toggle("on", x.dataset.tab === tab));
    const found = Object.keys(S.codex.ore || {}).length;
    if (tab === "ore") {
      box.innerHTML = '<div class="cx-grid">' + D.ORES.map(o => {
        const got = S.codex.ore && S.codex.ore[o.id];
        return '<div class="cx-card ' + (got ? "" : "locked") + '">' +
          '<span class="cx-art"><canvas width="40" height="40" data-gem="' + o.id + '"></canvas></span>' +
          '<div><div class="cx-name">' + (got ? o.name : "???") + '</div>' +
          '<div class="cx-desc">' + (got ? (o.abyss ? (o.from > 500 ? o.from + "m 아래 심연" : "500m 아래 심연") : o.from + "~" + o.to + "m") : (o.abyss ? (o.from > 500 ? o.from + "m 아래 심연" : "500m 아래 심연") : "아직 캐지 못했습니다")) + '</div>' +
          '<div class="cx-val">' + (got ? o.value.toLocaleString("ko-KR") + " G" : "") + '</div></div></div>';
      }).join("") + '</div>';
      box.querySelectorAll("canvas[data-gem]").forEach(cv => {
        const o = D.ORES.find(x => x.id === cv.dataset.gem);
        const ctx = cv.getContext("2d");
        ctx.clearRect(0, 0, 40, 40);
        D.render.drawGem(ctx, o, 20, 20, 32, S.codex.ore[o.id] ? 1 : 0.18);
      });
      void found;
    } else if (tab === "relic") {
      const owned = D.relicCount();
      const aowned = D.abyssRelicCount();
      const setCard = s => {
        const n = D.setCount(s), on = n >= s.members.length;
        return '<div class="cx-set' + (on ? " on" : "") + '" style="--sc:' + s.color + '">' +
          '<div class="cs-head"><b>' + s.name + '</b><em>' + (on ? "발동 중" : n + " / " + s.members.length) + '</em></div>' +
          '<div class="cs-mem">' + s.members.map(id => {
            const r = D.relicById(id);
            const got = D.hasRelic(id);
            return '<i class="' + (got ? "on" : "") + '">' + (got ? (r.short || r.name) : "???") + '</i>';
          }).join("") + '</div>' +
          '<div class="cs-eff">' + s.lines.join(" · ") + '</div></div>';
      };
      const row = (r, got, lockedDesc) =>
        '<div class="cx-card cx-wide ' + (got ? "" : "locked") + '">' +
        '<span class="cx-art relic" style="border-color:' + (got ? r.color : "#26464e") + '">' +
        '<i style="background:' + (got ? r.color : "#26464e") + '"></i></span>' +
        '<div><div class="cx-name">' + (got ? r.name : "???") + '</div>' +
        '<div class="cx-desc">' + (got ? r.desc : lockedDesc) + '</div>' +
        (got ? '<div class="cx-now">' + (D.relicNow(r.id) || "") + '</div>' : '') + '</div></div>';
      box.innerHTML = '<div style="font-size:11px;color:#9dbab4;margin-bottom:8px">각성 ' + owned + " / " + D.RELICS.length + ' · 유물 금고를 열면 그 힘이 영구히 남습니다</div>' +
        '<div class="cx-sub" style="border-top:0;padding-top:0;margin-top:0">유물 세트 · 같은 계열을 모두 모으면 발동합니다</div>' +
        '<div class="cx-sets">' + D.RELIC_SETS.map(setCard).join("") + '</div>' +
        '<div class="cx-grid">' + D.RELICS.map(r => row(r, S.relicsOwned && S.relicsOwned[r.id], "미발견 — 고대 코어층 금고")).join("") + '</div>' +
        '<div class="cx-sub">심연 유물 · 각성 ' + aowned + " / " + D.ABYSS_RELICS.length + ' · 500m 아래 심연 금고</div>' +
        '<div class="cx-grid">' + D.ABYSS_RELICS.map(r => row(r, S.relicsOwned && S.relicsOwned[r.id], "미발견 — 심연 금고")).join("") + '</div>';
    } else if (tab === "contract") {
      const seals = S.contractSeals || {};
      const all = D.CONTRACT_SEALS || {};
      const total = Object.keys(all).length;
      const got = Object.keys(all).filter(id => seals[id]).length;
      // 인장으로만 얻은 영구 보상 — 등급·유물 보상과 섞이지 않게 이 표에서만 합산합니다.
      let bonusV = 0, bonusF = 0;
      Object.keys(all).forEach(id => { if (seals[id]) { bonusV += Math.round((all[id].value || 0) * 100); bonusF += all[id].fuel || 0; } });
      const rb = S.riskBest || {};
      const now = D.riskNow();
      box.innerHTML =
        '<div class="ct-head"><div><b>계약 인장</b><em>' + got + ' / ' + total + '</em></div>' +
        '<span>' + (bonusV > 0 || bonusF > 0 ? '영구 보상 — 광물 +' + bonusV + '% · 연료 +' + bonusF : '목표를 채운 계약에는 영구 보상이 하나씩 남습니다') + '</span></div>' +
        '<div class="ct-list">' + D.ABYSS_RISKS.map(r => {
          const s = all[r.id];
          const have = !!seals[r.id];
          const best = rb[r.id] || 0;
          const reached = best >= r.target;
          const sealLine = !s
            ? '<div class="ct-seal none">인장 없음 · 깊이 기록용 계약</div>'
            : have
              ? '<div class="ct-seal have" style="--rc:' + s.color + '"><em></em>' + s.name + ' 획득 · ' + s.line + '</div>'
              : '<div class="ct-seal miss">' + s.name + ' 미획득 — ' + s.short + '</div>';
          return '<div class="ct-card' + (r.id === now.id ? ' now' : '') + (have ? ' have' : '') + '" style="--rc:' + r.color + '">' +
            '<div class="ct-top"><b>' + r.name + '</b><span>목표 <u>' + r.target + 'm</u></span>' +
            (r.id === now.id ? '<i class="ct-now">선택 중</i>' : '') + '</div>' +
            '<div class="ct-meta">광물 ' + Math.round(r.value * 100) + '% · 위험 ' + Math.round(r.hazard * 100) + '%</div>' +
            sealLine +
            '<div class="ct-prog"><span><i style="width:' + Math.min(100, Math.round(best / r.target * 100)) + '%"></i></span><em>' + (best ? '이 계약 최고 ' + best + 'm · ' : '') + (reached ? '목표 도달' : Math.max(0, r.target - best) + 'm 남음') + '</em></div>' +
            '</div>';
        }).join('') + '</div>' +
        '<div class="ct-note">계약은 심연 승강구·정산 카드에서 바꿀 수 있습니다 · 인장은 계약마다 한 번만</div>';
    } else if (tab === "hazard") {
      box.innerHTML = '<div class="cx-grid">' + D.CODEX_HAZARD.map(h => {
        const got = S.codex.hazard && S.codex.hazard[h.id];
        return '<div class="cx-card cx-wide ' + (got ? "" : "locked") + '">' +
          '<span class="cx-art" style="font-size:18px;color:#ffcf6b">' + (got ? "!" : "?") + '</span>' +
          '<div><div class="cx-name">' + (got ? h.name : "미확인 위험") + '</div>' +
          '<div class="cx-desc">' + (got ? h.desc : "더 깊이 내려가면 마주칩니다") + '</div></div></div>';
      }).join("") + '</div>';
    } else if (tab === "biome") {
      const abyssCol = ["#c9a56e", "#9a6bff", "#ff7a2a", "#d47bff", "#8fa8b8"];
      box.innerHTML = '<div class="cx-grid">' + D.BIOMES.slice(0, 5).map(b => {
        const got = S.codex.biome && S.codex.biome[b.id];
        return '<div class="cx-card cx-wide ' + (got ? "" : "locked") + '">' +
          '<span class="cx-art" style="background:' + b.dirt[1] + '"></span>' +
          '<div><div class="cx-name">' + b.from + "~" + b.to + "m · " + (got ? b.name : "미탐사 지층") + '</div>' +
          '<div class="cx-desc">' + (got ? b.name + " — 이곳의 광맥을 기록했습니다." : "아직 도달하지 못했습니다") + '</div></div></div>';
      }).join("") + '</div>' +
        '<div class="cx-sub">심연 지층 · 500m 아래 · 300m마다 순환 · 2000m 아래는 이름을 바꾼 변주 지층</div>' +
        '<div class="cx-grid">' + D.ABYSS_LAYERS.map((l, i) => {
          const got = S.codex.abyss && S.codex.abyss[l.id];
          const ores = D.layerOreNames(l, i).join(" · ");
          // 만난 변주만 이름 그대로— HUD·승강구·목표 줄과 같은 표(D.variantName)를 씁니다.
          // 변주마다 섞이는 위험과 **만나는 깊이**를 함께 적고, 깊은 순서로 늘어놓습니다.
          const vars = D.ABYSS_LAYER_VARIANTS.map((v, vi) => {
            if (!(S.codex.abyssVar && S.codex.abyssVar[l.id + "." + vi])) return null;
            // (지층, 변주)가 실제로 놓이는 구간을 찾아 그 구간의 위험 구성을 읽습니다.
            const ch = D.chunkForVariant(i, vi);
            if (ch < 0) return null;
            const hz = D.layerHaz(ch);
            const extra = hz.kinds.filter(k => (l.haz || []).indexOf(k) < 0).map(k => D.HAZ_NAME[k]).join(" · ");
            const at = D.depthOfRow(D.BASE_H + ch * D.ABYSS_CHUNK) + "m";
            return { ch: ch, text: D.variantName(v, l) + " (" + (extra ? extra + " · " : "") + at + ")" };
          }).filter(Boolean).sort((a, b) => a.ch - b.ch).map(x => x.text);
          return '<div class="cx-card cx-wide ' + (got ? "" : "locked") + '">' +
            '<span class="cx-art" style="background:' + (l.color || abyssCol[i % abyssCol.length]) + '"></span>' +
            '<div><div class="cx-name">' + D.abyssLayerBand(i) + ' · ' + (got ? l.name : "미탐사 지층") + '</div>' +
            '<div class="cx-desc">' + (got ? l.desc + " · 위험: " + l.danger + " · 광물: " + ores : "아직 도달하지 못했습니다") + '</div>' +
            (vars.length ? '<div class="cx-var">변주 — ' + vars.join(" · ") + '</div>' : '') + '</div></div>';
        }).join("") + '</div>' +
        // 변주 8종은 실제로 만날 수 있는 것만 사실대로 적습니다.
        // 2040m부터 300m마다 변주 8종이 차례로 놓여 5000m 안에서 8종을 모두 만날 수 있습니다.
        (function () {
          const rv = D.reachableVariants();
          if (!rv.unused.length) {
            return '<div class="cx-sub">변주 ' + D.ABYSS_LAYER_VARIANTS.length + '종 모두 만날 수 있습니다 — ' +
              D.ABYSS_VARIANT_FROM + 'm부터 300m마다 한 종씩</div>';
          }
          return '<div class="cx-sub">변주 ' + D.ABYSS_LAYER_VARIANTS.length + '종 중 ' + D.BOTTOM_DEPTH +
            'm까지 닿는 것은 ' + rv.used.map(i => D.ABYSS_LAYER_VARIANTS[i].prefix).join("·") + ' ' + rv.used.length +
            '종 · 나머지 ' + rv.unused.length + '종은 이번 심연 범위 밖(미개방)</div>';
        })() +
        '<div class="cx-sub">최심부 · ' + D.BOTTOM_DEPTH + 'm 심연의 바닥 — ' + D.deepOreNames().join(" · ") + '</div>';
    } else {
      const got = D.ACHIEVEMENTS.filter(a => S.ach[a.id]).length;
      // 달성률이 낮게 느껴지는 초반에도 다음 한 걸음이 보이게, 가장 가까운 업적 두 개를 머리에 적습니다.
      const near = (D.nearAch ? D.nearAch(2) : []).map(a => a.name + ' <em style="font-style:normal;color:#8ff0cf">' + a.rem + ' 남음</em>').join(' · ');
      // 업적 정리 — 다섯 묶음으로 나눠 묶음별 달성 수를 함께 보여 줍니다.
      const cats = D.ACH_CATS || ["업적"];
      const rows = cats.map(cat => {
        const list = D.ACHIEVEMENTS.filter(a => (a.cat || cats[0]) === cat);
        if (!list.length) return "";
        const n = list.filter(a => S.ach[a.id]).length;
        return '<div class="ach-cat"><b>' + cat + '</b><span>' + n + " / " + list.length + '</span></div>' +
          list.map(a => '<div class="ach-row ' + (S.ach[a.id] ? "on" : "") + '"><i class="ach-badge"></i><div>' + a.name +
            '<div style="font-size:10px;color:#9dbab4">' + a.desc + '</div></div><span>' + (S.ach[a.id] ? "달성" : "") + '</span></div>').join("");
      }).join("");
      box.innerHTML = '<div style="font-size:11px;color:#9dbab4;margin-bottom:8px">달성 ' + got + " / " + D.ACHIEVEMENTS.length + '</div>' + (near ? '<div class="ach-next">다음 업적 — ' + near + '</div>' : '') + rows;
    }
  }
  UI.renderCodex = renderCodex;

  UI.openLift = function (depth) {
    UI.liftAt = depth;
    S.paused = true;
    UI.showScreen("lift");
  };

  // 승강구 목록의 높이를 '행 높이 + 간격'의 배수로 맞춥니다.
  // 목록의 모든 자식(행·목록 머리)이 같은 47px 칸에 gap 8px로 놓이므로, 높이를 n칸 + 아래 22px(페이드 안의 다음 행 미리보기)로
  // 자르면 스냅으로 멈춘 어느 위치에서든 위·아래 모두 행 경계에 닿습니다(반쯤 잘린 행 0).
  function fitLiftBody() {
    const box = el.liftBody;
    if (!box) return;
    box.style.height = "";
    box.style.flex = "";
    const avail = box.clientHeight;
    if (!avail) return;
    if (box.scrollHeight <= avail + 1) return;   // 목록이 짧으면 그대로(스크롤 없음)
    const kids = box.children;
    if (kids.length < 2) return;
    const pitch = kids[1].offsetTop - kids[0].offsetTop;
    if (pitch < 20) return;
    const n = Math.floor((avail - 42) / pitch);   // 위 20px + 아래 22px를 뺀 만큼의 행 수
    if (n < 1) return;
    const h = 20 + n * pitch + 22;
    if (h >= avail - 2) return;
    box.style.height = h + "px";
    box.style.flex = "0 0 auto";
  }
  UI.fitLiftBody = fitLiftBody;
  // 화면을 돌리거나 창을 키워도 같은 규칙으로 다시 맞춥니다.
  function refit() { if (UI.screen === "lift") fitLiftBody(); }
  window.addEventListener("resize", refit);
  if (window.screen && window.screen.orientation) window.screen.orientation.addEventListener("change", refit);

  function renderLift(cur) {
    $("#liftSub").textContent = cur ? "현재 " + cur + "m · 해금한 지점으로 이동" : "";
    UI.renderRisk();
    const box = el.liftBody;
    const rows = [];
    rows.push('<button class="lift-row surface" data-go="0"><span class="lr-main"><span class="lr-depth">지상 기지</span><span class="lr-tag">0m · 정산·보급</span></span><span>▲</span></button>');
    // 깊이대 묶음 머리 — 5000m까지 늘어난 승강구 목록을 한눈에 훑도록.
    let bandNow = "";
    D.LIFTS.forEach(l => {
      // 해금했더라도 이번 지형에 아직 만들어지지 않은 깊이는 목록에 올리지 않습니다(새 채굴 시작 직후).
      if (!S.unlocked[l.depth] || !l.placed) return;
      const band = l.abyss ? D.liftBand(l.depth) : null;
      if (band && band.name !== bandNow) {
        bandNow = band.name;
        rows.push('<div class="lift-band">' + band.name + '</div>');
      }
      const area = l.abyss ? D.abyssLayerAt(l.depth).name : D.biomeAt(l.depth).name;
      // 그 구간의 대표 위험을 한 줄로 병기 — 변주 구간은 변주가 섞는 위험, 원래 지층은 주 위험.
      const hz = l.abyss ? D.liftHazText(l.depth) : "";
      // 변주 구간은 지도와 같은 변주 색 점으로 묶어, 목록만 보고도 어느 변주인지 구분되게 합니다.
      const vi = l.abyss ? D.abyssLayerAt(l.depth).variantIdx : undefined;
      const dot = (vi !== undefined && vi >= 0)
        ? '<i class="lr-dot" style="background:' + (D.ABYSS_LAYER_VARIANTS[vi] || {}).tint + '"></i>' : "";
      rows.push('<button class="lift-row ' + (l.depth === cur ? "cur" : "") + '" data-go="' + l.depth + '"><span class="lr-main">' + dot + '<span class="lr-depth">' + l.depth + 'm</span><span class="lr-tag">' + area + '</span>' + (hz ? '<span class="lr-sep">·</span><span class="lr-haz">' + hz + '</span>' : '') + '</span><span>' + (l.depth === cur ? "현재" : "이동") + '</span></button>');
    });
    box.innerHTML = rows.join("");
    // 행 경계에 맞춰 높이를 맞춥니다 — 어느 위치에서 멈춰도 반쯤 걸친 행이 보이지 않도록.
    fitLiftBody();
    box.querySelectorAll("[data-go]").forEach(b => {
      b.onclick = () => {
        const d = +b.dataset.go;
        D.audio.click();
        S.paused = false;
        UI.showScreen("game");
        D.liftTravel(d);
      };
    });
  }

  // ── 오늘의 시련 ──────────────────────────────────────
  function renderDaily() {
    const mods = D.dailyMods();
    const d = new Date();
    $("#dailyDate").textContent = d.getFullYear() + "년 " + (d.getMonth() + 1) + "월 " + d.getDate() + "일 · 매일 바뀝니다";
    $("#dailyMods").innerHTML = mods.list.map(m => '<div class="mod-card"><b>' + m.name + '</b><span>' + m.desc + '</span></div>').join("");
    const rec = D.dailyRecord ? D.dailyRecord() : { depth: 0, gold: 0, combo: 1, trips: 0 };
    if ($("#dailyBest")) $("#dailyBest").textContent = rec.depth + "m";
    if ($("#dailyTrips")) $("#dailyTrips").textContent = rec.trips || 0;
    if ($("#drDepth")) $("#drDepth").textContent = rec.depth + "m";
    if ($("#drGold")) $("#drGold").textContent = (rec.gold || 0).toLocaleString("ko-KR") + " G";
    if ($("#drCombo")) $("#drCombo").textContent = "×" + (rec.combo || 1).toFixed(1);
    if ($("#dailyTier")) {
      const line = rec.depth >= 400 ? "심장부까지 닿았습니다. 대단한 기록입니다."
        : rec.depth >= 300 ? "용암층을 뚫었습니다. 조금만 더."
        : rec.depth >= 200 ? "자수정 맥까지. 내일은 더 깊이."
        : rec.depth >= 100 ? "석회 동굴 돌파. 장비를 올릴 때입니다."
        : rec.trips ? "첫 기록을 남겼습니다." : "아직 기록이 없습니다 — 첫 원정을 시작해 보세요.";
      $("#dailyTier").textContent = line;
    }
  }

  // 정산 카드의 한 탭 동선 — 마지막 승강구로 바로 다시 내려갑니다.
  UI.retryLabel = function () {
    if (!S.tripSummary || !D.abyssUnlocked()) return "";
    const ts = S.tripSummary;
    const lifts = D.LIFTS.filter(l => l.abyss && l.placed && S.unlocked && S.unlocked[l.depth]).sort((a, b) => b.depth - a.depth);
    if (!lifts.length) return "";
    if (ts.risk && ts.risk.inPlay && !ts.risk.ok) return "재도전 — " + ts.risk.target + "m";
    return "다시 내려가기 — " + lifts[0].depth + "m";
  };
  UI.retryDescent = function () {
    if (!S.tripSummary) return;
    const ts = S.tripSummary;
    if (D.ensureAbyssLifts) D.ensureAbyssLifts();
    const lifts = D.LIFTS.filter(l => l.abyss && l.placed && S.unlocked && S.unlocked[l.depth]).sort((a, b) => b.depth - a.depth);
    if (!lifts.length) return;
    // 실패한 계약은 그 계약 목표에 가장 가까운 승강구로.
    let lift = lifts[0];
    if (ts.risk && ts.risk.inPlay && !ts.risk.ok) {
      lift = lifts.slice().sort((a, b) => Math.abs(a.depth - ts.risk.target) - Math.abs(b.depth - ts.risk.target))[0];
    }
    S.tripSummary = null;
    UI.syncHud();
    D.audio.click();
    if (S.screen !== "game") UI.showScreen("game");
    S.paused = false;
    D.liftTravel(lift.depth);
  };
  // 지금 골드로 바로 살 수 있는 강화 수 — 정산 카드의 짧은 안내.
  UI.shopReady = function () {
    let n = 0;
    D.UPGRADES.forEach(u => {
      const lv = D.upLvl(u.id);
      if (lv < u.levels.length && S.gold >= u.cost[lv - 1]) n++;
    });
    D.ABYSS_UPGRADES.forEach(u => {
      const lv = S.upgrades[u.id] || 0;
      if (D.abyssUnlocked() && lv < u.cost.length && S.gold >= u.cost[lv]) n++;
    });
    return n;
  };

  // ── 원정 연대기 ─────────────────────────────────────
  function fmtWhen(t) {
    const d = new Date(t || Date.now());
    const p = n => (n < 10 ? "0" + n : "" + n);
    return (d.getMonth() + 1) + "." + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
  }
  // 연대기의 모든 숫자는 여기 한 곳에서 계산합니다 — 헤더·요약 타일·최고 배지가 같은 값을 봅니다.
  UI.chronStats = function () {
    const log = S.tripLog || [];
    let tot = 0, deep = 0, okN = 0, logBest = 0;
    log.forEach(e => {
      tot += e.g || 0;
      deep = Math.max(deep, e.d || 0);
      if (e.ok) okN++;
      logBest = Math.max(logBest, e.g || 0);
    });
    const best = Math.max(S.bestTripGold || 0, logBest);
    let bestIdx = -1;
    if (best > 0) for (let i = 0; i < log.length; i++) if ((log[i].g || 0) === best) { bestIdx = i; break; }
    return { log: log, n: log.length, tot: tot, avg: log.length ? Math.round(tot / log.length) : 0,
      deep: deep, okN: okN, best: best, bestIdx: bestIdx };
  };
  UI.renderChronicle = function () {
    const box = $("#chronList");
    if (!box) return;
    const st = UI.chronStats();
    const log = st.log;
    const sub = $("#chronSub");
    if (sub) sub.textContent = st.n
      ? "최근 " + st.n + "회 · 최고 정산 " + st.best.toLocaleString("ko-KR") + " G"
      : "아직 기록이 없습니다";
    const sum = $("#chronSummary");
    if (sum) {
      if (!st.n) sum.innerHTML = "";
      else {
        sum.innerHTML = '<div><b>' + st.tot.toLocaleString("ko-KR") + ' G</b><span>최근 합계</span></div>' +
          '<div><b>' + st.avg.toLocaleString("ko-KR") + ' G</b><span>평균 정산</span></div>' +
          '<div><b>' + st.deep + 'm</b><span>최고 깊이</span></div>' +
          '<div><b>' + st.okN + ' / ' + st.n + '</b><span>계약 달성</span></div>';
      }
    }
    if (!st.n) {
      box.innerHTML = '<p class="chron-empty">지상으로 돌아와 광물을 정산하면 첫 기록이 남습니다.</p>';
      return;
    }
    // 밀도 — 최근 3회만 계약 상태를 글자로, 그 아래는 점 하나로 낮춥니다.
    box.innerHTML = log.map((e, i) => {
      const r = D.riskMeta(e.r || "std");
      const rec = st.bestIdx === i;
      const dim = i >= 3;
      const riskTxt = dim
        ? '<span class="cr-risk dim" style="--rc:' + r.color + '"><i></i>' + r.name + '</span>'
        : '<span class="cr-risk" style="--rc:' + r.color + '"><i></i>' + r.name + (e.ok ? " 달성" : " 미달") + '</span>';
      const w = fmtWhen(e.at).split(" ");
      return '<div class="chron-row' + (i === 0 ? " now" : "") + (dim ? " old" : "") + (rec && dim ? " rec" : "") + '">' +
        '<div class="cr-top"><span class="cr-when">' + w[0] + '<em>' + (w[1] || "") + '</em></span>' +
        '<span class="cr-gold">+' + (e.g || 0).toLocaleString("ko-KR") + ' G' + (rec ? '<i>최고</i>' : '') + '</span></div>' +
        '<div class="cr-bot"><span class="cr-depth"><b>' + (e.d || 0) + '</b>m</span>' + riskTxt + '</div>' +
        '</div>';
    }).join("");
  };
  UI.openChronicle = function () {
    if (S.tripSummary) { S.tripSummary.t = 0; UI.syncHud(); }
    UI.chronFrom = (UI.screen === "game") ? "game" : "pause";
    S.paused = true;
    D.audio.click();
    UI.showScreen("chronicle");
  };

  // ── 심연 계약(위험 등급) ─────────────────────────────
  // 진입 전에 고르는 위험 등급 — 광물 가치·위험 밀도·목표가 함께 바뀝니다.
  function riskChipsHTML() {
    const cur = S.riskId || "std";
    return '<div class="rk-head">심연 계약 <span>목표와 광물 값이 다릅니다 — 하나를 고르세요</span></div><div class="rk-chips">' +
      D.ABYSS_RISKS.map(r =>
        '<button class="rk-chip' + (r.id === cur ? " on" : "") + '" data-risk="' + r.id + '" style="--rc:' + r.color + '">' +
        (D.CONTRACT_SEALS[r.id] && S.contractSeals && S.contractSeals[r.id] ? '<u class="rk-seal" title="계약 인장 획득">◆</u>' : '') +
        '<b>' + r.name + '</b><span>' + r.desc + '</span><em>목표 ' + r.target + 'm</em>' +
        '<u class="rk-pick">' + (r.id === cur ? "✓ 선택됨" : "선택") + '</u></button>'
      ).join("") + '</div>';
  }
  UI.renderRisk = function () {
    [el.abyssRisk, el.liftRisk].forEach(box => {
      if (!box) return;
      box.innerHTML = riskChipsHTML();
      box.querySelectorAll("[data-risk]").forEach(b => { b.onclick = e => { e.preventDefault(); UI.setRisk(b.dataset.risk); }; });
    });
  };
  UI.setRisk = function (id) {
    const r = D.riskMeta(id);
    if (S.riskId === id) { UI.renderRisk(); return; }
    S.riskId = id;
    if (S.trip && S.trip.active) S.trip.riskId = id;
    D.saveMeta();
    if (D.audio && D.audio.click) D.audio.click();
    if (S.screen === "lift") S.paused = true;
    UI.renderRisk();
    // 고른 계약의 BGM 변주로 바로 바꿉니다(심연에 있을 때만).
    if (S.pod && D.podDepth() > D.CORE_DEPTH) D.audio.bgm(D.riskMood(id));
    const go = $("#btnAbyssGo");
    if (go) go.textContent = r.name + " 계약으로 내려간다";
    UI.toast(r.tag + " — " + r.desc + " · 목표 " + r.target + "m", "info", "risk");
  };

  // ── 심연 안내/진입 ─────────────────────────────────
  // 첫 화면은 계약 3버튼 → 자세한 지층·승강구·등급은 탭으로 나눠 빽빽함을 덜었습니다.
  let abTab = "layer";
  function abTabBody() {
    if (abTab === "lift") {
      const lifts = D.LIFTS.filter(l => l.abyss);
      const groups = D.LIFT_BANDS.map(b => ({ b: b, list: lifts.filter(l => D.liftBand(l.depth) === b) })).filter(g => g.list.length);
      return '<div class="al-head">한 번 찾으면 바로 오르내립니다 — 한 구간씩 내려가고 돌아오세요</div>' +
        groups.map(g => {
          const on = g.list.filter(l => S.unlocked && S.unlocked[l.depth]).length;
          const d0 = g.list[0].depth, d1 = g.list[g.list.length - 1].depth;
          const range = d0 === d1 ? d0 + "m" : d0 + " ~ " + d1 + "m" + (g.list.length > 2 ? " · " + (g.list[1].depth - d0) + "m마다" : "");
          return '<div class="al-group"><div class="ag-head"><b>' + g.b.name + '</b><span>' + range + ' · ' + on + ' / ' + g.list.length + ' 해금</span></div>' +
            '<div class="al-rows">' + g.list.map(l => {
              const u = S.unlocked && S.unlocked[l.depth];
              return '<span class="al-chip' + (u ? " on" : "") + '">' + l.depth + 'm' + (u ? " · 해금" : "") + '</span>';
            }).join("") + '</div></div>';
        }).join("") +
        '<div class="al-note">마지막 승강구는 ' + D.BOTTOM_DEPTH + 'm — 심연의 바닥입니다</div>';
    }
    if (abTab === "grade") {
      const best = S.abyssBest || 0;
      return '<div class="abyss-grades">' + D.ABYSS_GRADES.map(g =>
        '<div class="ab-grade' + (best >= g.min ? " on" : "") + '">' +
        '<b>' + g.tag + '</b><span>' + g.min + 'm</span><em>' + (g.rewText || g.name) + '</em></div>'
      ).join("") + '</div>';
    }
    return '<div class="abyss-layers">' + D.ABYSS_LAYERS.map((l, i) => {
      const names = D.layerOreNames(l, i);
      return '<div class="ab-layer"><i style="background:' + l.color + '"></i>' +
        '<div class="al-txt"><b>' + (i + 1) + '구간 · ' + l.name + '</b>' +
        '<span class="al-danger">위험 ' + l.danger + '</span>' +
        '<span class="al-ore">광물 ' + names.slice(0, 2).join(" · ") + (names.length > 2 ? ' 외 ' + (names.length - 2) : '') + '</span></div></div>';
    }).join("") + '</div>' +
      '<div class="al-note">2000m 아래 변주는 위험이 하나씩 섞입니다 — ' + (function () {
        const rv = D.reachableVariants();
        if (!rv.unused.length) return '변주 ' + rv.used.length + '종 모두 만날 수 있습니다(' + D.ABYSS_VARIANT_FROM + 'm부터 300m마다)';
        return D.BOTTOM_DEPTH + 'm까지는 ' + rv.used.map(i => D.ABYSS_LAYER_VARIANTS[i].prefix).join("·") + ' ' + rv.used.length + '종, 나머지 ' + rv.unused.length + '종은 미개방';
      })() + ' · ' + D.BOTTOM_DEPTH + 'm에서 심연이 끝납니다</div>';
  }
  function renderAbyssIntro() {
    UI.renderRisk();
    const tabs = $("#abyssTabs");
    if (tabs) tabs.querySelectorAll("[data-ab]").forEach(b => b.classList.toggle("on", b.dataset.ab === abTab));
    const body = $("#abyssTabBody");
    if (body) body.innerHTML = abTabBody();
    const go = $("#btnAbyssGo");
    if (go) go.textContent = D.riskNow().name + " 계약으로 내려간다";
  }
  UI.renderAbyssIntro = renderAbyssIntro;

  UI.enterAbyss = function () {
    S.screen = "game";
    S.paused = false;
    // 코어가 깨질 때의 잔상이 심연에서 다시 터지지 않게 정리합니다.
    S.coreFx = 0; S.coreFxT = 0;
    // 심연 진입 정비 — 연료·선체·폭약을 만충하고 내려갑니다.
    S.fuel = S.maxFuel;
    if (S.pod) S.pod.hp = S.pod.maxHp;
    S.dyn = D.statsFor().dynMax;
    S.beacons = S.beaconMax || 1;
    D.ensureAbyss();
    if (D.snapCam) D.snapCam();
    D.audio.bgm(D.riskMood(S.riskId));
    UI.showScreen("game");
    UI.syncAll();
    UI.toast("심연이 열렸습니다 — 정비 완료, 아래로 내려가세요", "good");
    // 처음 내려갈 때만 — 화면에 심연 타이틀을 짧게 띄웁니다(코어 격파 → 심연으로 이어지는 하이라이트).
    if (S.guide && !S.guide.abyss) {
      S.guide.abyss = 1;
      D.saveMeta();
      const card = $("#abyssCard");
      if (card) {
        card.classList.remove("hidden");
        card.style.animation = "none"; void card.offsetWidth; card.style.animation = "";
        clearTimeout(UI._abT);
        UI._abT = setTimeout(() => card.classList.add("hidden"), 2450);
      }
      D.audio.warn();
    }
  };

  // ── 구조/엔딩 ────────────────────────────────────────
  UI.showRescue = function (reason, lost) {
    const im = D.render.images.pod;
    if (im && im.src) $("#rescueArt").src = im.src;
    $("#rescueReason").textContent = reason + " — 자동 구조 장치가 작동했습니다";
    $("#rescueLoss").textContent = lost > 0 ? "화물 " + lost + "칸 손실" : "화물 손실 없음";
    S.paused = true;
    UI.showScreen("rescue");
  };

  UI.showEnding = function () {
    S.paused = true;
    // 엔딩으로 넘어가면 코어 폭발 잔상은 끝냅니다 — 심연 재개 시 다시 터지지 않게.
    S.coreFx = 0; S.coreFxT = 0;
    const art = (window.DCM_ASSETS && (window.DCM_ASSETS.key_wide || window.DCM_ASSETS.key_title)) || "assets/key_wide.webp";
    $("#scrEnding").style.setProperty("--end-art", "url('" + art + "')");
    $("#endDepth").textContent = (S.best || 500) + "m";
    $("#endGold").textContent = (S.totalGold || 0).toLocaleString("ko-KR");
    $("#endRelic").textContent = S.relics || 0;
    const ab = $("#endAbyss");
    if (ab) ab.textContent = (S.abyssBest || 500) + "m";
    UI.showScreen("ending");
  };

  // 유물 각성 배너 — 화면 중앙 금빛 카드
  // 유물 세트 완성 배너 — 유물 각성 배너가 끝난 뒤 이어서 한 번 보여 줍니다.
  UI.setBanner = function (set) {
    const b = $("#setBanner");
    if (!b) return;
    b.style.setProperty("--rc", set.color);
    const n = b.querySelector(".rb-name");
    const l = b.querySelector(".rb-line");
    if (n) n.textContent = set.name;
    if (l) l.textContent = set.tag + " — " + set.lines.join(" · ");
    clearTimeout(UI._sbT);
    UI._sbT = setTimeout(() => {
      b.classList.remove("hidden");
      b.classList.remove("show");
      void b.offsetWidth;
      b.classList.add("show");
      if (el.toasts) el.toasts.classList.add("muted");
      clearTimeout(UI._sbOff);
      UI._sbOff = setTimeout(() => {
        b.classList.remove("show");
        b.classList.add("hidden");
        if (el.toasts) el.toasts.classList.remove("muted");
      }, 2700);
    }, 1800);
  };

  UI.relicBanner = function (type, line) {
    const b = el.relicBanner;
    if (!b) return;
    b.style.setProperty("--rc", type.color);
    const n = b.querySelector(".rb-name");
    const l = b.querySelector(".rb-line");
    if (n) n.textContent = type.name;
    if (l) l.textContent = line || type.desc;
    b.classList.remove("hidden");
    b.classList.remove("show");
    void b.offsetWidth;
    b.classList.add("show");
    // 배너가 뜨는 동안 잔토스트는 잠시 숨겨 겹침을 막습니다.
    if (el.toasts) el.toasts.classList.add("muted");
    clearTimeout(UI._rbT);
    UI._rbT = setTimeout(() => {
      b.classList.remove("show");
      b.classList.add("hidden");
      const sb = document.querySelector("#setBanner");
      if (el.toasts && !(sb && sb.classList.contains("show"))) el.toasts.classList.remove("muted");
    }, 2700);
  };

  // ── 루프 ─────────────────────────────────────────────
  let last = 0, acc = 0;
  function loop(t) {
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
    last = t;
    if (S.screen === "game") {
      if (S.hitstop > 0) { S.hitstop -= dt; }
      else D.update(dt);
      if (S.grid) {
        const ts = D.render.ts();
        const shake = S.shake || 0;
        const cam = {
          x: S.cam.x + (shake ? (Math.random() - 0.5) * shake : 0),
          y: S.cam.y + (shake ? (Math.random() - 0.5) * shake : 0)
        };
        const st = Object.assign({}, S, { cam: cam, time: S.time });
        D.render.frame(st, dt);
      }
    }
    acc += dt;
    if (acc > 0.12) { acc = 0; if (S.screen === "game") UI.syncHud(); }
    UI.updateControlDanger();
    requestAnimationFrame(loop);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", UI.init);
  else UI.init();
})(window.DCM);
