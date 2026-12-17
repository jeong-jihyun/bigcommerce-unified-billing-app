# Catalog Check (web)

BigCommerce 상품 카탈로그 점검 앱의 화면. Next.js(App Router) + TypeScript + 순수 CSS.

```
npm install
npm run dev        # http://localhost:3000
npm test           # 점검 규칙 시험
npm run lint && npm run typecheck && npm run build
```

| 위치 | 내용 |
|---|---|
| `lib/rules.ts` | 점검 규칙 6종, 예외, 정렬 (화면과 무관한 순수 함수) |
| `lib/demo-catalog.ts` | 예시 상품 40개 |
| `lib/i18n.ts` | 한국어·영어 문구 |
| `components/app-provider.tsx` | 점검 실행 상태, 언어, 알림 |
| `components/shell.tsx` | PC 왼쪽 메뉴, 모바일 하단 탭 |

진행 상황은 [docs/인수인계.md](../docs/인수인계.md)를 본다.
