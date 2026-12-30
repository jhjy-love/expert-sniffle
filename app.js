/* ============================================================
   BUSINESS DIAGNOSIS BRIEF — Business Basecamp OS
   내 사업 1:1 이메일 진단 · 작성 브리프 (PART 1~5)
   ============================================================ */

/* ------------------------------------------------------------
   CONFIG — 운영 설정은 여기서만 바꾸면 됩니다.
   · recipientEmail : 진단 브리프를 받는 운영자 이메일 (mailto 수신 주소).
                      공개 화면 문구에는 주소를 표시하지 않고 이 상수만 씁니다.
   · submitEndpoint : Google Apps Script Web App 등 POST 엔드포인트 주소.
                      비워 두면 복사·이메일·파일 저장만 사용하고,
                      주소를 넣으면 완료 화면에 「온라인으로 바로 제출」 버튼이 나타납니다.
                      (Apps Script 는 doPost(e) 에서 JSON.parse(e.postData.contents) 로 받습니다)
   ------------------------------------------------------------ */
const CONFIG = {
  brand: "Business Basecamp",
  product: "BASECAMP OS",
  recipientEmail: "ijj9876659@gmail.com",
  submitEndpoint: "", // 예: "https://script.google.com/macros/s/AKfycb.../exec"
  storageKey: "basecamp.diagnosis.draft.v1",
  timeZone: "Asia/Seoul"
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/* ------------------------------------------------------------
   선택지 라벨 — 「내 사업 1:1 이메일 진단」 작성 시트 PART 1~5 기준
   ------------------------------------------------------------ */
const OPT = {
  bizType: {
    product: "실물 상품 (스마트스토어 · 쿠팡 · 자사몰 · 오프라인 매장 등)",
    digital: "디지털 상품 (전자책 · 템플릿 · 강의 · 영상 등)",
    service: "지식 · 서비스 (코칭 · 컨설팅 · 대행 · 수업 · 수리 등)",
    undecided: "아직 무엇을 팔지 정하지 못했어요",
    other: "기타"
  },
  stage: {
    prep: "준비 중 — 아이디어만 있고 아직 만든 것이 없어요",
    pre: "첫 판매 전 — 상품은 있는데 한 건도 팔지 못했어요",
    selling: "팔고 있어요 — 최근 3개월 안에 판매가 있었어요",
    stopped: "팔았지만 지금은 멈췄어요"
  },
  team: {
    solo: "혼자 (1인)",
    family: "가족 · 지인과 함께 (2~3명)",
    staff: "직원이 있어요"
  },
  channels: {
    smartstore: "스마트스토어",
    coupang: "쿠팡",
    landing: "내 홈페이지 · 랜딩페이지",
    platform: "크몽 · 래피드 · 크티 같은 판매 플랫폼",
    social: "인스타그램 · 스레드 · 블로그 · 유튜브",
    offline: "오프라인 매장 · 현장",
    referral: "지인 소개 · 입소문",
    none: "아직 없음"
  },
  pIssues: {
    undecided: "무엇을 팔지 아직 못 정했어요",
    whyUnknown: "상품은 있는데 사람들이 왜 사는지 잘 모르겠어요",
    praiseNoBuy: "좋다고 말은 하는데 실제로는 안 사요",
    noDiff: "다른 곳과 비교해서 뭐가 나은지 말이 안 나와요",
    priceUnknown: "가격을 얼마로 해야 할지 모르겠어요",
    noMargin: "팔수록 남는 돈이 없거나 손해예요",
    none: "해당 없음"
  },
  cIssues: {
    inquiryNoPay: "문의 · 방문은 오는데 결제가 안 돼요",
    bounce: "상세페이지에 들어오긴 하는데 금방 나가요",
    cartAbandon: "장바구니에 담고 결제를 안 해요",
    priceDrop: "가격을 보면 연락이 끊겨요",
    quoteNoClose: "견적 · 상담을 하고도 계약이 안 돼요",
    checkoutExit: "결제 화면에서 빠져나가요",
    none: "해당 없음"
  },
  tIssues: {
    noVisitors: "하루에 오는 사람이 거의 없어요",
    noSource: "들어오는 사람 수는 아는데 어디서 왔는지 몰라요",
    noViews: "콘텐츠를 올려도 조회가 안 나와요",
    adsFail: "광고를 켜면 돈만 나가고 결과가 없어요 / 아직 못 켰어요",
    noSearch: "검색해도 내 상품이 안 나와요",
    oneChannel: "해 본 채널이 하나뿐이에요",
    none: "해당 없음"
  },
  bottleneck: {
    product: "상품 — 무엇을 팔지, 왜 안 사는지, 가격",
    conversion: "전환 — 사려는 사람이 결제까지 안 감",
    traffic: "트래픽 — 보는 사람이 너무 적음",
    other: "기타"
  }
};

/* ------------------------------------------------------------
   보고서 스키마 (완성 브리프 문서 · 복사 텍스트 · 저장 파일 공용)
   ------------------------------------------------------------ */
const SCHEMA = [
  {
    step: 1, title: "PART 1. 지금 하는 사업 기본 정보",
    rows: [
      { no: "1-0", key: "brand", label: "브랜드 · 사업명" },
      { no: "1-1", key: "bizType", label: "사업 형태", opt: "bizType", alt: "bizTypeOther" },
      { no: "1-2", key: "oneLiner", label: "파는 상품(또는 서비스) 한 줄 설명" },
      { no: "1-3", key: "stage", label: "지금 단계", opt: "stage" },
      { no: "1-4", key: "channels", label: "지금 파는 곳", opt: "channels", multi: true, alt: "channelOther" },
      { no: "1-5", key: "team", label: "함께 하는 사람", opt: "team", staffKey: "staffCount" }
    ]
  },
  {
    step: 2, title: "PART 2. 핵심 숫자",
    rows: [
      { no: "2-0", key: "survivalPaste", label: "생존계산기 요약 복사 붙여넣기", raw: true, multiline: true },
      { no: "2-1", key: "price", label: "대표 상품의 판매가", money: true },
      { no: "2-2", key: "cost", label: "건당 원가", money: true },
      { no: "2-3", key: "fee", label: "건당 수수료율", percent: true },
      { no: "—", key: "unit", label: "건당 남는 돈 (공헌이익)", calc: true },
      { no: "—", key: "calcMargin", label: "마진율", calc: true },
      { no: "2-4", key: "fixedCost", label: "월 고정비 합계", money: true },
      { no: "2-5", key: "adSpend", label: "월 광고비", money: true },
      { no: "2-6", key: "avgRevenue", label: "최근 1~3개월 평균 매출", money: true },
      { no: "2-6", key: "orders", label: "최근 1~3개월 평균 주문 수", count: "건" },
      { no: "—", key: "calcBep", label: "본전 판매 개수", calc: true },
      { no: "2-7", key: "monthlyRecords", label: "최근 1~3개월 월별 기록", multiline: true },
      { no: "2-8", key: "targetProfit", label: "이번 달 손에 쥐고 싶은 순수익", money: true },
      { no: "—", key: "calcTarget", label: "목표 순수익까지 필요한 판매", calc: true }
    ]
  },
  {
    step: 3, title: "PART 3. 지금 어디가 막혔는가",
    rows: [
      { no: "3-1", key: "pIssues", label: "체크 — 상품에서 막힌 것", opt: "pIssues", multi: true, grp: "3-1. 상품 — 만들고 파는 것 자체가 막힐 때" },
      { no: "3-1", key: "pBuyerWhy", label: "사는 사람은 누구이고, 왜 사나요?", grp: "3-1. 상품 — 만들고 파는 것 자체가 막힐 때" },
      { no: "3-1", key: "pNotBuyReason", label: "안 사는 사람은 뭐라고 하나요?", grp: "3-1. 상품 — 만들고 파는 것 자체가 막힐 때" },
      { no: "3-1", key: "pAdvantage", label: "다른 선택지와 비교해 내가 나은 점 한 가지", grp: "3-1. 상품 — 만들고 파는 것 자체가 막힐 때" },
      { no: "3-1", key: "pPriceWorry", label: "가격을 정하면서 고민한 점", grp: "3-1. 상품 — 만들고 파는 것 자체가 막힐 때" },
      { no: "3-2", key: "cIssues", label: "체크 — 전환에서 막힌 것", opt: "cIssues", multi: true, grp: "3-2. 전환 — 사려고 온 사람이 결제까지 가지 않을 때" },
      { no: "3-2", key: "cWhereStop", label: "사람들이 어느 지점까지 오다가 멈추나요?", grp: "3-2. 전환 — 사려고 온 사람이 결제까지 가지 않을 때" },
      { no: "3-2", key: "cLink", label: "판매 페이지 · 상세페이지 · 견적서 링크", grp: "3-2. 전환 — 사려고 온 사람이 결제까지 가지 않을 때" },
      { no: "3-2", key: "cObjection", label: "거절할 때 실제로 하는 말 (들린 그대로)", grp: "3-2. 전환 — 사려고 온 사람이 결제까지 가지 않을 때" },
      { no: "3-2", key: "cEditWish", label: "판매 글에서 바꾸고 싶은 곳 한 군데", grp: "3-2. 전환 — 사려고 온 사람이 결제까지 가지 않을 때" },
      { no: "3-3", key: "tIssues", label: "체크 — 트래픽에서 막힌 것", opt: "tIssues", multi: true, grp: "3-3. 트래픽 — 보는 사람이 너무 적거나, 봐도 늘지 않을 때" },
      { no: "3-3", key: "tInflow", label: "사람들은 주로 어디로 들어오나요?", grp: "3-3. 트래픽 — 보는 사람이 너무 적거나, 봐도 늘지 않을 때" },
      { no: "3-3", key: "tTried", label: "해 본 마케팅과 반응", grp: "3-3. 트래픽 — 보는 사람이 너무 적거나, 봐도 늘지 않을 때" },
      { no: "3-3", key: "tNumbers", label: "하루 또는 한 달 유입 숫자", grp: "3-3. 트래픽 — 보는 사람이 너무 적거나, 봐도 늘지 않을 때" },
      { no: "3-3", key: "tHardest", label: "콘텐츠나 광고에서 막힌 곳", grp: "3-3. 트래픽 — 보는 사람이 너무 적거나, 봐도 늘지 않을 때" }
    ]
  },
  {
    step: 4, title: "PART 4. 제일 급한 고민과 원하는 결과",
    rows: [
      { no: "4-1", key: "bottleneck", label: "지금 가장 급한 곳", opt: "bottleneck", alt: "bottleneckOther" },
      { no: "4-1", key: "bottleneckLine", label: "그 문제를 한 문장으로" },
      { no: "4-2", key: "goal30", label: "30일 뒤 어떤 상태면 됐다고 느낄까요?" },
      { no: "4-3", key: "triedFailed", label: "이미 해 봤는데 안 통했던 것" }
    ]
  },
  {
    step: 5, title: "PART 5. 답장 받을 곳과 참고 링크",
    rows: [
      { no: "5-1", key: "email", label: "답장 받을 이메일" },
      { no: "5-2", key: "name", label: "불러드릴 이름" },
      { no: "5-3", key: "links", label: "참고 링크", multiline: true },
      { no: "5-4", key: "extra", label: "추가로 하고 싶은 말", multiline: true }
    ]
  }
];

/* 완성도 가중치 — 합계 100 */
const WEIGHTS = {
  brand: 5, bizType: 3, oneLiner: 4, stage: 3, channels: 2, team: 3, // 20
  price: 4, cost: 4, fee: 2, fixedCost: 4, adSpend: 2, avgRevenue: 2, orders: 2, // 20
  pIssues: 2, pBuyerWhy: 2, pNotBuyReason: 2, pAdvantage: 2, pPriceWorry: 2, // 10
  cIssues: 2, cWhereStop: 2, cLink: 1, cObjection: 2, cEditWish: 1, // 8
  tIssues: 2, tInflow: 1, tTried: 1, tNumbers: 1, tHardest: 1, // 6 → 24
  bottleneck: 5, bottleneckLine: 5, goal30: 6, triedFailed: 4, // 20
  email: 10, name: 3, links: 1, extra: 2 // 16
};
const STEP_KEYS = {
  1: ["brand", "bizType", "oneLiner", "stage", "channels", "team"],
  2: ["price", "cost", "fee", "fixedCost", "adSpend", "avgRevenue", "orders"],
  3: ["pIssues", "pBuyerWhy", "pNotBuyReason", "pAdvantage", "pPriceWorry", "cIssues", "cWhereStop", "cLink", "cObjection", "cEditWish", "tIssues", "tInflow", "tTried", "tNumbers", "tHardest"],
  4: ["bottleneck", "bottleneckLine", "goal30", "triedFailed"],
  5: ["email", "name", "links", "extra"]
};
const STEP_NAMES = ["사업 기본 정보", "핵심 숫자", "막힌 곳 진단", "급한 고민 · 목표", "답장 받을 곳"];
const NEXT_TOAST = {
  2: "사업 기본 정보가 기록되었습니다. 이제 숫자로 구조를 봅니다.",
  3: "핵심 지표가 기록되었습니다. 이제 상품 · 전환 · 트래픽 세 곳에서 막힌 곳을 짚어봅니다.",
  4: "3대 축 진단이 정리되었습니다. 이제 가장 급한 곳 하나를 고릅니다.",
  5: "급한 고민과 목표가 잡혔습니다. 마지막으로 답장 받을 곳을 적어 주세요."
};

/* ------------------------------------------------------------
   유틸
   ------------------------------------------------------------ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
}
function nl2br(s) { return esc(s).split("\n").map(l => l.trim()).filter(Boolean).join("<br>"); }
function toNum(v) {
  if (v === undefined || v === null) return null;
  const s = String(v).replace(/,/g, "").trim();
  if (s === "" || s === ".") return null;
  const n = Number(s);
  return isFinite(n) ? n : null;
}
function fmtWon(n) { return Math.round(n).toLocaleString("ko-KR") + "원"; }
function fmtNum(n) { return Math.round(n).toLocaleString("ko-KR"); }
function fmtPct(n) {
  const r = Math.round(n * 10) / 10;
  return (Number.isInteger(r) ? String(r) : r.toFixed(1)) + "%";
}
function kstDot(ts) {
  const d = ts ? new Date(ts) : new Date();
  return new Intl.DateTimeFormat("ko-KR", { timeZone: CONFIG.timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}
function kstYmd(ts) {
  const d = ts ? new Date(ts) : new Date();
  return new Intl.DateTimeFormat("en-CA", { timeZone: CONFIG.timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(d).replace(/-/g, "");
}
function kstTime(ts) {
  const d = ts ? new Date(ts) : new Date();
  return new Intl.DateTimeFormat("ko-KR", { timeZone: CONFIG.timeZone, hour: "2-digit", minute: "2-digit", hour12: false }).format(d);
}

/* ------------------------------------------------------------
   상태
   ------------------------------------------------------------ */
let state = { answers: {}, unknown: {}, step: 1, visited: [1], receipt: "", completedAt: 0, submitted: false, updatedAt: 0 };
let saveTimer = null;

function clampStep(n) { n = Number(n) || 1; return Math.min(5, Math.max(1, n)); }

function loadDraft() {
  try {
    const raw = localStorage.getItem(CONFIG.storageKey);
    if (!raw) return false;
    const d = JSON.parse(raw);
    if (!d || typeof d !== "object") return false;
    state.answers = (d.answers && typeof d.answers === "object") ? d.answers : {};
    state.unknown = (d.unknown && typeof d.unknown === "object") ? d.unknown : {};
    state.step = clampStep(d.step);
    state.visited = Array.isArray(d.visited) ? d.visited.filter(n => n >= 1 && n <= 5) : [state.step];
    state.receipt = typeof d.receipt === "string" ? d.receipt : "";
    state.completedAt = Number(d.completedAt) || 0;
    state.submitted = !!d.submitted;
    state.updatedAt = Number(d.updatedAt) || 0;
    return true;
  } catch (e) { return false; }
}

function persist() {
  state.updatedAt = Date.now();
  try {
    localStorage.setItem(CONFIG.storageKey, JSON.stringify({
      answers: state.answers, unknown: state.unknown, step: state.step, visited: state.visited,
      receipt: state.receipt, completedAt: state.completedAt, submitted: state.submitted, updatedAt: state.updatedAt
    }));
  } catch (e) { /* 저장소를 쓸 수 없는 환경: 메모리 상태로 계속 동작 */ }
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { persist(); flashSaved(); }, 250);
}

