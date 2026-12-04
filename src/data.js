/* 딥 코어 마이너 — 데이터 정의 */
window.DCM = window.DCM || {};
(function (D) {
  "use strict";

  D.VER = "1.1.0";
  D.W = 30;            // 가로 타일 수
  D.SKY = 4;           // 지상 위 하늘 행 수
  D.MAX_ROW = 104;     // 500m 지점 마지막 행
  D.CORE_DEPTH = 500;

  D.BIOMES = [
    {
      id: "soil", name: "햇살 토양층", from: 0, to: 90, bg: "bg_soil",
      dirt: ["#6b4426", "#704729", "#664022"], rim: "#8f6134", deep: "#3b2313",
      fog: "rgba(46,26,10,0.42)", accent: "#c98a4b", sky: "#f2a84a"
    },
    {
      id: "lime", name: "석회 동굴층", from: 90, to: 190, bg: "bg_lime",
      dirt: ["#3f4c54", "#43515a", "#3b474f"], rim: "#6d818c", deep: "#222b31",
      fog: "rgba(16,28,34,0.46)", accent: "#8fb6c4", sky: "#7c9aa6"
    },
    {
      id: "amethyst", name: "자수정 맥층", from: 190, to: 300, bg: "bg_amethyst",
      dirt: ["#3d3252", "#413659", "#392e4d"], rim: "#7a64a8", deep: "#1f1930",
      fog: "rgba(30,18,48,0.46)", accent: "#b48ce8", sky: "#8a6cc0"
    },
    {
      id: "lava", name: "용암 현무암층", from: 300, to: 410, bg: "bg_lava",
      dirt: ["#352a2c", "#392d2f", "#322729"], rim: "#7a4a3a", deep: "#160f10",
      fog: "rgba(40,12,8,0.44)", accent: "#e2662c", sky: "#c04a24"
    },
    {
      id: "core", name: "고대 코어층", from: 410, to: 500, bg: "bg_core",
      dirt: ["#213c3a", "#25413e", "#1e3634"], rim: "#4f8a7c", deep: "#0d1c1b",
      fog: "rgba(6,26,24,0.46)", accent: "#f0c060", sky: "#2f6f64"
    },
    {
      id: "abyss", name: "심연", from: 500, to: 9999, bg: "bg_core",
      dirt: ["#241d33", "#2d2440", "#171222"], rim: "#6a4f8e", deep: "#0c0814",
      fog: "rgba(18,8,28,0.5)", accent: "#d47bff", sky: "#3a2450"
    }
  ];

  D.ORES = [
    { id: "copper",   name: "구리",       from: 0,   to: 165,  value: 18,  w: 1, hard: 1.0, color: "#d97b3f", light: "#f2a86a", dark: "#8a4420", shape: "nugget" },
    { id: "coal",     name: "석탄",       from: 20,  to: 210, value: 14,  w: 1, hard: 0.9, color: "#4a4a56", light: "#7c7c8c", dark: "#26262e", shape: "lump" },
    { id: "silver",   name: "은",         from: 55,  to: 210, value: 58,  w: 1, hard: 1.1, color: "#c3d2df", light: "#f0f6fb", dark: "#7c8d9c", shape: "crystal" },
    { id: "emerald",  name: "에메랄드",   from: 105, to: 285, value: 120, w: 1, hard: 1.2, color: "#2fd07a", light: "#8dffc0", dark: "#17774a", shape: "crystal" },
    { id: "gold",     name: "금",         from: 165, to: 355, value: 195, w: 1, hard: 1.3, color: "#ffcd3c", light: "#fff0a8", dark: "#a8791a", shape: "nugget" },
    { id: "amethyst", name: "자수정",     from: 205, to: 400, value: 165, w: 1, hard: 1.25, color: "#a874ff", light: "#ddc2ff", dark: "#5d3aa0", shape: "cluster" },
    { id: "ruby",     name: "루비",       from: 300, to: 455, value: 350, w: 1, hard: 1.5, color: "#ff4a63", light: "#ffa3b0", dark: "#96202f", shape: "crystal" },
    { id: "titan",    name: "티타늄",     from: 335, to: 480, value: 290, w: 1, hard: 2.1, color: "#a9bccd", light: "#e6f2ff", dark: "#5b6c7c", shape: "lump" },
    { id: "star",     name: "별빛 수정",  from: 400, to: 498, value: 580, w: 1, hard: 1.7, color: "#7ce8ff", light: "#d6faff", dark: "#2c7f99", shape: "star" },
    { id: "relic",    name: "고대 유물",  from: 428, to: 500, value: 920, w: 2, hard: 1.9, color: "#ffd06b", light: "#fff3c4", dark: "#a07421", shape: "relic" }
  ];

  D.UPGRADES = [
    {
      id: "drill", name: "드릴 출력", desc: "단단한 암석을 더 빨리 뚫습니다", icon: "drill",
      cost: [240, 780, 2100, 5400, 12000],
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
      cost: [200, 640, 1700, 4400, 9800],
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
      cost: [260, 820, 2200, 5600, 12500],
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
      cost: [220, 700, 1900, 4800, 11000],
      levels: [
        { label: "8칸", note: "기본 가방" },
        { label: "11칸", note: "가방 +3" },
        { label: "15칸", note: "가방 +7" },
        { label: "20칸", note: "가방 +12" },
        { label: "26칸", note: "가방 +18" }
      ]
    },
    {
      id: "hull", name: "선체 장갑", desc: "용암과 낙석을 더 많이 버팁니다", icon: "hull",
      cost: [230, 720, 1950, 5000, 11500],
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
      cost: [280, 860, 2300, 5800, 13000],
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
    { depth: 400, row: 0, col: 0, name: "400m 승강구" }
  ];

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
    { id: "nohit", name: "무결점 원정", desc: "피해 없이 150m 아래에서 귀환했습니다" }
  ];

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
    { id: "vault", name: "유물 금고", desc: "금빛 틈이 보이는 암반입니다. 뚫으면 고대 유물이 나옵니다." }
  ];

  D.TIPS = [
    "아래로 파고들어 광물을 캔 뒤, 제트팩으로 지상까지 올라오세요.",
    "연료가 25% 아래로 떨어지면 귀환을 준비하세요.",
    "승강구를 한 번 찾으면 그곳에서 바로 지상으로 올라갈 수 있습니다.",
    "다이너마이트는 딱정벌레와 단단한 암반에 효과적입니다.",
    "가방이 가득 차면 광물을 더 캘 수 없습니다.",
    "소나는 암벽 너머 광맥을 잠깐 비춰 줍니다.",
    "깊은 곳의 광물일수록 비싸지만, 그만큼 돌아오기 어렵습니다."
  ];
})(window.DCM);
