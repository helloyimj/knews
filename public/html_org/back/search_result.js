/**
 * ============================================================
 * 검색 영역 통합 스크립트 
 * ============================================================
 */

/* ================================================================
 * ① ~ ③ 검색 팝업, 검색어 삭제 버튼, 순위 더보기
 *
 * 전체를 (function () { ... })(); 로 감쌌습니다.
 *  → 여기서 만든 변수(detail, help 등)가 다른 파일의 변수와 겹치지 않게 하기 위한 것입니다.
 * ================================================================ */
(function () {

  /* ==================================================
   * 공통 도우미
   * ================================================== */

  // "HTML이 다 읽힌 뒤에" 함수를 실행해 주는 도우미
  //  - 스크립트가 HTML보다 먼저 실행되면 아직 없는 요소를 찾게 되어 에러가 납니다.
  //  - 이미 다 읽힌 뒤에 이 파일이 불러와졌다면 기다리지 않고 바로 실행합니다.
  function onReady(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn);
    } else {
      fn();
    }
  }

  // "jQuery 가 있을 때만" 함수를 실행해 주는 도우미
  //  - jQuery 가 없는 페이지에서는 $ 를 쓰면 에러가 나므로, 없으면 조용히 건너뜁니다.
  //  - 실행할 때 jQuery 를 $ 라는 이름으로 넘겨 주기 때문에 안쪽에서 $ 를 편하게 쓸 수 있습니다.
  function onReadyJq(fn) {
    onReady(function () {
      const jq = window.jQuery;
      if (!jq) return;
      fn(jq);
    });
  }


  /* ==================================================
   * ① 검색 팝업 (상세검색 / 도움말 / 게시일 안내 / 캘린더)
   * ================================================== */
  onReadyJq(function ($) {

    /* ------------------------------------------------
     * 대상 요소 지정
     * (HTML 의 id, class 이름이 바뀌면 이곳만 고치면 됩니다.)
     * ------------------------------------------------ */
    const detail = document.querySelector('#detailSch_area');       // 상세검색 팝업 본체
    const help = document.querySelector('.schHelp_area');           // 도움말 팝업 본체
    const openButton = document.querySelector('#detailSearchOpen'); // 상세검색 열기 버튼

    // 필수 요소가 하나라도 없으면 이 기능 전체를 중단합니다.
    // (이 팝업이 없는 페이지에서 에러가 나지 않게 하려는 안전장치)
    if (!detail || !help || !openButton) return;

    const $box = $(detail).find('.searchOptBox');                   // 상세검색 안의 옵션 박스 (열릴 때 on 클래스 추가)
    const $guide = $('.guide_s');                                   // 게시일 안내 말풍선
    const $guideButton = $(detail).find('.ico_guide').first();      // 게시일 안내(?) 버튼

    const opened = []; // 열린 팝업 스택. 항목 형태: { popup: 팝업요소, button: 열기 버튼 }
                     // 예) 상세검색 → 도움말 순으로 열면 [상세검색, 도움말]. 맨 뒤가 맨 위에 떠 있는 팝업.
    let locked = [];   // inert 처리한 배경 요소 목록 (나중에 다시 풀어 주기 위해 기록)


    /* ------------------------------------------------
     * 팝업의 X 닫기 버튼 찾기
     *  - 상세검색: #detailSearchClose / .btn_close
     *  - 도움말: .btn_help_close
     * ------------------------------------------------ */
    function findCloseButton(popup) {
      const $close = $(popup).find(
        '#detailSearchClose, .btn_help_close, .btn_popClose, > .btn_close, [data-pop-close]'
      ).filter(function () {
        return this.tabIndex >= 0 &&
          !$(this).is(':disabled') &&
          !this.closest('[inert]') &&
          $(this).is(':visible') &&
          getComputedStyle(this).visibility !== 'hidden';
      });
      return $close.get(0) || null;
    }

    /* ------------------------------------------------
     * 팝업 안에서 "키보드로 이동 가능한 요소" 목록 만들기
     *
     * 어디에 쓰이나?
     *  - Tab 키로 팝업 안을 순환시킬 때(포커스 가두기) 첫 번째, 마지막 요소를 알아야 합니다.
     *  - X 닫기 버튼을 항상 목록의 맨 앞(Tab 최초 대상)으로 둡니다.
     * ------------------------------------------------ */
    function focusItems(popup) {
      const items = $(popup)
        .find('a[href], button, input, select, textarea, [tabindex]') // 포커스를 받을 수 있는 요소 후보를 모두 모은 뒤
        .filter(function () {                                         // 아래 조건에 맞는 것만 남깁니다.
          return this.tabIndex >= 0 &&                              // tabindex="-1" 은 Tab 순서에서 제외
            !$(this).is(':disabled, [type="hidden"]') &&            // 비활성/hidden 입력 제외
            !this.closest('[inert]') &&                             // inert 영역 안의 요소 제외
            $(this).is(':visible') &&                               // 화면에서 숨겨진 요소 제외
            getComputedStyle(this).visibility !== 'hidden';         // visibility:hidden 요소 제외
        }).get();                                                   // jQuery 객체를 일반 배열로 변환

      // X 닫기 버튼을 Tab 순서 1번으로 고정
      const closeBtn = findCloseButton(popup);
      if (closeBtn) {
        const idx = items.indexOf(closeBtn);
        if (idx > 0) {
          items.splice(idx, 1);
          items.unshift(closeBtn);
        } else if (idx < 0) {
          items.unshift(closeBtn);
        }
      }
      return items;
    }


    /* ------------------------------------------------
     * 스크립트로 포커스를 옮길 때 쓰는 도우미 (포커스 링 표시 보조)
     *
     * 배경
     *  - 브라우저는 "마우스로 조작한 뒤 스크립트(el.focus())로 옮긴 포커스"에는
     *    키보드용 포커스 링(:focus-visible)을 그리지 않는 경우가 있습니다.
     *  - 그래서 스크립트로 포커스를 옮길 때는 링이 보이도록 한 번 더 신경 써 줍니다.
     *
     * 하는 일
     *  1) focusVisible 옵션: 지원하는 브라우저에서는 "링을 보여 달라"고 직접 요청
     *     (미지원 브라우저는 이 옵션을 무시하고 일반 focus 로 동작)
     *  2) 날짜 입력란에는 'calendar-selected-focus' 클래스를 붙여 테두리를 보장
     *     (포커스가 빠지면 캘린더 쪽 blur 코드가 이 클래스를 지워 줌)
     * ------------------------------------------------ */
    function focusVisibly(el) {
      if (!el) return;

      try {
        el.focus({ focusVisible: true });
      } catch (err) {
        el.focus();
      }

      // datepicker 가 없으면 blur 때 클래스를 지워 줄 코드도 없으므로 붙이지 않음
      if (typeof $.fn.datepicker === 'function' && $(el).is('#pStartDt, #pEndDt')) {
        $(el).addClass('calendar-selected-focus');
      }
    }


    /* ------------------------------------------------
     * 배경 비활성화 (맨 위 팝업만 조작 가능하게 만들기)
     *
     * 원리
     *  - 맨 위 팝업에서 출발해 body 까지 부모를 따라 올라갑니다.
     *  - 올라가는 각 단계에서 "형제 요소"에 inert 를 걸어, 팝업이 들어 있는 가지만 살리고
     *    나머지 화면은 클릭, 포커스, 스크린리더 읽기를 막습니다.
     *  - 팝업이 열리거나 닫힐 때마다 처음부터 다시 계산합니다.
     * ------------------------------------------------ */
    function updateBackground() {
      // 이전에 잠갔던 요소를 모두 풀고 목록을 비웁니다.
      locked.forEach(function (el) { el.inert = false; });
      locked = [];

      // 스택 맨 위 팝업에서 출발 (열린 팝업이 없으면 null → 반복문이 돌지 않아 배경 전체가 풀림)
      const top = opened.length ? opened[opened.length - 1].popup : null;
      let node = top;

      // 팝업에서 body 까지 한 단계씩 올라가며 반복
      while (node && node !== document.body) {
        const parent = node.parentElement;
        if (!parent) break;

        Array.prototype.forEach.call(parent.children, function (el) {
          // 건드리지 않는 것: 팝업이 있는 가지 자신, 이미 inert 인 요소, 스크립트/스타일/링크 태그
          if (el === node || el.inert || /^(SCRIPT|STYLE|LINK)$/.test(el.tagName)) return;
          el.inert = true;
          locked.push(el); // 나중에 풀어 주기 위해 기록
        });
        node = parent;     // 한 단계 위로 이동
      }
    }


    /* ------------------------------------------------
     * 게시일 안내(?) 말풍선 열기/닫기
     *  show: true 면 열기, false 면 닫기
     * ------------------------------------------------ */
    function showGuide(show) {
      $guideButton.attr('aria-expanded', String(show));       // 스크린리더에 펼침 상태 전달 ("true"/"false" 문자열)
      $guide.toggleClass('on', show).prop('hidden', !show);   // 말풍선 표시/숨김 (CSS 클래스와 hidden 속성을 함께 처리)
    }


    /* ------------------------------------------------
     * 팝업 열기
     *  popup  : 열 팝업 요소
     *  button : 이 팝업을 연 버튼 (닫을 때 포커스를 돌려줄 대상)
     * ------------------------------------------------ */
    function openPopup(popup, button) {
      // 이미 열려 있는 팝업이면 다시 열지 않습니다.
      if (opened.some(function (item) { return item.popup === popup; })) return;

      showGuide(false);                                        // 열기 전에 게시일 안내는 닫아 둡니다.
      $(popup).prop('hidden', false).addClass('on').show();    // 숨김 해제 + on 클래스 + 화면 표시
      if (popup === detail) $box.addClass('on');               // 상세검색일 때만 옵션 박스를 활성화

      $(button).attr('aria-expanded', 'true');                 // 열기 버튼의 상태: 펼쳐짐
      opened.push({ popup: popup, button: button });           // 스택에 추가 (이 팝업이 맨 위가 됨)
      updateBackground();                                      // 맨 위 팝업 기준으로 뒤쪽 화면 잠금

      // 1) 대화상자 자체에 포커스 → 스크린리더가 팝업 이름 안내
      // 2) 직후 X 닫기 버튼으로 이동 → Tab 최초 대상과 동일 (모달 포커스 이동)
      //    마우스 오픈 시 focusVisible 강제 X → 포커스 링은 키보드(:focus-visible)일 때만
      popup.focus({ preventScroll: true });
      const closeBtn = findCloseButton(popup);
      window.setTimeout(function () {
        const target = closeBtn || focusItems(popup)[0];
        if (!target) return;
        try {
          target.focus({ preventScroll: true });
        } catch (err) {
          target.focus();
        }
      }, 0);
    }


    /* ------------------------------------------------
     * 맨 위 팝업 닫기 → 팝업을 열었던 버튼으로 포커스 복귀
     *  항상 스택의 맨 위 하나만 닫습니다. (도움말 → 상세검색 순서)
     * ------------------------------------------------ */
    function closePopup() {
      const current = opened.pop();                              // 스택에서 맨 위 팝업을 꺼냄
      if (!current) return;                                    // 열린 팝업이 없으면 종료

      $(current.popup).removeClass('on').prop('hidden', true).hide(); // 팝업 숨김
      $(current.button).attr('aria-expanded', 'false');               // 열기 버튼의 상태: 접힘
      if (current.popup === detail) {
        $box.removeClass('on');                                // 상세검색을 닫을 때만 옵션 박스를 비활성화
        showGuide(false);                                      // 게시일 안내도 함께 닫음
      }
      updateBackground();                                      // 아래에 남은 팝업 기준으로 잠금 다시 계산
      if (current.button && current.button.focus) current.button.focus(); // 열었던 버튼으로 포커스 복귀
    }


    /* ------------------------------------------------
     * 초기 상태 설정 + 스크린리더용 이름 부여
     * 페이지가 로드되면 모든 팝업을 "닫힌 상태"로 맞춥니다.
     * ------------------------------------------------ */
    [detail, help].forEach(function (popup) {
      $(popup).attr({
        role: 'dialog',                                                 // 역할: 대화상자
        'aria-modal': 'true',                                           // 뒤쪽 내용은 조작할 수 없다고 알림
        'aria-label': popup === detail ? '상세검색' : '검색 도움말',      // 스크린리더가 읽어 줄 이름
        tabindex: '-1'                                                  // 스크립트로만 포커스 가능, Tab 순서에는 넣지 않음
      }).removeAttr('aria-labelledby')                                  // aria-label 과 충돌하지 않도록 기존 aria-labelledby 제거
        .removeClass('on').prop('hidden', true).hide();                 // 닫힌 상태로 초기화
    });
    $box.removeClass('on');
    showGuide(false);

    // 열기 버튼에 "누르면 대화상자가 열린다"는 정보와 초기 상태(접힘)를 알려 줍니다.
    $(openButton).add('.btn_help').attr({
      'aria-haspopup': 'dialog',
      'aria-expanded': 'false'
    });


    /* ------------------------------------------------
     * 상세검색 팝업 안에 있는 캘린더 (jQuery UI datepicker 플러그인 사용)
     *
     * 이 블록은 (function () { ... })(); 로 한 번 더 감싸서
     * 캘린더에서만 쓰는 변수를 바깥과 분리했습니다.
     * ------------------------------------------------ */
    (function () {
      const $dateInputs = $('#pStartDt, #pEndDt'); // 시작일, 종료일 입력란
      let activeInput = null;                      // 지금 달력이 열려 있는 입력란
      let positionTimer = null;                    // 위치 보정 예약 타이머

      // 입력란이 없거나 달력 플러그인이 없으면 이 기능만 건너뜁니다.
      if (!$dateInputs.length || typeof $.fn.datepicker !== 'function') return;

      // 달력이 입력란 바로 아래에 오도록 위치를 보정하는 함수
      //  - 팝업 안으로 달력을 옮겼기 때문에 플러그인의 기본 위치 계산이 어긋날 수 있어서 직접 계산합니다.
      function positionCalendar() {
        const $calendar = $('#ui-datepicker-div'); // 플러그인이 만드는 달력 본체
        const calendar = $calendar[0];

        // 달력이 열려 있지 않으면 할 일이 없습니다.
        if (!activeInput || !calendar || !$calendar.is(':visible')) return;

        const rect = activeInput.getBoundingClientRect(); // 화면 기준 입력란 위치/크기
        const width = $calendar.outerWidth();             // 달력 가로 크기
        const height = $calendar.outerHeight();           // 달력 세로 크기
        const margin = 8;                                 // 화면 가장자리와 띄울 간격
        const gap = 4;                                    // 입력란과 달력 사이 간격

        // 기본 위치: 입력란의 왼쪽 아래
        let left = rect.left;
        let top = rect.bottom + gap;

        // 화면 오른쪽 밖으로 나가지 않도록 보정
        left = Math.max(
          margin,
          Math.min(left, document.documentElement.clientWidth - width - margin)
        );

        // 아래 공간은 부족한데 위 공간은 충분하면 입력란 위에 표시
        if (
          top + height > document.documentElement.clientHeight - margin &&
          rect.top >= height + gap + margin
        ) {
          top = rect.top - height - gap;
        }

        calendar.style.position = 'absolute';
        const parent = calendar.offsetParent; // 달력의 위치 기준이 되는 부모 요소

        // 기본값은 문서 전체 기준 좌표
        let x = left + window.scrollX;
        let y = top + window.scrollY;

        // 위치 기준 부모가 따로 있으면, 그 부모 안쪽 좌표로 바꿔 줍니다.
        if (
          parent &&
          parent !== document.documentElement &&
          !(parent === document.body && getComputedStyle(parent).position === 'static')
        ) {
          const parentRect = parent.getBoundingClientRect();
          x = left - parentRect.left + parent.scrollLeft - parent.clientLeft;
          y = top - parentRect.top + parent.scrollTop - parent.clientTop;
        }

        $calendar.css({ left: x + 'px', top: y + 'px' }); // 최종 위치 적용
      }

      // 달력이 화면에 그려진 "직후"에 위치를 보정하도록 예약
      //  - setTimeout(..., 0): 현재 작업이 끝난 다음에 실행하라는 뜻입니다.
      //  - 이미 예약된 것이 있으면 취소하고 새로 예약해서 중복 실행을 막습니다.
      function schedulePosition() {
        clearTimeout(positionTimer);
        positionTimer = setTimeout(positionCalendar, 0);
      }

      // 입력란에 달력 연결 (옵션 설명)
      $dateInputs.datepicker({
        dateFormat: 'yy/mm/dd', // 날짜 표시 형식: 2026/10/29
        changeMonth: true,      // 월을 드롭다운으로 선택
        changeYear: true,       // 연도를 드롭다운으로 선택
        showOtherMonths: true,  // 달력에 앞뒤 달의 날짜도 흐리게 표시

        // 달력이 열리기 직전에 실행됨
        beforeShow: function () {
          // 날짜를 고르고 입력란으로 포커스를 돌려줄 때 달력이 다시 열리는 것을 막음
          if ($(this).data('calendarFocusReturn')) return false;

          activeInput = this; // 지금 열리는 입력란 기록

          // 팝업 바깥 화면은 inert 로 잠기기 때문에, 달력도 팝업 안으로 옮겨서 잠기지 않게 함
          $('#ui-datepicker-div').appendTo(detail);

          schedulePosition();
        },

        // 달력에서 월/연도를 바꿀 때마다 크기가 달라질 수 있어 위치를 다시 보정
        onChangeMonthYear: function () {
          schedulePosition();
        },

        // 날짜를 선택했을 때 실행됨: 선택 후 해당 입력란으로 포커스를 돌려줌
        onSelect: function () {
          const input = this;

          // 달력이 완전히 닫힌 다음에 실행하기 위해 setTimeout 사용
          setTimeout(function () {
            // 숨겨졌거나 비활성화된 입력란에는 포커스하지 않음
            if (!$(input).is(':visible') || input.disabled || input.closest('[inert]')) return;

            // 포커스를 돌려주면 달력이 다시 열리려고 하므로, 표시를 해 둬서 막음 (beforeShow 참고)
            $(input).data('calendarFocusReturn', true);

            try {
              input.focus({ preventScroll: true });          // 화면 스크롤 없이 포커스만 이동
              $(input).addClass('calendar-selected-focus');  // 테두리 표시용 클래스 추가
            } finally {
              // 에러가 나더라도 표시는 반드시 지웁니다. (try ... finally 는 "무조건 실행"됩니다.)
              $(input).removeData('calendarFocusReturn');
            }
          }, 0);
        },

        // 달력이 닫힐 때 실행됨
        onClose: function (selectedDate) {
          clearTimeout(positionTimer);
          activeInput = null;

          // 시작일이 종료일보다 늦어지지 않도록 서로 선택 가능한 범위를 제한
          if (this.id === 'pStartDt') {
            $('#pEndDt').datepicker('option', 'minDate', selectedDate || null);   // 종료일은 시작일 이후만
          } else {
            $('#pStartDt').datepicker('option', 'maxDate', selectedDate || null); // 시작일은 종료일 이전만
          }
        }
      });

      // 팝업을 열기 전부터 달력을 팝업 안에 넣어 둡니다.
      $('#ui-datepicker-div').appendTo(detail);

      // 캘린더 아이콘(링크)을 누르면 링크 이동을 막고 달력을 표시
      //  - .off('click.calendarIcon') 으로 같은 이름의 이벤트를 먼저 지워서, 중복 등록을 방지합니다.
      $('#fd-but-pStartDt, #fd-but-pEndDt')
        .off('click.calendarIcon')
        .on('click.calendarIcon', function (e) {
          e.preventDefault(); // href 로 인해 페이지가 위로 스크롤되는 기본 동작을 막음

          // 누른 아이콘에 해당하는 입력란 찾기
          const inputId = this.id === 'fd-but-pStartDt' ? 'pStartDt' : 'pEndDt';
          const input = document.getElementById(inputId);
          if (!input) return;

          input.focus({ preventScroll: true });  // 입력란으로 포커스 이동 (스크롤 없이)
          $(input).datepicker('show');           // 해당 입력란의 달력 표시
        });

      // 입력란에서 포커스가 빠지면 테두리용 클래스 제거
      $dateInputs
        .off('blur.calendarOutline')
        .on('blur.calendarOutline', function () {
          $(this).removeClass('calendar-selected-focus');
        });

      // 스크롤, 화면 크기 변경 시에도 달력 위치를 다시 보정
      //  - scroll 의 세 번째 인자 true: 팝업 안쪽 스크롤처럼 "버블링되지 않는" 스크롤도 감지
      document.addEventListener('scroll', positionCalendar, true);
      window.addEventListener('resize', positionCalendar);
    })();

/* ------------------------------------------------
 * 게시일 '해제' 버튼 (data-source="N")
 *  - 시작일/종료일 값을 모두 지우고, 시작일 입력란으로 포커스를 옮깁니다.
 *  - 이벤트 위임: 버튼이 나중에 다시 그려져도 동작합니다.
 * ------------------------------------------------ */
$(detail).on('click.searchPopup', '.btnC[data-source="N"]', function (e) {
  e.preventDefault();

  const $start = $('#pStartDt');
  const $end = $('#pEndDt');
  const $both = $start.add($end);
  if (!$start.length) return;

  // 1) 값 비우기
  $both.val('');

  // 2) 달력 내부 상태 초기화 (선택일, 서로 제한해 둔 선택 가능 범위)
  if (typeof $.fn.datepicker === 'function') {
    $both.datepicker('setDate', null);
    $start.datepicker('option', 'maxDate', null);  // 시작일의 "종료일 이전만" 제한 해제
    $end.datepicker('option', 'minDate', null);    // 종료일의 "시작일 이후만" 제한 해제
  }

  // 값이 바뀐 것을 감지하는 다른 스크립트가 있을 수 있어 change 이벤트 발생
  $both.trigger('change');

  // 3) 시작일 입력란으로 포커스 이동
  //  - setTimeout: 같은 버튼에 걸린 다른 스크립트가 포커스를 옮겨도 마지막에 덮어쓰기 위함
  //  - calendarFocusReturn: 입력란에 포커스가 가면 달력이 자동으로 열리므로, 열리지 않게 막는 표시
  setTimeout(function () {
    if (!$start.is(':visible') || $start[0].disabled) return;

    $start.data('calendarFocusReturn', true);
    try {
      focusVisibly($start[0]);   // 포커스 링 표시 보조 + 테두리 클래스 부여
    } finally {
      $start.removeData('calendarFocusReturn');
    }
  }, 0);
});



    /* ------------------------------------------------
     * 클릭 이벤트 연결
     *
     * 모든 버튼을 하나의 집합($actions)으로 묶고, 클릭 이벤트 한 곳에서 종류별로 나눠 처리합니다.
     * ------------------------------------------------ */
    const $actions = $(openButton)                                    // 상세검색 열기
      .add('#detailSearchClose')                                    // 상세검색 닫기
      .add('.btn_help')                                             // 도움말 열기
      .add($(help).find('.btn_help_close'))                         // 도움말 닫기 (도움말 팝업 안에서만 검색)
      .add($(detail).find('.btn_reset'))                            // 조건 초기화 (상세검색 팝업 안에서만 검색)
      .add($guideButton);                                           // 게시일 안내(?)

    // 버튼 태그 종류에 따른 키보드 접근성 보정
    $actions.each(function () {
      if (this.tagName === 'BUTTON') {
        this.type = 'button'; // form 안에서 눌렀을 때 전송(submit)되는 것을 방지
      } else {
        // <a> 같은 버튼이 아닌 태그: "버튼" 역할을 알려 주고 Tab 키로 도달할 수 있게 함
        $(this).attr({ role: 'button', tabindex: '0' });
        $(this).on('keydown.searchPopup', function (e) {
          // href 가 있는 링크는 Enter 가 기본으로 동작하므로 따로 처리하지 않기 위해 구분
          const link = this.tagName === 'A' && this.hasAttribute('href');
          // Space 는 항상 직접 처리, Enter 는 href 없는 요소일 때만 직접 처리
          if (e.key === ' ' || (e.key === 'Enter' && !link)) {
            e.preventDefault(); // Space 로 화면이 스크롤되는 기본 동작을 막음
            // 키를 계속 누르고 있을 때(repeat) 반복 실행되지 않게 하고, 마우스 클릭과 같은 효과를 냄
            if (!(e.originalEvent && e.originalEvent.repeat)) this.click();
          }
        });
      }
    });

    // 위에서 묶은 버튼들을 클릭했을 때 실행됨 (누른 버튼이 무엇인지에 따라 분기)
    $actions.on('click.searchPopup', function (e) {
      e.preventDefault(); // 링크 이동 등 기본 동작을 막음

      // 지금 맨 위에 열려 있는 팝업 (없으면 null)
      const top = opened.length ? opened[opened.length - 1].popup : null;

      if (this === openButton) {
        // 상세검색 열기
        openPopup(detail, this);

      } else if ($(this).is('.btn_help')) {
        // 도움말 열기
        openPopup(help, this);

      } else if (
        // 닫기: "가장 위에 열린 팝업"의 닫기 버튼일 때만 닫습니다.
        //  → 도움말 위에 상세검색이 가려져 있을 때 상세검색 닫기 버튼이 동작하지 않게 하려는 것
        (this.id === 'detailSearchClose' && top === detail) ||
        ($(this).is('.btn_help_close') && top === help)
      ) {
        closePopup();

      } else if (this === $guideButton[0]) {
        // 게시일 안내 열기/닫기 (지금 열려 있으면 닫고, 닫혀 있으면 열기)
        showGuide($guideButton.attr('aria-expanded') !== 'true');

      } else if ($(this).is('.btn_reset')) {
        // 상세검색 조건 초기화 (상세검색 팝업 안의 입력란만 대상)
        $(detail).find('input, select, textarea').each(function () {
          // 숨김값과 버튼은 그대로 둡니다.
          if (/^(hidden|submit|button|reset)$/i.test(this.type)) return;

          if (/^(checkbox|radio)$/i.test(this.type)) {
            this.checked = this.defaultChecked; // 체크박스/라디오: HTML 에 처음 적혀 있던 상태로 되돌림
          } else if (this.tagName === 'SELECT') {
            this.selectedIndex = 0;             // 선택 상자: 첫 번째 항목 선택
          } else {
            this.value = '';                    // 입력란: 비우기
          }
        });

        // 지역, 국가 등 서로 연동된 목록이 다시 계산되도록 change 이벤트를 발생시킴
        // 연동 스크립트에서 에러가 나도 아래 포커스 이동은 실행되도록 try/catch 로 감쌉니다.
        try {
          $(detail).find('select').trigger('change');
        } catch (err) {
          // 연동 스크립트 오류는 무시하고 계속 진행
        }

        // 초기화 후 검색범위 첫 번째 체크박스('전체')로 포커스 이동
        // setTimeout: 연동 스크립트가 포커스를 옮겨도 마지막에 덮어쓰기 위함
        setTimeout(function () {
          const first = document.getElementById('searchOpt1');
          if (first) first.focus({ focusVisible: true });
        }, 0);
      }
    });

    // 게시일 안내 바깥을 클릭하면 안내만 닫기
    //  (상세검색 팝업 안에서 발생한 클릭을 기준으로 함)
    $(detail).on('click.searchPopup', function (e) {
      // 클릭한 곳이 안내 말풍선이나 ? 버튼 "안"이 아니면 닫습니다.
      if (!$(e.target).closest($guide.add($guideButton)).length) showGuide(false);
    });


    /* ------------------------------------------------
     * 키보드 처리 (document 전체에서 한 번만 등록)
     *   - Esc : 맨 위 팝업(또는 게시일 안내)만 닫기
     *   - Tab : 맨 위 팝업 안에서만 포커스 순환(포커스 가두기)
     * ------------------------------------------------ */
    $(document).on('keydown.searchPopup', function (e) {
      const current = opened.length ? opened[opened.length - 1] : null; // 현재 맨 위 팝업
      // 열린 팝업이 없거나, 다른 코드(datepicker 등)가 이미 처리한 키 입력이면 무시
      if (!current || e.isDefaultPrevented()) return;

      // ---- Esc 처리 ----
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation(); // 다른 곳에서 Esc 를 또 처리하지 않도록 전달을 멈춤
        if (current.popup === detail && $guideButton.attr('aria-expanded') === 'true') {
          // 게시일 안내가 열려 있으면 안내만 먼저 닫고 ? 버튼으로 포커스 복귀
          showGuide(false);
          $guideButton.trigger('focus');
        } else {
          // 그 외에는 맨 위 팝업 닫기 (도움말이 위에 있으면 도움말만 닫힘)
          closePopup();
        }
        return;
      }

      // ---- Tab 처리 (포커스 가두기) ----
      // list[0] 은 항상 X 닫기 버튼 (focusItems 에서 맨 앞으로 정렬)
      if (e.key !== 'Tab') return; // Tab 이 아니면 여기서 끝
      const list = focusItems(current.popup);          // 맨 위 팝업 안에서 포커스 가능한 요소들
      const index = list.indexOf(document.activeElement); // 지금 포커스가 몇 번째 요소에 있는지 (팝업 밖이면 -1)

      // 팝업이 열린 직후처럼 팝업 컨테이너(tabindex="-1") 자체에 포커스가 있는 상태인지
      const onPopupBox = document.activeElement === current.popup;

      if (!list.length) {
        // 포커스 가능한 요소가 하나도 없으면 팝업 자체에 포커스를 고정
        e.preventDefault();
        current.popup.focus();
      } else if (e.shiftKey && (onPopupBox || index <= 0)) {
        // Shift+Tab 으로 맨 앞(닫기 X) 또는 컨테이너에서 더 뒤로 → 마지막 요소로 순환
        e.preventDefault();
        focusVisibly(list[list.length - 1]);
      } else if (!e.shiftKey && (onPopupBox || index < 0 || index === list.length - 1)) {
        // 컨테이너/밖/마지막에서 Tab → 첫 요소(닫기 X)로 이동·순환
        e.preventDefault();
        focusVisibly(list[0]);
      }
    });
  });


  /* ==================================================
   * ② 검색어 삭제 버튼(.btn_clear)
   *  - 입력값이 1글자 이상이고 입력창(또는 삭제 버튼)에 포커스가 있을 때만 표시합니다.
   *  - 삭제 버튼을 누르면 입력값을 비우고 입력창으로 포커스를 돌려줍니다.
   * ================================================== */
  onReady(function () {
    const input = document.querySelector('.all_search_input');
    const clearBtn = document.querySelector('.all_search .btn_clear');

    // 요소가 없는 페이지에서는 건너뜁니다.
    if (!input || !clearBtn) return;

    function hasValue() {
      return input.value.length > 0;
    }

    function sync() {
      // 글자가 있을 때만 표시 (포커스만으로는 표시하지 않음)
      if (hasValue()) clearBtn.classList.add('on');
      else clearBtn.classList.remove('on');
    }

    function hide() { clearBtn.classList.remove('on'); }

    // 입력/삭제에 따라 표시 여부 갱신
    input.addEventListener('input', sync);
    input.addEventListener('focus', sync);

    // 입력창에서 포커스가 빠질 때 숨김
    //  - 단, 삭제 버튼으로 이동하는 경우에는 숨기지 않아야 버튼을 누를 수 있습니다.
    //  - e.relatedTarget : 포커스가 "새로 이동해 가는" 요소
    input.addEventListener('blur', function (e) {
      if (e.relatedTarget === clearBtn) return;
      hide();
    });

    // 삭제 버튼에서 포커스가 빠질 때, 입력창으로 돌아가는 경우가 아니면 숨김
    clearBtn.addEventListener('blur', function (e) {
      if (e.relatedTarget === input) return;
      hide();
    });

    // 마우스로 누르는 순간 입력창의 포커스가 빠지지 않도록 막음
    //  - 포커스가 빠지면 버튼이 사라져서 클릭이 무시되는 문제를 방지합니다.
    clearBtn.addEventListener('mousedown', function (e) {
      e.preventDefault();
    });

    // 삭제 버튼 클릭: 값을 비우고 입력창으로 포커스 복귀 (비워졌으니 X도 숨김)
    clearBtn.addEventListener('click', function () {
      input.value = '';
      hide();
      input.focus();
    });

    // 로드 시 값이 이미 있으면(검색 결과 페이지 등) 동기화
    sync();
  });


  /* ==================================================
   * ③ 순위 더보기
   *  - 처음에는 5위까지만 보이고, 버튼을 누르면 나머지(.extra_keyword)가 펼쳐집니다.
   * ================================================== */
  onReadyJq(function ($) {
    const $button = $('.grade_more');     // 더보기/접기 버튼
    const $extra = $('.extra_keyword');   // 처음에는 숨겨 둘 6위 이후 목록

    // 요소가 없는 페이지에서는 건너뜁니다.
    if (!$button.length || !$extra.length) return;

    // 슬라이드 효과(slideDown/slideUp)를 쓸 수 있는지 확인
    //  - jQuery slim 빌드처럼 효과 기능이 빠진 버전에서도 에러 없이 동작하도록 하기 위함입니다.
    const canSlide = typeof $.fn.slideDown === 'function' &&
                   typeof $.fn.slideUp === 'function' &&
                   typeof $.fn.stop === 'function';

    // 처음 상태: HTML 의 hidden 속성을 제거하고 jQuery 의 hide() 로 숨김 처리
    //  (이렇게 해야 slideDown 같은 효과가 자연스럽게 동작합니다.)
    $extra.removeAttr('hidden').hide();

    $button.on('click', function () {
      // 지금 접혀 있으면 펼치고(expand = true), 펼쳐져 있으면 접습니다.
      const expand = $(this).attr('aria-expanded') !== 'true';

      if (expand) {
        // stop(true, true): 진행 중인 애니메이션을 즉시 끝내서, 연타해도 꼬이지 않게 함
        if (canSlide) { $extra.stop(true, true).slideDown(300); } else { $extra.show(); }
        $button.addClass('on');
      } else {
        if (canSlide) { $extra.stop(true, true).slideUp(300); } else { $extra.hide(); }
        $button.removeClass('on');
      }

      $(this)
        .attr('aria-expanded', String(expand))                // 스크린리더에 펼침 상태 전달
        .text(expand ? '순위 접기' : '순위 더보기');            // 버튼 글자 변경

      // 펼쳤을 때는 새로 나타난 첫 번째 링크로 포커스를 옮겨 이어서 탐색하기 쉽게 함
      if (expand) {
        const firstLink = $extra.first().find('a').get(0);
        if (firstLink) firstLink.focus({ preventScroll: true });
      }
    });
  });

})();


