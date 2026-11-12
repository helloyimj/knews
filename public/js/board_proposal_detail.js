/*
 * 고객조사제안 상세 (__news_page18_고객조사제안상세.html)
 * /ajaxf/frCstmrProposal, /kotranews/cms/cstmrProposal 경로는 원본과 같다.
 *
 * board_list.js → board_detail.js 보다 뒤에 로드해
 * fn_getLikeInfo / fn_listPage / fn_prev / fn_next 를 제안용으로 덮어쓰고,
 * .likeBtn 공감 UI 등 페이지 추가분만 여기에 둔다.
 */
(function (window, $) {
	"use strict";

	function isProposalDetailPage() {
		return $(".inquiry_view").length > 0 && $("#sendForm input:hidden[name=pDataSn]").length > 0;
	}

	/************************************************************************
	 * board_detail fn_getLikeInfo 덮어쓰기 — 제안 공감 API
	 ************************************************************************/
	window.fn_getLikeInfo = function () {
		fn_comm_ajax({
			url: "/ajaxf/frCstmrProposal/getProposalSympathyInfo.do",
			data: $("#sendForm").serialize(),
			dataType: "json",
			success: function (data) {
				if (data == null) return;
				$(".add_sympathy").empty();
				var obj = "<ul>";
				for (var idx = 0; idx < data.length; idx++) {
					var classNm = "sym_ok";
					var useGbn = data[idx].USE_GBN == "Y" ? "on" : "";
					obj += "<li>";
					obj +=
						'<button type="button" class="likeBtn ' +
						classNm +
						" " +
						useGbn +
						'">공감</button>';
					obj += '<span class="num">' + data[idx].GBN_CNT + "</span>";
					obj += "</li>";
				}
				obj += "</ul>";
				$(obj).appendTo($(".add_sympathy"));
			}
		});
	};

	/************************************************************************
	 * board_detail fn_listPage 덮어쓰기
	 ************************************************************************/
	window.fn_listPage = function () {
		var CONTENTS_NO = $("[name=CONTENTS_NO]").val();
		location.href =
			"/kotranews/cms/com/index.do?CONTENTS_NO=" +
			CONTENTS_NO +
			"&" +
			$("#sendForm").serialize();
	};

	/************************************************************************
	 * board_detail fn_prev / fn_next 덮어쓰기 — 제안 상세 URL
	 ************************************************************************/
	window.fn_prev = function () {
		$("#sendForm input:hidden[name=pDataSn]").val(
			$("#sendForm input:hidden[name=PREV_DATA_SN]").val()
		);
		location.href =
			"/kotranews/cms/cstmrProposal/actionProposalDetail.do?" +
			encodeURI($("#sendForm").serialize());
	};

	window.fn_next = function () {
		$("#sendForm input:hidden[name=pDataSn]").val(
			$("#sendForm input:hidden[name=NEXT_DATA_SN]").val()
		);
		location.href =
			"/kotranews/cms/cstmrProposal/actionProposalDetail.do?" +
			encodeURI($("#sendForm").serialize());
	};

	$().ready(function () {
		if (!isProposalDetailPage()) return;

		/* 페이지 추가: 제안 공감 버튼 (.likeBtn) — 뉴스 .btn_sym 과 별개 */
		$(document).on("click.proposalLike", ".likeBtn", function () {
			fn_comm_ajax({
				url: "/ajaxf/frCstmrProposal/saveProposalSympathyInfo.do",
				data: "pDataSn=" + $("#sendForm input:hidden[name=pDataSn]").val(),
				dataType: "json",
				success: function (data) {
					if (data != null) {
						if (data.RESULT == "SUCCESS") {
							fn_getLikeInfo();
						}
					} else {
						alert("저장에 실패했습니다.");
					}
				}
			});
		});

		/* 초기 공감 조회는 board_detail ready 의 fn_getLikeInfo() 가 오버라이드본을 호출 */
	});
})(window, jQuery);