function flashSaved() {
  const st = $("#saveState"), tx = $("#saveText");
  if (!tx) return;
  tx.textContent = "임시저장됨 · " + kstTime(state.updatedAt || Date.now());
  st.classList.remove("is-pulse");
  void st.offsetWidth;
  st.classList.add("is-pulse");
}

/* ------------------------------------------------------------
   값 판정 · 표시
   ------------------------------------------------------------ */
function isUnknown(key) { return !!state.unknown[key]; }
function has(key) {
  const v = state.answers[key];
  if (Array.isArray(v)) return v.length > 0;
  return typeof v === "string" && v.trim() !== "";
}
function hasAnyAnswer() {
  return Object.keys(state.answers).some(k => has(k)) || Object.keys(state.unknown).some(k => state.unknown[k]);
}
function isAnswered(key) {
  if (isUnknown(key)) return true;
  if (key === "email") return EMAIL_RE.test(String(state.answers.email || "").trim());
  return has(key);
}
function optText(optKey, v) { return (OPT[optKey] && OPT[optKey][v]) || v || ""; }

function scoreOf(keys) {
  let s = 0, t = 0;
  keys.forEach(k => { t += WEIGHTS[k]; if (isAnswered(k)) s += WEIGHTS[k]; });
  return { s, t };
}
function completeness() {
  let total = 0;
  Object.keys(STEP_KEYS).forEach(n => { total += scoreOf(STEP_KEYS[n]).s; });
  return Math.min(100, Math.round(total));
}
function stepPct(n) {
  const sc = scoreOf(STEP_KEYS[n]);
  return sc.t ? Math.round((sc.s / sc.t) * 100) : 0;
}