/**
 * country_news 탭 + 반응형 Swiper
 * - PC(768px 이상): Swiper 해제, 일반 탭 UI
 * - 모바일(767px 이하): Swiper 생성, 탭이 가로 스와이프
 *
 * 키보드 이동 순서 (Tab) — 전 탭 순회 + 패널별 더보기
 *   탭1 → 탭1 내용 → 탭1 더보기 → 탭2 → 탭2 내용 → 탭2 더보기 → … → 마지막 더보기
 *     → (모바일) 이전/다음 화살표 → 컴포넌트 밖
 *   - 더보기(바로가기)는 각 tabpanel 안에 둠
 *   - 탭에 키보드 포커스가 오면 해당 탭 내용이 자동 노출
 *   - Shift+Tab 은 반대 방향 / ←→ Home End 로도 탭 이동 / ↓ 내용으로 이동
 *
 * 필요 조건: Swiper(전역 `Swiper`)가 이 스크립트보다 먼저 로드되어 있어야 합니다.
 */
/**
 * country_news 탭 + 반응형 Swiper
 * - PC(768px 이상): Swiper 해제, 일반 탭 UI
 * - 모바일(767px 이하): Swiper 생성, 탭이 가로 스와이프
 *
 * 키보드 이동 순서 (Tab) — 전 탭 순회 + 패널별 더보기
 *   탭1 → 탭1 내용 → 탭1 더보기 → 탭2 → 탭2 내용 → 탭2 더보기 → … → 마지막 더보기
 *     → (모바일) 이전/다음 화살표 → 컴포넌트 밖
 *   - 더보기(바로가기)는 각 tabpanel 안에 둠
 *   - 탭에 키보드 포커스가 오면 해당 탭 내용이 자동 노출
 *   - Shift+Tab 은 반대 방향 / ←→ Home End 로도 탭 이동 / ↓ 내용으로 이동
 *
 * 화살표 겹침 방지: 선택된 탭이 이전 화살표 아래로 들어가 잘려 보이지 않도록,
 *   첫 탭은 맨 앞(왼쪽 여백 없음) / 그 외 탭은 이전 화살표 바로 옆에 오게 위치를 계산 (measureNavEdge, revealTab)
 *
 * 필요 조건: Swiper(전역 `Swiper`)가 이 스크립트보다 먼저 로드되어 있어야 합니다.
 */
