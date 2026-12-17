import type { Field, InputError } from "./changes";

export const changesKo = {
  fix: "고칠 값 넣기", fixTitle: (name: string) => `${name} 고치기`, fixIntro: "고칠 값만 넣어 주세요. 비워 둔 항목은 바뀌지 않습니다.",
  now: "현재 값", next: "새 값", useSuggestion: (v: string) => `제안값 ${v} 넣기`,
  basis: {
    median: (n: number) => `같은 분류 상품 ${n}개의 가운데 무게입니다. 실제 무게와 다를 수 있으니 확인해 주세요.`,
    sku: "지금 SKU 뒤에 쓰이지 않은 번호를 붙였습니다.",
    description: "상품 설명의 앞부분을 가져왔습니다.",
  },
  toCompare: "전후 비교하기", fillOne: "고칠 값을 하나 이상 넣어 주세요.", nothing: "이 상품은 고칠 것이 없어요.", notYet: "아직 스토어에 반영되지 않습니다. 다음 화면에서 비교하고 승인합니다.",
  label: { images: "대표 이미지 주소", description: "상품 설명", sku: "SKU", price: "가격", weight: "배송 무게", meta_description: "검색 설명" } as Record<Field, string>,
  hint: { images: "https://로 시작하는 이미지 주소", description: "구매자가 보는 설명", sku: "스토어 안에서 하나뿐인 값", price: "예: 19.90", weight: "예: 0.45", meta_description: "검색 결과에 보이는 짧은 설명" } as Record<Field, string>,
  error: {
    number: "숫자로 넣어 주세요. 소수점은 마침표를 씁니다. 예: 0.45", positive: "0보다 큰 값으로 넣어 주세요.", decimals2: "소수 둘째 자리까지 넣을 수 있어요.", decimals4: "소수 넷째 자리까지 넣을 수 있어요.", tooBig: "값이 너무 커요.",
    empty: "값을 넣어 주세요.", skuTaken: "이 SKU는 다른 상품이나 옵션이 쓰고 있어요.", tooLong: "255자까지 넣을 수 있어요.", imageUrl: "https://로 시작하는 이미지 주소를 넣어 주세요.", same: "지금 값과 같아요. 다른 값을 넣어 주세요.",
  } as Record<InputError, string>,
  intro: "바뀌기 전과 후를 비교하고, 승인한 것만 반영합니다.",
  waiting: (n: number) => `승인 대기 ${n}건`, emptyTitle: "승인을 기다리는 수정안이 없어요", emptyHelp: "점검 결과에서 상품을 골라 고칠 값을 넣으면 여기에 모입니다.", goIssues: "점검 결과 보기",
  selectAll: "모두 선택", select: (n: string) => `${n} 선택`, before: "바꾸기 전", after: "바꾼 뒤", edit: "값 고치기", remove: "수정안 빼기", removed: "수정안을 뺐어요",
  approve: (n: number) => `선택한 ${n}건 승인하기`, pickOne: "승인할 항목을 선택해 주세요.",
  confirmTitle: (n: number) => `${n}건을 스토어에 반영할까요?`, confirmHelp: "승인하면 최신 값을 다시 읽어 보고, 그사이 바뀐 상품은 덮어쓰지 않고 멈춥니다.", confirmDemo: "예시 상품에만 반영됩니다. 실제 쇼핑몰은 바뀌지 않습니다.", confirmLive: (s: string) => `"${s}" 쇼핑몰의 실제 상품이 바뀝니다.`,
  confirmYes: "승인하고 반영", cancel: "취소", applying: (a: number, b: number) => `${b}건 중 ${a}건을 처리했어요`,
  demo: "시험할 상황 (예시 전용)", demoOpt: { ok: "정상 반영", conflict: "첫 상품을 다른 직원이 먼저 바꾼 상황", busy: "첫 상품에서 잠시 오류가 난 상황" },
  resultAll: (n: number) => (n === 1 ? "1건을 반영했어요" : `${n}건을 모두 반영했어요`), resultSome: (ok: number, bad: number) => `${ok}건을 반영했고, ${bad}건은 반영하지 못했어요`, resultNone: (n: number) => (n === 1 ? "1건을 반영하지 못했어요" : `${n}건 모두 반영하지 못했어요`), resultHelp: "반영하지 못한 항목은 아래 승인 대기에 남아 있습니다.",
  fail: { conflict: (v: string) => `그사이 값이 바뀌어 멈췄습니다. 지금 값: ${v}`, busy: "스토어가 잠시 요청을 받지 않았습니다. 바뀐 것은 없습니다. 다시 승인해 주세요.", gone: "상품이나 옵션이 스토어에서 사라졌습니다. 수정안을 빼 주세요.", rejected: "BigCommerce가 이 값을 받아들이지 않았습니다. 바뀐 것은 없습니다. 값을 고쳐 다시 승인해 주세요." },
  rebase: "지금 값과 다시 비교", rebased: "지금 값 기준으로 바꿨어요. 다시 확인하고 승인해 주세요",
  done: "최근 반영한 수정", doneEmpty: "아직 반영한 수정이 없어요.", applied: "반영됨", failed: "반영 안 됨",
  option: (v: string) => `옵션 ${v}`, pending: "승인 대기 중인 수정안이 있어요", openChanges: "수정 작업 보기",
};
export type Changes = typeof changesKo;

