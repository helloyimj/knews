# 2026-11-18 — exclam Orange `float:right` 인라인 제거

## 목적
검색 안내 `<p class="exclam Orange">`의 인라인 `style="float: right"` 중복 제거.  
정렬은 CSS `.searchOpt p.exclam.Orange { float:right }` (`css/_search_option.scss`)에만 맡김.

## 수정된 파일 목록
| 날짜 | 파일 | 줄(수정 전 기준) | 목적 |
|------|------|------------------|------|
| 11/18 | `html/__news_page1_게시판 목록형.html` | ~162 | 인라인 float 제거 |
| 11/18 | `html/__news_page5_게시판 보고서형.html` | ~149 | 동일 |
| 11/18 | `html/__news_page_header.html` | ~597 | 동일 |
| 11/18 | `html/temp/__news_page_3.html` | ~173 | 동일 |
| 11/18 | `html/temp/__news_page_layout공통.html` | ~172 | 동일 |

CSS 파일 수정 없음 (`_search_option.scss` 기존 규칙 사용).

## 인라인/소스 수정 (공통 패턴)
| 구분 | 내용 |
|------|------|
| 수정 전 | `<p class="exclam Orange" style="float: right">대륙 및 국가목록은 데이터가 존재하는 지역만 표시됩니다.</p>` |
| 수정 후 | `<p class="exclam Orange">대륙 및 국가목록은 데이터가 존재하는 지역만 표시됩니다.</p>` |
| 변경점 | `style="float: right"` 속성만 삭제 |

## 미수정 (아카이브/비교용)
- `html_org/1117/_menu_80_new.html`, `_news_page15.html`, `___news_page10_…` 등
- `.history/html/…` 백업본

## Commit message
```
[11/18] exclam Orange 인라인 float:right 제거

수정 파일:
- html/__news_page1_게시판 목록형.html (~L162)
- html/__news_page5_게시판 보고서형.html (~L149)
- html/__news_page_header.html (~L597)
- html/temp/__news_page_3.html (~L173)
- html/temp/__news_page_layout공통.html (~L172)

변경: <p class="exclam Orange" style="float: right"> → <p class="exclam Orange">
목적: 인라인 중복 제거, float는 _search_option.scss .searchOpt p.exclam.Orange 에만 위임
```