(() => {
  'use strict';

  const MOBILE_QUERY = '(max-width: 767px)';
  const NAV_GAP = 8; // [추가] 이전/다음 화살표와 탭 사이 간격(px)
  const NAV_FALLBACK = 40; // [추가] 화살표 폭을 측정하지 못할 때 쓰는 기본 폭(px)
  const FOCUSABLE =
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]';

  // 디버그: 주소 끝에 ?tabsDebug=1 을 붙이면 화면 아래 검은 패널에 Swiper 상태/터치 이벤트가 출력됨
  // (콘솔을 쓸 수 없는 환경용. 패널은 터치를 가로채지 않음)
  const DEBUG = /[?&]tabsDebug=1/.test(window.location.search);
  let debugBox = null;
  const debug = (...args) => {
    if (!DEBUG) return;
    console.log('[country_news]', ...args);

    if (!debugBox) {
      debugBox = document.createElement('pre');
      debugBox.style.cssText =
        'position:fixed;left:0;right:0;bottom:0;max-height:45vh;overflow:auto;margin:0;padding:8px;' +
        'background:rgba(0,0,0,.88);color:#7CFC00;font:11px/1.4 monospace;white-space:pre-wrap;' +
        'word-break:break-all;z-index:2147483647;pointer-events:none;';
      document.body.appendChild(debugBox);
    }
    const text = args
      .map((a) => {
        if (a instanceof Element) return `<${a.tagName.toLowerCase()} class="${a.className}">`;
        if (a && typeof a === 'object') {
          try {
            return JSON.stringify(a);
          } catch (err) {
            return String(a);
          }
        }
        return String(a);
      })
      .join(' ');
    debugBox.textContent = `${debugBox.textContent}${text}\n`.split('\n').slice(-60).join('\n');
    debugBox.scrollTop = debugBox.scrollHeight;
  };
  const swiperState = (s) => ({
    locked: s.isLocked,
    allowTouchMove: s.allowTouchMove,
    size: s.size,
    virtualSize: s.virtualSize,
    translate: s.translate,
    min: s.minTranslate(),
    max: s.maxTranslate(),
    isBeginning: s.isBeginning,
    isEnd: s.isEnd,
  });

  /** 키보드로 온 포커스인지 판별 (:focus-visible 미지원 브라우저는 true) */
  const isKeyboardFocus = (el) => {
    try {
      return el.matches(':focus-visible');
    } catch (err) {
      return true;
    }
  };

  /** 화면에 보이고 Tab 으로 접근 가능한 요소만 반환 */
  const getFocusables = (container) =>
    [...container.querySelectorAll(FOCUSABLE)].filter(
      (el) => el.getAttribute('tabindex') !== '-1' && !el.disabled && el.getClientRects().length > 0
    );

  class CountryNewsTabs {
    constructor(root) {
      this.root = root;
      this.swiperEl = root.querySelector('.tab_swiper');
      this.tabs = [...root.querySelectorAll('[role="tab"]')];
      this.btnNext = root.querySelector('.swiper-button-next');
      this.btnPrev = root.querySelector('.swiper-button-prev');
      this.swiper = null;
      this.mq = window.matchMedia(MOBILE_QUERY);

      if (!this.swiperEl || !this.tabs.length) return;
      this.init();
    }

    init() {
      if (DEBUG) {
        // 스크립트가 실행됐는지, 어떤 상태인지 (이 줄이 화면에 안 보이면 스크립트 자체가 실행되지 않은 것)
        debug('init', {
          build: 'reveal-v3', // [추가] 이 값이 패널에 안 보이면 예전 파일이 로드되고 있는 것(캐시/배포 경로 확인)
          width: window.innerWidth,
          mobileMode: this.mq.matches,
          swiperType: typeof Swiper,
          swiperVersion: typeof Swiper !== 'undefined' ? Swiper.version : null,
          tabs: this.tabs.length,
          hasNext: !!this.btnNext,
          hasPrev: !!this.btnPrev,
        });
        // 다른 스크립트(swiper.js 포함)에서 난 오류도 패널에 표시
        window.addEventListener('error', (e) => debug('JS 오류:', e.message, e.filename, `line ${e.lineno}`));
      }

      // 탭 이벤트
      this.tabs.forEach((tab) => {
        tab.addEventListener('click', () => this.activate(tab, false));
        tab.addEventListener('keydown', (e) => this.onTabKeydown(e, tab));
        // 키보드로 탭에 포커스가 오면 해당 탭 내용을 바로 노출
        // (마우스/터치로 누르는 포커스는 제외: 스와이프 시작 시 탭이 바뀌거나 슬라이드가 끊기는 것을 방지)
        tab.addEventListener('focus', () => {
          if (isKeyboardFocus(tab)) this.activate(tab, false);
        });
      });

      // Tab / Shift+Tab: 선택 탭 ↔ 패널(목록+더보기) ↔ 화살표 (전 탭 순회 없음)
      this.root.addEventListener('keydown', (e) => {
        if (e.key === 'Tab') this.onTab(e);
      });

      // 이전/다음 화살표: 키보드 포커스 포함 (모바일 Swiper 사용 중에만 표시)
      // 순서: 현재 탭 내용(+ 패널 더보기) → 이전 화살표 → 다음 화살표
      [
        [this.btnPrev, '이전 탭 보기'],
        [this.btnNext, '다음 탭 보기'],
      ].forEach(([btn, label]) => {
        if (!btn) return;
        btn.setAttribute('role', 'button');
        btn.setAttribute('tabindex', '0');
        btn.setAttribute('aria-label', label);
        btn.removeAttribute('aria-hidden');
        // div 버튼이므로 Enter / Space 로도 동작
        btn.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
            e.preventDefault();
            btn.click();
          }
        });
      });

      // 초기 상태 동기화 (마크업의 aria-selected 기준)
      this.activate(this.getActiveTab(), false);

      // 뷰포트 변화 감지
      this.onMediaChange = () => this.sync();
      if (this.mq.addEventListener) {
        this.mq.addEventListener('change', this.onMediaChange);
      } else if (this.mq.addListener) {
        this.mq.addListener(this.onMediaChange); // 구형 브라우저
      }
      this.sync();
    }

    getActiveTab() {
      return this.tabs.find((tab) => tab.getAttribute('aria-selected') === 'true') || this.tabs[0];
    }

    getPanel(tab) {
      return this.root.querySelector(`#${tab.getAttribute('aria-controls')}`);
    }

    /** 탭 활성화: 상태/ARIA/패널 표시 + roving tabindex */
    activate(target, moveFocus) {
      this.tabs.forEach((tab) => {
        const selected = tab === target;
        tab.classList.toggle('on', selected);
        tab.setAttribute('aria-selected', selected ? 'true' : 'false');
        tab.setAttribute('tabindex', selected ? '0' : '-1');

        const panel = this.getPanel(tab);
        if (panel) panel.hidden = !selected;
      });

      if (moveFocus) target.focus({ preventScroll: true });
      this.revealTab(target);
      this.placeMore(); // [추가] 선택 탭이 바뀌면 해당 탭의 더보기 버튼을 탭 리스트 끝 슬라이드로 교체
    }

    /** 모바일에서 선택/포커스된 탭이 화면 안에 보이도록 이동 */
    revealTab(tab, animate = true) {
      if (!this.swiper) return;
      const s = this.swiper;
      const slide = tab.closest('.swiper-slide');
      const index = s.slides.indexOf(slide);
      if (index > -1) {
        // [변경] slideTo(index) 는 슬라이드를 컨테이너 맨 왼쪽에 붙여서, 겹쳐 있는 이전 화살표 아래로 탭이 들어가 잘려 보임.
        //        첫 탭은 맨 앞(왼쪽 여백 없음), 그 외 탭은 이전 화살표 바로 옆에 오도록 이동 위치를 직접 계산
        const edge = index === 0 ? 0 : this.navEdge || 0;
        const left = slide.getBoundingClientRect().left - s.wrapperEl.getBoundingClientRect().left; // 래퍼 안에서의 왼쪽 위치
        const t = Math.min(0, Math.max(s.maxTranslate(), -(left - edge))); // 처음/끝 범위를 벗어나지 않게
        s.setTransition(animate ? 300 : 0);
        s.setTranslate(t);
        debug('reveal', { tab: tab.id, index, edge, left: Math.round(left), t: Math.round(t), min: s.minTranslate(), max: s.maxTranslate() }); // [추가]
      }
      // 포커스로 인한 브라우저 기본 스크롤이 Swiper 위치를 깨뜨리지 않도록 보정
      s.el.scrollLeft = 0;
    }

    /** 탭 → 해당 탭 내용의 첫 번째 포커스 요소 */
    focusPanel(tab) {
      const panel = this.getPanel(tab);
      if (!panel || panel.hidden) return false;
      const [first] = getFocusables(panel);
      if (!first) return false;
      first.focus({ preventScroll: true });
      return true;
    }

    /** 특정 탭 패널의 마지막 포커스 요소 (보통 더보기) */
    lastOfPanel(tab) {
      const panel = this.getPanel(tab);
      if (!panel || panel.hidden) return null;
      const moved = this.getMoreBtn(tab); // [추가] 더보기가 슬라이드로 옮겨진 상태면 그것이 마지막 요소
      if (this.isMoreInSlide(moved)) return moved; // [추가]
      const items = getFocusables(panel);
      return items[items.length - 1] || null;
    }

    /** 패널 더보기 다음: 다음 탭(활성화) → 없으면 화살표/컴포넌트 밖 */
    goToNextTab(tabIndex) {
      if (tabIndex < this.tabs.length - 1) {
        this.activate(this.tabs[tabIndex + 1], true);
        return true;
      }
      return this.goAfterLastPanel();
    }

    /** 마지막 탭 패널 다음: (모바일) 화살표 → 컴포넌트 밖 */
    goAfterLastPanel() {
      const [first] = this.getTailStops();
      if (first) {
        first.focus({ preventScroll: true });
        return true;
      }
      return this.focusAfterComponent();
    }

    /** 컴포넌트 다음에 오는 문서 내 첫 포커스 요소로 이동 */
    focusAfterComponent() {
      const all = getFocusables(document);
      let lastInside = -1;
      all.forEach((el, i) => {
        if (this.root.contains(el)) lastInside = i;
      });
      const next = all[lastInside + 1];
      if (!next) return false;
      next.focus();
      return true;
    }

    /** 화살표가 지금 조작 가능한가 (모바일 Swiper 사용 중 + 처음/끝에 도달해 비활성화되지 않음) */
    isArrowAvailable(btn) {
      return Boolean(
        this.swiper &&
          btn &&
          !btn.classList.contains('swiper-button-disabled') &&
          !btn.classList.contains('swiper-button-lock') &&
          btn.getAttribute('aria-disabled') !== 'true' &&
          btn.getClientRects().length > 0
      );
    }

    /** 패널 뒤에 이어지는 포커스 대상: 이전 화살표 → 다음 화살표 (조작 가능한 것만) */
    getTailStops() {
      return [this.btnPrev, this.btnNext].filter((btn) => this.isArrowAvailable(btn));
    }

    /** 활성 탭 내용의 마지막 포커스 요소 (없으면 활성 탭) */
    lastOfActive() {
      return this.lastOfPanel(this.getActiveTab()) || this.getActiveTab();
    }

    /** [추가] 탭에 대응하는 더보기 버튼 (모바일에서는 .more_slide 안에 있음) */
    getMoreBtn(tab) { // [추가]
      const panel = this.getPanel(tab); // [추가]
      return (this.moreBtns && this.moreBtns.get(panel)) || (panel && panel.querySelector('.btn_more')) || null; // [추가]
    } // [추가]

    /** [추가] 더보기 버튼이 지금 탭 리스트 끝 슬라이드에 들어가 있는지 */
    isMoreInSlide(btn) { // [추가]
      return Boolean(btn && this.moreSlide && btn.parentNode === this.moreSlide); // [추가]
    } // [추가]

    /** [추가] 모바일: 활성 탭의 더보기 버튼을 swiper 마지막 슬라이드(탭 리스트 맨 끝)로 이동 */
    placeMore() { // [추가]
      if (!this.moreSlide || !this.moreBtns) return; // [추가]
      const activePanel = this.getPanel(this.getActiveTab()); // [추가]
      const activeBtn = this.moreBtns.get(activePanel); // [추가]
      // 비활성 탭의 더보기 버튼은 원래 패널로 돌려놓음 // [추가]
      this.moreBtns.forEach((btn, panel) => { // [추가]
        if (btn !== activeBtn && btn.parentNode !== panel) panel.appendChild(btn); // [추가]
      }); // [추가]
      if (activeBtn && activeBtn.parentNode !== this.moreSlide) this.moreSlide.appendChild(activeBtn); // [추가]
      if (this.swiper) this.swiper.update(); // [추가] 슬라이드 폭이 바뀌었으니 스와이프 범위 재계산
    } // [추가]

    /** [추가] PC 복귀: 더보기 버튼을 원래 패널로 되돌리고 임시 슬라이드 제거 */
    restoreMore() { // [추가]
      if (this.moreBtns) this.moreBtns.forEach((btn, panel) => panel.appendChild(btn)); // [추가]
      if (this.moreSlide && this.moreSlide.parentNode) this.moreSlide.parentNode.removeChild(this.moreSlide); // [추가]
      this.moreSlide = null; // [추가]
    } // [추가]

    /**
     * [추가] 이전/다음 화살표가 탭 위에 겹치는 폭(px). 측정할 수 없으면 null
     * 화살표는 Swiper 컨테이너 위에 겹쳐 있어서, 슬라이드가 컨테이너 가장자리에 맞춰지면
     * (revealTab 의 slideTo 등) 탭 앞부분이 화살표 아래로 들어가 잘려 보임 → 그 폭만큼 앞/뒤 여백을 줌
     */
    measureNavEdge() { // [추가]
      const box = this.swiperEl.getBoundingClientRect(); // [추가]
      let edge = 0; // [추가]
      if (this.btnPrev) { // [추가]
        const r = this.btnPrev.getBoundingClientRect(); // [추가]
        if (r.width) edge = Math.max(edge, r.right - box.left); // [추가] 왼쪽 화살표가 덮는 폭
      } // [추가]
      if (this.btnNext) { // [추가]
        const r = this.btnNext.getBoundingClientRect(); // [추가]
        if (r.width) edge = Math.max(edge, box.right - r.left); // [추가] 오른쪽 화살표가 덮는 폭
      } // [추가]
      return edge > 0 ? Math.ceil(edge) + NAV_GAP : null; // [추가]
    } // [추가]

    /** 화살표로 처음/끝에 도달하면 그 화살표가 숨겨지므로, 포커스가 사라지지 않게 다른 곳으로 옮김 */
    rescueArrowFocus() {
      // Swiper 가 화살표 상태(클래스)를 갱신한 뒤에 확인
      requestAnimationFrame(() => {
        const arrows = [this.btnPrev, this.btnNext];
        const focused = document.activeElement;
        if (!arrows.includes(focused) || this.isArrowAvailable(focused)) return;
        const other = arrows.find((btn) => btn !== focused && this.isArrowAvailable(btn));
        const fallback = this.lastOfActive() || this.getActiveTab();
        (other || fallback).focus({ preventScroll: true });
      });
    }

    /** Tab / Shift+Tab 처리 */
    onTab(e) {
      const el = e.target;
      const shift = e.shiftKey;
      const tabIndex = this.tabs.indexOf(el);

      // 1) 탭에서: Tab → 내용 / Shift+Tab → 이전 탭의 더보기(없으면 이전 탭)
      if (tabIndex > -1) {
        if (shift) {
          if (tabIndex === 0) return; // 컴포넌트 이전으로
          e.preventDefault();
          const prev = this.tabs[tabIndex - 1];
          this.activate(prev, false);
          const last = this.lastOfPanel(prev);
          (last || prev).focus({ preventScroll: true });
          return;
        }
        if (this.focusPanel(el) || this.goToNextTab(tabIndex)) e.preventDefault();
        return;
      }

      // [추가] 모바일: 더보기가 슬라이드로 옮겨졌으므로 "목록 마지막 → 더보기 → 다음 탭" 순서를 직접 이어줌
      const activeTab = this.getActiveTab(); // [추가]
      const moreBtn = this.getMoreBtn(activeTab); // [추가]
      if (this.isMoreInSlide(moreBtn)) { // [추가]
        const activeIdx = this.tabs.indexOf(activeTab); // [추가]
        const activePanel = this.getPanel(activeTab); // [추가]
        const items = getFocusables(activePanel); // [추가]
        if (el === moreBtn) { // [추가]
          if (shift) { // [추가] Shift+Tab: 목록 마지막 항목(없으면 활성 탭)
            e.preventDefault(); // [추가]
            (items[items.length - 1] || activeTab).focus({ preventScroll: true }); // [추가]
          } else if (this.goToNextTab(activeIdx)) { // [추가] Tab: 다음 탭
            e.preventDefault(); // [추가]
          } // [추가]
          return; // [추가]
        } // [추가]
        if (!shift && items.length && el === items[items.length - 1]) { // [추가]
          // 목록 마지막 항목에서 Tab: 슬라이드 끝의 더보기로 이동 (화면 밖이면 swiper도 끝까지 이동)
          e.preventDefault(); // [추가]
          if (this.swiper) this.swiper.slideTo(this.swiper.slides.length - 1); // [추가]
          moreBtn.focus({ preventScroll: true }); // [추가]
          return; // [추가]
        } // [추가]
      } // [추가]

      // 2) 패널 내용: 마지막(더보기) Tab → 다음 탭 / 첫 요소 Shift+Tab → 해당 탭
      const panel = el.closest('[role="tabpanel"]');
      if (panel && this.root.contains(panel)) {
        const ownerIndex = this.tabs.findIndex((t) => t.getAttribute('aria-controls') === panel.id);
        if (ownerIndex < 0) return;

        const items = getFocusables(panel);
        if (shift && el === items[0]) {
          e.preventDefault();
          this.tabs[ownerIndex].focus({ preventScroll: true });
        } else if (!shift && el === items[items.length - 1]) {
          if (this.goToNextTab(ownerIndex)) e.preventDefault();
        }
        return;
      }

      // 3) 이전 화살표 → 다음 화살표 → 컴포넌트 밖
      const tailOrder = [this.btnPrev, this.btnNext];
      const tailIndex = tailOrder.indexOf(el);
      if (tailIndex > -1) {
        const stops = tailOrder
          .map((btn, i) => ({ btn, i }))
          .filter(({ btn }) => this.isArrowAvailable(btn));

        if (shift) {
          const before = stops.filter(({ i }) => i < tailIndex).pop();
          e.preventDefault();
          (before ? before.btn : this.lastOfActive()).focus({ preventScroll: true });
        } else {
          const after = stops.find(({ i }) => i > tailIndex);
          if (after) {
            e.preventDefault();
            after.btn.focus({ preventScroll: true });
          } else if (this.focusAfterComponent()) {
            e.preventDefault();
          }
        }
      }
    }

    /** 방향키: ←/→ 탭 이동, Home/End 처음·끝 탭, ↓ 내용으로 이동 */
    onTabKeydown(e, tab) {
      const idx = this.tabs.indexOf(tab);
      const last = this.tabs.length - 1;
      let next; // switch 안에서 값이 정해지므로 let

      switch (e.key) {
        case 'ArrowDown':
        case 'Down':
          if (this.focusPanel(tab)) e.preventDefault();
          return;
        case 'ArrowRight':
        case 'Right':
          next = idx === last ? 0 : idx + 1;
          break;
        case 'ArrowLeft':
        case 'Left':
          next = idx === 0 ? last : idx - 1;
          break;
        case 'Home':
          next = 0;
          break;
        case 'End':
          next = last;
          break;
        default:
          return;
      }

      e.preventDefault();
      // 포커스를 옮기면 focus 이벤트에서 해당 탭이 자동 활성화됨
      this.tabs[next].focus({ preventScroll: true });
    }

    /** 뷰포트에 맞춰 Swiper 생성/해제 */
    sync() {
      if (this.mq.matches) {
        this.enableSwiper();
      } else {
        this.disableSwiper();
      }
    }

    setNavVisible(visible) {
      [this.btnNext, this.btnPrev].forEach((btn) => {
        if (btn) btn.style.display = visible ? '' : 'none';
      });
    }

    enableSwiper() {
      if (this.swiper) return;
      if (typeof Swiper === 'undefined') {
        // Swiper 파일이 이 스크립트보다 늦게 로드되는 경우를 대비해, 페이지 로드 완료 후 한 번 더 시도
        console.warn('[country_news] Swiper가 로드되지 않았습니다.');
        debug('Swiper 전역 객체 없음 → 페이지 로드 완료 후 재시도 (swiper.js 로드 경로/순서 확인 필요)');
        if (!this.waitingSwiper) {
          this.waitingSwiper = true;
          window.addEventListener(
            'load',
            () => {
              this.waitingSwiper = false;
              this.sync();
            },
            { once: true }
          );
        }
        return;
      }

      // 다른 스크립트가 같은 요소에 이미 Swiper 를 만들어 두었다면, new Swiper 는 그 인스턴스를
      // 그대로 돌려주어 아래 옵션이 전부 무시됨 → 먼저 해제 (인라인 style 도 함께 정리됨)
      if (this.swiperEl.swiper) {
        debug('이미 초기화된 Swiper 발견 → 해제 후 다시 생성');
        this.swiperEl.swiper.destroy(true, true);
      }

      const activeSlide = this.getActiveTab().closest('.swiper-slide');
      const slides = [...this.swiperEl.querySelectorAll('.swiper-slide')];

      // 슬라이드가 컨테이너에 맞춰 줄어들면 "넘치지 않는다"고 판단해 스와이프가 잠김 → 폭/수축 고정
      // (destroy(true, true) 시 인라인 style 이 제거되므로 PC에는 영향 없음)
      slides.forEach((slide) => {
        slide.style.width = 'auto';
        slide.style.flexShrink = '0';
      });

      // 사이트 공통 CSS(`.nation .right .tab_list > div { display:flex }` 등)가 Swiper 컨테이너/래퍼
      // 레이아웃을 바꾸고, Swiper 가 필요로 하는 `touch-action: pan-y` 를 덮어쓰고 있었음(DevTools 에서 취소선).
      // touch-action 이 pan-y 가 아니면 브라우저가 가로 드래그를 가져가 스와이프가 중간에 취소됨
      // → 인라인(!important)으로 고정. (destroy(true, true) 시 style 과 함께 제거됨)
      this.swiperEl.style.display = 'block';
      this.swiperEl.style.setProperty('touch-action', 'pan-y', 'important');
      const wrapperEl = this.swiperEl.querySelector('.swiper-wrapper');
      if (wrapperEl) {
        wrapperEl.style.justifyContent = 'flex-start';
        wrapperEl.style.flexWrap = 'nowrap';
      }

      // [추가] 더보기 버튼을 담을 마지막 슬라이드 (Swiper 생성 전에 넣어야 슬라이드로 인식됨)
      this.moreBtns = new Map(); // [추가]
      this.root.querySelectorAll('.panel > .btn_more').forEach((btn) => this.moreBtns.set(btn.parentNode, btn)); // [추가]
      this.moreSlide = document.createElement('div'); // [추가]
      this.moreSlide.className = 'swiper-slide more_slide'; // [추가]
      this.moreSlide.setAttribute('role', 'presentation'); // [추가]
      this.moreSlide.style.width = 'auto'; // [추가]
      this.moreSlide.style.flexShrink = '0'; // [추가]
      if (wrapperEl) wrapperEl.appendChild(this.moreSlide); // [추가]

      // [추가] 화살표가 display:none 인 상태에서는 폭을 잴 수 없으므로 먼저 보이게 한 뒤 측정
      this.setNavVisible(true); // [추가]
      const hasNav = Boolean(this.btnPrev || this.btnNext); // [추가]
      const navEdge = hasNav ? this.measureNavEdge() || NAV_FALLBACK + NAV_GAP : 0; // [추가]
      // [추가] 여백(slidesOffset)으로 주면 시작 위치에도 왼쪽 빈 공간이 생기므로 쓰지 않고,
      //        revealTab() 에서 "첫 탭은 맨 앞, 그 외 탭은 이전 화살표 바로 옆"으로 위치를 직접 계산함
      this.navEdge = navEdge; // [추가]
      this.autoReveal = true; // [추가] 사용자가 직접 스와이프하기 전까지는 선택 탭 위치를 계속 맞춤
      debug('navEdge', navEdge); // [추가]

      this.swiper = new Swiper(this.swiperEl, {
        slidesPerView: 'auto',
        spaceBetween: 8,
        freeMode: true,
        allowTouchMove: true,
        simulateTouch: true,
        threshold: 5, // 탭 클릭과 스와이프 구분
        // 기본값('wrapper')은 슬라이드 위에서 시작한 터치만 인식 → 좌우 화살표 영역에서 시작하면 스와이프 불가.
        // 'container' 로 하면 화살표 위에서 시작해도 스와이프되고, 가볍게 누르면 기존처럼 클릭으로 동작
        touchEventsTarget: 'container',
        touchStartPreventDefault: false,
        resistanceRatio: 0,
        initialSlide: Math.max(slides.indexOf(activeSlide), 0),
        navigation: {
          nextEl: this.btnNext,
          prevEl: this.btnPrev,
        },
        // 탭 role/키보드는 직접 제어하므로 Swiper 내장 a11y/keyboard는 끔
        a11y: { enabled: false },
        keyboard: { enabled: false },
        on: {
          // Swiper 는 내부 translate 값을 계산해 래퍼에 인라인 transform 으로 넣지만,
          // 사이트 CSS 가 transform 을 !important 로 막고 있으면 값만 바뀌고 화면은 안 움직임.
          // → 같은 값을 인라인 !important 로 다시 지정해서 항상 이기도록 함
          setTranslate: (s, translate) => {
            const t = typeof translate === 'number' ? translate : s.translate;
            s.wrapperEl.style.setProperty('transform', `translate3d(${t}px, 0px, 0px)`, 'important');
          },
          // 처음/끝에 도달하면 해당 화살표가 비활성(숨김)되므로, 키보드 포커스가 사라지지 않게 처리
          toEdge: () => this.rescueArrowFocus(),
          fromEdge: () => this.rescueArrowFocus(),
          ...(DEBUG && {
            touchStart: (s, e) => debug('touchStart', e.target),
            sliderFirstMove: () => debug('sliderFirstMove (스와이프 시작)'),
            touchEnd: (s) => {
              debug('touchEnd', swiperState(s));
              // Swiper 가 준 값(inline) 과 실제 적용된 값(computed) 이 다르면 CSS 가 transform 을 막고 있는 것
              setTimeout(() => {
                debug('transform 비교', {
                  inline: s.wrapperEl.style.transform,
                  computed: getComputedStyle(s.wrapperEl).transform,
                });
              }, 450);
            },
            lock: () => debug('lock (스와이프 잠김)'),
            unlock: () => debug('unlock'),
          }),
        },
      });

      if (DEBUG) {
        const report = (label) => {
          const btn = this.swiperEl.querySelector('.tab');
          const wrap = this.swiperEl.querySelector('.swiper-wrapper');
          debug(label, {
            swiperVersion: typeof Swiper !== 'undefined' ? Swiper.version : '?',
            ...swiperState(this.swiper),
            containerTouchAction: getComputedStyle(this.swiperEl).touchAction,
            buttonTouchAction: getComputedStyle(btn).touchAction,
            buttonPointerEvents: getComputedStyle(btn).pointerEvents,
            wrapperScrollW: wrap.scrollWidth,
            wrapperClientW: wrap.clientWidth,
          });
        };
        report('생성 직후');
        setTimeout(() => this.swiper && report('1초 후'), 1000);
        // 손가락/마우스가 실제로 어떤 요소에 닿는지 (다른 요소가 덮고 있는지 확인용)
        document.addEventListener('pointerdown', (e) => debug('pointerdown 대상:', e.target), { capture: true });
      }

      this.setNavVisible(true);

      // [추가] 활성 탭의 더보기 버튼을 탭 리스트 맨 끝으로 이동 (탭 변경 시에는 activate() 에서 교체)
      this.placeMore(); // [추가]

      // [추가] 처음부터 선택된 탭이 이전 화살표에 가려지지 않게 위치 맞춤 (애니메이션 없이)
      this.revealTab(this.getActiveTab(), false); // [추가]
      // [추가] 사용자가 직접 스와이프/터치하면 이후에는 자동 위치 보정을 멈춤
      this.swiperEl.addEventListener('pointerdown', () => { this.autoReveal = false; }, { once: true }); // [추가]

      // Swiper 는 생성 시점의 슬라이드 폭으로 스와이프 가능 범위를 계산함.
      // 웹폰트/CSS/이미지 로딩으로 탭 너비가 나중에 바뀌면 범위가 실제보다 작게 남아
      // "스와이프가 거의 안 되고 다음 버튼이 비활성"이 되므로, 크기가 바뀔 때마다 다시 계산
      this.refresh = () => {
        cancelAnimationFrame(this.refreshRaf);
        this.refreshRaf = requestAnimationFrame(() => {
          if (!this.swiper) return;
          // [추가] CSS/폰트 로딩으로 화살표 폭이 바뀌었으면 다시 측정 (화살표가 숨겨져 측정 불가일 때는 기존 값 유지)
          const edge = this.measureNavEdge(); // [추가]
          if (edge !== null) this.navEdge = edge; // [추가]
          this.swiper.update();
          // [추가] 폰트/CSS 로딩으로 탭 너비가 바뀌어도 사용자가 스와이프하기 전까지는 선택 탭 위치를 다시 맞춤
          if (this.autoReveal) this.revealTab(this.getActiveTab(), false); // [추가]
          debug('update 후', swiperState(this.swiper));
        });
      };
      this.refresh();
      window.addEventListener('load', this.refresh);
      if (document.fonts) {
        if (document.fonts.ready) document.fonts.ready.then(this.refresh);
        if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', this.refresh);
      }
      if (window.ResizeObserver) {
        this.slideObserver = new ResizeObserver(this.refresh);
        slides.forEach((slide) => this.slideObserver.observe(slide));
        if (this.moreSlide) this.slideObserver.observe(this.moreSlide); // [추가] 더보기 슬라이드 크기 변화도 감지
      }
    }

    /** 재계산용 리스너/옵저버 해제 */
    stopRefresh() {
      if (!this.refresh) return;
      cancelAnimationFrame(this.refreshRaf);
      window.removeEventListener('load', this.refresh);
      if (document.fonts && document.fonts.removeEventListener) {
        document.fonts.removeEventListener('loadingdone', this.refresh);
      }
      if (this.slideObserver) this.slideObserver.disconnect();
      this.slideObserver = null;
      this.refresh = null;
    }

    disableSwiper() {
      this.setNavVisible(false);
      this.stopRefresh();
      this.restoreMore(); // [추가] PC로 전환되면 더보기 버튼을 원래 패널로 복구
      if (!this.swiper) return;

      // (deleteInstance, cleanStyles) → 인라인 style/클래스 제거하여 원상복구
      this.swiper.destroy(true, true);
      this.swiper = null;
      this.swiperEl.scrollLeft = 0;
    }
  }

  const initAll = () => {
    document.querySelectorAll('.country_news').forEach((root) => {
      if (root.__countryNewsTabs) return; // 중복 초기화 방지
      root.__countryNewsTabs = new CountryNewsTabs(root);
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
})();

/**
 * ================================================================
 * ⑤ 필터 아코디언 (WAI-ARIA Accordion Pattern)
 *    아코디언 = 제목을 누르면 내용이 펼쳐지고 접히는 UI
 *
 *  필요한 마크업
 *   - 컨테이너 : .acc_list (data-type="multiOpen" 이면 여러 개 동시에 열림 / 생략 시 하나만 열림)
 *   - 항목     : .acc_item (처음부터 열어 두려면 .active 를 붙임)
 *   - 헤더 버튼: .acc_btn  (id, aria-expanded, aria-controls 는 마크업에 직접 작성)
 *   - 패널     : .acc_panel
 *
 *  열림/닫힘 모션과 숨김 처리는 CSS 가 담당합니다.
 *   → 이 스크립트는 .active 클래스와 aria-expanded 값만 바꿔 줍니다.
 *
 *  키보드
 *   - Tab / Shift+Tab : 버튼 및 열린 패널 안의 체크박스 순서대로 이동
 *   - Enter / Space   : 열기 / 닫기 (button 의 기본 동작)
 *   - ↓ / ↑           : 다음 / 이전 아코디언 버튼으로 이동 (처음↔끝 순환)
 *   - Home / End      : 첫 번째 / 마지막 아코디언 버튼으로 이동
 *
 *  초기화 버튼(type="reset")
 *   - 폼 안의 체크박스를 모두 해제 (아코디언 열림 상태는 유지)
 *   - 해제 후 포커스를 첫 번째 아코디언 버튼으로 이동
 * ================================================================
 */
(function () {
  'use strict';

  const ACTIVE = 'active'; // 열린 상태를 나타내는 클래스 이름

  // 이벤트 대상이 요소가 아닌 경우(document 등)에도 에러가 나지 않도록 만든 closest
  //  - 요소가 아니면 closest 함수가 없어서 에러가 나기 때문에 먼저 확인합니다.
  function closestFrom(target, selector) {
    return target && typeof target.closest === 'function' ? target.closest(selector) : null;
  }

  // 항목 하나를 열거나(open=true) 닫는(open=false) 함수
  //  - 버튼의 aria-expanded(스크린리더용), 버튼과 항목의 active 클래스(CSS용)를 한 번에 맞춥니다.
  function setState(item, open) {
    const btn = item.querySelector('.acc_btn');
    if (!btn) return;

    btn.setAttribute('aria-expanded', String(open));
    btn.classList.toggle(ACTIVE, open);
    item.classList.toggle(ACTIVE, open);
  }

  // 한 아코디언 목록(list) 안의 항목들 가져오기
  function getItems(list) {
    // 중첩 아코디언(아코디언 안의 아코디언)을 고려해, 바로 아래 자식 항목만 선택
    return Array.prototype.filter.call(list.children, function (el) {
      return el.classList.contains('acc_item');
    });
  }

  // 한 아코디언 목록 안의 헤더 버튼들 가져오기 (방향키 이동에 사용)
  function getButtons(list) {
    return getItems(list)
      .map(function (item) { return item.querySelector('.acc_btn'); })
      .filter(Boolean); // 버튼이 없는 항목(undefined/null)은 제외
  }

  // 버튼을 눌렀을 때 열기/닫기 전환
  function toggle(btn) {
    const list = btn.closest('.acc_list');
    const item = btn.closest('.acc_item');
    if (!list || !item) return;

    const willOpen = btn.getAttribute('aria-expanded') !== 'true'; // 지금 닫혀 있으면 열 예정
    const type = list.getAttribute('data-type') || 'singleOpen';   // 열림 방식 (기본: 하나만 열림)

    // singleOpen 이면 다른 항목은 모두 닫음
    if (type !== 'multiOpen' && willOpen) {
      getItems(list).forEach(function (other) {
        if (other !== item) setState(other, false);
      });
    }
    setState(item, willOpen);
  }

  // 키보드로 헤더 버튼 사이를 이동 (↓ ↑ Home End)
  function onKeydown(e) {
    const btn = closestFrom(e.target, '.acc_btn'); // 아코디언 버튼에서 누른 키가 아니면 무시
    if (!btn) return;

    const list = btn.closest('.acc_list');
    if (!list) return;

    const buttons = getButtons(list);
    const index = buttons.indexOf(btn); // 지금 포커스된 버튼의 순서
    if (index === -1) return;
    let next = null; // 이동할 버튼

    switch (e.key) {
      case 'ArrowDown':
        next = buttons[(index + 1) % buttons.length];                  // 다음 (마지막이면 처음으로)
        break;
      case 'ArrowUp':
        next = buttons[(index - 1 + buttons.length) % buttons.length]; // 이전 (처음이면 마지막으로)
        break;
      case 'Home':
        next = buttons[0];
        break;
      case 'End':
        next = buttons[buttons.length - 1];
        break;
      default:
        return; // Enter / Space 는 button 의 기본 click 동작에 맡김
    }

    e.preventDefault(); // 방향키로 화면이 스크롤되는 것을 막음
    if (next) next.focus();
  }

  // 클릭 처리: 아코디언 버튼을 눌렀을 때만 열기/닫기
  function onClick(e) {
    const btn = closestFrom(e.target, '.acc_btn');
    if (!btn) return;
    toggle(btn);
  }

  // 초기화 버튼 처리
  //  - 기본 reset 동작은 "HTML 에 처음 적혀 있던 checked 상태"로 되돌립니다.
  //    여기서는 그 대신 "체크를 전부 해제"하도록 직접 처리합니다.
  function onReset(e) {
    const form = e.target; // reset 이벤트는 form 에서 발생합니다.
    // 아코디언이 들어 있는 폼이 아니면 다른 폼의 초기화에 영향을 주지 않도록 무시
    if (!form || typeof form.querySelector !== 'function' || !form.querySelector('.acc_list')) return;

    e.preventDefault(); // 브라우저의 기본 초기화(처음 상태로 복원)를 막음

    // 체크된 체크박스를 모두 해제
    form.querySelectorAll('input[type="checkbox"]:checked').forEach(function (chk) {
      chk.checked = false;
      // 체크 변화를 감지하는 다른 스크립트(건수 표시 등)가 있을 수 있어 change 이벤트를 발생시킴
      chk.dispatchEvent(new Event('change', { bubbles: true }));
    });

    // 스크린리더 안내 (선택 사항): 폼 안에 <p class="filter_status sr_only" role="status"></p> 가 있을 때만 동작
    //  - role="status" 영역의 글자가 바뀌면 스크린리더가 자동으로 읽어 줍니다.
    //  - 비웠다가 잠시 뒤에 채우는 이유: 같은 문구가 반복될 때도 다시 읽히게 하려는 것입니다.
    const status = form.querySelector('.filter_status');
    if (status) {
      status.textContent = '';
      setTimeout(function () {
        status.textContent = '선택한 필터가 모두 해제되었습니다.';
      }, 50);
    }

    // 초기화 후 첫 번째 아코디언 버튼(해외경제정보)으로 포커스 이동
    //  - 이유: 초기화 버튼에 포커스가 남아 있으면 키보드, 스크린리더 사용자가
    //    다시 필터를 고르려 할 때 목록의 처음으로 돌아가기 번거로움
    //  - 어떤 형태의 폼이든 동작하도록 폼 안의 첫 .acc_btn 을 대상으로 함
    //  - setTimeout: 다른 스크립트가 같은 시점에 포커스를 옮겨도 마지막에 덮어쓰기 위함
    //  - focusVisible 옵션: 지원하는 브라우저에서는 포커스 링 표시를 직접 요청
    //    (미지원 브라우저는 옵션을 무시하고 일반 focus 로 동작)
    const firstBtn = form.querySelector('.acc_btn');
    if (firstBtn) {
      setTimeout(function () {
        firstBtn.focus({ focusVisible: true });
      }, 0);
    }
  }

  // 아코디언 초기화
  //  - root: 이 범위 안에서만 찾음 (생략하면 문서 전체)
  function init(root) {
    root = root || document;

    // 처음 상태를 마크업의 .active 와 맞춰 줍니다. (aria-expanded 값 동기화)
    root.querySelectorAll('.acc_list').forEach(function (list) {
      getItems(list).forEach(function (item) {
        setState(item, item.classList.contains(ACTIVE));
      });
    });

    // 이벤트 위임: document 에 한 번만 등록
    //  - 나중에 추가된 아코디언에도 동작하고, init 을 여러 번 불러도 중복 등록되지 않습니다.
    if (!document.__accBound) {
      document.__accBound = true;
      document.addEventListener('click', onClick);
      document.addEventListener('keydown', onKeydown);
      document.addEventListener('reset', onReset);
    }
  }

  // 바깥에서 accordion.init() 으로 다시 호출할 수 있게 공개
  //  (예: 필터를 다시 그린 뒤에 호출하면 새 항목의 초기 상태가 맞춰집니다.)
  window.accordion = { init: init };

  // HTML 이 다 읽힌 뒤에 실행 (이미 읽힌 상태면 바로 실행)
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { init(); });
  } else {
    init();
  }
})();


