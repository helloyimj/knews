# 2026-11-18 — 사이트맵 하단 여백 · 개인정보처리방침 menuSS 주석

## 목적
1. 사이트맵 스크롤 맨 아래 「개인정보처리방침」이 잘리지 않도록 하단 여백 추가 (CSS).
2. 미사용 하위 `menuSS`(1430 노출 + 1020/1410 `display:none`)는 삭제하지 않고 HTML 주석 처리 (JS 템플릿).

## 수정된 파일 목록
| 날짜 | 파일 | 작업 | 목적 |
|------|------|------|------|
| 11/18 | `css/_sitemap.scss` | 하단 padding 규칙 추가·변경 | 스크롤 끝 여백 |
| 11/18 | `css/total.css` | `total.scss` 재컴파일 (`npx sass … --style=compressed`) | 배포용 CSS 반영 |
| 11/18 | `js/layout_common.js` | 사이트맵 HTML 2곳 `menuSS`를 `<!-- -->` 주석 | 화면에서 제거, 코드는 보존 |

변경 없음(의존만): `css/total.scss`의 `@import "sitemap";` 유지. `sitemap()` / `initSitemap()` 로직 미변경.

## 인라인/소스 수정

### 1) `css/_sitemap.scss` (약 L26–28)
**목적:** 스크롤 영역 밖·끝 하단 여백.

| 구분 | 내용 |
|------|------|
| 수정 전 | `.sitemapBox #sitemap>li:last-child { margin:0;padding:0;border-bottom:none;}` |
| 수정 후 | `.sitemapBox #sitemap>li:last-child { margin:0;padding:0 0 56px;border-bottom:none;}` |
| 추가 | `.sitemapBox .map_nav .mCSB_container { padding-bottom:24px;}` |

### 2) `js/layout_common.js` — 위치 A (약 L471–486)
**목적:** 마스트헤드 쪽 사이트맵 템플릿(상대경로). 이후 `#masthead_kotra .sitemapBox` 제거 대상이어도 구조 맞춤.

| 구분 | 내용 |
|------|------|
| 유지 | `<a … MENU_ID=1400 …>개인정보처리방침</a>` |
| 수정 전 | 바로 아래 `<ul class="menuSS">` … 1430 / `display:none` 1020·1410 … `</ul>` |
| 수정 후 | 동일 `menuSS` 블록을 `<!--` … `-->` 로 감쌈 (삭제 아님) |

### 3) `js/layout_common.js` — 위치 B (약 L1499–1508)
**목적:** 실제 패널 `section.sitemapBox` 주입 HTML(절대경로 dream.kotra).

| 구분 | 내용 |
|------|------|
| 유지 | `<a … MENU_ID=1400 …>개인정보처리방침</a>` |
| 수정 전 | `<ul class="menuSS">` 1430 + `display:none` 1020·1410 `</ul>` |
| 수정 후 | 동일 블록 `<!--` … `-->` 주석 |

## Commit message
```
[11/18] 사이트맵 하단 여백 + 개인정보 menuSS 주석

수정 파일:
- css/_sitemap.scss
  · #sitemap>li:last-child padding:0 → padding:0 0 56px (스크롤 끝 여백)
  · .map_nav .mCSB_container padding-bottom:24px 추가
- css/total.css — total.scss 재컴파일
- js/layout_common.js
  · L471–486, L1499–1508: menuSS(1430/1020/1410) 삭제 대신 <!-- --> 주석
  · 상위 MENU_ID=1400 링크만 노출 유지
```