function calc() {
  const p = toNum(state.answers.price);
  const c = toNum(state.answers.cost);
  const feeUnknown = isUnknown("fee");
  if (p === null || c === null || p <= 0 || feeUnknown) return { ready: false, feeUnknown };
  const f = toNum(state.answers.fee) || 0;
  const unit = p - c - p * (f / 100);
  const margin = (unit / p) * 100;
  const fc = toNum(state.answers.fixedCost);
  const orders = toNum(state.answers.orders);
  const target = toNum(state.answers.targetProfit);
  const bep = (fc !== null && unit > 0) ? Math.ceil(fc / unit) : null;
  const targetUnits = (target !== null && unit > 0) ? Math.ceil(target / unit) : null;
  return { ready: true, price: p, cost: c, fee: f, unit, margin, fc, orders, target, bep, targetUnits };
}

function displayValue(key) {
  if (isUnknown(key)) return "모름";
  const v = state.answers[key];
  switch (key) {
    case "price": case "cost": case "fixedCost": case "adSpend": case "avgRevenue": case "targetProfit":
      return has(key) ? fmtWon(Number(v)) : "미입력";
    case "fee": return has(key) ? (v + "%") : "미입력";
    case "orders": return has(key) ? (fmtNum(Number(v)) + "건") : "미입력";
    case "staffCount": return has(key) ? (fmtNum(Number(v)) + "명") : "미입력";
    case "bizType": {
      if (!has(key)) return "미입력";
      let t = optText("bizType", v);
      if (v === "other" && has("bizTypeOther")) t += " — " + state.answers.bizTypeOther.trim();
      return t;
    }
    case "stage": case "bottleneck":
      return has(key) ? optText(key, v) : "미입력";
    case "team": {
      if (!has(key)) return "미입력";
      let t = optText("team", v);
      if (v === "staff" && has("staffCount")) t += " (" + fmtNum(Number(state.answers.staffCount)) + "명)";
      return t;
    }
    case "channels": {
      if (!has(key)) return "미입력";
      const parts = (v || []).map(x => optText("channels", x));
      if (has("channelOther")) parts.push(state.answers.channelOther.trim());
      return parts.join(", ");
    }
    case "bottleneckExtra": {
      if (state.answers.bottleneck === "other" && has("bottleneckOther")) return state.answers.bottleneckOther.trim();
      return "";
    }
    case "pIssues": case "cIssues": case "tIssues":
      return has(key) ? (v || []).map(x => optText(key, x)).join(", ") : "미입력";
    default:
      return has(key) ? String(v).trim() : "미입력";
  }
}

function rowValue(row) {
  const c = calc();
  if (row.key === "unit") return c.ready ? fmtWon(c.unit) : "—";
  if (row.key === "calcMargin") return c.ready ? fmtPct(c.margin) : "—";
  if (row.key === "calcBep") {
    if (c.bep == null) return "—";
    return fmtNum(c.bep) + "개 (본전 매출 " + fmtWon(c.bep * c.price) + ")";
  }
  if (row.key === "calcTarget") {
    if (c.targetUnits == null) return "—";
    return fmtNum(c.targetUnits) + "개 / 월";
  }
  if (row.raw) {
    if (!has(row.key)) return "미입력";
    return String(state.answers[row.key]).trim();
  }
  let val = displayValue(row.key);
  if (row.key === "bottleneck" && state.answers.bottleneck === "other" && has("bottleneckOther")) {
    val += " — " + state.answers.bottleneckOther.trim();
  }
  return val;
}

/* ------------------------------------------------------------
   DOM 초기화 — 필드 바인딩
   ------------------------------------------------------------ */