/**
 * ================================================================
 * ⑥ 정렬 메뉴 (라디오 그룹)
 *    상호배타 정렬 — Tab 으로 정확도순 → 최신순 → 오래된순 → 결과 목록
 *    (필터 버튼은 제외, role="radio" 만 대상)
 * ================================================================
 */
(function () {
  function initSort() {
    document.querySelectorAll('.sort[role="radiogroup"]').forEach(function (group) {
      const radios = group.querySelectorAll('[role="radio"]');
      if (!radios.length) return;

      radios.forEach(function (radio) {
        radio.addEventListener('click', function (e) {
          e.preventDefault();

          radios.forEach(function (r) {
            r.classList.remove('on');
            r.setAttribute('aria-checked', 'false');
          });
          radio.classList.add('on');
          radio.setAttribute('aria-checked', 'true');
        });
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSort);
  } else {
    initSort();
  }
})();

/**
 * ============================================================
 * 인기검색어 통계 팝업 (열기 / 닫기 + 접근성)
 * ============================================================
 *
 * 용어
 *   - inert : 이 속성이 붙은 요소는 클릭, 포커스, 스크린리더 읽기가 모두 막힙니다.
 */

// 팝업 노출 시, 팝업 외 UI 동작하지 않음
(function () {
  'use strict';

  let locked = false;
  let scrollX = 0;
  let scrollY = 0;
  let savedStyles = [];
  let frameId = null;

  function saveAndSet(element, property, value) {
    savedStyles.push({
      element: element,
      property: property,
      value: element.style.getPropertyValue(property),
      priority: element.style.getPropertyPriority(property)
    });

    element.style.setProperty(property, value, 'important');
  }

  function lockScroll() {
    if (locked) return;

    const body = document.body;
    const html = document.documentElement;
    const scrollbarWidth = window.innerWidth - html.clientWidth;
    const paddingRight =
      parseFloat(getComputedStyle(body).paddingRight) || 0;

    scrollX = window.scrollX;
    scrollY = window.scrollY;
    savedStyles = [];
    locked = true;

    saveAndSet(html, 'overflow', 'hidden');
    saveAndSet(body, 'position', 'fixed');
    saveAndSet(body, 'top', -scrollY + 'px');
    saveAndSet(body, 'left', -scrollX + 'px');
    saveAndSet(body, 'width', '100%');
    saveAndSet(body, 'box-sizing', 'border-box');
    saveAndSet(body, 'overflow', 'hidden');
    saveAndSet(
      body,
      'padding-right',
      paddingRight + scrollbarWidth + 'px'
    );
  }

  function unlockScroll() {
    if (!locked) return;

    const html = document.documentElement;
    const behavior = html.style.getPropertyValue('scroll-behavior');
    const priority = html.style.getPropertyPriority('scroll-behavior');

    savedStyles.forEach(function (item) {
      if (item.value) {
        item.element.style.setProperty(
          item.property,
          item.value,
          item.priority
        );
      } else {
        item.element.style.removeProperty(item.property);
      }
    });

    html.style.setProperty('scroll-behavior', 'auto', 'important');
    window.scrollTo(scrollX, scrollY);

    if (behavior) {
      html.style.setProperty('scroll-behavior', behavior, priority);
    } else {
      html.style.removeProperty('scroll-behavior');
    }

    savedStyles = [];
    locked = false;
  }

  function isPopupVisible(popup) {
    if (!popup || !popup.getClientRects().length) return false;

    // 팝업뿐 아니라 바깥 래퍼의 숨김 상태까지 확인
    for (
      let element = popup;
      element;
      element = element.parentElement
    ) {
      const style = getComputedStyle(element);

      if (
        element.hidden ||
        style.display === 'none' ||
        style.visibility === 'hidden' ||
        style.visibility === 'collapse' ||
        style.contentVisibility === 'hidden' ||
        Number(style.opacity) === 0
      ) {
        return false;
      }
    }

    return true;
  }

  function checkPopup() {
    frameId = null;

    const popup = document.getElementById('pop_kockDream');

    if (isPopupVisible(popup)) {
      lockScroll();
    } else {
      unlockScroll();
    }
  }

  function scheduleCheck() {
    if (frameId !== null) return;
    frameId = requestAnimationFrame(checkPopup);
  }

  function start() {
    const observer = new MutationObserver(function (records) {
      const popup = document.getElementById('pop_kockDream');

      const relevant = records.some(function (record) {
        if (record.type === 'attributes') {
          // Swiper 내부 속성 변경은 무시
          return popup && record.target.contains(popup);
        }

        return Array.from(record.addedNodes)
          .concat(Array.from(record.removedNodes))
          .some(function (node) {
            return node.nodeType === 1 && (
              node.id === 'pop_kockDream' ||
              node.querySelector('#pop_kockDream')
            );
          });
      });

      if (relevant) scheduleCheck();
    });

    observer.observe(document.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'hidden', 'open']
    });

    // CSS 애니메이션이나 화면 크기 변경 후에도 확인
    document.addEventListener('transitionend', scheduleCheck);
    document.addEventListener('animationend', scheduleCheck);
    window.addEventListener('resize', scheduleCheck);

    scheduleCheck();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, {
      once: true
    });
  } else {
    start();
  }
})();

