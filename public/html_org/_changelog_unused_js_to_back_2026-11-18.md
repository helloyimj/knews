# 2026-11-18 — 현행 미사용 JS → `js/back`

## 목적
`public/html`에서 `<script src>`로 안 쓰는 `js/lib` 패키지·파일을 아카이브(`js/back/lib`)로 옮김.  
`js/` 루트 board·layout 계열은 현행 HTML에서 사용 중 → 이동 안 함.

## 수정된 파일 목록 (이동)
| 날짜 | 원경로 | 이동 후 | 목적 |
|------|--------|---------|------|
| 11/18 | `js/lib/chart_js/` (`Chart.js`, `Chart.css`, `chartjs-plugin-datalabels.js`) | `js/back/lib/chart_js/` | html 미참조 Chart.js 묶음 아카이브 |
| 11/18 | `js/lib/infinitegrid/` | `js/back/lib/infinitegrid/` | html 미참조 InfiniteGrid 아카이브 |
| 11/18 | `js/lib/jQCloud-master/` | `js/back/lib/jQCloud-master/` | html 미참조 jQCloud 아카이브 |
| 11/18 | `js/lib/tippy/` (`popper.min.js`, `tippy-bundle.umd.min.js`) | `js/back/lib/tippy/` | html 미참조 tippy/popper 아카이브 |
| 11/18 | `js/lib/jquery-4.0.0.min.js` | `js/back/lib/jquery-4.0.0.min.js` | 현행은 jquery-3.5.1 사용, 4.0 미참조 |
| 11/18 | `js/lib/datepicker_master/lang/ko.js` | `js/back/lib/datepicker_master/lang/ko.js` | 현행은 `comm_fr.js` 내 `datepicker.regional['ko']` 사용, ko.js 미로드 |

부가: 빈 폴더 `js/lib/datepicker_master/lang/` 삭제.

## 인라인/소스 수정
없음 (파일 이동만).

## 조사 기준
- 대상: `public/js/**/*.js` (`js/back` 제외)
- 참조: `public/html/**/*.html` 파일명 매칭 (`html_org` / `.history` 제외)

## 유지 (이동하지 않음)
- `js/` 루트: `layout_common.js`, `header_news.js`, `breadcrumb.js`, `logger.js`, `cms_file.js`, `board_list.js`, `board_detail.js`, `board_notice.js`, `board_report.js`, `board_invest.js`, `board_proposal.js`, `board_proposal_detail.js`, `board_nation.js`, `board_nation_compare.js`, `search_result.js`
- `js/lib` 잔여: jquery-3.5.1, jquery-2.2.1, jquery-ui, form/tmpl/util/board/comm_fr, slick, mCustomScrollbar, datepicker.js, clipboard, printThis, bluebird, jspdf, html2canvas, swiper, sly, makePCookie, nlogger, jquery.easing, font-accessibility 등 (`__search.html` / `__news_page_main.html` / temp 포함 참조)

## Commit message
```
[11/18] 미사용 js/lib → js/back/lib 이동

- chart_js/, infinitegrid/, jQCloud-master/, tippy/ → js/back/lib/ (html 미참조)
- jquery-4.0.0.min.js → js/back/lib/ (현행 jquery-3.5.1만 사용)
- datepicker_master/lang/ko.js → js/back/lib/datepicker_master/lang/ (현행 comm_fr.js regional['ko'] 사용)
- 빈 js/lib/datepicker_master/lang/ 삭제
- js/ 루트 board·layout 스크립트는 현행 html 참조로 유지
```
