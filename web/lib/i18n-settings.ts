import type { RuleId } from "./types";

// 점검 규칙, 예외 상품, 직원 권한 문구
export const settingsKo = {
  about: {
    "CAT-001": "상품 사진", "CAT-002": "상품 페이지 본문에 나오는 긴 글", "CAT-003": "재고 관리에 쓰는 상품 번호",
    "CAT-004": "판매 가격", "CAT-005": "배송비 계산에 쓰는 무게", "CAT-006": "구글 같은 검색 결과에 나오는 짧은 소개 글",
  } as Record<RuleId, string>,
  turned: (r: string, on: boolean) => `${r}: 점검을 ${on ? "켰어요" : "껐어요"}`,
  rules: "점검 규칙", rulesHelp: "끄면 그 문제는 점검에서 나오지 않습니다. 바꾸면 바로 적용됩니다.", use: (r: string) => `${r} 점검하기`, level: (r: string) => `${r} 중요도`,
  found: (n: number) => (n ? `지금 상품 ${n}개` : "지금 없음"), off: "점검 안 함", allOff: "모든 규칙이 꺼져 있어 문제가 나오지 않습니다.",
  skips: "점검에서 뺀 상품", skipsNone: "없습니다. 점검 결과에서 문제를 누르고 \"이 상품은 괜찮음\"을 누르면 여기에 모입니다.", unskip: "다시 점검", unskipped: "다시 점검합니다",
  skip: "이 상품은 괜찮음", skipHelp: "\"괜찮음\"을 누르면 이 상품에서 이 문제를 더 보여 주지 않습니다. 설정에서 되돌릴 수 있습니다.", skipped: "점검에서 뺐어요. 설정에서 되돌릴 수 있습니다",
  team: "직원 권한", teamHelp: "직원은 점검 결과를 보고 수정안을 만들 수 있습니다. 쇼핑몰에 반영하고 되돌리는 것은 허용한 직원만 합니다.", teamNone: "아직 이 앱을 연 직원이 없습니다. 직원이 BigCommerce에서 앱을 열면 여기에 나타납니다.",
  you: "나", owner: "쇼핑몰 주인", staff: "직원", noName: "이름 없는 직원", allow: "반영 허용", allowOf: (n: string) => `${n} 반영 허용`,
  ownerOnly: "점검 규칙과 직원 권한은 쇼핑몰 주인만 바꿀 수 있습니다.", staffNote: "수정안이 저장됐습니다. 반영은 쇼핑몰 주인이나 허용된 직원이 승인합니다.",
  unread: "서버에서 설정을 읽지 못해 지금은 바꾸거나 반영할 수 없습니다. 새로고침해 주세요.",
  asStaff: "직원 화면으로 보기", asStaffHelp: "직원에게는 어떻게 보이는지 예시로 확인합니다.",
  denied: "권한이 없어 저장하지 않았습니다", notSaved: "저장하지 못했습니다. 다시 시도해 주세요",
};
export type SettingsText = typeof settingsKo;
export const settingsEn: SettingsText = {
  about: {
    "CAT-001": "Product photos", "CAT-002": "The long text on the product page", "CAT-003": "The code used for stock keeping",
    "CAT-004": "The selling price", "CAT-005": "Used to work out shipping", "CAT-006": "The short text shown in search results such as Google",
  },
  turned: (r, on) => `${r}: check turned ${on ? "on" : "off"}`,
  rules: "Check rules", rulesHelp: "Issues from a rule you turn off no longer appear. Changes apply right away.", use: (r) => `Check for: ${r}`, level: (r) => `Severity of: ${r}`,
  found: (n) => (n ? `${n} product${n === 1 ? "" : "s"} now` : "None now"), off: "Not checked", allOff: "Every rule is off, so no issues appear.",
  skips: "Products left out", skipsNone: "None. Open an issue and choose \"This product is fine\" to add it here.", unskip: "Check again", unskipped: "This will be checked again",
  skip: "This product is fine", skipHelp: "\"Fine\" hides this issue for this product. You can bring it back in Settings.", skipped: "Left out of checks. You can undo this in Settings",
  team: "Staff permissions", teamHelp: "Staff can see issues and prepare changes. Only staff you allow can save to the store or undo.", teamNone: "No staff have opened this app yet. They appear here once they open it in BigCommerce.",
  you: "You", owner: "Store owner", staff: "Staff", noName: "Unnamed staff", allow: "Can save", allowOf: (n) => `${n} can save`,
  ownerOnly: "Only the store owner can change check rules and staff permissions.", staffNote: "Your changes are stored. The store owner or an allowed staff member approves them.",
  unread: "Settings could not be read, so saving is paused. Please reload.",
  asStaff: "View as staff", asStaffHelp: "See how the app looks to staff, using samples.",
  denied: "Not saved: you don't have permission", notSaved: "Could not save. Please try again",
};