// 인기검색어 통계 팝업 안의 스와이퍼
(function () {
  'use strict';

  const sliderSelector =
    '#favoriteKeywordsArea .favoriteSlider';

  const observedSliders = new WeakSet();
  const previousWidths = new WeakMap();

  let resizeObserver;
  let frameId = null;
  let libraryErrorShown = false;

  // 여러 번 요청되어도 한 프레임에 한 번만 실행
  function scheduleUpdate() {
    if (frameId !== null) return;

    frameId = requestAnimationFrame(function () {
      frameId = null;
      updateSliders();
    });
  }

  function updateSliders() {
    const sliders = document.querySelectorAll(sliderSelector);

    if (!sliders.length) return;

    sliders.forEach(function (slider) {
      // 팝업 또는 기간별 영역의 크기 변경 감지
      if (resizeObserver && !observedSliders.has(slider)) {
        resizeObserver.observe(slider);
        observedSliders.add(slider);
      }

      // 숨겨진 상태에서는 초기화하지 않음
      if (
        !slider.getClientRects().length ||
        slider.clientWidth === 0
      ) {
        return;
      }

      // 이미 초기화된 경우 크기와 슬라이드 정보만 갱신
      if (slider.swiper && !slider.swiper.destroyed) {
        slider.swiper.update();
        return;
      }

      // 첨부 마크업에서 각 슬라이더와 버튼을 감싼 영역
      const wrap = slider.parentElement;

      const nextButton =
        wrap.querySelector('.swiper-button-next');

      const prevButton =
        wrap.querySelector('.swiper-button-prev');

      const paginationEl =
        wrap.querySelector('.PageIndex .swiper-pagination') ||
        wrap.querySelector('.swiper-pagination');

      const options = {
        initialSlide: 0,
        slidesPerView: 1,
        slidesPerGroup: 1,
        spaceBetween: 20,
        speed: 300,

        loop: false,
        centeredSlides: false,
        slidesOffsetBefore: 0,
        slidesOffsetAfter: 0,

        watchOverflow: true,
        grabCursor: true,
        resizeObserver: true,
        updateOnWindowResize: true,

        a11y: {
          enabled: true,
          prevSlideMessage: '이전 검색어 통계',
          nextSlideMessage: '다음 검색어 통계',
          slideLabelMessage:
            '전체 {{slidesLength}}개 중 {{index}}번째 통계',
          paginationBulletMessage: '{{index}}번째 슬라이드'
        },

        // 화면 너비 기준
        breakpoints: {
          640: {
            slidesPerView: 2
          },
          1024: {
            slidesPerView: 4
          }
        }
      };

      // 해당 영역 안의 버튼만 연결 (메인 mVisualSlider 화살표와 같은 역할)
      if (nextButton && prevButton) {
        options.navigation = {
          nextEl: nextButton,
          prevEl: prevButton
        };
      }

      // Slick PageIndex 와 동일한 역할 — Swiper pagination (점 + N번째 슬라이드)
      if (paginationEl) {
        options.pagination = {
          el: paginationEl,
          clickable: true,
          renderBullet: function (index, className) {
            const n = index + 1;
            return (
              '<button type="button" class="' + className + ' default"' +
              ' role="tab" aria-label="' + n + '번째 슬라이드"' +
              ' aria-selected="false">' +
              n + '번째 슬라이드' +
              '</button>'
            );
          }
        };
      }

      new window.Swiper(slider, options);

      // 접근성: 실제 <button> + 한글 aria-label / 비활성 상태 동기화
      [
        [prevButton, '이전 슬라이드'],
        [nextButton, '다음 슬라이드']
      ].forEach(function (pair) {
        const btn = pair[0];
        const label = pair[1];
        if (!btn) return;
        btn.setAttribute('type', 'button');
        btn.setAttribute('aria-label', label);
        btn.removeAttribute('aria-hidden');
        btn.removeAttribute('tabindex'); // button 기본 포커스 유지 (disabled 시 제외)
        if (!btn.textContent || !btn.textContent.trim()) {
          btn.textContent = label;
        }
      });

      function syncArrowState() {
        if (!slider.swiper || slider.swiper.destroyed) return;
        if (prevButton) {
          const atStart = slider.swiper.isBeginning;
          prevButton.disabled = atStart;
          prevButton.setAttribute('aria-disabled', String(atStart));
        }
        if (nextButton) {
          const atEnd = slider.swiper.isEnd;
          nextButton.disabled = atEnd;
          nextButton.setAttribute('aria-disabled', String(atEnd));
        }
      }

      // 페이지네이션 점: 활성 aria-selected (Slick slick-active 대응)
      function syncPaginationA11y() {
        if (!paginationEl) return;
        const bullets = paginationEl.querySelectorAll('.swiper-pagination-bullet');
        bullets.forEach(function (btn) {
          const active = btn.classList.contains('swiper-pagination-bullet-active');
          btn.setAttribute('aria-selected', String(active));
          if (active) {
            btn.classList.add('slick-active');
          } else {
            btn.classList.remove('slick-active');
          }
        });
      }

      syncArrowState();
      syncPaginationA11y();
      if (slider.swiper && !slider.swiper.destroyed) {
        slider.swiper.on('slideChange', syncArrowState);
        slider.swiper.on('slideChange', syncPaginationA11y);
        slider.swiper.on('reachBeginning', syncArrowState);
        slider.swiper.on('reachEnd', syncArrowState);
        slider.swiper.on('fromEdge', syncArrowState);
        slider.swiper.on('update', syncArrowState);
        slider.swiper.on('update', syncPaginationA11y);
        slider.swiper.on('paginationUpdate', syncPaginationA11y);
      }
    });
  }

  function start() {
    if (typeof ResizeObserver === 'function') {
      resizeObserver = new ResizeObserver(function (entries) {
        let changed = false;

        entries.forEach(function (entry) {
          const slider = entry.target;
          const width = entry.contentRect.width;

          if (previousWidths.get(slider) !== width) {
            previousWidths.set(slider, width);
            changed = true;
          }
        });

        // 숨겨진 팝업이 열리거나 화면 너비가 바뀌면 갱신
        if (changed) {
          scheduleUpdate();
        }
      });
    }

    scheduleUpdate();
    window.addEventListener('resize', scheduleUpdate);
  }

  // 개발에서 마크업을 생성하거나 변경한 뒤 호출하는 함수
  window.initFavoriteSliders = scheduleUpdate;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, {
      once: true
    });
  } else {
    start();
  }
})();