function initFields() {
  $$("[data-field]").forEach(el => {
    if (!el.dataset.ph) el.dataset.ph = el.getAttribute("placeholder") || "";
    const ev = el.tagName === "SELECT" ? "change" : "input";
    el.addEventListener(ev, () => onFieldInput(el));
    el.addEventListener("blur", () => onFieldBlur(el));
    el.addEventListener("focus", () => onFieldFocus(el));
  });

  $$("input[type=radio][name]").forEach(r => {
    r.addEventListener("change", () => {
      if (!r.checked) return;
      state.answers[r.name] = r.value;
      syncRadios();
      syncConditionals();
      onStateChange();
    });
  });

  $$(".chips[data-multi]").forEach(box => {
    box.addEventListener("click", e => {
      const btn = e.target.closest(".chip");
      if (!btn) return;
      const key = box.dataset.multi;
      const val = btn.dataset.value;
      let arr = Array.isArray(state.answers[key]) ? state.answers[key].slice() : [];
      if (arr.includes(val)) {
        arr = arr.filter(v => v !== val);
      } else if (val === "none") {
        arr = ["none"];
      } else {
        arr = arr.filter(v => v !== "none");
        arr.push(val);
      }
      state.answers[key] = arr;
      syncChips(key);
      onStateChange();
    });
  });

  $$("input[data-unknown]").forEach(cb => {
    cb.addEventListener("change", () => {
      const key = cb.dataset.unknown;
      const input = $(`[data-field="${key}"]`);
      if (cb.checked) {
        state.unknown[key] = true;
        state.answers[key] = "";
        if (input) input.value = "";
      } else {
        delete state.unknown[key];
      }
      applyUnknownState(key);
      onStateChange();
    });
  });

  $("#btnParsePaste").addEventListener("click", parseSurvival);
}

function onFieldFocus(el) {
  if (el.hasAttribute("data-num") && !el.hasAttribute("data-decimal")) {
    const raw = (state.answers[el.dataset.field] || "").replace(/,/g, "");
    if (raw) el.value = raw;
  }
}
function onFieldBlur(el) {
  if (el.hasAttribute("data-num") && !el.hasAttribute("data-decimal")) {
    const n = toNum(state.answers[el.dataset.field]);
    if (n !== null) el.value = n.toLocaleString("ko-KR");
  }
}
function onFieldInput(el) {
  const key = el.dataset.field;
  let v = el.value;
  if (el.hasAttribute("data-num")) {
    if (el.hasAttribute("data-decimal")) {
      v = v.replace(/[^0-9.]/g, "").replace(/(\..*)\./g, "$1");
    } else {
      v = v.replace(/[^0-9]/g, "");
    }
    if (el.value !== v) el.value = v;
  }
  state.answers[key] = v;
  if (key === "email" && EMAIL_RE.test(v.trim())) $("#emailError").hidden = true;
  onStateChange();
}

function applyUnknownState(key) {
  const wrap = $(`[data-numfield="${key}"]`);
  const input = $(`[data-field="${key}"]`);
  const cb = $(`input[data-unknown="${key}"]`);
  const on = !!state.unknown[key];
  if (cb) cb.checked = on;
  if (wrap) wrap.classList.toggle("is-unknown", on);
  if (input) {
    input.disabled = on;
    input.placeholder = on ? "모름" : (input.dataset.ph || "");
    if (on) input.value = "";
  }
}

