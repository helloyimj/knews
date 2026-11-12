/*
 * 고객조사제안 목록 (__news_page17_고객조사제안.html)
 * /ajaxf/frCstmrProposal, /kotranews/cms/cstmrProposal 경로는 원본과 같다.
 *
 * board_list.js 보다 뒤에 로드해
 * fn_list / fn_linkPage / fn_viewPage 를 제안용으로 덮어쓰고,
 * 탭·제안하기 등 페이지 추가분만 여기에 둔다.
 */
(function (window, $) {
	"use strict";

	var tabNum = 1;

	function activeForm() {
		return tabNum == 1 ? "#sendForm1" : "#sendForm2";
	}

	function getTabNum() {
		if ($("#contTab_line li .on").data("progress") == "onGoing") {
			return 1;
		}
		return 2;
	}

	function syncViewCnt(formSel) {
		var cntVal = $("[name=viewCnt]").val();
		if (cntVal) {
			$(formSel + " [name=recordCountPerPage]").val(cntVal);
		}
	}

	function fillDetailHref(tbodySel) {
		$(tbodySel + " tr a").each(function () {
			var dataSn = $(this).attr("data-source");
			$(activeForm() + " input:hidden[name=pDataSn]").val(dataSn);
			$(this).attr(
				"href",
				"/kotranews/cms/cstmrProposal/actionProposalDetail.do?" +
					encodeURI($(activeForm()).serialize())
			);
			$(activeForm() + " input:hidden[name=pDataSn]").val("");
		});
	}

	/************************************************************************
	 * board_list fn_list 덮어쓰기 — 진행중/마감 탭별 목록
	 ************************************************************************/
	window.fn_list = function () {
		tabNum = getTabNum() || tabNum || 1;
		var formSel = activeForm();

		if ($(formSel + " [name=pageNo]").val() == "") {
			$(formSel + " [name=pageNo]").val("1");
		}
		if ($(formSel + " input:hidden[name=recordCountPerPage]").val() == "") {
			$(formSel + " input:hidden[name=recordCountPerPage]").val("10");
		}
		syncViewCnt(formSel);

		if (tabNum == 1) {
			fn_comm_ajax({
				url: "/ajaxf/frCstmrProposal/getProposalList.do",
				data: $("#sendForm1").serialize(),
				dataType: "json",
				success: function (data) {
					fn_comm_setList("#tbody", data, "#listTemplate", "#noListTemplate", "#rowCount", ".tab1Paging");
					$("#rowCount").text(data.totalRecordCount);
					fillDetailHref("#tbody");
				}
			});
		} else {
			fn_comm_ajax({
				url: "/ajaxf/frCstmrProposal/getProposalList.do",
				data: $("#sendForm2").serialize(),
				dataType: "json",
				success: function (data) {
					fn_comm_setList("#tbody2", data, "#listTemplate2", "#noListTemplate2", "#rowCount", ".tab2Paging");
					$("#rowCount").text(data.totalRecordCount);
					fillDetailHref("#tbody2");
				}
			});
		}
	};

	/************************************************************************
	 * board_list fn_linkPage 덮어쓰기 — sendForm1/2 페이징
	 ************************************************************************/
	window.fn_linkPage = function (pageNo) {
		$(activeForm() + " [name='pageNo']").val(pageNo);
		fn_list();
	};

	/************************************************************************
	 * board_list fn_viewPage 덮어쓰기 — 제안 상세 이동
	 ************************************************************************/
	window.fn_viewPage = function (DATA_SN) {
		$(activeForm() + " input:hidden[name=pDataSn]").val(DATA_SN);
		location.href =
			"/kotranews/cms/cstmrProposal/actionProposalDetail.do?" +
			encodeURI($(activeForm()).serialize());
	};

	/************************************************************************
	 * 페이지 추가: 제안하기
	 ************************************************************************/
	window.fn_regPage = function () {
		$(activeForm() + " input:hidden[name=pDataSn]").val("");
		var regUrl =
			"/kotranews/cms/cstmrProposal/actionProposalEdit.do?" +
			$(activeForm()).serialize();
		location.href = regUrl + "&pRetUrl=" + encodeURIComponent(regUrl);
	};

	$().ready(function () {
		if (!$("#contTab_line").length || !$("#sendForm1").length) return;

		/* 진행중/마감 탭 — 제안 목록 전용 */
		$(document).on("click.proposalTab", "[data-id=contTab] a:not(.on)", function () {
			var idx = $("[data-id=contTab] a").index($(this));

			$(this)
				.parents("[data-id=contTab]")
				.find("a")
				.removeClass("on")
				.attr({ "aria-selected": false, tabindex: "-1" })
				.removeAttr("title");
			$(this).addClass("on").attr({ "aria-selected": true, tabindex: "0", title: "선택됨" });
			$(".subTab_Cont").removeClass("on").hide().attr("hidden", true);
			$(".subTab_Cont:eq(" + idx + ")")
				.show()
				.addClass("on")
				.removeAttr("hidden");

			$("#sendForm1 [name=progress], #sendForm2 [name=progress]").val($(this).data("progress"));
			tabNum = getTabNum();
			$(activeForm() + " [name=pageNo]").val("1");
			fn_list();
		});

		/* board_list 의 viewCnt 는 #sendForm 기준이라 제안 폼에 맞게 재바인딩 */
		$(document)
			.off("change.proposalViewCnt", "[name=viewCnt]")
			.on("change.proposalViewCnt", "[name=viewCnt]", function () {
				var cntVal = $(this).val();
				if (!cntVal) return;
				tabNum = getTabNum();
				$(activeForm() + " [name=pageNo]").val("1");
				$(activeForm() + " [name=recordCountPerPage]").val(cntVal);
				fn_list();
			});

		$("#subTab_Cont_2").hide().attr("hidden", true);
		$("#subTab_Cont_1").show().removeAttr("hidden");
		$("#sendForm1 [name=progress]").val("onGoing");
		tabNum = 1;

		/* board_list ready 의 fn_list() 보다 뒤에 돌 수 있어, 초기 목록은 여기서 한 번 맞춤 */
		fn_list();
	});
})(window, jQuery);