// 통계 팝업 노출 시, 팝업 외 UI 작동 금지
(function () {
  'use strict';

  const POPUP_ID = 'pop_kockDream'; // 팝업 id (마크업과 같아야 함)

  // 닫기 버튼 선택자 (팝업 안에서만 적용)
  //  - [data-pop-close]  : data-pop-close 를 붙인 버튼
  //  - .btn_popClose     : 오른쪽 위 '창닫기'(X) — Tab 최초 포커스 대상
  //  - .btn_wrap .btnC_s / .btnArea .btnC_s : 하단 '닫기' 버튼
  const CLOSE_SELECTOR = '[data-pop-close], .btn_popClose, .btn_wrap .btnC_s, .btnArea .btnC_s';
  const PRIMARY_CLOSE_SELECTOR = '.btn_popClose, [data-pop-close].btn_popClose';

  // HTML 이 다 읽힌 뒤에 실행 (이미 읽힌 상태면 바로 실행)
  function onReady(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn);
    } else {
      fn();
    }
  }

  onReady(function () {
    const popup = document.getElementById(POPUP_ID);
    if (!popup) return; // 이 팝업이 없는 페이지에서는 아무것도 하지 않음

    let lastTrigger = null; // 팝업을 연 버튼 (닫을 때 포커스를 돌려줄 대상)
    let locked = [];        // inert 처리한 배경 요소 목록 (다시 풀기 위해 기록)

    /* ------------------------------------------------
     * 부모 창에 닫기 함수가 있는지 확인 (iframe 팝업인지 판단)
     *  - 부모가 다른 도메인이면 접근할 때 에러가 나므로 try/catch 로 감쌉니다.
     * ------------------------------------------------ */
    let inIframe = (function () {
      try {
        return window.parent !== window && typeof window.parent.fn_ifmPopClose === 'function';
      } catch (err) {
        return false;
      }
    })();

    /* ------------------------------------------------
     * 팝업이 지금 화면에 보이는지
     * ------------------------------------------------ */
    function isVisible() {
      return !popup.hidden && popup.style.display !== 'none';
    }

    // 팝업 보이기/숨기기
    //  - hidden 속성, on 클래스, display 를 함께 처리합니다.
    //  - 프로젝트 CSS 가 팝업(또는 부모)을 기본 display:none 으로 숨겨 두는 경우가 많아서,
    //    보여 줄 때 실제로 숨겨져 있으면 인라인 style 로 display:block 을 줍니다.
    //    (이것이 없으면 hidden 만 풀어서는 팝업이 나타나지 않습니다.)
    //  - 숨길 때 'important' 를 붙이는 이유: CSS 에 display 가 !important 로 지정되어 있으면
    //    일반 인라인 style 은 지고 팝업이 닫히지 않기 때문입니다. (인라인 important 는 CSS important 를 이김)
    //  - 열 때 "내가 강제로 보이게 만든 부모"를 forced 에 기록해 두었다가, 닫을 때 모두 원래대로 되돌립니다.
    //    (되돌리지 않으면 부모의 어두운 배경(dim)이 팝업이 닫힌 뒤에도 화면에 남습니다.)
    let forced = [];

    function setVisible(show) {
      popup.hidden = !show;
      popup.classList.toggle('on', show);

      // 이전에 강제로 보이게 했던 부모를 원래 상태(원래 인라인 display 값)로 복구
      forced.forEach(function (item) {
        if (item.value) item.el.style.setProperty('display', item.value, item.priority);
        else item.el.style.removeProperty('display');
      });
      forced = [];

      if (!show) {
        popup.style.setProperty('display', 'none', 'important');
        return;
      }

      popup.style.removeProperty('display');
      for (let node = popup; node && node !== document.body; node = node.parentElement) {
        if (getComputedStyle(node).display === 'none') {
          forced.push({
            el: node,
            value: node.style.getPropertyValue('display'),     // 원래 인라인 display 값 기록
            priority: node.style.getPropertyPriority('display')
          });
          node.style.setProperty('display', 'block', 'important');
        }
      }
    }

    /* ------------------------------------------------
     * X 닫기(창닫기) 버튼 — Tab 최초 포커스 대상
     * ------------------------------------------------ */
    function findPrimaryClose() {
      return popup.querySelector(PRIMARY_CLOSE_SELECTOR) ||
        popup.querySelector('.btn_popClose') ||
        null;
    }

    /* ------------------------------------------------
     * 팝업 안에서 키보드로 이동 가능한 요소 목록
     *  - Tab 순환(포커스 가두기)에서 첫 번째, 마지막 요소를 알아야 합니다.
     *  - X 닫기(.btn_popClose)를 항상 맨 앞(Tab 최초)으로 둡니다.
     * ------------------------------------------------ */
    function focusItems() {
      const nodes = popup.querySelectorAll('a[href], button, input, select, textarea, [tabindex]');
      const items = Array.prototype.filter.call(nodes, function (el) {
        return el.tabIndex >= 0 &&                             // tabindex="-1" 제외
          !el.disabled &&                                      // 비활성 요소 제외
          el.type !== 'hidden' &&                              // hidden 입력 제외
          !el.closest('[inert]') &&                            // inert 영역 안의 요소 제외
          el.getClientRects().length > 0 &&                    // display:none 으로 숨겨진 요소 제외
          getComputedStyle(el).visibility !== 'hidden';        // visibility:hidden 제외
      });

      const closeBtn = findPrimaryClose();
      if (closeBtn) {
        const idx = items.indexOf(closeBtn);
        if (idx > 0) {
          items.splice(idx, 1);
          items.unshift(closeBtn);
        } else if (idx < 0 && closeBtn.tabIndex >= 0) {
          items.unshift(closeBtn);
        }
      }
      return items;
    }

    /* ------------------------------------------------
     * 배경 비활성화 (레이어 팝업에서만 사용)
     *  - 팝업에서 body 까지 부모를 따라 올라가며 각 단계의 "형제 요소"에 inert 를 겁니다.
     *    → 팝업이 들어 있는 가지만 살리고 나머지 화면은 조작할 수 없게 됩니다.
     * ------------------------------------------------ */
    function unlockBackground() {
      locked.forEach(function (el) { el.inert = false; });
      locked = [];
    }

    function lockBackground() {
      unlockBackground();
      let node = popup;
      while (node && node !== document.body) {
        const parent = node.parentElement;
        if (!parent) break;
        Array.prototype.forEach.call(parent.children, function (el) {
          // 건드리지 않는 것: 팝업이 있는 가지 자신, 이미 inert 인 요소, script/style/link 태그
          if (el === node || el.inert || /^(SCRIPT|STYLE|LINK)$/.test(el.tagName)) return;
          el.inert = true;
          locked.push(el); // 나중에 풀어 주기 위해 기록
        });
        node = parent;
      }
    }

    /* ------------------------------------------------
     * 팝업 열기 (레이어 팝업 전용)
     *  trigger : 팝업을 연 버튼
     * ------------------------------------------------ */
    function openPopup(trigger) {
      if (inIframe || isVisible()) return; // iframe 은 부모가 열어 주고, 이미 열려 있으면 무시

      lastTrigger = trigger || document.activeElement;
      setVisible(true);
      if (lastTrigger && lastTrigger.setAttribute) lastTrigger.setAttribute('aria-expanded', 'true');
      lockBackground();

      // 열릴 때 포커스는 트리거 유지. 첫 Tab → X(.btn_popClose)
      if (!popup.hasAttribute('tabindex')) popup.setAttribute('tabindex', '-1');
    }

    /* ------------------------------------------------
     * 팝업 닫기
     *  - iframe 이면 부모의 닫기 함수를 호출
     *  - 레이어면 직접 숨기고, 열었던 버튼으로 포커스를 돌려줌
     * ------------------------------------------------ */
    function closePopup() {
      if (inIframe) {
        try { window.parent.fn_ifmPopClose(); } catch (err) { /* 부모 함수 오류는 무시 */ }
        return;
      }
      if (!isVisible()) return;

      setVisible(false);
      unlockBackground(); // 뒤쪽 화면 복구
      if (lastTrigger && lastTrigger.setAttribute) lastTrigger.setAttribute('aria-expanded', 'false');
      if (lastTrigger && lastTrigger.focus) lastTrigger.focus(); // 열었던 버튼으로 포커스 복귀
      lastTrigger = null;
    }

    /* ------------------------------------------------
     * 초기 상태
     * ------------------------------------------------ */
    const triggers = document.querySelectorAll('[data-pop-open="' + POPUP_ID + '"]');

    // 같은 문서 안에 열기 버튼이 있으면 "레이어 팝업"으로 동작합니다.
    //  - 페이지 전체가 부모 창의 iframe 안에 들어 있어서 fn_ifmPopClose 가 보이더라도,
    //    이 문서의 버튼으로 여는 팝업이라면 이 문서 안에서 직접 열고 닫아야 하기 때문입니다.
    if (triggers.length) inIframe = false;

    // 닫기 버튼의 인라인 onclick(예: parent.fn_ifmPopClose();) 제거
    //  - 닫기는 아래의 클릭 처리가 대신 합니다.
    //  - 남겨 두면 (1) iframe 이 아닌 곳에서 "함수가 없다"는 에러가 나거나
    //    (2) iframe 에서 부모의 닫기 함수가 두 번 호출될 수 있습니다.
    //  - 기존 마크업처럼 onclick 에 fn_ifmPopClose 가 들어 있는 버튼('닫기' 포함)은
    //    data-pop-close 가 없어도 닫기 버튼으로 인식합니다.
    Array.prototype.forEach.call(popup.querySelectorAll('[onclick]'), function (el) {
      const legacyClose = String(el.getAttribute('onclick')).indexOf('fn_ifmPopClose') !== -1;
      if (legacyClose || el.matches(CLOSE_SELECTOR)) {
        if (legacyClose) el.setAttribute('data-pop-close', '');
        el.removeAttribute('onclick');
      }
    });

    Array.prototype.forEach.call(triggers, function (btn) {
      // 열기 버튼에 "누르면 대화상자가 열린다"는 정보와 초기 접힘 상태 부여
      btn.setAttribute('aria-haspopup', 'dialog');
      btn.setAttribute('aria-expanded', 'false');

      // <a> 태그로 만든 열기 버튼 보정
      //  - <a> 는 "링크"로 읽히지만 실제로는 팝업을 여는 "버튼"이므로 role="button" 으로 알려 줍니다.
      //  - 링크는 Enter 만 기본 동작하고 Space 는 동작하지 않으므로 직접 처리합니다.
      //    (버튼은 Enter, Space 둘 다 되기 때문에 같은 동작을 맞춰 주는 것)
      if (btn.tagName !== 'BUTTON') {
        btn.setAttribute('role', 'button');
        const isLink = btn.tagName === 'A' && btn.hasAttribute('href');
        if (!isLink) btn.setAttribute('tabindex', '0'); // href 가 없는 <a> 는 Tab 으로 올 수 없으므로 추가

        btn.addEventListener('keydown', function (e) {
          // Space 는 항상 직접 처리, Enter 는 href 없는 요소일 때만 직접 처리 (링크는 Enter 가 기본 동작)
          if (e.key === ' ' || (e.key === 'Enter' && !isLink)) {
            e.preventDefault(); // Space 로 화면이 스크롤되는 기본 동작을 막음
            if (!e.repeat) btn.click(); // 키를 누르고 있을 때 반복 실행되지 않게 함
          }
        });
      }
    });

    if (inIframe) {
      // iframe 팝업: 항상 보이게. 첫 Tab → X(.btn_popClose)
      setVisible(true);
      if (!popup.hasAttribute('tabindex')) popup.setAttribute('tabindex', '-1');
    } else if (triggers.length) {
      // 레이어 팝업: 열기 버튼이 있으면 처음에는 닫아 둠 (버튼을 눌러야 열림)
      setVisible(false);
    } else {
      // 열기 버튼이 없으면 숨기지 않고 그대로 보여 줌
      setVisible(true);
    }

    /* ------------------------------------------------
     * 닫기 버튼 찾기
     *  1) CLOSE_SELECTOR 에 해당하는 버튼
     *  2) 그래도 못 찾으면 팝업 안의 버튼/링크 중 글자가 '닫기', '창닫기' 인 것
     *     (클래스명이 달라도 닫히도록 하는 안전장치)
     * ------------------------------------------------ */
    function findCloseControl(target) {
      const byClass = target.closest(CLOSE_SELECTOR);
      if (byClass && popup.contains(byClass)) return byClass;

      const ctrl = target.closest('button, a, input[type="button"], [role="button"]');
      if (!ctrl || !popup.contains(ctrl)) return null;

      const label = (ctrl.getAttribute('aria-label') || ctrl.value || ctrl.textContent || '').replace(/\s+/g, '');
      return (label === '닫기' || label === '창닫기') ? ctrl : null;
    }

    /* ------------------------------------------------
     * 클릭 처리 (document 에 한 번만 등록 = 이벤트 위임)
     *  - 세 번째 인자 true = "캡처 단계"에서 먼저 받겠다는 뜻입니다.
     *    다른 스크립트가 버튼의 클릭을 중간에서 막아도(stopPropagation, return false)
     *    이 닫기 처리는 항상 실행되도록 하기 위해서입니다.
     * ------------------------------------------------ */
    document.addEventListener('click', function (e) {
      const target = e.target;
      if (!target || typeof target.closest !== 'function') return;

      const openBtn = target.closest('[data-pop-open="' + POPUP_ID + '"]');
      if (openBtn) {
        e.preventDefault();
        openPopup(openBtn);
        return;
      }

      // 팝업 안의 닫기 버튼
      const closeBtn = findCloseControl(target);
      if (closeBtn) {
        e.preventDefault();
        closePopup();
      }
    }, true);

    /* ------------------------------------------------
     * 키보드 처리
     *  - Esc : 팝업 닫기
     *  - Tab : 팝업 안에서만 포커스 순환
     * ------------------------------------------------ */
    document.addEventListener('keydown', function (e) {
      if (!isVisible() || e.defaultPrevented) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        closePopup();
        return;
      }

      if (e.key !== 'Tab') return;

      // list[0] = X 닫기(.btn_popClose)
      const list = focusItems();
      if (!list.length) {
        e.preventDefault();
        popup.focus();
        return;
      }

      const active = document.activeElement;
      const index = list.indexOf(active);
      const onBox = active === popup;
      const onTrigger = lastTrigger && active === lastTrigger;
      const outside = index < 0 && !onBox;

      if (e.shiftKey && (onBox || onTrigger || index <= 0)) {
        // Shift+Tab: 맨 앞(X)/트리거/컨테이너 → 마지막 요소로 순환
        e.preventDefault();
        list[list.length - 1].focus();
      } else if (!e.shiftKey && (onBox || onTrigger || outside || index === list.length - 1)) {
        // Tab: 트리거·밖·컨테이너·마지막 → 첫 요소(X)로 이동·순환
        e.preventDefault();
        list[0].focus();
      }
    });
  });
})();

