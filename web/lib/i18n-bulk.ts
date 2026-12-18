import type { Head } from "./csv";

// 한꺼번에 고치기와 엑셀(CSV) 문구
export const bulkKo = {
  open: "한꺼번에 고치기", title: "한꺼번에 고치기", intro: "같은 문제가 있는 상품을 한 화면에서 고칩니다. 근거가 있으면 추천값을 미리 넣어 둡니다.",
  pick: "고칠 문제", auto: "추천값을 넣어 두었습니다.", leave: "비우기 (이 상품은 그대로 두기)", compare: (n: number) => `${n}건 전후 비교하기`,
  shown: (a: number, b: number) => `전체 ${b}개 중 위에 보이는 ${a}개만 처리합니다.`,
  excel: "엑셀로 고치기", steps: ["문제 목록을 내려받습니다.", "엑셀에서 \"새 값\" 칸만 채워 CSV로 저장합니다. 다른 칸은 그대로 둡니다.", "저장한 파일을 올리면 수정안이 됩니다. 승인하기 전에는 쇼핑몰이 바뀌지 않습니다."],
  download: (n: number) => `문제 목록 내려받기 (${n}건)`, downloaded: "파일을 내려받았어요. 다운로드 폴더를 확인해 주세요", upload: "고친 파일 올리기",
  head: { name: "상품", optionName: "옵션", issue: "문제", now: "현재 값", next: "새 값", product: "상품 번호", option: "옵션 번호", field: "항목 코드" } as Head,
  ready: (n: number) => `${n}건을 읽었어요`, nothing: "수정안으로 만들 줄이 없어요", blank: (n: number) => `새 값이 비어 있는 ${n}줄은 그대로 둡니다`,
  skipped: (n: number) => `${n}줄은 받지 않았습니다.`, line: (n: number) => `${n}번째 줄`, moreLines: (n: number) => `그 밖에 ${n}줄`,
  legacy: "글자가 깨졌을 수 있으니 다음 화면에서 새 값을 확인해 주세요. 엑셀에서 \"CSV UTF-8\"로 저장하면 안전합니다.",
  reason: { unknown: "쇼핑몰에 없는 상품 번호입니다.", notIssue: "지금은 문제로 나오지 않는 항목입니다.", twice: "같은 항목이 위에 이미 있습니다." },
  error: { head: "내려받은 문제 목록과 제목 줄이 다릅니다. 목록을 다시 내려받아 주세요.", many: "한 번에 500건까지 올릴 수 있습니다. 나눠서 올려 주세요.", big: "파일이 너무 큽니다. 2MB까지 올릴 수 있습니다.", read: "파일을 읽지 못했습니다. CSV 파일인지 확인해 주세요." },
};
export type BulkText = typeof bulkKo;
export const bulkEn: BulkText = {
  open: "Fix together", title: "Fix together", intro: "Fix every product with the same issue on one screen. Suggestions are filled in when there is a basis for one.",
  pick: "Issue to fix", auto: "Suggestion filled in.", leave: "Clear (leave this product as is)", compare: (n) => `Compare ${n} change${n === 1 ? "" : "s"}`,
  shown: (a, b) => `Only the ${a} shown above are included, out of ${b}.`,
  excel: "Fix in a spreadsheet", steps: ["Download the issue list.", "Fill in only the \"New value\" column and save as CSV. Leave the other columns as they are.", "Upload the file to turn it into proposed changes. Your store stays the same until you approve."],
  download: (n) => `Download issue list (${n})`, downloaded: "File downloaded. Check your downloads folder", upload: "Upload edited file",
  head: { name: "Product", optionName: "Option", issue: "Issue", now: "Current value", next: "New value", product: "Product ID", option: "Option ID", field: "Field code" },
  ready: (n) => `${n} change${n === 1 ? "" : "s"} read`, nothing: "No rows to turn into changes", blank: (n) => `${n} rows with no new value stay as they are`,
  skipped: (n) => `${n} row${n === 1 ? " was" : "s were"} not accepted.`, line: (n) => `Row ${n}`, moreLines: (n) => `and ${n} more`,
  legacy: "Some characters may be damaged, so check the new values on the next screen. Saving as \"CSV UTF-8\" avoids this.",
  reason: { unknown: "This product ID is not in the store.", notIssue: "This is not flagged as an issue right now.", twice: "The same item already appears above." },
  error: { head: "The header row does not match the downloaded list. Please download it again.", many: "You can upload up to 500 changes at a time. Please split the file.", big: "The file is too large. The limit is 2 MB.", read: "The file could not be read. Check that it is a CSV file." },
};
