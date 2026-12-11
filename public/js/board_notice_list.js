/*
 * CMS 공지사항 목록(__temp_page_공지사항목록).
 * /ajaxf/frBoard/bbsViewList.do, /kotranews/cms/board/boardView.do 경로는 원본과 같다.
 * 뉴스 목록(board_list.js)과 같이 로드하지 않는다.
 */
(function (window, $) {
  "use strict";

  function fn_setDefaultShowType() {
    var showType = "B0301";
    if (showType === "B0301") {
      $("ul.listViewType > li").find(".typeTit").addClass("on").attr("title", "선택됨");
    } else {
      $("ul.listViewType").show();
      $("ul.listViewType > li").find(".typeThumb").addClass("on").attr("title", "선택됨");
    }
  }

  window.fn_list = function () {
    if ($("#sendForm input:hidden[name=pageNo]").val() === "") {
      $("#sendForm input:hidden[name=pageNo]").val("1");
    }
    if ($("#sendForm input:hidden[name=recordCountPerPage]").val() === "") {
      var per = $("#sendForm input:hidden[name=pagePerCnt]").val();
      $("#sendForm input:hidden[name=recordCountPerPage]").val(per || "10");
    }

    var st = new Date($("#START_DT").val());
    var et = new Date($("#END_DT").val());
    if ($("#START_DT").val() && $("#END_DT").val() && st > et) {
      alert("시작일은 종료일보다 이전이어야 합니다");
      return;
    }

    fn_comm_ajax({
      url: "/ajaxf/frBoard/bbsViewList.do",
      data: $("#sendForm").serialize(),
      async: false,
      dataType: "json",
      success: function (data) {
        fn_comm_setList("#tbody", data, "#listTemplate", "#noListTemplate", "#rowCount", ".pagination");
        fn_comm_setList("#galley_list", data, "#galleyListTemplate", "#noGalleyListTemplate", "#rowCount", ".pagination");
        if ($("#tbody .typeNoArticle").length > 0) {
          $("#tbody #noData td").prop("colspan", $("#listTable > thead th").length);
        }

        var listType = $("ul.listViewType").find(".on").attr("class");
        if (listType === "typeTit on") {
          $(".thumbnailList").addClass("none");
          $(".bookCoverList").addClass("none");
          $(".normalList").removeClass("none");
        } else if (listType === "typeThumb on") {
          $(".normalList").addClass("none");
          $(".bookCoverList").addClass("none");
          $(".thumbnailList").removeClass("none");
        } else {
          $(".thumbnailList").addClass("none");
          $(".normalList").addClass("none");
          $(".bookCoverList").removeClass("none");
        }
        fn_makeAttachFileIcon(data);
        if (typeof window.galleryRate === "function") galleryRate();
      }
    });
  };

  window.fn_linkPage = function (pageNo) {
    $("#sendForm [name='pageNo']").val(pageNo);
    fn_list();
  };

  window.fn_searchReset = function () {
    $("[name=START_DT]").val("");
    $("[name=END_DT]").val("");
    $("[name=SEARCH]").val("");
    $("[name=sNatCd]").val("");
    $("[name=sKbcCd]").val("");
  };

  function fn_makeAttachFileIcon(data) {
    if (!data || !data.list || !data.list.length) return;
    $(".openY").each(function (i) {
      var item = data.list[i];
      if (!item || !item.EXISTFILE) return;
      var extIcon =
        item.EXISTFILE.EXIST_FILE_YN === "Y"
          ? "<em class='mSort'>첨부파일</em><span class='hasFile'><em>첨부파일 존재</em></span>"
          : "<em class='mSort'>첨부파일</em>-";
      $(this).find(".attachFile").empty().append(extIcon);
    });
  }

  $(function () {
    if (!$("#sendForm [name=BOARD_SEQ]").length) return;

    $(document).on("focus", "[name=START_DT]", function () {
      if (window.datePickerController) {
        datePickerController.setRangeLow("END_DT", $("#START_DT").val().split("/").join(""));
      }
    });
    $(document).on("focus", "[name=END_DT]", function () {
      if (window.datePickerController) {
        datePickerController.setRangeHigh("START_DT", $("#END_DT").val().split("/").join(""));
      }
    });

    if (window.performance && window.performance.navigation.type == 2) {
      fn_searchReset();
    }
    $(window).on("pageshow", function (event) {
      if (event.originalEvent.persisted || (window.performance && window.performance.navigation.type == 2)) {
        fn_searchReset();
      }
    });

    $(document).on("click", ".btn_search", function () {
      $("#sendForm input:hidden[name=pageNo]").val("1");
      fn_list();
    });

    $(document).on("click", ".listViewType button", function () {
      $(".listViewType button").removeClass("on").removeAttr("title");
      $(this).addClass("on").attr("title", "선택됨");
      var listType = $("ul.listViewType").find(".on").attr("class");
      if (listType === "typeTit on") {
        $(".thumbnailList").addClass("none");
        $(".bookCoverList").addClass("none");
        $(".normalList").removeClass("none");
      } else if (listType === "typeThumb on") {
        $(".normalList").addClass("none");
        $(".bookCoverList").addClass("none");
        $(".thumbnailList").removeClass("none");
      } else {
        $(".thumbnailList").addClass("none");
        $(".normalList").addClass("none");
        $(".bookCoverList").removeClass("none");
      }
      $(window).trigger("resize");
    });

    $(document).on("click", "div.photo > a, div.txtL > a, td.txtL > a", function () {
      var bbsSeq = $(this).data("idno");
      $(this).attr("href", "#;");
      $("#sendForm input:hidden[name=BBS_SEQ]").val(bbsSeq);
      fn_comm_ajax({
        url: "/ajaxf/frBoard/bbsChecking.do",
        data: $("#sendForm").serialize(),
        dataType: "json",
        success: function (data) {
          if (data == 0) {
            alert("비밀글입니다.");
          } else if (data == 1) {
            location.href = "/kotranews/cms/board/boardView.do?" + encodeURI($("#sendForm").serialize());
          } else if (data == 2) {
            alert("권한이 없습니다.");
          } else {
            alert("잘못된 접근입니다.");
          }
        }
      });
    });

    $(document).on("change", "[name=viewCnt]", function () {
      var cntVal = $(this).val();
      if (!cntVal) return;
      $("#sendForm [name=pageNo]").val("1");
      $("#sendForm [name=recordCountPerPage]").val(cntVal);
      fn_list();
    });

    fn_setDefaultShowType();
    fn_list();
  });
})(window, jQuery);
