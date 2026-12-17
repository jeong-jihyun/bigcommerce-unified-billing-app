import { type Changes, changesEn, changesKo } from "./i18n-changes";
import { type Lists, listsEn, listsKo, notesEn, notesKo } from "./i18n-lists";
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
  w: { title: string; open: string; openHelp: string; demo: string; demoHelp: string; connecting: string };
  intro: string;
  live: (name: string) => string;
  problem: Record<"expired" | "install" | "failed", Text>;
  retry: string;
  severity: Record<Severity | "ok", string>;
  rules: Record<RuleId, Text>;
  exceptions: Record<ExceptionReason, string>;
  o: {
    first: string; reading: (a: number, b: number) => string; headline: (bad: number) => string; allGood: string;
    last: (t: string) => string; total: (n: number) => string; scan: string; scanning: string; done: (n: number) => string;
    counts: string; countHelp: Record<Severity | "ok", string>; unit: string; look: string; lookHelp: string; seeAll: (n: number) => string;
    first5: string; order: string; products: (n: number) => string; more: (n: number) => string; option: (v: string) => string;
    skipped: string; skippedHelp: string; recent: string; recentRow: (n: number, bad: number) => string; completed: string; noRecent: string;
    seeProducts: (n: number) => string;
  };
  l: Lists;
  c: Changes;
  notes: Record<RuleId, string>;
  soon: { badge: (n: number) => string; back: string };
  pages: Record<"plan", Text & { items: string[] }>;
  s: { intro: string; store: string; storeName: string; storeState: string; storeLive: (n: number) => string; lang: string; langHelp: string; history: string; plan: string; later: string; laterBody: string; reset: string; resetHelp: string; resetDo: string; resetDone: string };
};

const ko: Dict = {
  nav: { overview: "개요", issues: "점검 결과", products: "상품 목록", changes: "수정 작업", history: "변경 이력", plan: "구독 및 요금제", settings: "설정" },
  navShort: { overview: "개요", issues: "점검", products: "상품", changes: "작업", settings: "설정" },
  menu: "주 메뉴",
  language: "화면 언어",
  demo: "예시 화면입니다. 여기서 고친 것은 실제 쇼핑몰에 반영되지 않습니다.",
  w: { title: "내 쇼핑몰 상품 점검하기", open: "내 쇼핑몰에서 열기", openHelp: "BigCommerce에 로그인하면 실제 상품과 지금까지의 수정 이력이 이어서 나옵니다.", demo: "예시로 둘러보기", demoHelp: "연습용 상품 40개가 나옵니다. 실제 쇼핑몰과 무관합니다.", connecting: "쇼핑몰에 연결하는 중" },
  intro: "쇼핑몰에 올린 상품에서 빠지거나 잘못된 정보를 찾아, 승인한 것만 고쳐 드립니다.",
  live: (n) => `연결된 쇼핑몰: ${n}`,
  problem: {
    expired: { title: "쇼핑몰 연결이 끝났어요", body: "BigCommerce 관리 화면의 앱 메뉴에서 Catalog Check를 다시 열어 주세요." },
    install: { title: "앱을 설치하지 못했어요", body: "BigCommerce 관리 화면에서 앱 설치를 다시 시도해 주세요. 바뀐 상품은 없습니다." },
    failed: { title: "쇼핑몰에서 상품을 읽지 못했어요", body: "잠시 뒤 다시 시도해 주세요. 바뀐 상품은 없습니다." },
  },
  retry: "다시 시도",
  severity: { high: "높음", medium: "보통", low: "낮음", ok: "문제 없음" },
  rules: {
    "CAT-001": { title: "대표 이미지 없음", body: "등록된 이미지가 한 장도 없습니다." },
    "CAT-002": { title: "상품 설명 없음", body: "설명이 비어 있거나 빈칸만 들어 있습니다." },
    "CAT-003": { title: "SKU 없음", body: "상품 번호(SKU)가 비어 있어 재고와 주문을 구분하기 어렵습니다." },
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
    counts: "상품 상태", countHelp: { high: "먼저 고쳐야 할 상품", medium: "확인이 필요한 상품", low: "여유 있을 때 볼 상품", ok: "고칠 것이 없는 상품" }, unit: "개",
    look: "먼저 볼 상품", lookHelp: "급한 상품부터 보여 드립니다. 누르면 자세한 정보가 나옵니다.", seeAll: (n) => `확인할 상품 ${n}개 모두 보기`,
    first5: "문제 종류별로 보기", order: "심각한 순서, 그다음 상품이 많은 순서입니다.",
    products: (n) => `${n}개`, more: (n) => `외 ${n}개`, option: (v) => `옵션 ${v}`,
    skipped: "예외로 넘긴 상품", skippedHelp: "값이 비어 있지만 정상으로 본 상품입니다.",
    recent: "최근 점검", recentRow: (n, b) => `상품 ${n}개 중 ${b}개 확인 필요`, completed: "완료", noRecent: "아직 점검 기록이 없어요.",
    seeProducts: (n) => `상품 ${n}개 보기`,
  },
  l: listsKo,
  c: changesKo,
  notes: notesKo,
  soon: { badge: (n) => `${n}단계에서 열립니다`, back: "개요로 돌아가기" },
  pages: {
    plan: { title: "구독 및 요금제", body: "BigCommerce 통합청구로 구독을 관리하는 화면입니다.", items: ["요금제 선택과 결제 화면 이동", "구독 중·취소 예정·만료 상태", "요금제별 사용 범위"] },
  },
  s: {
    intro: "스토어 연결과 화면 언어를 관리합니다.", store: "연결된 스토어", storeName: "예시 스토어", storeState: "BigCommerce에 앱을 설치해 열면 그 쇼핑몰의 상품이 나옵니다.", storeLive: (n: number) => `상품 ${n}개를 읽어 왔습니다.`,
    lang: "화면 언어", langHelp: "이 브라우저에 저장됩니다.", history: "변경 이력", plan: "구독 및 요금제", later: "점검 규칙과 권한", laterBody: "규칙을 켜고 끄는 설정과 직원 권한은 6단계에서 열립니다.",
    reset: "예시 화면 처음으로", resetHelp: "이 브라우저의 점검 기록과 수정한 내용을 지우고 처음 상태로 되돌립니다.", resetDo: "처음으로", resetDone: "처음 상태로 되돌렸어요",
  },
};

