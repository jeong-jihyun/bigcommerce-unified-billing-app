import type { ExceptionReason, RuleId, Severity } from "./types";

export type Lang = "ko" | "en";
export const LANG_COOKIE = "cc_lang";

export function pickLang(cookie?: string, accept?: string | null): Lang {
  if (cookie === "ko" || cookie === "en") return cookie;
  return accept?.toLowerCase().startsWith("ko") ? "ko" : "en";
}

type Text = { title: string; body: string };
type Dict = {
  nav: Record<"overview" | "issues" | "products" | "changes" | "history" | "plan" | "settings", string>;
  navShort: Record<"overview" | "issues" | "products" | "changes" | "settings", string>;
  menu: string;
  language: string;
  demo: string;
  severity: Record<Severity | "ok", string>;
  rules: Record<RuleId, Text>;
  exceptions: Record<ExceptionReason, string>;
  o: {
    first: string; reading: (a: number, b: number) => string; headline: (bad: number) => string; allGood: string;
    last: (t: string) => string; total: (n: number) => string; scan: string; scanning: string; done: (n: number) => string;
    map: string; mapHelp: string; mapPick: string; cell: (name: string, state: string) => string;
    first5: string; order: string; products: (n: number) => string; more: (n: number) => string; option: (v: string) => string; sameSku: (sku: string, names: string) => string;
    skipped: string; skippedHelp: string; recent: string; recentRow: (n: number, bad: number) => string; completed: string; noRecent: string;
    seeProducts: (n: number) => string;
  };
  soon: { badge: (n: number) => string; back: string };
  pages: Record<"issues" | "products" | "changes" | "history" | "plan", Text & { items: string[] }>;
  s: { intro: string; store: string; storeName: string; storeState: string; lang: string; langHelp: string; history: string; plan: string; later: string; laterBody: string; reset: string; resetHelp: string; resetDo: string; resetDone: string };
};

const ko: Dict = {
  nav: { overview: "개요", issues: "점검 결과", products: "상품 목록", changes: "수정 작업", history: "변경 이력", plan: "구독 및 요금제", settings: "설정" },
  navShort: { overview: "개요", issues: "점검", products: "상품", changes: "작업", settings: "설정" },
  menu: "주 메뉴",
  language: "화면 언어",
  demo: "예시 상품으로 보여 드리는 화면입니다. 실제 스토어와 연결되어 있지 않습니다.",
  severity: { high: "높음", medium: "보통", low: "낮음", ok: "문제 없음" },
  rules: {
    "CAT-001": { title: "대표 이미지 없음", body: "등록된 이미지가 한 장도 없습니다." },
    "CAT-002": { title: "상품 설명 없음", body: "설명이 비어 있거나 빈칸만 들어 있습니다." },
    "CAT-003": { title: "SKU 중복", body: "같은 SKU를 다른 상품이나 옵션이 함께 쓰고 있습니다." },
    "CAT-004": { title: "가격이 0", body: "무료 상품이 아니라면 가격을 확인해 주세요." },
    "CAT-005": { title: "배송 무게 없음", body: "배송하는 상품인데 무게가 비어 있습니다." },
    "CAT-006": { title: "검색 설명 없음", body: "검색 결과에 쓰이는 메타 설명이 비어 있습니다." },
  },
  exceptions: { "digital-weight": "배송하지 않는 상품이라 무게를 보지 않음", "hidden-price": "가격을 숨긴 견적 상품이라 0원을 허용" },
  o: {
    first: "첫 점검을 준비하고 있어요",
    reading: (a, b) => `상품 ${b}개 중 ${a}개를 읽었어요`,
    headline: (n) => `상품 ${n}개를 확인해 주세요`,
    allGood: "지금은 빠지거나 어긋난 정보가 없어요",
    last: (t) => `마지막 점검 ${t}`,
    total: (n) => `전체 상품 ${n}개`,
    scan: "지금 점검", scanning: "점검 중", done: (n) => `점검을 마쳤어요. 확인할 상품은 ${n}개예요`,
    map: "상품 지도", mapHelp: "한 칸이 상품 하나입니다. 칸을 누르면 상품 이름이 나옵니다.", mapPick: "칸을 눌러 상품을 확인해 보세요.",
    cell: (n, s) => `${n}, ${s}`,
    first5: "먼저 확인할 항목", order: "심각한 순서, 그다음 상품이 많은 순서입니다.",
    products: (n) => `${n}개`, more: (n) => `외 ${n}개`, option: (v) => `옵션 ${v}`, sameSku: (sku, names) => `${sku} · ${names}와 같음`,
    skipped: "예외로 넘긴 상품", skippedHelp: "값이 비어 있지만 정상으로 본 상품입니다.",
    recent: "최근 점검", recentRow: (n, b) => `상품 ${n}개 중 ${b}개 확인 필요`, completed: "완료", noRecent: "아직 점검 기록이 없어요.",
    seeProducts: (n) => `상품 ${n}개 보기`,
  },
  soon: { badge: (n) => `${n}단계에서 열립니다`, back: "개요로 돌아가기" },
  pages: {
    issues: { title: "점검 결과", body: "찾은 문제를 검색하고 걸러서 보는 화면입니다.", items: ["문제 검색과 심각도·규칙별 필터", "탐지 근거와 현재 값", "문제가 있는 상품으로 바로 이동"] },
    products: { title: "상품 목록", body: "점검한 상품 전체를 보는 화면입니다.", items: ["상품 이름·SKU 검색", "점검 상태별 필터와 정렬", "상품 하나의 상세 정보와 문제"] },
    changes: { title: "수정 작업", body: "고칠 값을 넣고 전후를 비교한 뒤 승인하는 화면입니다.", items: ["수정 전후 값 비교", "승인해야만 반영", "상품별 성공·실패 결과와 재시도"] },
    history: { title: "변경 이력", body: "누가 언제 무엇을 바꿨는지 남기는 화면입니다.", items: ["작업자와 변경 전후 값", "값이 그대로일 때만 되돌리기", "그사이 값이 바뀌었으면 덮어쓰지 않고 알림"] },
    plan: { title: "구독 및 요금제", body: "BigCommerce 통합청구로 구독을 관리하는 화면입니다.", items: ["요금제 선택과 결제 화면 이동", "구독 중·취소 예정·만료 상태", "요금제별 사용 범위"] },
  },
  s: {
    intro: "스토어 연결과 화면 언어를 관리합니다.", store: "연결된 스토어", storeName: "예시 스토어", storeState: "실제 스토어 연결은 6단계에서 열립니다.",
    lang: "화면 언어", langHelp: "이 브라우저에 저장됩니다.", history: "변경 이력", plan: "구독 및 요금제", later: "점검 규칙과 권한", laterBody: "규칙을 켜고 끄는 설정과 직원 권한은 5단계에서 열립니다.",
    reset: "예시 화면 처음으로", resetHelp: "이 브라우저의 점검 기록을 지우고 첫 점검부터 다시 봅니다.", resetDo: "처음으로", resetDone: "점검 기록을 지웠어요. 개요에서 다시 시작합니다",
  },
};

