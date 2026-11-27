# 2026-11-20 — 국가지역정보 항목리스트 (`__news_page8_33`) 페이지 추가

## 목적
1. 국가지역정보 흐름에 **항목리스트** 정적 페이지 추가 (`page8_00` 목록 → `page8_33` 항목리스트 → `page8_01`~`31` 상세).
2. 인라인 JS를 `board_nation_list.js`로 분리 (PDF/초기화 로직이 `board_nation.js`와 다름).
3. 구 인라인 CSS·a11y 정리 (`void(0)`, `target=_self`, update 뱃지, PDF `sr-only`).
4. update 뱃지 선택자 `#info_update` / `.info_update` / `.iUpdate` 공통 적용.

## 수정된 파일 목록
| 날짜 | 파일 | 작업 | 목적 |
|------|------|------|------|
| 11/20 | `html/__news_page8_33_국가지역정보_항목리스트.html` | **신규** 완성 문서 | 검색옵션·개황·항목표·PDF 유틸 정적 템플릿 |
| 11/20 | `js/board_nation_list.js` | **신규** (개황/목록용에서 분리) | 항목리스트 전용 대륙·국가·검색·PDF·tmpl |
| 11/20 | `js/board_nation.js` | 파일 헤더 주석만 | `page8_33` → `board_nation_list.js` 안내 |
| 11/20 | `css/_pages_other.scss` | 규칙 추가 | `nation_areainfo+.sub_util` 레이아웃, `.typeAreaInfoList` update 표시 |
| 11/20 | `css/_kor.scss` | 선택자 확장 | `#info_update, .info_update, .iUpdate` 동일 스타일 |
| 11/20 | `css/total.css` | `total.scss` 재컴파일 | 배포용 CSS 반영 |

변경 없음(의존만): `css/total.scss`의 `@import` 유지. `layout_common.js` print/공유 로직은 기존 `.nation_areainfo` 분기 그대로 사용.

## 인라인/소스 수정

### 1) `html/__news_page8_33_국가지역정보_항목리스트.html`
**목적:** `page8_00` 셸 + 항목리스트 본문. 스크립트는 `board_nation_list.js`.

| 구분 | 내용 |
|------|------|
| head | `board_list.js` + `board_nation_list.js` |
| 본문 | `searchOptBox`(대륙/국가), `nation_areainfo`, `typeAreaInfoList` 표, `sub_util` PDF |
| a11y | `javascript:void(0)` + `target="_self"`, PDF `sr-only`(파일 다운로드), `h3.sr-only` 항목리스트 |
| tmpl | `noListTemplate` / `listTemplate` — update는 `.iUpdate` |

### 2) `js/board_nation_list.js`
**목적:** 항목리스트 전용. `fn_nationPdfDown` / `fn_nationIemPdfDown` / `fn_searchReset` 등이 `board_nation.js`와 다름.

### 3) `css/_pages_other.scss`
**목적:** 구 인라인 → SCSS.

| 구분 | 내용 |
|------|------|
| 추가 | `.nation_areainfo+.sub_util` flex·여백, `>p` 안내문구 |
| 추가 | `.typeAreaInfoList #info_update, .info_update, .iUpdate { display:inline-block }` |

### 4) `css/_kor.scss`
**목적:** update 뱃지 ID/클래스 병행.

| 구분 | 내용 |
|------|------|
| 수정 전 | `.iUpdate { … }` |
| 수정 후 | `#info_update, .info_update, .iUpdate { … }` (동일 선언) |

## Commit message
```
[11/17–11/23] 메인·통합검색·항목리스트 화면 추가

수정 파일:
- html/__news_page_main.html (메인화면 추가)
- html/__search_total.html (통합검색화면 추가)
- html/__news_page8_33_국가지역정보_항목리스트.html (신규 작성)
- js/board_nation_list.js (신규)
- js/board_nation.js
- css/_pages_other.scss
- css/_kor.scss
- css/total.css
```

기간 통합 초안: `_changelog_commit_2026-11-17_23.md`
