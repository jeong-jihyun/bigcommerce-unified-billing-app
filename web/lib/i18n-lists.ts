import type { RuleId } from "./types";

// 점검 결과·상품 목록·상품 상세 문구. 영어는 한국어와 같은 모양이어야 한다(Lists 타입이 확인).
export const listsKo = {
  issuesIntro: (n: number, p: number) => `상품 ${p}개에서 문제 ${n}건을 찾았어요. 항목을 누르면 근거가 나옵니다.`,
  productsIntro: (n: number) => `점검한 상품 ${n}개입니다. 상품을 누르면 자세한 정보가 나옵니다.`,
  waiting: "상품을 점검하고 있어요. 잠시만 기다려 주세요.",
  searchIssues: "상품 이름이나 SKU로 찾기", searchProducts: "상품 이름이나 SKU로 찾기", clear: "검색어 지우기",
  filterSev: "심각도", filterStatus: "점검 상태", all: "전체",
  rule: "문제 종류", allRules: "모든 문제", cat: "분류", allCats: "모든 분류",
  sort: "정렬", sortSev: "심각한 순", sortName: "이름순", sortPrice: "가격 높은 순",
  product: "상품", issue: "문제", value: "현재 값", severity: "심각도", price: "가격", weight: "무게", status: "상태",
  more: (n: number) => `${n}개 더 보기`,
  none: "조건에 맞는 항목이 없어요", noneHelp: "검색어를 줄이거나 조건을 풀어 보세요.", resetFilters: "조건 모두 풀기", noIssues: "지금은 빠지거나 어긋난 정보가 없어요",
  empty: "비어 있음", blank: "빈칸만 있음", images: (n: number) => `${n}장`, optionOf: (v: string) => `옵션 ${v}`,
  why: "왜 문제로 보았나요", field: "확인한 항목", current: "현재 값", note: "예외", alsoUsedBy: "같은 SKU를 쓰는 상품",
  close: "닫기", openProduct: "상품 자세히 보기", noAuto: "확인만 하는 화면입니다. 승인 없이 상품을 바꾸지 않습니다.",
  back: "목록으로", notFound: "상품을 찾을 수 없어요", notFoundHelp: "주소가 바뀌었거나 없는 상품입니다.",
  info: "상품 정보", options: "옵션", option: "옵션", inherits: "상품과 같음", hidden: "가격 숨김 (견적 상품)",
  digital: "디지털 (배송 없음)", physical: "배송 상품", type: "상품 종류", sku: "SKU", image: "이미지", desc: "설명", meta: "검색 설명",
  issues: "찾은 문제", seeIssues: "점검 결과에서 보기", seeProduct: "상품 보기",
};
export type Lists = typeof listsKo;

export const listsEn: Lists = {
  issuesIntro: (n, p) => `Found ${n} issues in ${p} products. Select one to see why it was flagged.`,
  productsIntro: (n) => `${n} products checked. Select one for details.`,
  waiting: "Checking your products. One moment.",
  searchIssues: "Find by product or SKU", searchProducts: "Find by name or SKU", clear: "Clear search",
  filterSev: "Severity", filterStatus: "Check status", all: "All",
  rule: "Issue type", allRules: "All issues", cat: "Category", allCats: "All categories",
  sort: "Sort", sortSev: "Most severe", sortName: "Name", sortPrice: "Highest price",
  product: "Product", issue: "Issue", value: "Current value", severity: "Severity", price: "Price", weight: "Weight", status: "Status",
  more: (n) => `Show ${n} more`,
  none: "Nothing matches", noneHelp: "Try a shorter search or fewer filters.", resetFilters: "Clear all filters", noIssues: "Nothing is missing or mismatched right now",
  empty: "Empty", blank: "Only spaces", images: (n) => (n === 1 ? "1 image" : `${n} images`), optionOf: (v) => `Option ${v}`,
  why: "Why it was flagged", field: "Field checked", current: "Current value", note: "Exceptions", alsoUsedBy: "Also used by",
  close: "Close", openProduct: "Open product", noAuto: "This is a read-only view. Products never change without your approval.",
  back: "Back to list", notFound: "Product not found", notFoundHelp: "The address may be wrong, or the product is gone.",
  info: "Product details", options: "Options", option: "Option", inherits: "Same as product", hidden: "Price hidden (quote only)",
  digital: "Digital (no shipping)", physical: "Ships to customer", type: "Type", sku: "SKU", image: "Images", desc: "Description", meta: "Meta description",
  issues: "Issues found", seeIssues: "See in Issues", seeProduct: "View product",
};

export const notesKo: Record<RuleId, string> = {
  "CAT-001": "옵션에만 이미지가 있는 상품은 실제 연결 단계에서 따로 확인합니다.",
  "CAT-002": "이미지나 동영상이 든 설명은 비어 있지 않은 것으로 봅니다.",
  "CAT-003": "빈 SKU와, 상품 SKU를 그대로 쓰는 옵션은 중복으로 보지 않습니다.",
  "CAT-004": "가격을 숨긴 견적 상품은 0원이어도 문제로 보지 않습니다.",
  "CAT-005": "배송하지 않는 디지털 상품은 무게를 보지 않습니다.",
  "CAT-006": "비어 있어도 판매는 할 수 있어 심각도를 낮게 두었습니다.",
};
export const notesEn: Record<RuleId, string> = {
  "CAT-001": "Products with images only on their options will be reviewed once a live store is connected.",
  "CAT-002": "A description containing an image or video counts as filled in.",
  "CAT-003": "Empty SKUs, and options that reuse their own product's SKU, are not duplicates.",
  "CAT-004": "Quote-only products with a hidden price may be 0.",
  "CAT-005": "Digital products that don't ship are not checked for weight.",
  "CAT-006": "Rated low because the product can still be sold without it.",
};
