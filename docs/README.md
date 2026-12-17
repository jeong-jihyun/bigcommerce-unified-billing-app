# PRJ-0353 BigCommerce Catalog Check

제품명(가칭): Catalog Check for BigCommerce

## 최신 기준 문서
- [기획·디자인 개정안 v1.1](./PRJ-0353_기획-및-디자인-개정안_v1.1.md)
- [디자인 콘셉트 요약 v1.1](./design.md)

## 제품 범위
BigCommerce 상품 카탈로그를 검사하고, 운영자 승인 기반으로 안전하게 수정하는 App Marketplace 앱이다. 파트너 자격과 앱 심사 조건을 충족한 경우 Unified Billing을 구독 결제 연동에 사용한다.

## 기존 v1.0 참고 시안
아래 DOCX 4종과 HTML은 초기 시안으로 보존한다. 최신 개정안과 충돌하는 내용은 구현 기준으로 사용하지 않는다.
- PRJ-0353_UI-설계서_v1.0.docx
- PRJ-0353_기능정의서_v1.0.docx
- PRJ-0353_API-설계서_v1.0.docx
- PRJ-0353_디자인시스템_v1.0.docx
- PRJ-0353_모바일-인터랙티브-프로토타입-디자인-시안.html

## 중요한 정정
- 제품은 통합청구 플랫폼이 아니라 단일 카탈로그 품질관리 앱이다.
- 모바일 전용이 아닌 Control Panel 임베디드 데스크톱 우선 반응형 앱이다.
- Unified Billing은 파트너 자격·계정 설정·앱 승인 조건을 충족한 경우에만 연동한다.
- Draft/Under Review checkout은 $0 제한이 있으므로 유료 실거래 테스트로 간주하지 않는다.
- 구독 권한은 checkout 리다이렉트만으로 부여하지 않고 Subscriptions Query로 확인한다.
- 상품 유형별 예외를 허용하고 사용자 승인 없는 상품 변경은 금지한다.

## 현재 구현 상태
현재 저장소에는 기획·디자인 문서와 초기 프로토타입이 있다. 앱 코드, 실제 BigCommerce API 연동, 자동화 테스트, Unified Billing 실거래, Marketplace 심사 통과를 의미하지 않는다. 출시 검증은 개정안 10장을 따른다.

## 공식 기준
- https://docs.bigcommerce.com/developer/docs/integrations/apps/unified-billing/overview
- https://docs.bigcommerce.com/developer/docs/integrations/apps/unified-billing/example-queries-and-mutations
- https://docs.bigcommerce.com/developer/docs/integrations/apps/guide/approval-requirements
