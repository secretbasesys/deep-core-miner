/* 딥 코어 마이너 — 데이터 정의 */
window.DCM = window.DCM || {};
(function (D) {
  "use strict";

  D.VER = "3.6.0";
  D.W = 30;            // 가로 타일 수
  D.SKY = 4;           // 지상 위 하늘 행 수
  D.MAX_ROW = 104;     // 500m 지점 마지막 행
  D.BASE_H = 111;      // 500m 격자의 행 수 (심연 구간 시작 행)
  D.CORE_DEPTH = 500;
  D.ABYSS_CHUNK = 60;  // 심연 한 구간(60행 = 300m)
  // 심연의 바닥 — 이 아래로는 지형이 생성되지 않습니다. 더 내려갈 곳이 없는 마지막 깊이.
  D.BOTTOM_DEPTH = 5000;

  D.BIOMES = [
    {
      id: "soil", name: "햇살 토양층", from: 0, to: 90, bg: "bg_soil",
      desc: "삽이 잘 들어가는 무른 흙입니다",
      dirt: ["#6b4426", "#704729", "#664022"], rim: "#8f6134", deep: "#3b2313", rock: "#463d35",
      fog: "rgba(46,26,10,0.42)", accent: "#c98a4b", sky: "#f2a84a"
    },
    {
      id: "lime", name: "석회 동굴층", from: 90, to: 190, bg: "bg_lime",
      desc: "회색 석회가 길을 막습니다",
      dirt: ["#3f4c54", "#43515a", "#3b474f"], rim: "#6d818c", deep: "#222b31", rock: "#3f4d55",
      fog: "rgba(16,28,34,0.46)", accent: "#8fb6c4", sky: "#7c9aa6"
    },
    {
      id: "amethyst", name: "자수정 맥층", from: 190, to: 300, bg: "bg_amethyst",
      desc: "벽마다 자수정이 박혀 있습니다",
      dirt: ["#3d3252", "#413659", "#392e4d"], rim: "#7a64a8", deep: "#1f1930", rock: "#3a3550",
      fog: "rgba(30,18,48,0.46)", accent: "#b48ce8", sky: "#8a6cc0"
    },
    {
      id: "lava", name: "용암 현무암층", from: 300, to: 410, bg: "bg_lava",
      desc: "바닥이 뜨겁습니다 · 용암을 피하세요",
      dirt: ["#352a2c", "#392d2f", "#322729"], rim: "#7a4a3a", deep: "#160f10", rock: "#2e2a2b",
      fog: "rgba(40,12,8,0.44)", accent: "#e2662c", sky: "#c04a24"
    },
    {
      id: "core", name: "고대 코어층", from: 410, to: 500, bg: "bg_core",
      desc: "고대 기계의 빛이 남아 있습니다",
      dirt: ["#213c3a", "#25413e", "#1e3634"], rim: "#4f8a7c", deep: "#0d1c1b", rock: "#24413e",
      fog: "rgba(6,26,24,0.46)", accent: "#f0c060", sky: "#2f6f64"
    },
    {
      id: "abyss", name: "심연", from: 500, to: 9999, bg: "bg_core",
      desc: "태양의 심장이 열어 둔 지하",
      dirt: ["#241d33", "#2d2440", "#171222"], rim: "#6a4f8e", deep: "#0c0814", rock: "#2b2440",
      fog: "rgba(18,8,28,0.5)", accent: "#d47bff", sky: "#3a2450"
    }
  ];

  D.ORES = [
    { id: "copper",   name: "구리",       from: 0,   to: 165,  value: 18,  w: 1, hard: 1.0, color: "#d97b3f", light: "#f2a86a", dark: "#8a4420", shape: "nugget" },
    { id: "coal",     name: "석탄",       from: 20,  to: 210, value: 14,  w: 1, hard: 0.9, color: "#4a4a56", light: "#7c7c8c", dark: "#26262e", shape: "lump" },
    { id: "silver",   name: "은",         from: 55,  to: 210, value: 58,  w: 1, hard: 1.1, color: "#c3d2df", light: "#f0f6fb", dark: "#7c8d9c", shape: "crystal" },
    { id: "emerald",  name: "에메랄드",   from: 105, to: 285, value: 140, w: 1, hard: 1.2, color: "#2fd07a", light: "#8dffc0", dark: "#17774a", shape: "crystal" },
    { id: "gold",     name: "금",         from: 165, to: 355, value: 225, w: 1, hard: 1.3, color: "#ffcd3c", light: "#fff0a8", dark: "#a8791a", shape: "nugget" },
    { id: "amethyst", name: "자수정",     from: 205, to: 400, value: 190, w: 1, hard: 1.25, color: "#a874ff", light: "#ddc2ff", dark: "#5d3aa0", shape: "cluster" },
    { id: "ruby",     name: "루비",       from: 300, to: 455, value: 310, w: 1, hard: 1.5, color: "#ff4a63", light: "#ffa3b0", dark: "#96202f", shape: "crystal" },
    { id: "titan",    name: "티타늄",     from: 335, to: 480, value: 250, w: 1, hard: 2.1, color: "#a9bccd", light: "#e6f2ff", dark: "#5b6c7c", shape: "lump" },
    { id: "star",     name: "별빛 수정",  from: 400, to: 498, value: 460, w: 1, hard: 1.7, color: "#7ce8ff", light: "#d6faff", dark: "#2c7f99", shape: "star" },
    { id: "relic",    name: "고대 유물",  from: 428, to: 500, value: 700, w: 2, hard: 1.9, color: "#ffd06b", light: "#fff3c4", dark: "#a07421", shape: "relic" },
    // 심연 전용 — 500m 아래에서만 나옵니다.
    { id: "void",     name: "심연 수정",  from: 500, to: 9999, value: 660, w: 1, hard: 1.85, color: "#9a6bff", light: "#dcc4ff", dark: "#4a2a86", shape: "cluster", abyss: true },
    { id: "ember",    name: "용암 핵",    from: 500, to: 9999, value: 840, w: 1, hard: 2.35, color: "#ff7a2a", light: "#ffd08a", dark: "#8a2a06", shape: "nugget", abyss: true },
    { id: "frost",    name: "심연 빙정",  from: 700, to: 9999, value: 1150, w: 1, hard: 2.5, color: "#6fe8ff", light: "#d2faff", dark: "#1d7a96", shape: "crystal", abyss: true },
    { id: "myth",     name: "공허 정동",  from: 1000, to: 9999, value: 1520, w: 1, hard: 2.9, color: "#ff6bd6", light: "#ffc9ef", dark: "#8a2468", shape: "cluster", abyss: true },
    { id: "heart",    name: "태고 심핵",  from: 1500, to: 9999, value: 2400, w: 1, hard: 3.1, color: "#fff3cf", light: "#ffffff", dark: "#c08a3a", shape: "star", abyss: true },
    // 최심부 전용 — 4000m 아래에서만 나옵니다. 심연의 바닥으로 이어지는 두 가지 이유.
    { id: "deepheart", name: "심연의 심장", from: 4200, to: 9999, value: 3600, w: 1, hard: 3.3, color: "#c46bff", light: "#f0d4ff", dark: "#5c1f8a", shape: "cluster", abyss: true },
    { id: "lastlight", name: "마지막 빛",  from: 4700, to: 9999, value: 5200, w: 1, hard: 3.6, color: "#ffe9b0", light: "#ffffff", dark: "#b8842a", shape: "star", abyss: true }
  ];

  // 심연 구간 — 60행(300m)마다 성격이 바뀝니다.
  // mix: 이 지층이 실제로 품는 광물(개수·군집) — 생성기와 도감·안내가 이 표 하나를 같이 봅니다.
  D.ABYSS_LAYERS = [
    { id: "sink", name: "함몰 지대", desc: "모래가 무너지는 지층",
      mix: [{ id: "void", n: 6 }, { id: "ember", n: 2 }], color: "#c9a56e", note: "모래 사이에 심연 수정이 박혀 있습니다" },
    { id: "nest", name: "수정 벌레 둥지", desc: "벌레 떼가 광맥을 지킨다",
      mix: [{ id: "void", n: 8 }, { id: "ember", n: 2 }, { id: "void", n: 3, rich: true }], color: "#9a6bff", note: "벌레가 지키는 둥지에 광맥이 몰려 있습니다" },
    { id: "vent", name: "용암 분출 지대", desc: "바닥에서 불기둥이 솟는다",
      mix: [{ id: "ember", n: 5 }, { id: "void", n: 3 }], color: "#ff7a2a", note: "식은 용암 틈에 핵이 굳어 있습니다" },
    { id: "vein", name: "심연 광맥", desc: "값진 광맥이 몰려 있다",
      mix: [{ id: "void", n: 9 }, { id: "ember", n: 5 }, { id: "ember", n: 4, rich: true }], color: "#d47bff", note: "한 구간에 광맥이 가장 몰리는 곳" },
    { id: "machine", name: "고대 기계 폐허", desc: "회전 톱니가 광맥을 지킨다",
      mix: [{ id: "void", n: 9 }, { id: "ember", n: 6 }, { id: "ember", n: 4, rich: true }], color: "#8fa8b8", note: "톱니 사이에 기계가 삼킨 광물이 남아 있습니다" }
  ];
  // ── 지층별 위험 구성 ──────────────────────────────
  // 위험 이름은 도감(CODEX_HAZARD)과 같은 표를 씁니다 — 화면·도감·생성기가 어긋나지 않도록.
  D.HAZ_NAME = { sand: "함몰 모래", vent: "용암 분출구", saw: "회전 톱니", gas: "가스 분출구", rock: "불안정 낙석", bug: "결정 딱정벌레" };
  // 그 지층이 원래 품는 위험 — 첫 번째가 주 위험입니다.
  D.LAYER_HAZ = {
    sink: ["sand", "rock"], nest: ["bug"], vent: ["vent", "rock"], vein: ["gas", "rock"], machine: ["saw"]
  };
  // 도감·안내의 '위험' 줄은 이 표에서 만들어 씁니다(손으로 적은 문구와 실제 생성이 갈라지지 않게).
  D.ABYSS_LAYERS.forEach(l => {
    l.haz = (D.LAYER_HAZ[l.id] || []).slice();
    l.danger = l.haz.map(k => D.HAZ_NAME[k]).join(" · ");
  });
  // 변주 지층이 섞어 들이는 위험 — 후보 중 원래 그 지층에 없는 첫 번째를 하나만 골라,
  // every 묶음마다 하나씩 그 위험으로 바꾸놓습니다(위험 묶음 개수는 그대로).
  // (뒤틀린=톱니, 정지된=낙석, 결정화된=벌레, 불타는=분출구, 메아리치는=가스, 뒤집힌=분출구, 노래하는=가스, 잊힌=모래)
  D.VARIANT_HAZ = [
    { every: 3, cand: ["saw", "gas"] },    // 뒤틀린 — 어긋난 톱니가 광맥을 가로막습니다
    { every: 5, cand: ["bug", "rock"] },   // 결정화된 — 결정에 갇힌 벌레가 깨어 있습니다
    { every: 2, cand: ["vent", "gas"] },   // 불타는 — 분출구가 묶음 절반을 차지합니다
    { every: 5, cand: ["gas", "saw"] },    // 메아리치는 — 울리는 가스가 길을 막습니다
    { every: 6, cand: ["rock", "saw"] },   // 정지된 — 멈춰 있던 낙석이 떨어집니다
    { every: 4, cand: ["sand", "gas"] },   // 잊힌 — 마른 모래가 깊이를 감춥니다
    { every: 7, cand: ["gas", "bug"] },    // 노래하는 — 낮게 우는 가스
    { every: 3, cand: ["vent", "rock"] }   // 뒤집힌 — 위로 솟는 분출구
  ];
  // 위험 종류별 한 줄 설명 — 도감(CODEX_HAZARD)과 같은 문구를 씁니다.
  D.HAZ_KEYS = ["sand", "rock", "gas", "saw", "vent", "bug"];
  // 도감·안내에 보이는 대표 광물은 mix에서 계산합니다 — 표와 생성이 어긋날 수 없습니다.
  D.ABYSS_LAYERS.forEach(l => {
    const tot = {};
    (l.mix || []).forEach(m => { tot[m.id] = (tot[m.id] || 0) + m.n; });
    l.ore = Object.keys(tot).sort((a, b) => tot[b] - tot[a]);
  });
  // 깊이 해금 심연 광물 — 광물 정의의 from과 같은 숫자를 생성기가 씁니다.
  D.ABYSS_DEPTH_ORES = ["frost", "myth", "heart", "deepheart", "lastlight"];
  // 최심부 전용 광물 이름 — 안내 카드·도감이 같은 표에서 읽습니다.
  D.deepOreNames = function () {
    return D.ORES.filter(o => o.from >= 4000).map(o => o.name);
  };
  // 그 지층이 처음 놓이는 구간에서 실제로 나오는 광물 이름들(도감·안내 공용).
  D.layerOreNames = function (layer, layerIdx) {
    const ids = (layer.ore || []).slice();
    const base = D.depthOfRow(D.BASE_H + (layerIdx || 0) * D.ABYSS_CHUNK);
    D.ABYSS_DEPTH_ORES.forEach(id => {
      const o = D.ORES.find(x => x.id === id);
      if (o && o.from <= base && ids.indexOf(id) < 0) ids.push(id);
    });
    return ids.map(id => (D.ORES.find(o => o.id === id) || {}).name).filter(Boolean);
  };
  // 지층 순환이 한 바퀴 돌면(2040m부터) 같은 지층이 이름과 빛을 바꿔 반복됩니다 — 깊은 순환의 변주.
  // name은 예전처럼 형용사를 원래 지층 이름 앞에 붙이지 않고, 변주마다 지층별 이름을 따로 정해 둡니다.
  // (예: '결정화된 수정 벌레 둥지' 같은 겹친 이름이 만들어지지 않습니다.)
  D.ABYSS_LAYER_VARIANTS = [
    { prefix: "뒤틀린", tint: "#a06bd8", line: "지층이 비틀려 광맥이 어긋나 있습니다",
      names: { sink: "뒤틀린 모래 골", nest: "뒤틀린 굴", vent: "뒤틀린 열구", vein: "어긋난 광맥", machine: "뒤틀린 톱니 회랑" } },
    { prefix: "결정화된", tint: "#6fd8e8", line: "모든 것이 결정으로 굳어 있습니다",
      names: { sink: "결정 모래 벌판", nest: "결정에 갇힌 굴", vent: "굳어 버린 열구", vein: "결정 회랑", machine: "결정에 잠긴 폐허" } },
    { prefix: "불타는", tint: "#ff8a4a", line: "바닥까지 열기가 올라옵니다",
      names: { sink: "불탄 모래 언덕", nest: "재가 된 굴", vent: "불의 회랑", vein: "불탄 광맥", machine: "불탄 기계 폐허" } },
    { prefix: "메아리치는", tint: "#8f9bff", line: "발소리가 몇 겹으로 돌아옵니다",
      names: { sink: "메아리 모래 골", nest: "메아리 굴", vent: "메아리 열구", vein: "메아리 광맥", machine: "메아리 회랑" } },
    { prefix: "정지된", tint: "#c8c8d8", line: "먼지조차 떨어지지 않습니다",
      names: { sink: "멈춘 모래 벌판", nest: "잠든 굴", vent: "식은 열구", vein: "멈춘 광맥", machine: "멈춘 톱니" } },
    { prefix: "잊힌", tint: "#7f9ac8", line: "아무도 이름을 남기지 않은 지층입니다",
      names: { sink: "잊힌 모래 골", nest: "잊힌 굴", vent: "잊힌 열구", vein: "잊힌 광맥", machine: "잊힌 폐허" } },
    { prefix: "노래하는", tint: "#b08fff", line: "광맥이 낮게 울립니다",
      names: { sink: "노래하는 사구", nest: "노래하는 굴", vent: "노래하는 열구", vein: "노래하는 광맥", machine: "노래하는 톱니" } },
    { prefix: "뒤집힌", tint: "#ff9f7a", line: "중력이 아래를 잊은 듯합니다",
      names: { sink: "뒤집힌 사구", nest: "뒤집힌 굴", vent: "뒤집힌 열구", vein: "뒤집힌 광맥", machine: "뒤집힌 폐허" } }
  ];
  // 변주 지층의 이름 하나를 돌려줍니다. 이름이 비어 있으면 원래 이름을 그대로 씁니다.
  D.variantName = function (v, base) {
    return (v && v.names && v.names[base.id]) || base.name;
  };

  // 깊은 순환의 색 — 변주마다 심연 팔레트를 살짝 물들입니다. 이름만 바뀌고 화면은 그대로이던
  // 2400~4800m 구간이 변주별 색(뒤틀린=보랏빛, 결정화된=청록빛)으로 갈라져 보입니다.
  D.mixHex = function (a, b, k) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const ch = sh => Math.round((((pa >> sh) & 255) * (1 - k)) + (((pb >> sh) & 255) * k));
    return "#" + ((1 << 24) + (ch(16) << 16) + (ch(8) << 8) + ch(0)).toString(16).slice(1);
  };
  const _abyssBiomeCache = {};
  D.abyssBiomeVariant = function (vi) {
    const key = vi | 0;
    if (_abyssBiomeCache[key]) return _abyssBiomeCache[key];
    const base = D.BIOMES.filter(b => b.id === "abyss")[0];
    const v = D.ABYSS_LAYER_VARIANTS[key] || D.ABYSS_LAYER_VARIANTS[0];
    // 틴트를 조금 어둡게 깔아, 밝은 변주 색이 내려갈수록 어두워지는 흐름을 거스르지 않게 합니다.
    const t = D.mixHex(v.tint, "#000000", 0.22);
    // 어둡기는 깊이 화면이 따로(render의 심도 그늘) 맡습니다 — 변주마다 조금만 다르게 둡니다.
    // (변주 8종이 모두 2040~5000m에 흩어져 키를 그대로 어둡기에 쓰면 뒤쪽 변주만 새까매집니다.)
    const dark = 0.06 + 0.02 * key;
    const out = Object.assign({}, base, {
      texKey: "abyss_v" + key,
      variantIdx: key,
      dirt: base.dirt.map(c => D.mixHex(D.mixHex(c, t, 0.26), "#000000", dark)),
      rim: D.mixHex(D.mixHex(base.rim, t, 0.45), "#000000", dark),
      deep: D.mixHex(D.mixHex(base.deep, t, 0.4), "#000000", dark),
      rock: D.mixHex(D.mixHex(base.rock, t, 0.26), "#000000", dark),
      accent: D.mixHex(base.accent, t, 0.55),
      bgTint: v.tint
    });
    _abyssBiomeCache[key] = out;
    return out;
  };
  // 깊은 순환의 변주 배치 — 구간 0~4(500~2000m)는 원래 지층 그대로 두고,
  // 2040m부터 시작하는 변주 구간 10개에 8종을 차례로 놓습니다(8구간=2400m가 한 바퀴):
  // 2040 뒤틀린 → 2340 정지된 → 2640 결정화된 → 2940 불타는 → 3240 메아리치는 →
  // 3540 뒤집힌 → 3840 노래하는 → 4140 잊힌 → 4440 뒤틀린 → 4740 정지된.
  // 순서를 숫자 그대로 쓰지 않는 이유: '뒤집힌'(분출구)과 '결정화된'(벌레)이 제 지층
  // (분출구·둥지)과 겹춘 자리에 놓이면 섞을 위험이 없어 변주가 사라집니다.
  // 이 순서는 여덟 변주 모두 제 대표 위험을 실제로 섞는 자리입니다(두 번째 바퀴는 0·4).
  D.ABYSS_BASE_CHUNKS = D.ABYSS_LAYERS.length; // 5 — 변주가 시작되기 전 원래 지층 구간
  D.ABYSS_VARIANT_ORDER = [0, 4, 1, 2, 3, 7, 6, 5];
  D.variantIdxOf = function (layerIdx) {
    if (layerIdx < D.ABYSS_BASE_CHUNKS) return -1;
    const k = (layerIdx - D.ABYSS_BASE_CHUNKS) % D.ABYSS_VARIANT_ORDER.length;
    return D.ABYSS_VARIANT_ORDER[k];
  };
  // (지층, 변주) 조합이 실제로 놓이는 구간 번호 — 도감이 그 조합의 위험 구성을 읽을 때 씁니다.
  // 없으면 -1(그 지층은 그 변주를 만나지 않는 배치).
  D.chunkForVariant = function (layerIdx, vi) {
    const n = Math.ceil((D.rowOfDepth(D.BOTTOM_DEPTH) - D.BASE_H + 1) / D.ABYSS_CHUNK);
    for (let i = D.ABYSS_BASE_CHUNKS; i < n; i++) {
      if (i % D.ABYSS_LAYERS.length === layerIdx && D.variantIdxOf(i) === vi) return i;
    }
    return -1;
  };
  // 그 깊이의 '화면 팔레트' — 심연 변주 구간에서만 색이 갈라지고, 나머지는 기존 바이옴 그대로입니다.
  let _sbDepth = -1, _sbBiome = null;
  D.sceneBiome = function (depth) {
    if (depth === _sbDepth) return _sbBiome;
    let b = D.biomeAt(depth);
    if (b.id === "abyss" && depth < D.BOTTOM_DEPTH) {
      const ln = D.abyssLayerAt(depth);
      if (ln && ln.variantIdx !== undefined) b = D.abyssBiomeVariant(ln.variantIdx);
    }
    _sbDepth = depth; _sbBiome = b;
    return b;
  };

  // 심연 등급 — 깊이 기록에 이름을 붙입니다. 등급에 닿으면 영구 보상이 붙습니다.
  D.ABYSS_GRADES = [
    { min: 500, tag: "I", name: "심연 진입", rewText: "" },
    { min: 650, tag: "II", name: "하강자", rew: { fuel: 10 }, rewText: "최대 연료 +10" },
    { min: 800, tag: "III", name: "나락의 눈", rew: { hp: 15 }, rewText: "선체 내구 +15" },
    { min: 950, tag: "IV", name: "무저갱", rew: { drill: 0.03 }, rewText: "굴착 속도 +3%" },
    { min: 1100, tag: "V", name: "심장 도둑", rew: { value: 0.03 }, rewText: "광물 정산 +3%" },
    { min: 1300, tag: "VI", name: "지하의 주인", rew: { fuel: 10 }, rewText: "최대 연료 +10" },
    { min: 2100, tag: "VII", name: "심연의 군주", rew: { fuel: 15 }, rewText: "최대 연료 +15" },
    { min: 3000, tag: "VIII", name: "별을 삼킨 자", rew: { value: 0.04 }, rewText: "광물 정산 +4%" },
    { min: 3500, tag: "IX", name: "고요한 심층", rew: { fuel: 20 }, rewText: "최대 연료 +20" },
    { min: 4000, tag: "X", name: "끝없는 어둠", rew: { value: 0.05, drill: 0.04 }, rewText: "광물 정산 +5% · 굴착 +4%" },
    { min: 4500, tag: "XI", name: "마지막 어둠", rew: { fuel: 25, drill: 0.03 }, rewText: "최대 연료 +25 · 굴착 +3%" },
    { min: 5000, tag: "XII", name: "심연의 바닥", rew: { value: 0.06, hp: 30 }, rewText: "광물 정산 +6% · 선체 내구 +30" }
  ];
  // 가장 깊은 등급 — 심연의 바닥입니다. 이 아래로는 지형이 없습니다.
  D.ABYSS_LAST_GRADE = 5000;
  // 심연 계약 — 진입할 때 고르는 위험 등급. 광물 가치와 위험 밀도가 함께 오르고,
  // 목표 깊이를 달성하면 정산 리포트에 달성/미달로 남깁니다.
  D.ABYSS_RISKS = [
    { id: "std",  name: "표준", tag: "표준 계약", color: "#8fd6c4", value: 1.00, hazard: 1.00, target: 650,
      desc: "기본 위험 · 광물 100%", long: "기본 위험 그대로, 광물 가치 100%" },
    { id: "hard", name: "험난", tag: "험난 계약", color: "#ffb060", value: 1.15, hazard: 1.30, target: 800,
      desc: "광물 +15% · 위험 +30%", long: "위험이 30% 늘고 광물 값이 15% 오릅니다 · 목표 800m" },
    { id: "deep", name: "심연", tag: "심연 계약", color: "#d47bff", value: 1.35, hazard: 1.60, target: 1100,
      desc: "광물 +35% · 위험 +60%", long: "위험이 60% 늘고 광물 값이 35% 오릅니다 · 목표 1100m" }
  ];
  D.riskMeta = function (id) {
    return D.ABYSS_RISKS.find(r => r.id === id) || D.ABYSS_RISKS[0];
  };
  // 현재 계약 — game.js의 S를 호출 시점에 읽습니다(로드 순서 무관).
  D.riskNow = function () {
    return D.riskMeta((D.S && D.S.riskId) || "std");
  };
  // 계약 이행의 흔적 — 목표를 달성한 계약마다 한 번씩 남는 인장 보상.
  D.CONTRACT_SEALS = {
    hard: { id: "hard", name: "험난의 인장", value: 0.02, fuel: 20, color: "#ffb060",
      line: "광물 가치 +2% · 연료 +20 (영구)", short: "험난 800m 달성" },
    deep: { id: "deep", name: "심연의 인장", value: 0.03, fuel: 30, color: "#d47bff",
      line: "광물 가치 +3% · 연료 +30 (영구)", short: "심연 1100m 달성" }
  };
  // 계약을 못 채웠을 때 다음 원정 목표로 이어지는 재도전 문구.
  D.contractRetry = function (risk, tripDepth) {
    const remain = Math.max(0, risk.target - (tripDepth || 0));
    return { label: risk.name + " 계약 재도전 " + risk.target + "m", target: risk.target, remain: remain, type: "risk" };
  };
  // 계약별 BGM 무드 — 표준/험난/심연이 서로 다른 저음을 깝니다.
  D.riskMood = function (id) {
    return id === "hard" ? "abyss_hard" : id === "deep" ? "abyss_deep" : "abyss";
  };

  // 심연 심도 곡선 — 300m(한 구간)마다 위험 밀도와 광물 가치가 함께 오릅니다.
  D.ABYSS_VALUE_STEP = 0.06;
  D.abyssCycle = function (depth) {
    return Math.max(0, Math.floor((depth - D.CORE_DEPTH) / 300));
  };
  D.abyssValueMult = function (depth) {
    if (depth <= D.CORE_DEPTH) return 1;
    return 1 + Math.min(12, D.abyssCycle(depth)) * D.ABYSS_VALUE_STEP;
  };
  D.abyssValuePct = function (depth) {
    return Math.round((D.abyssValueMult(depth) - 1) * 100);
  };
  D.abyssHazardTier = function (depth) {
    return Math.min(9, D.abyssCycle(depth));
  };
  // 그 깊이가 속한 심연 지층 — 승강구·HUD·안내가 같은 이름을 씁니다.
  // 2000m 아래에서는 같은 지층이 '뒤틀린 함몰 지대'처럼 변주된 이름으로 돌아옵니다.
  // 변주에는 그 변주만의 위험이 섞입니다(D.layerHaz) — 안내 문구와 생성기가 같은 표를 봅니다.
  D.abyssLayerAt = function (depth) {
    if (depth <= D.CORE_DEPTH) return D.ABYSS_LAYERS[0];
    if (depth >= D.BOTTOM_DEPTH) return D.BOTTOM_LAYER;
    const row = D.rowOfDepth(depth);
    const i = Math.max(0, Math.floor((row - D.BASE_H) / D.ABYSS_CHUNK));
    const base = D.ABYSS_LAYERS[i % D.ABYSS_LAYERS.length];
    const vi = D.variantIdxOf(i);
    if (vi < 0) return base;
    const v = D.ABYSS_LAYER_VARIANTS[vi];
    const hz = D.layerHaz(i);
    return {
      id: base.id, name: D.variantName(v, base), desc: v.line, danger: D.layerDanger(i),
      ore: base.ore, color: base.color, note: base.note, variant: v, variantIdx: vi,
      haz: hz.kinds, hazRules: hz.rules, layerIdx: i
    };
  };
  // 심연의 바닥 — HUD·승강구·도감이 같은 이름을 씁니다.
  D.BOTTOM_LAYER = { id: "bottom", name: "심연의 바닥", desc: "더 내려갈 곳이 없습니다", danger: "", ore: [], color: "#ffe9b0", bottom: true };
  // 그 지층(구간 번호)의 위험 구성 — 원래 위험 + 변주가 섞는 위험.
  // kinds: 화면·도감에 적히는 순서, rules: 생성기가 쓰는 "묶음 i가 i%every==0이면 kind" 표.
  D.layerHaz = function (layerIdx) {
    const base = D.ABYSS_LAYERS[layerIdx % D.ABYSS_LAYERS.length];
    const baseHaz = (base && base.haz) ? base.haz.slice() : [];
    const vi = D.variantIdxOf(layerIdx);
    if (vi < 0) return { kinds: baseHaz, rules: [], variantIdx: -1 };
    const spec = D.VARIANT_HAZ[vi] || { every: 0, cand: [] };
    const pick = (spec.cand || []).filter(k => baseHaz.indexOf(k) < 0)[0];
    const rules = pick ? [{ kind: pick, every: spec.every }] : [];
    return { kinds: rules.length ? baseHaz.concat([pick]) : baseHaz, rules: rules, variantIdx: vi };
  };
  // 그 지층에 적히는 '위험' 줄 — 도감·승강구 안내·구간 알림이 같은 문구를 씁니다.
  D.layerDanger = function (layerIdx) {
    return D.layerHaz(layerIdx).kinds.map(k => D.HAZ_NAME[k]).filter(Boolean).join(" · ");
  };
  // 그 깊이가 속한 심연 구간 번호 — abyssLayerAt과 같은 식을 이름만 돌려줍니다.
  // (원래 지층은 변주 필드가 없어 layerIdx를 들고 있지 않으므로, 깊이로부터 바로 셉니다.)
  D.abyssLayerIdxAt = function (depth) {
    if (depth <= D.CORE_DEPTH) return 0;
    if (depth >= D.BOTTOM_DEPTH) return -1;
    return Math.max(0, Math.floor((D.rowOfDepth(depth) - D.BASE_H) / D.ABYSS_CHUNK));
  };
  // 승강구 목록 각 행에 함께 적는 '그 구간의 대표 위험' — 변주 구간은 그 변주가 섞는 위험을,
  // 원래 지층은 그 지층의 주 위험을 적습니다(이름은 도감·지층 표와 같은 D.HAZ_NAME).
  D.liftHazKind = function (depth) {
    const i = D.abyssLayerIdxAt(depth);
    if (i < 0) return "";
    const hz = D.layerHaz(i);
    return (hz.rules && hz.rules[0] ? hz.rules[0].kind : "") || (hz.kinds && hz.kinds[0]) || "";
  };
  D.liftHazText = function (depth) {
    const k = D.liftHazKind(depth);
    return k ? D.HAZ_NAME[k] : "";
  };
  // 변주 구간에 '섞여 있는' 위험 한 마디 — 구간 소개 토스트와 목표 줄이 같은 문구를 씁니다.
  D.layerHazNote = function (layerIdx) {
    const hz = D.layerHaz(layerIdx);
    if (!hz.rules || !hz.rules.length) return "";
    return D.HAZ_NAME[hz.rules[0].kind] + " 섞임";
  };
  // 실제로 만날 수 있는 변주 — 지형은 심연의 바닥(BOTTOM_DEPTH)에서 끝나므로 그때까지
  // 생성되는 구간만 셉니다. 도감이 도달 불가 변주를 '미개방'으로 사실대로 적는 근거입니다.
  D.reachableVariants = function () {
    const lastRow = D.rowOfDepth(D.BOTTOM_DEPTH);
    const nChunks = Math.ceil((lastRow - D.BASE_H + 1) / D.ABYSS_CHUNK);
    const used = [];
    for (let i = 0; i < nChunks; i++) {
      const hz = D.layerHaz(i);
      if (hz.variantIdx >= 0 && used.indexOf(hz.variantIdx) < 0) used.push(hz.variantIdx);
    }
    return { used: used, unused: D.ABYSS_LAYER_VARIANTS.map((v, i) => i).filter(i => used.indexOf(i) < 0), chunks: nChunks };
  };
  // 저장된 도감(abyssVar 키 '지층id.변주번호')에서 실제로 만난 변주 번호만 골라 돌려줍니다.
  // 업적·'다음 업적'·도감이 같은 계산을 쓰도록 이 한 곳에서 셉니다 — 옛 저장도 키에서 그대로 소급됩니다.
  D.metVariants = function (cx) {
    const out = [];
    Object.keys(cx || {}).forEach(k => {
      if (!cx[k]) return;
      const vi = parseInt(String(k).split(".").pop(), 10);
      if (vi >= 0 && vi < D.ABYSS_LAYER_VARIANTS.length && out.indexOf(vi) < 0) out.push(vi);
    });
    return out.sort((a, b) => a - b);
  };
  // 변주 구간이 몇 번째 바퀴인지 — 8구간(2400m)이 한 바퀴입니다. 변주가 없는 구간은 0.
  D.variantRound = function (chunkIdx) {
    if (chunkIdx < D.ABYSS_BASE_CHUNKS) return 0;
    return Math.floor((chunkIdx - D.ABYSS_BASE_CHUNKS) / D.ABYSS_LAYER_VARIANTS.length) + 1;
  };
  // 그 구간에 심연의 바닥이 들어 있는지 — 바닥 배너가 구간 소개를 대신하는 구간입니다.
  D.chunkHasBottom = function (chunkIdx) {
    const a = D.BASE_H + chunkIdx * D.ABYSS_CHUNK;
    const bot = D.rowOfDepth(D.BOTTOM_DEPTH);
    return bot >= a && bot < a + D.ABYSS_CHUNK;
  };
  // 두 번째 바퀴부터 구간 소개에 붙는 한 줄 — 토스트·목표 줄이 같은 문구를 씁니다.
  D.LOOP_LINE = "한 바퀴 돌았습니다";
  // 그 묶음 번호에 배정된 변주 위험(없으면 null). 생성기가 이 함수 하나만 봅니다.
  D.hazForGroup = function (hz, i) {
    if (!hz || !hz.rules || !hz.rules.length) return null;
    for (let k = 0; k < hz.rules.length; k++) {
      const r = hz.rules[k];
      if (i % r.every === 0) return r.kind;
    }
    return null;
  };
  // 순환 변주가 붙는 첫 깊이 — 안내·도감이 같은 숫자를 씁니다.
  D.ABYSS_VARIANT_FROM = 2040;
  // 그 지층이 처음 놓이는 깊이 구간 — 도감·안내 카드가 같은 숫자를 씁니다.
  D.abyssLayerBand = function (i) {
    const a = D.depthOfRow(D.BASE_H + i * D.ABYSS_CHUNK);
    const b = D.depthOfRow(D.BASE_H + (i + 1) * D.ABYSS_CHUNK - 1);
    return a + "~" + b + "m";
  };

  D.abyssGrade = function (depth) {
    let g = D.ABYSS_GRADES[0];
    D.ABYSS_GRADES.forEach(x => { if (depth >= x.min) g = x; });
    return g;
  };
  // 다음 등급까지의 진행률 (HUD 레일용)
  D.abyssProgress = function (depth) {
    const list = D.ABYSS_GRADES;
    let cur = 0;
    for (let i = 0; i < list.length; i++) if (depth >= list[i].min) cur = i;
    const next = list[cur + 1];
    return {
      cur: list[cur], next: next || null,
      p: next ? Math.max(0, Math.min(1, (depth - list[cur].min) / (next.min - list[cur].min))) : 1
    };
  };

  // 심연 강화 — 코어를 캔 뒤에만 열리는 500m 이후 전용 장비.
  D.ABYSS_UPGRADES = [
    { id: "adrill", name: "심연 드릴", desc: "심연 암반을 뚫는 합금 날", icon: "drill", cost: [18000, 42000, 96000] },
    { id: "atank",  name: "심연 탱크", desc: "깊은 원정을 버티는 연료 탱크", icon: "fuel", cost: [15000, 36000, 84000] },
    { id: "ahull",  name: "심연 장갑", desc: "불기둥과 모래를 막는 판금", icon: "hull", cost: [16000, 38000, 88000] }
  ];
  D.aupEffect = { adrill: 0.15, atank: 40, ahull: 25 };
  D.aupNoteText = function (id, lv) {
    if (lv <= 0) return "미장착";
    if (id === "adrill") return "굴착 시간 -" + Math.round((1 - 1 / (1 + 0.15 * lv)) * 100) + "%";
    if (id === "atank") return "최대 연료 +" + (40 * lv) + " L";
    if (id === "ahull") return "선체 내구 +" + (25 * lv);
    return "";
  };

  D.UPGRADES = [
    {
      id: "drill", name: "드릴 출력", desc: "단단한 암석을 더 빨리 뚫습니다", icon: "drill",
      cost: [230, 860, 3500, 7800, 23000],
      levels: [
        { label: "출력 1", note: "기본 드릴" },
        { label: "출력 2", note: "굴착 +22%" },
        { label: "출력 3", note: "굴착 +40% · 티타늄" },
        { label: "출력 4", note: "굴착 +54%" },
        { label: "출력 5", note: "굴착 +65%" }
      ]
    },
    {
      id: "jet", name: "제트팩 추력", desc: "상승이 빨라지고 연료를 덜 씁니다", icon: "jet",
      cost: [190, 700, 2840, 6350, 18600],
      levels: [
        { label: "추력 1", note: "기본 부양" },
        { label: "추력 2", note: "속도 +12%" },
        { label: "추력 3", note: "속도 +24%" },
        { label: "추력 4", note: "속도 +36%" },
        { label: "추력 5", note: "속도 +50%" }
      ]
    },
    {
      id: "fuel", name: "연료 탱크", desc: "더 깊이 내려갔다 돌아올 수 있습니다", icon: "fuel",
      cost: [240, 900, 3700, 8100, 23800],
      levels: [
        { label: "120 L", note: "기본 탱크" },
        { label: "160 L", note: "연료 +40" },
        { label: "205 L", note: "연료 +85" },
        { label: "260 L", note: "연료 +140" },
        { label: "320 L", note: "연료 +200" }
      ]
    },
    {
      id: "cargo", name: "가방 용량", desc: "한 번에 더 많은 광물을 싣습니다", icon: "cargo",
      cost: [200, 770, 3240, 7020, 20800],
      levels: [
        { label: "8칸", note: "기본 가방" },
        { label: "12칸", note: "가방 +4" },
        { label: "16칸", note: "가방 +8" },
        { label: "22칸", note: "가방 +14" },
        { label: "28칸", note: "가방 +20" }
      ]
    },
    {
      id: "hull", name: "선체 장갑", desc: "용암과 낙석을 더 많이 버팁니다", icon: "hull",
      cost: [210, 800, 3300, 7300, 22000],
      levels: [
        { label: "장갑 1", note: "내구 100" },
        { label: "장갑 2", note: "내구 125" },
        { label: "장갑 3", note: "내구 155" },
        { label: "장갑 4", note: "내구 190" },
        { label: "장갑 5", note: "내구 230" }
      ]
    },
    {
      id: "util", name: "소나 · 다이너마이트", desc: "탐지 범위와 폭약 수량이 늘어납니다", icon: "util",
      cost: [250, 950, 3850, 8370, 24500],
      levels: [
        { label: "등급 1", note: "소나 6칸 · 폭약 2" },
        { label: "등급 2", note: "소나 8칸 · 폭약 3" },
        { label: "등급 3", note: "소나 10칸 · 폭약 4" },
        { label: "등급 4", note: "소나 12칸 · 폭약 5" },
        { label: "등급 5", note: "소나 15칸 · 폭약 6" }
      ]
    }
  ];

  D.LIFTS = [
    { depth: 100, row: 0, col: 0, name: "100m 승강구" },
    { depth: 200, row: 0, col: 0, name: "200m 승강구" },
    { depth: 300, row: 0, col: 0, name: "300m 승강구" },
    { depth: 400, row: 0, col: 0, name: "400m 승강구" },
    // 심연 승강구 — 심연 구간이 열릴 때 배치됩니다.
    { depth: 650, row: 0, col: 0, name: "650m 심연 승강구", abyss: true },
    { depth: 800, row: 0, col: 0, name: "800m 심연 승강구", abyss: true },
    { depth: 950, row: 0, col: 0, name: "950m 심연 승강구", abyss: true },
    // 1100·1300m — 깊은 순환에서도 돌아올 길이 있도록 승강구를 이어 둡니다.
    { depth: 1100, row: 0, col: 0, name: "1100m 심연 승강구", abyss: true },
    { depth: 1300, row: 0, col: 0, name: "1300m 심연 승강구", abyss: true },
    // 1500m 아래 — 희귀 광맥·변주 지층 구간에도 돌아올 길을 둡니다(200m 간격).
    { depth: 1500, row: 0, col: 0, name: "1500m 심층 승강구", abyss: true },
    { depth: 1700, row: 0, col: 0, name: "1700m 심층 승강구", abyss: true },
    { depth: 1900, row: 0, col: 0, name: "1900m 심층 승강구", abyss: true },
    { depth: 2100, row: 0, col: 0, name: "2100m 심층 승강구", abyss: true },
    // 2400m 아래 — 깊은 순환은 300m(한 구간)마다 승강구를 두어 한 구간씩 내려가고 돌아올 수 있습니다.
    { depth: 2400, row: 0, col: 0, name: "2400m 깊은 승강구", abyss: true },
    { depth: 2700, row: 0, col: 0, name: "2700m 깊은 승강구", abyss: true },
    { depth: 3000, row: 0, col: 0, name: "3000m 깊은 승강구", abyss: true },
    { depth: 3300, row: 0, col: 0, name: "3300m 깊은 승강구", abyss: true },
    { depth: 3600, row: 0, col: 0, name: "3600m 깊은 승강구", abyss: true },
    { depth: 3900, row: 0, col: 0, name: "3900m 깊은 승강구", abyss: true },
    { depth: 4200, row: 0, col: 0, name: "4200m 최심부 승강구", abyss: true },
    { depth: 4500, row: 0, col: 0, name: "4500m 최심부 승강구", abyss: true },
    { depth: 4800, row: 0, col: 0, name: "4800m 최심부 승강구", abyss: true },
    // 마지막 승강구 — 심연의 바닥에 서 있습니다.
    { depth: 5000, row: 0, col: 0, name: "5000m 심연의 바닥 승강구", abyss: true, bottom: true }
  ];
  // 승강구 안내 카드가 깊이대별로 묶어 보여 주는 단위 — 지하 여행 지도 역할.
  D.LIFT_BANDS = [
    { name: "심연 입구", from: 0, to: 1400 },
    { name: "심층", from: 1400, to: 2200 },
    { name: "깊은 순환", from: 2200, to: 4900 },
    { name: "최심부", from: 4900, to: 99999 }
  ];
  D.liftBand = function (depth) {
    return D.LIFT_BANDS.find(b => depth >= b.from && depth < b.to) || D.LIFT_BANDS[D.LIFT_BANDS.length - 1];
  };

  D.ACHIEVEMENTS = [
    { id: "first_sale", name: "첫 정산", desc: "광물을 처음으로 팔았습니다" },
    { id: "d100", name: "100m 도달", desc: "석회 동굴층에 발을 들였습니다" },
    { id: "d200", name: "200m 도달", desc: "자수정 맥층까지 내려갔습니다" },
    { id: "d300", name: "300m 도달", desc: "용암 현무암층까지 내려갔습니다" },
    { id: "d400", name: "400m 도달", desc: "고대 코어층까지 내려갔습니다" },
    { id: "core", name: "태양의 심장", desc: "500m 코어를 발굴했습니다" },
    { id: "gold10k", name: "만골드", desc: "누적 10,000 골드를 벌었습니다" },
    { id: "gold50k", name: "오만골드", desc: "누적 50,000 골드를 벌었습니다" },
    { id: "ore_all", name: "광물 도감 완성", desc: "모든 광물을 캐 봤습니다" },
    { id: "bug10", name: "해충 퇴치", desc: "결정 딱정벌레 10마리를 처치했습니다" },
    { id: "golem1", name: "골렘 사냥", desc: "고대 골렘을 쓰러뜨렸습니다" },
    { id: "dyn10", name: "폭약 애호가", desc: "다이너마이트를 10번 터뜨렸습니다" },
    { id: "lift4", name: "승강구 정복", desc: "모든 승강구를 해금했습니다" },
    { id: "deep_trip", name: "장거리 원정", desc: "한 번의 원정에서 300m 아래에서 귀환했습니다" },
    { id: "relic5", name: "유물 수집가", desc: "고대 유물을 5개 캤습니다" },
    { id: "nohit", name: "무결점 원정", desc: "피해 없이 150m 아래에서 귀환했습니다" },
    { id: "combo20", name: "연쇄의 달인", desc: "연쇄 채굴 배율 ×2.0을 달성했습니다" },
    { id: "rich10", name: "황금 광맥", desc: "황금 광맥을 10개 캤습니다" },
    { id: "relic_all", name: "유물의 주인", desc: "8가지 유물의 힘을 모두 각성했습니다" },
    { id: "abyss2", name: "심연 하강자", desc: "심연 650m에 닿았습니다" },
    { id: "abyss3", name: "나락의 눈", desc: "심연 800m에 닿았습니다" },
    { id: "abyss5", name: "심장 도둑", desc: "심연 1100m에 닿았습니다" },
    { id: "void20", name: "심연 수집가", desc: "심연 수정을 20개 캐냈습니다" },
    { id: "frost10", name: "빙정 채집가", desc: "심연 빙정을 10개 캐냈습니다" },
    { id: "myth5", name: "공허의 손", desc: "공허 정동을 5개 캐냈습니다" },
    { id: "heart3", name: "심핵 채집가", desc: "태고 심핵을 3개 캐냈습니다" },
    { id: "abyss7", name: "심연의 군주", desc: "심연 2100m에 닿았습니다" },
    { id: "abyss8", name: "별을 삼킨 자", desc: "심연 3000m에 닿았습니다" },
    { id: "abyss9", name: "고요한 심층", desc: "심연 3500m에 닿았습니다" },
    { id: "abyss10", name: "끝없는 어둠", desc: "심연 4000m에 닿았습니다" },
    { id: "abyss11", name: "마지막 어둠", desc: "심연 4500m에 닿았습니다" },
    { id: "abyss12", name: "심연의 바닥", desc: "더 내려갈 곳이 없는 5000m에 닿았습니다" },
    { id: "deepheart3", name: "심연의 심장", desc: "심연의 심장을 3개 캐냈습니다" },
    { id: "bottom_return", name: "바닥의 화물", desc: "심연의 바닥에서 화물을 싣고 지상으로 돌아왔습니다" },
    { id: "abyss_relic4", name: "심연의 유물", desc: "심연 유물 4종을 모두 각성했습니다" },
    { id: "set_path", name: "탐사대의 유산", desc: "유물 세트 '탐사대의 유산'을 완성했습니다" },
    { id: "set_bulwark", name: "불굴의 선체", desc: "유물 세트 '불굴의 선체'를 완성했습니다" },
    { id: "set_covenant", name: "심연의 계약", desc: "유물 세트 '심연의 계약'을 완성했습니다" },
    { id: "contract_hard", name: "험난한 계약", desc: "험난 계약으로 800m 목표를 달성했습니다" },
    { id: "contract_deep", name: "심연의 계약자", desc: "심연 계약으로 1100m 목표를 달성했습니다" },
    { id: "trip_best", name: "새 정산 기록", desc: "한 원정 최고 정산을 경신했습니다" },
    { id: "pilgrim", name: "심연 순례자", desc: "변주 지층 8종을 모두 만났습니다" }
  ];

  // 업적 정리 — 도감 업적 탭을 다섯 묶음으로 나눠 봅니다(목록은 위 정의 순서를 유지).
  D.ACH_CATS = ["탐험", "수집", "전투 · 도구", "경제 · 기록", "심연"];
  const ACH_CAT = {
    d100: "탐험", d200: "탐험", d300: "탐험", d400: "탐험", core: "탐험", lift4: "탐험", deep_trip: "탐험", nohit: "탐험",
    ore_all: "수집", relic5: "수집", relic_all: "수집", abyss_relic4: "수집", void20: "수집", frost10: "수집", myth5: "수집", heart3: "수집", rich10: "수집", deepheart3: "수집",
    set_path: "수집", set_bulwark: "수집", set_covenant: "수집",
    bug10: "전투 · 도구", golem1: "전투 · 도구", dyn10: "전투 · 도구", combo20: "전투 · 도구",
    first_sale: "경제 · 기록", gold10k: "경제 · 기록", gold50k: "경제 · 기록", trip_best: "경제 · 기록",
    abyss2: "심연", abyss3: "심연", abyss5: "심연", abyss7: "심연", abyss8: "심연", abyss9: "심연", abyss10: "심연", abyss11: "심연", abyss12: "심연", bottom_return: "심연",
    contract_hard: "심연", contract_deep: "심연", pilgrim: "심연"
  };
  D.ACHIEVEMENTS.forEach(a => { a.cat = ACH_CAT[a.id] || "탐험"; });

  // 고대 유물 8종 — 발굴하는 순간 영구 패시브가 각성됩니다.
  D.RELICS = [
    { id: "magnet", name: "자석 인장", short: "자석", color: "#7ce8ff",
      desc: "광물을 캘 때 반경 1.6칸의 광맥이 함께 빨려 들어옵니다" },
    { id: "lava", name: "화염 수호 부적", short: "화염", color: "#ff8a4a",
      desc: "용암 피해 60% 감소" },
    { id: "drill", name: "골렘의 심장", short: "심장", color: "#f0c060",
      desc: "굴착 속도 +12%" },
    { id: "fuel", name: "연료 정제기", short: "정제", color: "#8ff0cf",
      desc: "연료 소모 12% 감소" },
    { id: "value", name: "풍요의 눈", short: "풍요", color: "#ffe08a",
      desc: "광물 정산 가치 +15%" },
    { id: "hull", name: "강철 외골격", short: "외골격", color: "#a9bccd",
      desc: "선체 최대치 +30" },
    { id: "beacon", name: "승강구 열쇠", short: "열쇠", color: "#9fd8ff",
      desc: "긴급 귀환 비콘 +1 · 비콘 화물 손실 30% → 15%" },
    { id: "sonar", name: "별의 나침반", short: "나침반", color: "#b48ce8",
      desc: "소나 범위 +3칸 · 소나 연료 10 → 5" }
  ];

  // 연쇄 채굴 콤보 — 짧은 시간 안에 이어 캘수록 배율이 붙습니다.
  D.COMBO = { window: 2.6, steps: [{ n: 3, mult: 1.2 }, { n: 6, mult: 1.5 }, { n: 10, mult: 2.0 }] };

  // 심연 유물 4종 — 500m 아래 심연의 금고에서만 나옵니다.
  D.ABYSS_RELICS = [
    { id: "lantern", name: "심연 등불", color: "#ffe08a", abyss: true,
      desc: "시야 반경 +25% — 깊은 어둠에서 길이 더 보입니다" },
    { id: "anchor",  name: "중력 닻", color: "#a9bccd", abyss: true,
      desc: "모래 함몰·낙석 피해 50% 감소" },
    { id: "cooler",  name: "분출 냉각기", color: "#8ff0cf", abyss: true,
      desc: "용암 분출 피해 50% 감소" },
    { id: "echo",    name: "잔향 수정", color: "#d47bff", abyss: true,
      desc: "소나 지속 +60% · 소나 연료 3" }
  ];
  D.ALL_RELICS = D.RELICS.concat(D.ABYSS_RELICS);

  // 유물 세트 — 같은 계열 3종을 모으면 세트 효과가 발동합니다.
  // 수치는 statsFor()가 실제 스탯에 반영하고, 도감·상점·검증 스크립트가 같은 정의를 씁니다.
  D.RELIC_SETS = [
    {
      id: "pathfinder", name: "탐사대의 유산", tag: "광맥의 길", color: "#7ce8ff", ach: "set_path",
      members: ["magnet", "sonar", "value"],
      lines: ["자석 반경 +0.4칸", "소나 범위 +2칸", "정산 가치 +5%"],
      eff: { magnet: 0.4, sonar: 2, value: 0.05 }
    },
    {
      id: "bulwark", name: "불굴의 선체", tag: "부서지지 않는 몸", color: "#ff9a4a", ach: "set_bulwark",
      members: ["lava", "hull", "anchor"],
      lines: ["위험 피해 -12%", "선체 최대 +15", "연료 소모 -5%"],
      eff: { hazardCut: 0.12, hp: 15, fuelSave: 0.05 }
    },
    {
      id: "covenant", name: "심연의 계약", tag: "어둠과의 약속", color: "#d47bff", ach: "set_covenant",
      members: ["lantern", "cooler", "echo"],
      lines: ["위험 피해 -10%", "소나 범위 +1칸", "시야 반경 +10%"],
      eff: { hazardCut: 0.10, sonar: 1, light: 0.10 }
    }
  ];
  D.relicById = function (id) {
    return D.ALL_RELICS.find(r => r.id === id) || null;
  };
  D.setCount = function (set) {
    return set.members.filter(id => D.hasRelic && D.hasRelic(id)).length;
  };
  D.setActive = function (set) {
    return D.setCount(set) >= set.members.length;
  };
  D.activeSets = function () {
    return D.RELIC_SETS.filter(s => D.setActive(s));
  };
  // 금고 타일의 변형값으로 어떤 유물인지 정합니다 (100 이상 = 심연 유물).
  D.relicAt = function (v) {
    if (v === undefined || v === null) return D.RELICS[0];
    if (v >= 100) return D.ABYSS_RELICS[(v - 100) % D.ABYSS_RELICS.length];
    return D.RELICS[v % D.RELICS.length];
  };

  D.DAILY_MODS = [
    { id: "rich", name: "풍요의 날", desc: "광물 값 +35%", value: 1.35 },
    { id: "lean", name: "긴축 연료", desc: "연료 최대치 -20%", fuel: 0.8 },
    { id: "brittle", name: "균열 지대", desc: "낙석이 2배로 쏟아집니다", rocks: 2 },
    { id: "swarm", name: "딱정벌레 떼", desc: "딱정벌레가 2배로 나타납니다", bugs: 2 },
    { id: "bright", name: "탐사일", desc: "소나 범위 +2칸", sonar: 2 },
    { id: "hard", name: "단단한 지반", desc: "굴착이 15% 느립니다", dig: 1.15 }
  ];

  D.CODEX_HAZARD = [
    { id: "lava", name: "용암 포켓", desc: "닿으면 선체가 타들어갑니다. 300m 아래에서 나타납니다." },
    { id: "gas", name: "가스 분출구", desc: "드릴이 닿으면 터집니다. 주변에 거품이 보이면 피하세요." },
    { id: "rock", name: "불안정 낙석", desc: "아래를 파면 흔들리다 떨어집니다. 한 발 물러나 기다리세요." },
    { id: "bug", name: "결정 딱정벌레", desc: "광맥을 지킵니다. 드릴로 들이받거나 다이너마이트로 처치하세요." },
    { id: "golem", name: "고대 골렘", desc: "코어층의 수문장입니다. 다이너마이트 아니면 상대하기 어렵습니다." },
    { id: "vault", name: "유물 금고", desc: "금빛 틈이 보이는 암반입니다. 뚫으면 고대 유물이 나옵니다." },
    { id: "sand", name: "함몰 모래", desc: "심연의 무른 모래층입니다. 파면 위쪽 모래가 무너져 내립니다." },
    { id: "vent", name: "용암 분출구", desc: "심연 바닥의 균열입니다. 붉게 달아오르면 곧 불기둥이 솟습니다." },
    { id: "saw", name: "회전 톱니", desc: "고대 기계의 톱니입니다. 붉게 경고한 뒤 1초간 돌며, 맞닿은 칸에 8 피해를 줍니다." }
  ];

  D.TIPS = [
    "아래로 파고들어 광물을 캔 뒤, 제트팩으로 지상까지 올라오세요.",
    "연료가 25% 아래로 떨어지면 귀환을 준비하세요.",
    "승강구를 한 번 찾으면 그곳에서 바로 지상으로 올라갈 수 있습니다.",
    "다이너마이트는 딱정벌레와 단단한 암반에 효과적입니다.",
    "가방이 가득 차면 광물을 더 캘 수 없습니다.",
    "소나는 암벽 너머 광맥을 잠깐 비춰 줍니다.",
    "깊은 곳의 광물일수록 비싸지만, 그만큼 돌아오기 어렵습니다.",
    "3초 안에 광물을 이어 캐면 연쇄 배율이 붙습니다 — 최대 ×2.0.",
    "금빛으로 반짝이는 황금 광맥은 값이 2.2배, 연쇄도 2칸 올려 줍니다.",
    "유물 금고를 열면 그 유물의 힘이 영구히 각성합니다.",
    "500m 코어를 깨면 심연이 열립니다 — 지층마다 다른 위험이 기다립니다.",
    "심연의 함몰 모래는 파는 순간 위쪽이 무너집니다. 한 칸 물러나세요.",
    "용암 분출구가 붉게 달아오르면 그 위를 비켜 지나가세요.",
    "고대 기계 폐허의 톱니는 돌기 직전에 낮게 웅웅거립니다.",
    "심연에 들어가면 보급소에 심연 드릴·탱크·장갑이 열립니다.",
    "심연 등급에 닿으면 연료·선체 같은 영구 보상이 붙습니다.",
    "심연은 300m마다 더 위험해지고 광물 값도 6%씩 오릅니다.",
    "같은 계열 유물 3종을 모으면 세트 효과가 발동합니다 — 도감 > 유물에서 확인하세요.",
    "1500m 아래에서는 광맥이 희귀 광맥으로 무리 지어 나옵니다 — 한 번에 크게 벌 기회입니다.",
    "험난·심연 계약 목표를 채우면 인장이 남아 광물 가치와 연료가 영구히 오릅니다.",
    "계약을 못 채워도 괜찮습니다 — 다음 원정 목표가 그 계약의 재도전으로 이어집니다."
  ];

  // ── 업그레이드 표기 단일 소스 ─────────────────────────
  // 상점·툴팁·검증 스크립트가 모두 이 함수에서 문구를 가져와 수치가 어긋나지 않습니다.
  const DRILL_MULT = lv => 1 + 0.28 * (lv - 1);
  const JET_TIME = lv => 0.135 - 0.012 * (lv - 1);
  const FUEL_MAX = lv => [120, 160, 205, 260, 320][lv - 1];
  const CARGO_MAX = lv => [8, 12, 16, 22, 28][lv - 1];
  const HULL_MAX = lv => [100, 125, 155, 190, 230][lv - 1];
  const SONAR_R = lv => [6, 8, 10, 12, 15][lv - 1];
  const DYN_N = lv => [2, 3, 4, 5, 6][lv - 1];
  D.upBase = { drill: DRILL_MULT, jet: JET_TIME, fuel: FUEL_MAX, cargo: CARGO_MAX, hull: HULL_MAX, sonar: SONAR_R, dyn: DYN_N };

  // 그 레벨에서 실제로 적용되는 효과 문구 (유물·오늘의 시련 보정 포함)
  D.upNoteText = function (id, lv) {
    switch (id) {
      case "drill":
        if (lv <= 1) return "기본 드릴";
        return "굴착 시간 -" + Math.round((1 - 1 / DRILL_MULT(lv)) * 100) + "%" + (lv >= 3 ? " · 티타늄" : "");
      case "jet":
        if (lv <= 1) return "기본 부양";
        return "이동 속도 +" + Math.round((0.135 / JET_TIME(lv) - 1) * 100) + "%";
      case "fuel":
        return "연료 " + FUEL_MAX(lv) + " L";
      case "cargo":
        return "가방 " + CARGO_MAX(lv) + "칸";
      case "hull": {
        const bonus = D.hasRelic && D.hasRelic("hull") ? 30 : 0;
        return "내구 " + (HULL_MAX(lv) + bonus) + (bonus ? " (외골격 +30)" : "");
      }
      case "util": {
        const sonar = SONAR_R(lv) + ((D.S && D.S.mods && D.S.mods.sonar) || 0) + (D.hasRelic && D.hasRelic("sonar") ? 3 : 0);
        return "소나 " + sonar + "칸 · 폭약 " + DYN_N(lv);
      }
    }
    return "";
  };
  D.upNowText = function (id) {
    return D.upNoteText(id, (D.S && D.S.upgrades && D.S.upgrades[id]) || 1);
  };

  // 유물이 지금 내 수치에 얼마나 반영됐는지 — 보급소·도감 카드에 그대로 씁니다.
  D.relicNow = function (id) {
    const owned = D.hasRelic && D.hasRelic(id);
    if (!owned) return null;
    const st = D.statsFor ? D.statsFor() : null;
    switch (id) {
      case "magnet":  return "지금 반경 " + (st ? st.magnet.toFixed(1) : "1.6") + "칸 · 최대 2개 흡입";
      case "lava":    return "지금 용암 피해 -60%";
      case "drill":   return "지금 굴착 시간 -11%";
      case "fuel":    return "지금 연료 소모 -12%";
      case "value":   return "지금 정산 가치 +" + (st ? Math.round((st.valueBonus - 1) * 100) : 15) + "%";
      case "hull": {
        const setHp = st && st.sets ? st.sets.hp : 0;
        return "지금 선체 최대 " + (st ? st.maxHp : 100) + " (+30" + (setHp ? " · 세트 +" + setHp : "") + ")";
      }
      case "beacon":  return "지금 비콘 " + (D.S ? (D.S.beaconMax || 2) : 2) + "개 · 화물 손실 15%";
      case "sonar": {
        const setSonar = st && st.sets ? st.sets.sonar : 0;
        return "지금 소나 " + (st ? st.sonar : 6) + "칸 · 연료 5" + (setSonar ? " · 세트 +" + setSonar : "");
      }
      case "lantern": return "지금 시야 반경 +" + (st ? Math.round((st.light - 1) * 100) : 25) + "%";
      case "anchor":  return "지금 모래·낙석 피해 -50%";
      case "cooler":  return "지금 용암 분출 피해 -50%";
      case "echo":    return "지금 소나 지속 +60% · 연료 3";
    }
    return null;
  };

  // 유물 각성 순간의 한 줄 연출 문구
  D.relicAwakenLine = {
    magnet: "광맥이 몸 쪽으로 휘어듭니다",
    lava: "열기가 선체를 비껴갑니다",
    drill: "드릴이 낮게 울립니다",
    fuel: "연료 탱크가 맑게 채워집니다",
    value: "광물이 더 무겁게 손에 남습니다",
    hull: "선체에 강철 판이 덧대집니다",
    beacon: "승강구의 불빛이 둘로 늘어납니다",
    sonar: "귀에 파동이 먼저 닿습니다",
    lantern: "어둠이 한 걸음 물러납니다",
    anchor: "모래가 무거워집니다",
    cooler: "분출구의 열기가 식습니다",
    echo: "파동이 돌아와 머뭄니다"
  };
})(window.DCM);