export const changesEn: Changes = {
  fix: "Enter new values", fixTitle: (name) => `Fix ${name}`, fixIntro: "Fill in only what you want to change. Anything left blank stays the same.",
  now: "Current value", next: "New value", useSuggestion: (v) => `Use suggestion: ${v}`,
  basis: {
    median: (n) => `The middle weight of ${n} products in this category. Check it against the real weight.`,
    sku: "Your current SKU with an unused number added.",
    description: "Taken from the start of the product description.",
  },
  toCompare: "Compare changes", fillOne: "Enter at least one new value.", nothing: "This product has nothing to fix.", notYet: "Nothing is saved to the store yet. You compare and approve on the next screen.",
  label: { images: "Main image address", description: "Description", sku: "SKU", price: "Price", weight: "Shipping weight", meta_description: "Meta description" },
  hint: { images: "An image address starting with https://", description: "What shoppers read", sku: "Must be unique in the store", price: "For example 19.90", weight: "For example 0.45", meta_description: "Short text shown in search results" },
  error: {
    number: "Enter a number, with a point for decimals. For example 0.45", positive: "Enter a value above 0.", decimals2: "Use up to 2 decimal places.", decimals4: "Use up to 4 decimal places.", tooBig: "This value is too large.",
    empty: "Enter a value.", skuTaken: "Another product or option already uses this SKU.", tooLong: "Use up to 255 characters.", imageUrl: "Enter an image address starting with https://", same: "This is the current value. Enter a different one.",
  },
  intro: "Compare before and after. Only what you approve is saved.",
  waiting: (n) => `Waiting for approval: ${n}`, emptyTitle: "No changes are waiting for approval", emptyHelp: "Pick a product in Issues and enter new values. They collect here.", goIssues: "Go to Issues",
  selectAll: "Select all", select: (n) => `Select ${n}`, before: "Before", after: "After", edit: "Edit value", remove: "Remove change", removed: "Change removed",
  approve: (n) => `Approve ${n} selected`, pickOne: "Select what to approve.",
  confirmTitle: (n) => (n === 1 ? "Save 1 change to the store?" : `Save ${n} changes to the store?`), confirmHelp: "We read the latest values again first. If a product changed in the meantime, it is skipped, not overwritten.", confirmDemo: "This only affects the sample products. No live store changes.", confirmLive: (s) => `This changes real products in "${s}".`,
  confirmYes: "Approve and save", cancel: "Cancel", applying: (a, b) => `Processed ${a} of ${b}`,
  demo: "Situation to try (sample only)", demoOpt: { ok: "Everything works", conflict: "A coworker changed the first product", busy: "A brief error on the first product" },
  resultAll: (n) => (n === 1 ? "1 change saved" : `All ${n} changes saved`), resultSome: (ok, bad) => `${ok} saved, ${bad} not saved`, resultNone: (n) => (n === 1 ? "The change was not saved" : `None of the ${n} changes were saved`), resultHelp: "Anything not saved is still waiting for approval below.",
  fail: { conflict: (v) => `Skipped because the value changed in the meantime. It is now: ${v}`, busy: "The store was briefly unavailable. Nothing changed. Approve it again.", gone: "This product or option is no longer in the store. Remove this change.", rejected: "BigCommerce did not accept this value. Nothing changed. Edit the value and approve it again." },
  rebase: "Compare with the current value", rebased: "Now compared with the current value. Review and approve again",
  done: "Recently saved changes", doneEmpty: "No changes saved yet.", applied: "Saved", failed: "Not saved",
  option: (v) => `Option ${v}`, pending: "A change is waiting for approval", openChanges: "Open Changes",
};
