/*
 * 검색필터(sf_) 미리보기 동작 — 검색필터 가이드 페이지 공용
 * 사용처: _dream_search_option_전수조사_시각화.html, _dream_search_option_sample.html
 * 마크업/클래스 규칙: css/search_filter.css, 가이드 페이지 설명 참고
 */
(function () {
  'use strict';
      // 3-1. 신규(sf_) 미리보기 동작
      //   · 도움말(?) 버튼 : 말풍선(.sf_tooltip)은 aria-expanded 로, 검색 도움말 레이어(.schHelp_area)는 aria-controls 로 연결해 열고 닫는다
      //   · 열기/닫기 토글, 레이어 선택(.sf_layer_picker : 패널 · 주요 항구 · 펼침 목록), 탭, 프리셋·초성 버튼, 조건 초기화
      //   · 국별 비교 담기(.sf_pick_*), 소스 복사
      function sfClosePickers() {
        document.querySelectorAll('.sf_layer_picker.sf_is_open, .sf_layer_picker.sf_is_ports_open').forEach(function (o) {
          o.classList.remove('sf_is_open', 'sf_is_ports_open');
          var b = o.querySelector('.sf_picker_btn');
          if (b) b.setAttribute('aria-expanded', 'false');
          o.querySelectorAll('.sf_picker_drop.sf_is_open').forEach(function (d) { d.classList.remove('sf_is_open'); });
        });
      }
      function sfCloseHelps(except) {
        document.querySelectorAll('.sf_help_btn[aria-expanded="true"]').forEach(function (o) {
          if (o === except) return;
          o.setAttribute('aria-expanded', 'false');
          var pid = o.getAttribute('aria-controls');
          var pn = pid && document.getElementById(pid);
          if (pn) pn.classList.remove('on');
        });
      }
      function sfClear(el, sel, cls) {
        Array.prototype.forEach.call(el.parentNode.querySelectorAll(sel), function (n) { n.classList.remove(cls); });
      }
      document.addEventListener('submit', function (e) {
        if (e.target.closest('.sf_form')) e.preventDefault();
      });
      document.addEventListener('click', function (e) {
        var t = e.target, x;
        if (t.closest('.cat-preview-new a[href^="#"]')) e.preventDefault();

        // 소스 복사
        if ((x = t.closest('.cat-copy-btn'))) {
          var code = x.closest('.cat-acc-body').querySelector('.cat-code');
          var done = function () { var o = x.textContent; x.textContent = '복사됨'; setTimeout(function () { x.textContent = o; }, 1200); };
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code.textContent).then(done);
          else { var r = document.createRange(); r.selectNodeContents(code); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); try { document.execCommand('copy'); done(); } catch (err) {} }
          return;
        }

        // 검색 도움말 레이어의 닫기 버튼
        if ((x = t.closest('.schHelp_area .btn_close'))) { sfCloseHelps(); x.closest('.schHelp_area').classList.remove('on'); return; }
        // 도움말(?) 버튼
        if ((x = t.closest('.sf_help_btn'))) {
          var willOpen = x.getAttribute('aria-expanded') !== 'true';
          sfCloseHelps();
          x.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
          var pid = x.getAttribute('aria-controls');
          var panel = pid && document.getElementById(pid);
          if (panel) panel.classList.toggle('on', willOpen);
          return;
        }
        // 바깥을 누르면 말풍선 · 도움말 레이어 닫기 (레이어 안쪽 클릭은 유지)
        if (!t.closest('.schHelp_area')) sfCloseHelps();

        // 열기/닫기 버튼
        if ((x = t.closest('.sf_toggle_btn'))) {
          var box = x.closest('.sf_box');
          var open = box.classList.toggle('sf_is_open');
          x.setAttribute('aria-expanded', open ? 'true' : 'false');
          var tx = x.querySelector('.sf_toggle_text');
          if (tx) {
            if (tx.getAttribute('data-label-open')) tx.textContent = open ? tx.getAttribute('data-label-open') : tx.getAttribute('data-label-closed');
            else tx.textContent = tx.textContent.replace(/(열기|닫기)$/, open ? '닫기' : '열기');
          }
          return;
        }

        // 레이어 선택창 : 버튼
        if ((x = t.closest('.sf_picker_btn'))) {
          var lp = x.closest('.sf_layer_picker');
          var openIt = !lp.classList.contains('sf_is_open');
          sfClosePickers();
          if (openIt) { lp.classList.add('sf_is_open'); x.setAttribute('aria-expanded', 'true'); }
          return;
        }
        // 레이어 선택창 : 입력칸(주요 항구 패널)
        if ((x = t.closest('.sf_layer_picker .sf_input_group > .sf_input'))) {
          var lp2 = x.closest('.sf_layer_picker');
          var openPorts = !lp2.classList.contains('sf_is_ports_open');
          sfClosePickers();
          if (openPorts) lp2.classList.add('sf_is_ports_open');
          return;
        }
        // 레이어 선택창 : 아래로 펼쳐지는 목록
        if ((x = t.closest('.sf_picker_drop_btn'))) {
          var drop = x.closest('.sf_picker_drop');
          var openDrop = !drop.classList.contains('sf_is_open');
          sfClear(drop, '.sf_picker_drop.sf_is_open', 'sf_is_open');
          if (openDrop) drop.classList.add('sf_is_open');
          return;
        }
        if ((x = t.closest('.sf_picker_list a'))) {
          e.preventDefault();
          var drop2 = x.closest('.sf_picker_drop');
          var btn2 = drop2.querySelector('.sf_picker_drop_btn');
          if (btn2) btn2.textContent = x.textContent;
          drop2.classList.remove('sf_is_open');
          return;
        }
        if ((x = t.closest('.sf_picker_ports_row a'))) {
          e.preventDefault();
          var lp3 = x.closest('.sf_layer_picker');
          var inp3 = lp3.querySelector('.sf_input');
          if (inp3) inp3.value = x.textContent;
          sfClosePickers();
          return;
        }
        // 레이어 선택창 : 바깥 클릭 시 모두 닫기
        document.querySelectorAll('.sf_layer_picker.sf_is_open, .sf_layer_picker.sf_is_ports_open').forEach(function (p) {
          if (!p.contains(t)) {
            p.classList.remove('sf_is_open', 'sf_is_ports_open');
            var b = p.querySelector('.sf_picker_btn');
            if (b) b.setAttribute('aria-expanded', 'false');
            p.querySelectorAll('.sf_picker_drop.sf_is_open').forEach(function (d) { d.classList.remove('sf_is_open'); });
          }
        });

        // 탭 · 바로가기 · 초성 : 형제 중 하나만 활성
        if ((x = t.closest('.sf_tab_bar a'))) { e.preventDefault(); x.closest('ul').querySelectorAll('a').forEach(function (a) { a.classList.remove('sf_is_active'); }); x.classList.add('sf_is_active'); return; }
        if ((x = t.closest('.sf_preset_btn'))) { sfClear(x, '.sf_preset_btn', 'sf_is_active'); x.classList.add('sf_is_active'); return; }
        if ((x = t.closest('.sf_index_btn'))) { sfClear(x, '.sf_index_btn', 'sf_is_active'); x.classList.add('sf_is_active'); return; }

        // 조건 초기화
        if ((x = t.closest('.sf_btn_reset'))) {
          var form = x.closest('form');
          if (form) {
            form.reset();
            form.querySelectorAll('.sf_is_active').forEach(function (a) { a.classList.remove('sf_is_active'); });
          }
          return;
        }

        // 국별 비교 : 대륙 선택 · 국가 담기 · 제거 · 전체제거 (최대 4개)
        if ((x = t.closest('.sf_pick_row'))) { sfClear(x, '.sf_pick_row', 'sf_is_active'); x.classList.add('sf_is_active'); return; }
        if ((x = t.closest('.sf_btn_keep'))) {
          var item = x.closest('.sf_pick_item');
          var nm = item.querySelector('.sf_pick_name').textContent.trim();
          var lists = x.closest('.sf_body').querySelectorAll('.sf_choice_list');
          var holder = lists[lists.length - 1];
          var chips = holder.querySelectorAll('.sf_pick_chip');
          var dup = false;
          chips.forEach(function (c) { if (c.textContent.trim() === nm) dup = true; });
          if (dup) { alert('이미 선택된 국가입니다.'); return; }
          if (chips.length >= 4) { alert('국가 비교는 최대 4개까지만 선택하여 조회 가능합니다.'); return; }
          var chip = document.createElement('span');
          chip.className = 'sf_check sf_pick_chip';
          var lb = document.createElement('label');
          var ip = document.createElement('input');
          ip.type = 'checkbox'; ip.name = 'searchOpt'; ip.checked = true;
          lb.appendChild(ip); lb.appendChild(document.createTextNode(nm));
          var rb = document.createElement('button');
          rb.type = 'button'; rb.className = 'sf_pick_remove';
          chip.appendChild(lb); chip.appendChild(rb); holder.appendChild(chip);
          return;
        }
        if ((x = t.closest('.sf_pick_remove'))) { x.closest('.sf_pick_chip').remove(); return; }
        if ((x = t.closest('.sf_btn_original'))) {
          var fld = x.closest('.sf_field');
          if (fld) fld.querySelectorAll('.sf_pick_chip').forEach(function (c) { c.remove(); });
          return;
        }
      });


      // AS-IS(과거 디자인) 열기/닫기 동작 — js/layout_reN.js 의 동작을 searchOptBox "하나 단위"로 재현
      //   · btn_optBoxOpen                       : 검색조건 열기  (.on 추가 + .searchOpt 표시)
      //   · btn_optBoxClose.seachOptTypeOpen/Close : 상세 검색 열기/닫기 (.searchBaseDN 행에 .searchOptShow 토글)
      //   · btn_optBoxClose (그 외)               : 검색조건 닫기  (.on 제거 + .searchOpt 숨김)
      function setDetail(box, open) {
        box.querySelectorAll('li.searchBaseDN').forEach(function (li) {
          li.classList.toggle('searchOptShow', open);
        });
        box.querySelectorAll('.btn_optBoxClose.seachOptTypeOpen, .btn_optBoxClose.seachOptTypeClose').forEach(function (b) {
          b.classList.toggle('seachOptTypeOpen', !open);
          b.classList.toggle('seachOptTypeClose', open);
          b.innerHTML = '<span>상세 검색 ' + (open ? '닫기' : '열기') + '</span>';
        });
      }
      function hasDetail(box) {
        return !!box.querySelector('.btn_optBoxClose.seachOptTypeOpen, .btn_optBoxClose.seachOptTypeClose');
      }

      // 2. 상세조건 모두 펼치기 / 기본상태로 (모든 AS-IS 박스에 위와 같은 동작을 일괄 적용)
      var expanded = false;
      var btnExp = document.getElementById('catExpandAll');
      if (btnExp) btnExp.addEventListener('click', function () {
        expanded = !expanded;
        document.querySelectorAll('.cat-preview .searchOptBox').forEach(function (box) {
          if (!hasDetail(box)) {
            // 토글 버튼이 없는 박스(별도 스크립트로만 열리는 상세 행)도 전체 보기에서는 펼쳐 준다
            box.querySelectorAll('li.searchBaseDN').forEach(function (li) {
              if (expanded && !li.classList.contains('searchOptShow')) { li.classList.add('searchOptShow'); li.setAttribute('data-sf-added', '1'); }
              else if (!expanded && li.getAttribute('data-sf-added')) { li.classList.remove('searchOptShow'); li.removeAttribute('data-sf-added'); }
            });
            return;
          }
          box.classList.add('on');
          var opt = box.querySelector('.searchOpt'); if (opt) opt.style.display = 'block';
          setDetail(box, expanded);
        });
        btnExp.textContent = expanded ? '상세조건 기본상태로' : '상세조건 모두 펼치기';
      });

      // 3. AS-IS 박스별 열기/닫기 버튼
      document.addEventListener('click', function (e) {
        var btn = e.target.closest('.cat-preview .btn_optBoxOpen, .cat-preview .btn_optBoxClose');
        if (!btn) return;
        var box = btn.closest('.searchOptBox');
        if (!box) return;
        var opt = box.querySelector('.searchOpt');
        if (btn.classList.contains('btn_optBoxOpen')) {
          box.classList.add('on');
          if (opt) opt.style.display = 'block';
        } else if (btn.classList.contains('seachOptTypeOpen') || btn.classList.contains('seachOptTypeClose')) {
          setDetail(box, btn.classList.contains('seachOptTypeOpen'));
        } else {
          if (opt) opt.style.display = 'none';
          box.classList.remove('on');
        }
      });

})();