/**
 * 필터 바텀시트 (#filterSheet) 열기/닫기
 * - 열기: [aria-controls="filterSheet"] (li.ico_filter > button)
 * - 닫기: .btn_close(X), dim(시트 바깥), ESC, 적용하기 버튼
 * - 열림 시 Tab 최초 포커스: .btn_close (X)
 *
 */
(function () {
  'use strict';

  // 스크립트가 두 번 로드돼도 한 번만 바인딩
  if (window.__filterSheetBound) return;
  window.__filterSheetBound = true;

  const SHEET_ID = 'filterSheet';
  const OPEN_CLASS = 'active';           // SCSS의 열림 클래스명
  const BODY_LOCK_CLASS = 'scroll_lock'; // 배경 스크롤 잠금 클래스
  const TRIGGER_SELECTOR = '[aria-controls="' + SHEET_ID + '"]';
  const FOCUSABLE =
    'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';
  let lastFocused = null;
  let scrollY = 0;
  let activeTrigger = null;

  function getSheet() {
    return document.getElementById(SHEET_ID);
  }

  function isOpen() {
    const sheet = getSheet();
    return !!sheet && sheet.classList.contains(OPEN_CLASS);
  }

  function lockScroll() {
    scrollY = window.pageYOffset || document.documentElement.scrollTop || 0;
    document.body.classList.add(BODY_LOCK_CLASS);
    document.body.style.top = -scrollY + 'px';
  }

  function unlockScroll() {
    document.body.classList.remove(BODY_LOCK_CLASS);
    document.body.style.top = '';
    window.scrollTo(0, scrollY);
  }

  function findCloseButton(sheet) {
    return sheet.querySelector(':scope > .btn_close') ||
      sheet.querySelector('.btn_close') ||
      null;
  }

  // X 닫기를 Tab 순서 1번으로 둔 포커스 목록
  function focusItems(sheet) {
    const items = Array.prototype.filter.call(
      sheet.querySelectorAll(FOCUSABLE),
      function (el) {
        if (el.closest('[inert]')) return false;
        if (el.getClientRects().length === 0) return false;
        return getComputedStyle(el).visibility !== 'hidden';
      }
    );
    const closeBtn = findCloseButton(sheet);
    if (closeBtn) {
      const idx = items.indexOf(closeBtn);
      if (idx > 0) {
        items.splice(idx, 1);
        items.unshift(closeBtn);
      } else if (idx < 0) {
        items.unshift(closeBtn);
      }
    }
    return items;
  }

  function openSheet(trigger) {
    const sheet = getSheet();
    if (!sheet) {
      console.warn('[filterSheet] #' + SHEET_ID + ' 요소를 찾지 못했습니다.');
      return;
    }
    if (isOpen()) return;

    lastFocused = document.activeElement;
    activeTrigger = trigger || document.querySelector(TRIGGER_SELECTOR);

    sheet.classList.add(OPEN_CLASS);
    sheet.setAttribute('tabindex', '-1');
    if (activeTrigger) activeTrigger.setAttribute('aria-expanded', 'true');
    lockScroll();

    // 시트 안내 후 X 닫기 버튼으로 포커스 (Tab 최초 대상)
    window.setTimeout(function () {
      const closeBtn = findCloseButton(sheet);
      if (closeBtn) {
        closeBtn.focus({ preventScroll: true });
      } else {
        sheet.focus({ preventScroll: true });
      }
    }, 50);

    document.addEventListener('keydown', onKeydown);
  }

  function closeSheet() {
    const sheet = getSheet();
    if (!sheet || !isOpen()) return;

    sheet.classList.remove(OPEN_CLASS);
    if (activeTrigger) activeTrigger.setAttribute('aria-expanded', 'false');
    unlockScroll();
    document.removeEventListener('keydown', onKeydown);

    if (lastFocused && typeof lastFocused.focus === 'function') {
      lastFocused.focus();
    }
  }

  function onKeydown(e) {
    const sheet = getSheet();
    if (!sheet) return;

    if (e.key === 'Escape' || e.key === 'Esc') {
      closeSheet();
      return;
    }

    // 포커스 트랩 (Tab) — first = 닫기 X
    if (e.key === 'Tab') {
      const items = focusItems(sheet);
      if (!items.length) return;

      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      const onBox = active === sheet;
      const index = items.indexOf(active);

      if (e.shiftKey && (onBox || active === first || index <= 0)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (onBox || active === last || index < 0)) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  // 클릭 위임: 열기 / X / dim / 적용하기
  document.addEventListener('click', function (e) {
    const target = e.target;
    if (!target || !target.closest) return;

    // 열기 (href="" 라서 반드시 preventDefault)
    const trigger = target.closest(TRIGGER_SELECTOR);
    if (trigger) {
      e.preventDefault();
      openSheet(trigger);
      return;
    }

    const sheet = getSheet();
    if (!sheet || !isOpen()) return;

    // X 닫기 버튼
    if (target.closest('#' + SHEET_ID + ' .btn_close')) {
      e.preventDefault();
      closeSheet();
      return;
    }

    // dim(시트 바깥) 클릭: 클릭 대상이 .pop_filter 자체일 때만
    if (target === sheet) {
      closeSheet();
      return;
    }

    // 적용하기: 시트 닫기 (실제 검색 처리는 submit 핸들러/서버에서)
    if (target.closest('#' + SHEET_ID + ' .btn_apply')) {
      closeSheet();
    }
  });

  // 트리거 초기 aria 상태
  function initAria() {
    const t = document.querySelector(TRIGGER_SELECTOR);
    if (t) t.setAttribute('aria-expanded', 'false');
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAria);
  } else {
    initAria();
  }
})();