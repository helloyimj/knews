---
name: gamri-jeomgeom
description: >-
  감리점검 체크리스트로 해외시장뉴스·드림 공통 감리 미완료 항목을 검색·분류·안내한다.
  Use when the user says 감리점검, 감리 점검, gamri, or asks to audit against the news/dream inspection table (admin excluded).
---

# 감리점검

사용자가 **감리점검**을 요청하면 `.cursor/rules/gamri-jeomgeom.mdc`와 동일한 범위·항목·출력 형식을 따른다.

## 즉시 할 일

1. 규칙 파일 요약 체크리스트로 코드 검색 (관리자·이미 적정 항목 제외).
2. 항목별 상태·사이트(뉴스/드림/공통/범위밖)·파일 근거를 표로 보고.
3. 수정은 사용자가 고르거나 승인한 항목만 진행.

## 핵심 미완료 키워드 (검색 힌트)

- 검색 기간: `pStartDt`, `data-source="M"`, `__search_total.html`, `search_result.js`
- 로고: `_header.scss` `.logo`, `_footer_kotra.scss`, `173`, `134px`, `90`
- 11px / 연동기관: `font-size:11px`, 연동기관
- 운임: `SCFI`, `CCFI`, `KCCI`, 운임지수
- GNB 줌: `FontSize`, `btn_zoomIn`, `gnb` + `focus`
- 대체텍스트: `alt`, 말줄임, CMS
- 모바일 키보드: 상세검색 팝업, `visualViewport`
