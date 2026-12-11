/*
 * 해외인증정보(MENU_ID=210) 페이지 전용.
 * 목록/상세 공통 로직은 board_list.js / board_detail.js.
 */
(function (window, $) {
	"use strict";

	window.commonUserInfo = window.commonUserInfo || {
		isLogin: false,
		seq: "",
		name: "",
		flag: "U"
	};

	window.fn_fileDownEtc = function (obj) {
		var pUrl = "/ajaxa/fileCpnt/fileDown.do?gbn=" + $(obj).data("gbn") + "&nttSn=" + $("#sendForm [name=pNttSn]").val();
		var pFilename = $(obj).data("filename");
		fn_filedown_progress(pUrl, pFilename);
	};

	$(function () {
		$(document).on("click", ".aiChatImg.ai-chatbot a", function (e) {
			e.preventDefault();
			var url = $(this).attr("href");
			var width = 500;
			var height = 750;
			var left = (screen.width - width) / 2;
			var top = (screen.height - height) / 2;
			var windowFeatures =
				"width=" + width + ",height=" + height + ",left=" + left + ",top=" + top + ",resizable=yes,scrollbars=yes";

			fn_comm_ajax({
				url: "/ajaxf/frNews/insertChatbotClickHist.do",
				data: { CHATBOT_GBN_CD: "CHATBOT_CERT_TBT" },
				dataType: "json",
				success: function (data) {
					if (data != null && data.RESULT === "LOGIN_REQUIRED") {
						alert("로그인이 필요합니다.");
						location.href = "https://www.kotra.or.kr/membership/membershipLoginForm.do?siteName=kn";
						return;
					}
					var params =
						"/chat.do?id=" +
						encodeURIComponent(window.commonUserInfo.seq) +
						"&nm=" +
						encodeURIComponent(window.commonUserInfo.name) +
						"&flag=" +
						window.commonUserInfo.flag;
					window.open(url + params, "_blank", windowFeatures);
				}
			});
		});
	});
})(window, jQuery);