function syncChips(key) {
  const arr = Array.isArray(state.answers[key]) ? state.answers[key] : [];
  $$(`.chips[data-multi="${key}"] .chip`).forEach(btn => {
    const on = arr.includes(btn.dataset.value);
    btn.classList.toggle("is-on", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  });
}

function syncRadios() {
  $$(".radio-card").forEach(card => {
    const r = card.querySelector("input[type=radio]");
    card.classList.toggle("is-on", !!(r && r.checked));
  });
}

function syncConditionals() {
  const set = (id, show) => { const el = $(id); if (el) el.hidden = !show; };
  set("#bizTypeOtherField", state.answers.bizType === "other");
  set("#staffField", state.answers.team === "staff");
  set("#bottleneckOtherField", state.answers.bottleneck === "other");
}

function restoreStateToForm() {
  $$("[data-field]").forEach(el => {
    const key = el.dataset.field;
    const v = state.answers[key];
    if (el.hasAttribute("data-num")) {
      if (typeof v === "string" && v !== "" && !el.hasAttribute("data-decimal")) {
        const n = toNum(v);
        el.value = n !== null ? n.toLocaleString("ko-KR") : v;
      } else if (typeof v === "string") {
        el.value = v;
      } else el.value = "";
    } else if (Array.isArray(v)) {
      el.value = "";
    } else {
      el.value = (v === undefined || v === null) ? "" : String(v);
    }
  });
  $$("input[type=radio][name]").forEach(r => { r.checked = (state.answers[r.name] === r.value); });
  ["channels", "pIssues", "cIssues", "tIssues"].forEach(syncChips);
  $$("input[data-unknown]").forEach(cb => {
    cb.checked = !!state.unknown[cb.dataset.unknown];
    applyUnknownState(cb.dataset.unknown);
  });
  syncRadios();
  syncConditionals();
}

/* ------------------------------------------------------------
   계산 밴드
   ------------------------------------------------------------ */
function updateCalc() {
  const c = calc();
  const band = $("#calcBand");
  const unitEl = $("#calcUnit"), mEl = $("#calcMargin"), bepEl = $("#calcBep");
  band.classList.toggle("is-ready", c.ready);
  band.classList.toggle("is-neg", c.ready && c.unit < 0);

  if (!c.ready) {
    unitEl.textContent = "—";
    mEl.textContent = "—";
    if (isUnknown("price") || isUnknown("cost")) {
      bepEl.textContent = "판매가 또는 원가가 모름이면 건당 남는 돈을 계산할 수 없습니다.";
    } else if (isUnknown("fee")) {
      bepEl.textContent = "수수료율이 모름이면 건당 남는 돈을 계산하지 않습니다. 모르면 예상 수수료율을 적어 주세요.";
    } else if (!has("price") || !has("cost")) {
      bepEl.textContent = "판매가와 원가를 입력하면 건당 남는 돈과 마진율을 바로 계산합니다.";
    } else {
      bepEl.textContent = "판매가가 0보다 커야 계산할 수 있습니다.";
    }
    return;
  }

  unitEl.textContent = fmtWon(c.unit);
  mEl.textContent = fmtPct(c.margin);

  const notes = [];
  if (c.unit < 0) {
    notes.push("지금 구조로는 팔 때마다 손해입니다. 판매가 · 원가 · 수수료를 다시 확인해 주세요.");
  } else {
    if (c.bep !== null) {
      notes.push("월 고정비 " + fmtWon(c.fc) + " 기준, 본전 판매 " + fmtNum(c.bep) + "개 (본전 매출 " + fmtWon(c.bep * c.price) + ")");
      if (c.orders !== null) {
        notes.push("월 주문 " + fmtNum(c.orders) + "건 기준 추정 월 순이익 " + fmtWon(c.unit * c.orders - c.fc));
      }
    } else if (isUnknown("fixedCost")) {
      notes.push("월 고정비가 모름이라 본전 판매 개수는 계산하지 않았습니다.");
    } else if (!has("fixedCost")) {
      notes.push("월 고정비를 넣으면 본전 판매 개수를 계산합니다.");
    }
    if (c.targetUnits !== null) {
      notes.push("이번 달 원하는 순수익 " + fmtWon(c.target) + " → 건당 남는 돈 기준 " + fmtNum(c.targetUnits) + "개 판매 필요");
    }
  }
  bepEl.innerHTML = notes.map(n => `<span class="calc-line">${esc(n)}</span>`).join("");
}

/* ------------------------------------------------------------
   실시간 프리뷰
   ------------------------------------------------------------ */
function bottleneckLabel() {
  const a = state.answers;
  if (!has("bottleneck")) return "";
  if (a.bottleneck === "other" && has("bottleneckOther")) return "기타 — " + a.bottleneckOther.trim();
  return optText("bottleneck", a.bottleneck);
}

function renderPreview() {
  const pct = completeness();
  const a = state.answers;
  const c = calc();
  const bn = bottleneckLabel();

  const tags = [];
  if (has("bizType")) tags.push(`<span class="pv-tag">${esc(a.bizType === "other" ? (a.bizTypeOther || "기타") : optText("bizType", a.bizType).replace(/\s*\(.*\)$/, ""))}</span>`);
  if (has("stage")) tags.push(`<span class="pv-tag">${esc(optText("stage", a.stage).split(" — ")[0])}</span>`);
  if (has("team")) tags.push(`<span class="pv-tag">${esc(optText("team", a.team))}</span>`);
  if (has("channels")) {
    const chAll = (a.channels || []).map(x => optText("channels", x));
    if (has("channelOther")) chAll.push(a.channelOther.trim());
    const chShow = chAll.slice(0, 2).join(" · ") + (chAll.length > 2 ? ` 외 ${chAll.length - 2}` : "");
    tags.push(`<span class="pv-tag">${esc(chShow)}</span>`);
  }

  const axes = [
    { key: "product", en: "Product", ko: "상품", on: ["pIssues", "pBuyerWhy", "pNotBuyReason", "pAdvantage", "pPriceWorry"].some(has) },
    { key: "conversion", en: "Conversion", ko: "전환", on: ["cIssues", "cWhereStop", "cLink", "cObjection", "cEditWish"].some(has) },
    { key: "traffic", en: "Traffic", ko: "트래픽", on: ["tIssues", "tInflow", "tTried", "tNumbers", "tHardest"].some(has) }
  ];

  const html = `
    <div class="pv-head">
      <div class="pv-brand"><span class="pv-logo">B</span><span>BUSINESS DIAGNOSIS BRIEF</span></div>
      <span class="pv-live"><i></i>LIVE</span>
    </div>
    <div class="pv-progress">
      <div class="pv-ptop"><span>브리프 완성도</span><strong>${pct}<small>%</small></strong></div>
      <div class="pv-bar"><span style="width:${pct}%"></span></div>
    </div>
    <div class="pv-meta">
      <div><i>접수 번호</i><b>${state.receipt ? esc(state.receipt) : "완성 시 발급"}</b></div>
      <div><i>작성일</i><b>${esc(kstDot())}</b></div>
    </div>
    <div class="pv-sec">
      <h4><span>01</span>사업 기본 정보</h4>
      <div class="pv-name${has("brand") ? "" : " is-empty"}">${has("brand") ? esc(a.brand) : "—"}</div>
      <p class="pv-one${has("oneLiner") ? "" : " is-empty"}">${has("oneLiner") ? esc(a.oneLiner) : "—"}</p>
      ${tags.length ? `<div class="pv-tags">${tags.join("")}</div>` : ""}
    </div>
    <div class="pv-sec">
      <h4><span>02</span>핵심 숫자</h4>
      <div class="pv-nums">
        <div><i>판매가</i><b>${has("price") ? fmtWon(Number(a.price)) : "—"}</b></div>
        <div><i>건당 남는 돈</i><b class="${c.ready ? (c.unit < 0 ? "is-neg" : "is-blue") : ""}">${c.ready ? fmtWon(c.unit) : "—"}</b></div>
        <div><i>마진율</i><b class="${c.ready ? "is-blue" : ""}">${c.ready ? fmtPct(c.margin) : "—"}</b></div>
        <div><i>월 고정비</i><b>${has("fixedCost") ? fmtWon(Number(a.fixedCost)) : (isUnknown("fixedCost") ? "모름" : "—")}</b></div>
      </div>
      ${c.bep != null ? `<p class="pv-bep">월 고정비 회수에 필요한 본전 판매 <b>${fmtNum(c.bep)}개</b></p>` : ""}
    </div>
    <div class="pv-sec">
      <h4><span>03</span>3대 축 진단</h4>
      <ul class="pv-axes">
        ${axes.map(ax => `<li class="${ax.on ? "is-on" : ""}${a.bottleneck === ax.key ? " is-priority" : ""}"><i></i><span>${ax.en}</span><b>${ax.ko}</b><em>${ax.on ? "진단됨" : "미입력"}</em></li>`).join("")}
      </ul>
    </div>
    <div class="pv-sec">
      <h4><span>04</span>급한 고민 · 30일 목표</h4>
      <div class="pv-bn${bn ? "" : " is-empty"}">${bn ? esc(bn) : "—"}</div>
      <p class="pv-goal${has("goal30") ? "" : " is-empty"}">${has("goal30") ? esc(a.goal30) : "—"}</p>
    </div>
    ${pct >= 100 ? `<div class="pv-ready"><span></span>모든 항목이 채워졌습니다</div>` : ""}
  `;
  $("#previewCard").innerHTML = html;
  $("#sheetBody").innerHTML = html;
}

/* ------------------------------------------------------------
   헤더 · 스텝 내비
   ------------------------------------------------------------ */
function updateHeader() {
  const pct = completeness();
  $("#globalProgress").style.width = pct + "%";
  const inDone = !$("#viewDone").hidden;
  $("#stepLabel").textContent = inDone ? "COMPLETE · 5 / 5" : ("STEP " + state.step + " / 5");
  $("#mbPct").textContent = pct + "%";
  const nb = $("#btnMobileNext");
  nb.textContent = state.step >= 5 ? "브리프 완성하기" : "다음 단계";
  nb.classList.toggle("mb-finish", state.step >= 5);
}

function renderStepNav() {
  const nav = $("#stepNav");
  const cur = state.step;
  nav.innerHTML = STEP_NAMES.map((name, i) => {
    const n = i + 1;
    const done = stepPct(n) >= 100;
    const isCur = n === cur;
    return `<button type="button" class="sn-item${isCur ? " is-current" : ""}${done ? " is-done" : ""}" data-goto="${n}" aria-current="${isCur ? "step" : "false"}" aria-label="STEP ${n} ${name}${done ? " · 완료" : ""}">
      <span class="sn-no">${done ? "✓" : String(n).padStart(2, "0")}</span>
      <span class="sn-name">${name}</span>
    </button>`;
  }).join("");
}

/* ------------------------------------------------------------
   뷰 전환 · 스텝 이동
   ------------------------------------------------------------ */
const VIEWS = {};
function showView(name) {
  Object.keys(VIEWS).forEach(k => { VIEWS[k].hidden = (k !== name); });
  $("#topbar").hidden = (name === "intro");
  $("#mobileBar").hidden = (name !== "form");
  closeSheet();
  updateHeader();
  window.scrollTo(0, 0);
}

function showStep(n) {
  n = clampStep(n);
  state.step = n;
  if (!state.visited.includes(n)) state.visited.push(n);
  $$(".step-panel").forEach(p => { p.hidden = Number(p.dataset.step) !== n; });
  renderStepNav();
  updateHeader();
  renderPreview();
  syncConditionals();
  window.scrollTo(0, 0);
  scheduleSave();
}

function goNext() {
  const from = state.step;
  if (from >= 5) { finishBrief(); return; }
  showStep(from + 1);
  const msg = NEXT_TOAST[from + 1];
  if (msg) showToast(msg);
}

/* ------------------------------------------------------------
   토스트 · 시트
   ------------------------------------------------------------ */
let toastTimer = null;
function showToast(text) {
  const t = $("#toast");
  t.textContent = text;
  t.classList.add("is-show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("is-show"), 3000);
}

function openSheet() {
  $("#previewSheet").hidden = false;
  $("#sheetBackdrop").hidden = false;
  $("#btnPreviewToggle").setAttribute("aria-expanded", "true");
  document.body.classList.add("no-scroll");
}
function closeSheet() {
  const sheet = $("#previewSheet");
  if (!sheet || sheet.hidden) return;
  sheet.hidden = true;
  $("#sheetBackdrop").hidden = true;
  $("#btnPreviewToggle").setAttribute("aria-expanded", "false");
  document.body.classList.remove("no-scroll");
}

/* ------------------------------------------------------------
   접수 번호 · 완성
   ------------------------------------------------------------ */
function genReceipt() {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return "BC-" + kstYmd() + "-" + code;
}

function finishBrief() {
  const email = String(state.answers.email || "").trim();
  if (!has("brand")) {
    showToast("PART 1의 1-0 브랜드 · 사업명을 입력해 주세요.");
    showStep(1);
    setTimeout(() => { const el = $("#f-brand"); if (el) el.focus(); }, 30);
    return;
  }
  if (!EMAIL_RE.test(email)) {
    $("#emailError").hidden = false;
    showToast("5-1 답장 받을 이메일을 확인해 주세요.");
    showStep(5);
    setTimeout(() => { const el = $("#f-email"); if (el) el.focus(); }, 30);
    return;
  }
  $("#emailError").hidden = true;
  if (!state.receipt) state.receipt = genReceipt();
  if (!state.completedAt) state.completedAt = Date.now();
  persist();
  flashSaved();
  renderDone();
  showView("done");
}

/* ------------------------------------------------------------
   완성 보고서 데이터 · HTML
   ------------------------------------------------------------ */
function buildDocSections() {
  const out = [];
  SCHEMA.forEach(sec => {
    const groups = [];
    let cur = null;
    sec.rows.forEach(row => {
      const val = rowValue(row);
      const item = {
        no: row.no,
        label: row.label,
        text: val,
        muted: (val === "미입력" || val === "—"),
        calc: !!row.calc
      };
      if (sec.step === 3) {
        if (!cur || cur.sub !== row.grp) { cur = { sub: row.grp, rows: [] }; groups.push(cur); }
        cur.rows.push(item);
      } else {
        if (!cur) { cur = { sub: null, rows: [] }; groups.push(cur); }
        cur.rows.push(item);
      }
    });
    out.push({ step: sec.step, title: sec.title, groups });
  });
  return out;
}

function buildDocHtml() {
  return buildDocSections().map(sec => {
    let body = "";
    sec.groups.forEach(g => {
      if (g.sub) body += `<h4 class="doc-sub">${esc(g.sub)}</h4>`;
      body += `<dl class="doc-rows">` + g.rows.map(r => {
        const cls = r.muted ? " is-muted" : (r.calc ? " is-calc" : "");
        const dd = r.text.includes("\n") ? nl2br(r.text) : esc(r.text);
        const noTxt = (r.no && r.no !== "—") ? `<span class="doc-no">${esc(r.no)}</span>` : `<span class="doc-no doc-no-auto">계산</span>`;
        return `<div class="doc-row${cls}"><dt>${noTxt}${esc(r.label)}</dt><dd>${dd}</dd></div>`;
      }).join("") + `</dl>`;
    });
    return `<section class="doc-sec"><h3 class="doc-h"><span>PART ${sec.step}</span>${esc(sec.title.replace(/^PART \d+\.\s*/, ""))}</h3>${body}</section>`;
  }).join("");
}

/* 인쇄 · 파일 저장용 라이트 리포트 CSS — 모든 규칙을 .rpt-page 안으로 한정한다 */
const REPORT_CSS = `
  .rpt-page{background:#fff;color:#14181F;font-family:Pretendard,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",system-ui,sans-serif;line-height:1.55;letter-spacing:-.01em;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .rpt{max-width:780px;margin:0 auto;padding:48px 40px 56px;font-variant-numeric:tabular-nums}
  .rpt-head{border-bottom:2px solid #14181F;padding-bottom:20px;margin-bottom:8px}
  .rpt-brand{display:flex;align-items:center;gap:8px;font-size:11px;font-weight:700;letter-spacing:.16em;color:#3182F6;margin-bottom:14px}
  .rpt-mark{display:inline-grid;place-items:center;width:20px;height:20px;border-radius:5px;background:#3182F6;color:#fff;font-size:12px;font-weight:800;letter-spacing:0}
  .rpt h1{margin:0 0 12px;font-size:26px;font-weight:800;letter-spacing:-.03em}
  .rpt-meta{display:flex;flex-wrap:wrap;gap:8px 24px;font-size:12px;color:#6B7280}
  .rpt-meta b{color:#14181F;font-weight:600}
  .rpt-sec{margin-top:26px;page-break-inside:avoid}
  .rpt-h{display:flex;align-items:baseline;gap:8px;margin:0 0 10px;padding-bottom:6px;border-bottom:1px solid #D9DEE5;font-size:12.5px;font-weight:700;letter-spacing:.08em;color:#3182F6}
  .rpt-h span{font-variant-numeric:tabular-nums}
  .rpt-sub{margin:14px 0 4px;font-size:11.5px;font-weight:700;color:#374151}
  .rpt-rows{margin:0}
  .rpt-row{display:grid;grid-template-columns:212px 1fr;gap:12px;padding:7px 0;border-bottom:1px solid #EEF1F4;font-size:12.5px}
  .rpt-row dt{color:#6B7280}
  .rpt-row dt b{display:inline-block;min-width:26px;color:#3182F6;font-weight:700;font-variant-numeric:tabular-nums}
  .rpt-row dd{margin:0;font-weight:500;word-break:break-word;white-space:pre-wrap}
  .rpt-row.is-muted dd{color:#A3AAB4;font-weight:400}
  .rpt-row.is-calc dd{color:#1B64DA;font-weight:700}
  .rpt-foot{margin-top:36px;padding-top:14px;border-top:1px solid #D9DEE5;font-size:11px;color:#8B95A1}
  @page{margin:14mm 12mm}
  @media print{.rpt{padding:0;max-width:none}}
`;

function buildReportBodyHtml() {
  const secs = buildDocSections();
  let html = `<div class="rpt-page"><main class="rpt">`;
  html += `<header class="rpt-head">
    <div class="rpt-brand"><span class="rpt-mark">B</span>BUSINESS BASECAMP OS · 1:1 EMAIL DIAGNOSIS</div>
    <h1>내 사업 1:1 이메일 진단 — 작성 브리프</h1>
    <div class="rpt-meta"><span>접수 번호 <b>${esc(state.receipt || "—")}</b></span><span>작성일 <b>${esc(kstDot(state.completedAt))}</b></span><span>브리프 완성도 <b>${completeness()}%</b></span></div>
  </header>`;
  secs.forEach(sec => {
    html += `<section class="rpt-sec"><h2 class="rpt-h"><span>PART ${sec.step}</span>${esc(sec.title.replace(/^PART \d+\.\s*/, ""))}</h2>`;
    sec.groups.forEach(g => {
      if (g.sub) html += `<h3 class="rpt-sub">${esc(g.sub)}</h3>`;
      html += `<dl class="rpt-rows">` + g.rows.map(r => {
        const cls = r.muted ? " is-muted" : (r.calc ? " is-calc" : "");
        const dd = r.text.includes("\n") ? nl2br(r.text) : esc(r.text);
        const noTxt = (r.no && r.no !== "—") ? `<b>${esc(r.no)}</b>` : `<b>↳</b>`;
        return `<div class="rpt-row${cls}"><dt>${noTxt}${esc(r.label)}</dt><dd>${dd}</dd></div>`;
      }).join("") + `</dl>`;
    });
    html += `</section>`;
  });
  html += `<footer class="rpt-foot">Business Basecamp OS · 내 사업 1:1 이메일 진단 · 받은 날부터 30일 안에 1회 제출 · 영업일 3~5일 안에 회신 · 대면/화상 미팅 제외</footer></main></div>`;
  return html;
}

function buildStandaloneReportHtml() {
  return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>내 사업 1:1 이메일 진단 브리프 ${esc(state.receipt)} — Business Basecamp OS</title>
<style>${REPORT_CSS}</style>
</head>
<body style="margin:0;background:#fff">${buildReportBodyHtml()}</body>
</html>`;
}

/* ------------------------------------------------------------
   복사용 텍스트 · 이메일
   ------------------------------------------------------------ */
function buildPlainText() {
  const c = calc();
  const lines = [];
  lines.push("내 사업 1:1 이메일 진단 — 작성 브리프");
  lines.push("접수 번호: " + (state.receipt || "—"));
  lines.push("작성일: " + kstDot(state.completedAt));
  lines.push("브랜드: " + (has("brand") ? state.answers.brand.trim() : "—"));
  lines.push("불러드릴 이름: " + (has("name") ? state.answers.name.trim() : "—"));
  lines.push("답장 받을 이메일: " + (has("email") ? state.answers.email.trim() : "—"));
  lines.push("완성도: " + completeness() + "%");
  lines.push("");

  SCHEMA.forEach(sec => {
    lines.push("■ " + sec.title);
    let lastGrp = null;
    sec.rows.forEach(row => {
      if (sec.step === 3 && row.grp && row.grp !== lastGrp) {
        lastGrp = row.grp;
        lines.push("  [" + row.grp + "]");
      }
      const prefix = row.grp ? "  · " : "· ";
      const noTxt = (row.no && row.no !== "—") ? row.no + " " : "";
      const val = rowValue(row);
      if (val.includes("\n")) {
        lines.push(prefix + noTxt + row.label + ":");
        val.split("\n").forEach(l => { if (l.trim()) lines.push("    " + l.trim()); });
      } else {
        lines.push(prefix + noTxt + row.label + ": " + val);
      }
    });
    if (sec.step === 2 && c.ready && c.bep !== null && c.orders !== null) {
      lines.push("· 월 주문 " + fmtNum(c.orders) + "건 기준 추정 월 순이익: " + fmtWon(c.unit * c.orders - c.fc));
    }
    lines.push("");
  });
  lines.push("모르는 칸이 남아 있어도 그대로 보내 주셔도 됩니다.");
  lines.push("— Business Basecamp OS · 베이스캠프 운영자 드림");
  return lines.join("\n");
}

function buildMailtoUrl() {
  const who = has("name") ? state.answers.name.trim() : (has("brand") ? state.answers.brand.trim() : "내 사업");
  const subject = "[1:1 진단] " + who + (state.receipt ? " · " + state.receipt : "");
  let body = buildPlainText();
  const LIMIT = 1500;
  if (body.length > LIMIT) {
    body = body.slice(0, LIMIT) + "\n\n…(본문이 길어 앞부분만 채워졌습니다. 전체 내용은 '진단 브리프 전체 복사'로 이메일 본문에 붙여넣어 주세요)";
  }
  return "mailto:" + CONFIG.recipientEmail + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (e) { /* fallback */ }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  } catch (e) { return false; }
}

function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime + ";charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 600);
}

/* ------------------------------------------------------------
   완성 화면
   ------------------------------------------------------------ */
function renderDone() {
  const pct = completeness();
  $("#receiptNo").textContent = state.receipt || "—";
  $("#receiptDate").textContent = kstDot(state.completedAt);
  $("#receiptPct").textContent = pct + "%";
  $("#doneBriefMeta").textContent = "접수 번호 " + state.receipt + " · " + kstDot(state.completedAt);
  $("#doneBrief").innerHTML = buildDocHtml();
  $("#printArea").innerHTML = "<style>" + REPORT_CSS + "</style>" + buildReportBodyHtml();
  $("#btnMailto").dataset.href = buildMailtoUrl();

  const epBox = $("#endpointBox");
  if (CONFIG.submitEndpoint) {
    epBox.hidden = false;
    const btn = $("#btnSubmitOnline"), st = $("#endpointStatus");
    if (state.submitted) {
      btn.disabled = true;
      btn.textContent = "제출 완료";
      st.textContent = "접수 번호 " + state.receipt + " 로 제출되었습니다. 영업일 3~5일 안에 회신드립니다.";
    } else {
      btn.disabled = false;
      btn.textContent = "온라인으로 바로 제출";
      st.textContent = "아래 버튼을 누르면 브리프가 운영자에게 바로 전송됩니다.";
    }
  } else {
    epBox.hidden = true;
  }
}

async function submitToEndpoint() {
  if (!CONFIG.submitEndpoint || state.submitted) return;
  const btn = $("#btnSubmitOnline"), st = $("#endpointStatus");
  btn.disabled = true;
  st.textContent = "제출하는 중…";
  try {
    const payload = {
      receipt: state.receipt,
      completedAt: state.completedAt,
      completedAtText: kstDot(state.completedAt),
      completeness: completeness(),
      answers: state.answers,
      unknown: state.unknown,
      text: buildPlainText()
    };
    await fetch(CONFIG.submitEndpoint, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });
    state.submitted = true;
    persist();
    showToast("브리프가 제출되었습니다.");
    renderDone();
  } catch (e) {
    btn.disabled = false;
    st.textContent = "제출하지 못했습니다. 복사 · 이메일 방법을 이용해 주세요.";
  }
}

/* ------------------------------------------------------------
   2-0 생존계산기 요약 붙여넣기 → 숫자 자동 입력
   ------------------------------------------------------------ */
function parseSurvival() {
  const txt = String(state.answers.survivalPaste || "");
  const msg = $("#parseMsg");
  if (!txt.trim()) { msg.textContent = "붙여넣은 요약이 없습니다."; return; }
  const toN = s => Number(String(s).replace(/[^0-9.]/g, ""));
  const filled = [];

  function setNum(key, val) {
    if (val === null || val === undefined || !isFinite(val)) return;
    state.answers[key] = String(val);
    delete state.unknown[key];
    const el = $(`[data-field="${key}"]`);
    applyUnknownState(key);
    if (el) {
      el.value = el.hasAttribute("data-decimal") ? String(val) : Number(val).toLocaleString("ko-KR");
    }
    filled.push(key);
  }

  const price = txt.match(/판매가\s*([0-9,]+)\s*원/);
  const cost = txt.match(/원가\s*([0-9,]+)\s*원/);
  const fee = txt.match(/수수료\s*([0-9.]+)\s*%/);
  const fixed = txt.match(/월\s*고정비\s*([0-9,]+)\s*원/);
  const ad = txt.match(/월\s*광고비\s*([0-9,]+)\s*원/);
  const target = txt.match(/목표\s*순수익\s*([0-9,]+)\s*원/);

  if (price) setNum("price", toN(price[1]));
  if (cost) setNum("cost", toN(cost[1]));
  if (fee) setNum("fee", toN(fee[1]));
  if (fixed) setNum("fixedCost", toN(fixed[1]));
  if (ad) setNum("adSpend", toN(ad[1]));
  if (target) setNum("targetProfit", toN(target[1]));

  if (!filled.length) {
    msg.textContent = "요약에서 숫자를 찾지 못했습니다. 생존계산기의 「요약 복사」 텍스트를 그대로 붙여넣어 주세요.";
    return;
  }
  msg.textContent = filled.length + "개 항목을 채웠습니다.";
  onStateChange();
}

/* ------------------------------------------------------------
   상태 변경 → 화면 반영
   ------------------------------------------------------------ */
function onStateChange() {
  updateCalc();
  renderPreview();
  renderStepNav();
  updateHeader();
  scheduleSave();
}

/* ------------------------------------------------------------
   초기 실행 · 이벤트 연결
   ------------------------------------------------------------ */
function initIntro() {
  const hasDraft = (state.updatedAt > 0) && (hasAnyAnswer() || state.completedAt > 0);
  const btnStart = $("#btnStart"), btnResume = $("#btnResume");
  const arrow = '<svg class="arr" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4 10h11M11 5l5 5-5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  if (!hasDraft) {
    btnStart.innerHTML = '진단 브리프 시작하기' + arrow;
    btnResume.hidden = true;
    return;
  }
  if (state.completedAt) {
    btnStart.innerHTML = '완성한 브리프 보기 · ' + esc(state.receipt) + arrow;
  } else {
    btnStart.innerHTML = '이어서 작성하기 · STEP ' + state.step + ' / 5' + arrow;
  }
  btnResume.hidden = false;
  btnResume.textContent = "처음부터 새로 쓰기";
}

function resetAll() {
  const ok = window.confirm("지금까지 작성한 브리프가 모두 지워집니다. 처음부터 새로 쓸까요?");
  if (!ok) return;
  try { localStorage.removeItem(CONFIG.storageKey); } catch (e) { /* noop */ }
  state = { answers: {}, unknown: {}, step: 1, visited: [1], receipt: "", completedAt: 0, submitted: false, updatedAt: 0 };
  restoreStateToForm();
  updateCalc();
  renderPreview();
  updateHeader();
  showView("form");
  showStep(1);
  initIntro();
  const st = $("#saveState");
  st.classList.remove("is-pulse");
  $("#saveText").textContent = "임시저장됨";
}

function bindEvents() {
  // intro
  $("#btnStart").addEventListener("click", () => {
    if (state.completedAt) {
      renderDone();
      showView("done");
      return;
    }
    showView("form");
    showStep(state.step || 1);
    flashSaved();
  });
  $("#btnResume").addEventListener("click", resetAll);

  // topbar brand → intro (draft is autosaved)
  $("#brandHome").addEventListener("click", () => {
    initIntro();
    showView("intro");
  });

  // form step navigation
  $("#stepNav").addEventListener("click", e => {
    const b = e.target.closest("[data-goto]");
    if (b) showStep(Number(b.dataset.goto));
  });
  $("#briefForm").addEventListener("click", e => {
    const nx = e.target.closest("[data-next]");
    const pv = e.target.closest("[data-prev]");
    if (nx) { showStep(Number(nx.dataset.next)); showToast(NEXT_TOAST[Number(nx.dataset.next)] || ""); }
    if (pv) showStep(Number(pv.dataset.prev));
  });
  $("#briefForm").addEventListener("submit", e => e.preventDefault());

  $("#btnFinish").addEventListener("click", finishBrief);
  $("#btnMobileNext").addEventListener("click", goNext);

  // mobile preview sheet
  $("#btnPreviewToggle").addEventListener("click", () => {
    if ($("#previewSheet").hidden) openSheet(); else closeSheet();
  });
  $("#btnSheetClose").addEventListener("click", closeSheet);
  $("#sheetBackdrop").addEventListener("click", closeSheet);
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeSheet(); });

  // done actions
  $("#btnCopyAll").addEventListener("click", async () => {
    const ok = await copyText(buildPlainText());
    showToast(ok ? "진단 브리프가 복사되었습니다. 이메일 본문에 붙여넣으세요." : "복사하지 못했습니다. 브리프 영역을 길게 눌러 직접 선택해 주세요.");
  });
  $("#btnMailto").addEventListener("click", () => {
    window.location.href = buildMailtoUrl();
    showToast("메일 앱을 엽니다. 본문이 잘렸다면 '전체 복사'로 이어 붙여 주세요.");
  });
  $("#btnDownloadTxt").addEventListener("click", () => {
    downloadFile("내사업_1대1_이메일_진단_브리프_" + state.receipt + ".txt", buildPlainText(), "text/plain");
    showToast("텍스트 파일(.txt)로 저장했습니다.");
  });
  $("#btnDownloadHtml").addEventListener("click", () => {
    downloadFile("내사업_1대1_이메일_진단_브리프_" + state.receipt + ".html", buildStandaloneReportHtml(), "text/html");
    showToast("진단서 파일(.html)로 저장했습니다.");
  });
  $("#btnPrint").addEventListener("click", () => { window.print(); });
  $("#btnSubmitOnline").addEventListener("click", submitToEndpoint);
  $("#btnEdit").addEventListener("click", () => {
    showView("form");
    showStep(5);
  });
  $("#btnReset").addEventListener("click", resetAll);

  // persist pending edits when leaving the page
  window.addEventListener("beforeunload", () => { if (saveTimer) { clearTimeout(saveTimer); persist(); } });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden" && saveTimer) { clearTimeout(saveTimer); persist(); }
  });
}

function init() {
  VIEWS.intro = $("#viewIntro");
  VIEWS.form = $("#viewForm");
  VIEWS.done = $("#viewDone");

  const hadDraft = loadDraft();
  initFields();
  restoreStateToForm();
  bindEvents();

  updateCalc();
  renderPreview();
  renderStepNav();
  updateHeader();

  if (hadDraft && state.updatedAt) {
    $("#saveText").textContent = "임시저장됨 · " + kstTime(state.updatedAt);
  }
  initIntro();

  if (hadDraft && hasAnyAnswer() && !state.completedAt) {
    showView("form");
    showStep(state.step || 1);
  } else {
    showView("intro");
  }
  if (hadDraft && state.completedAt) {
    renderDone();
  }

  // QA·운영 확인용 읽기 전용 핸들 (테스트에서 사용)
  window.briefDebug = {
    state: () => state,
    completeness,
    stepPct,
    calc,
    buildPlainText,
    buildMailtoUrl,
    buildStandaloneReportHtml,
    config: CONFIG
  };
}

document.addEventListener("DOMContentLoaded", init);