const en: Dict = {
  nav: { overview: "Overview", issues: "Issues", products: "Products", changes: "Changes", history: "History", plan: "Plan & billing", settings: "Settings" },
  navShort: { overview: "Overview", issues: "Issues", products: "Products", changes: "Changes", settings: "Settings" },
  menu: "Main menu",
  language: "Language",
  demo: "You are viewing sample products. No live store is connected.",
  severity: { high: "High", medium: "Medium", low: "Low", ok: "No issues" },
  rules: {
    "CAT-001": { title: "No product image", body: "The product has no images at all." },
    "CAT-002": { title: "No description", body: "The description is empty or contains only spaces." },
    "CAT-003": { title: "Duplicate SKU", body: "Another product or option uses the same SKU." },
    "CAT-004": { title: "Price is 0", body: "Check the price unless the product is meant to be free." },
    "CAT-005": { title: "No shipping weight", body: "The product ships but has no weight." },
    "CAT-006": { title: "No meta description", body: "The description used in search results is empty." },
  },
  exceptions: { "digital-weight": "Weight not checked: the product doesn't ship", "hidden-price": "Price of 0 allowed: the price is hidden" },
  o: {
    first: "Getting your first check ready",
    reading: (a, b) => `Read ${a} of ${b} products`,
    headline: (n) => `${n} products need a look`,
    allGood: "Nothing is missing or mismatched right now",
    last: (t) => `Last checked ${t}`,
    total: (n) => `${n} products in total`,
    scan: "Check now", scanning: "Checking", done: (n) => `Check finished. ${n} products need a look`,
    map: "Catalog map", mapHelp: "Each square is one product. Select a square to see its name.", mapPick: "Select a square to see the product.",
    cell: (n, s) => `${n}, ${s}`,
    first5: "Start with these", order: "Sorted by severity, then by number of products.",
    products: (n) => `${n}`, more: (n) => `and ${n} more`, option: (v) => `Option ${v}`, sameSku: (sku, names) => `${sku}, same as ${names}`,
    skipped: "Allowed exceptions", skippedHelp: "These have an empty value that is fine for the product.",
    recent: "Recent checks", recentRow: (n, b) => `${b} of ${n} products need a look`, completed: "Finished", noRecent: "No checks yet.",
    seeProducts: (n) => `Show ${n} products`,
  },
  soon: { badge: (n) => `Opens in stage ${n}`, back: "Back to overview" },
  pages: {
    issues: { title: "Issues", body: "Search and filter everything the check found.", items: ["Search, and filter by severity or rule", "Why it was flagged and the current value", "Jump straight to the affected products"] },
    products: { title: "Products", body: "Browse every product that was checked.", items: ["Search by name or SKU", "Filter and sort by check status", "Details and issues for one product"] },
    changes: { title: "Changes", body: "Enter new values, compare them, then approve.", items: ["Before and after, side by side", "Nothing is saved until you approve", "Result for each product, with retry"] },
    history: { title: "History", body: "See who changed what, and when.", items: ["Who made the change, with old and new values", "Undo only while the value is unchanged", "A warning instead of an overwrite if it changed"] },
    plan: { title: "Plan & billing", body: "Manage your subscription through BigCommerce Unified Billing.", items: ["Choose a plan and go to checkout", "Active, cancelling and expired states", "What each plan includes"] },
  },
  s: {
    intro: "Manage your store connection and language.", store: "Connected store", storeName: "Sample store", storeState: "Live store connection opens in stage 6.",
    lang: "Language", langHelp: "Saved in this browser.", history: "History", plan: "Plan & billing", later: "Check rules and permissions", laterBody: "Turning rules on or off and staff permissions open in stage 5.",
    reset: "Restart the sample", resetHelp: "Clears the check history in this browser and starts from the first check.", resetDo: "Restart", resetDone: "Check history cleared. Open Overview to start again",
  },
};

export const DICT: Record<Lang, Dict> = { ko, en };