const en: Dict = {
  nav: { overview: "Overview", issues: "Issues", products: "Products", changes: "Changes", history: "History", plan: "Plan & billing", settings: "Settings" },
  navShort: { overview: "Overview", issues: "Issues", products: "Products", changes: "Changes", settings: "Settings" },
  menu: "Main menu",
  language: "Language",
  demo: "This is a sample. Changes here never reach a real store.",
  w: { title: "Check your store's products", open: "Open in my store", openHelp: "Sign in to BigCommerce to see your real products and your change history so far.", demo: "Look around with samples", demoHelp: "Shows 40 practice products, unrelated to any real store.", connecting: "Connecting to your store" },
  intro: "Finds missing or wrong details in the products you already sell, and fixes only what you approve.",
  live: (n) => `Connected store: ${n}`,
  problem: {
    expired: { title: "Your store session has ended", body: "Open Catalog Check again from the Apps menu in your BigCommerce control panel." },
    install: { title: "The app could not be installed", body: "Try installing it again from your BigCommerce control panel. No products were changed." },
    failed: { title: "We could not read your products", body: "Try again in a moment. No products were changed." },
  },
  retry: "Try again",
  severity: { high: "High", medium: "Medium", low: "Low", ok: "No issues" },
  rules: {
    "CAT-001": { title: "No product image", body: "The product has no images at all." },
    "CAT-002": { title: "No description", body: "The description is empty or contains only spaces." },
    "CAT-003": { title: "No SKU", body: "Without a product code, stock and orders are hard to tell apart." },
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
    counts: "Product status", countHelp: { high: "Fix these first", medium: "Worth checking", low: "When you have time", ok: "Nothing to fix" }, unit: "",
    look: "Products to look at first", lookHelp: "Most urgent first. Select one for details.", seeAll: (n) => `See all ${n} products`,
    first5: "By type of issue", order: "Sorted by severity, then by number of products.",
    products: (n) => `${n}`, more: (n) => `and ${n} more`, option: (v) => `Option ${v}`,
    skipped: "Allowed exceptions", skippedHelp: "These have an empty value that is fine for the product.",
    recent: "Recent checks", recentRow: (n, b) => `${b} of ${n} products need a look`, completed: "Finished", noRecent: "No checks yet.",
    seeProducts: (n) => `Show ${n} products`,
  },
  l: listsEn,
  c: changesEn,
  notes: notesEn,
  soon: { badge: (n) => `Opens in stage ${n}`, back: "Back to overview" },
  pages: {
    plan: { title: "Plan & billing", body: "Manage your subscription through BigCommerce Unified Billing.", items: ["Choose a plan and go to checkout", "Active, cancelling and expired states", "What each plan includes"] },
  },
  s: {
    intro: "Manage your store connection and language.", store: "Connected store", storeName: "Sample store", storeState: "Install the app in BigCommerce and open it there to see your own products.", storeLive: (n: number) => `${n} products read from this store.`,
    lang: "Language", langHelp: "Saved in this browser.", history: "History", plan: "Plan & billing", later: "Check rules and permissions", laterBody: "Turning rules on or off and staff permissions open in stage 6.",
    reset: "Restart the sample", resetHelp: "Clears checks and changes made in this browser and goes back to the start.", resetDo: "Restart", resetDone: "Back to the starting point",
  },
};

export const DICT: Record<Lang, Dict> = { ko, en };
