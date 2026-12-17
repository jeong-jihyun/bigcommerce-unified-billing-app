# PRJ-0353 BigCommerce Catalog Check

제품명(가칭): Catalog Check for BigCommerce

## 최신 기준 문서
- [기획·디자인 개정안 v1.1](./PRJ-0353_기획-및-디자인-개정안_v1.1.md)
- [디자인 콘셉트 요약 v1.2](./design.md)
- [모바일 인터랙티브 프로토타입](./PRJ-0353_모바일-인터랙티브-프로토타입-디자인-시안.html)

## 모바일 디자인 v1.2
Figma Community 모바일 앱 템플릿의 정보 위계·여백·카드·하단 탭 패턴을 참고해 네이비/블루 기반 B2B 관리 앱으로 개편했다. 개요, 점검 결과, 상품 목록, 작업 내역, 설정의 5개 화면과 검색·필터·상세 시트·점검 실행·승인 확인 상호작용을 포함한다.

프로토타입은 샘플 데이터 기반이며 BigCommerce API·실제 결제·상품 변경과 연결되어 있지 않다. 모바일은 현황 확인과 경량 조치용이고, 복잡한 카탈로그 관리와 대량 수정은 데스크톱 우선 Control Panel에서 수행한다.

## 제품 범위
BigCommerce 상품 카탈로그를 검사하고, 운영자 승인 기반으로 안전하게 수정하는 App Marketplace 앱이다. 파트너 자격과 앱 심사 조건을 충족한 경우 Unified Billing을 구독 결제 연동에 사용한다.

## 공식 기준
- https://docs.bigcommerce.com/developer/docs/integrations/apps/unified-billing/overview
- https://docs.bigcommerce.com/developer/docs/integrations/apps/unified-billing/example-queries-and-mutations
- https://docs.bigcommerce.com/developer/docs/integrations/apps/guide/approval-requirements
