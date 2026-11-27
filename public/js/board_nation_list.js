/*
 * 국가지역정보 항목리스트 (__news_page8_33_국가지역정보_항목리스트).
 * board_list.js 보다 뒤에 로드. print/kakao/bookmark 는 layout_common 에 있음.
 * board_nation.js(목록·상세) 와 fn_nationPdfDown/fn_nationIemPdfDown/fn_searchReset 이 달라 별도 파일.
 */
$().ready(function() {
	
	//지역 선택
 	$(document).on('click', '[name=pRegnCd]', function(){
 		var ck = "";
        if("false" == "true") ck = "checked";
 		$("#natArea").html('');
 		
 		var val =$(this).val();
 		
 		if(val == ''){
 			$(".natArea").css("display","none");
 			return;
 		}
 		
 	    fn_comm_ajax({
			url: "/ajaxf/frNation/getNationCodeList.do",
			data: {"cd" : val},
			dataType: "json",
 	      	async : false,
			success: function (data) {
				if(null != data){
                	$(".natArea").css("display","block");
                	
                    var html = '';
                    for(var idx=0; idx<data.length; idx++){
 	                   	var ck = "";
 	                   	
 	                   	if("418" == data[idx].UN_NAT_CD){
 	                   		ck = "checked";
 	                   	}
 	                   	html += '<li>';
 	                   	html += '<span class="inp_r">';
 	                   	html += '<input type="radio" name="pNatCd" id="nat'+data[idx].UN_NAT_CD+'" value="'+data[idx].UN_NAT_CD+'" '+ck+'>';
 	                   	html += '<label for="nat'+data[idx].UN_NAT_CD+'">' + data[idx].UNTY_NAT_NAME + '</label>';
 	                   	html += '</span>';
 	                   	html += '</li>';
                    }
                    
                    $(html).appendTo($("#natArea"));
                }
 	       }
 	    });
 	});

 	$("[name=pRegnCd]:checked").trigger('click');
 	fn_iemList();
});

/************************************************************************
함수명 : fn_searchReset
설 명 : 검색조건 리셋 
인 자 : 
작성자 : [대외경제정보 통합 플랫폼] 포털파트
 수정일              수정자                                   수정내용
----------  ---------------------   ------------------
2021-03-12  [대외경제정보 통합 플랫폼]      최초 생성
************************************************************************/

function fn_searchReset(){
	$("#sendForm").each(function(){
        this.reset();
    });
	$(".natArea").css("display","none");
}
/************************************************************************
함수명 : fn_flagList
설 명 : 국가 리스트 조회
인 자 : 
작성자 : [대외경제정보 통합 플랫폼] 포털파트
 수정일              수정자                                   수정내용
----------  ---------------------   ------------------
2021-03-12  [대외경제정보 통합 플랫폼]      최초 생성
************************************************************************/
function fn_iemList(){
	$("#tbody").empty();
	
	if($("[name=pRegnCd]:checked").length < 1){
		alert("대륙을 선택해주세요");
		return false;
	}
	
	if($("[name=pNatCd]:checked").length < 1){
		alert("국가를 선택해주세요");
		return false;
	}
	
	var htmlObj ="";
	$(".view_country_overview").remove();
	fn_comm_ajax({
		url : "/ajaxf/frNation/getNationIemList.do",
        data : $("#sendForm").serialize(),
        dataType : "json",
        async : false,
        success : function(data) {
        	
	        if(data.bsicInfo != null && data.bsicInfo != ""){
	        	$("#sendForm input:hidden[name=chkNatSn]").val(data.bsicInfo.UN_NAT_CD);
        		htmlObj += '<div class="view_country_overview"><div class="list_Item"><div class="country on"><p class="nation"><b>'+ data.bsicInfo.NAT_NAME +'</b></p></div>';
        		htmlObj += '<div class="info_list" style="display:block"><div class="flag"><img src="/ajaxa/fileCpnt/fileView.do?gbn=c01&natSn='+data.bsicInfo.NAT_SN+'" alt="'+data.bsicInfo.NAT_NAME+' 국기" alt=""></div>';
        		htmlObj += '<dl><dt>인구</dt>';
        		htmlObj += '<dd>'+data.bsicInfo.POPLTN_NMPR_CNT+' 명 [자료원 : '+data.bsicInfo.POPLTN_NMPR_CNT_ARCV_CN+ ']</dd>';
        		htmlObj += '<dt>면적</dt><dd>'+data.bsicInfo.NAT_AR +'㎢  [자료원 : '+data.bsicInfo.NAT_AR_ARCV_CN+']</dd>';     		
          		if(data.bsicInfo.CPTCTY_NAME == 'null' || data.bsicInfo.CPTCTY_NAME == 'NULL' || data.bsicInfo.CPTCTY_NAME == null){
          			htmlObj += '<dt>수도</dt><dd></dd>';
          		} else {
          			htmlObj += '<dt>수도</dt><dd>'+data.bsicInfo.CPTCTY_NAME+'</dd>';
          		}
				htmlObj += '<dt>언어</dt><dd>'+data.bsicInfo.LANG_NAME+'</dd>';
				htmlObj += '<dt>화폐</dt><dd>'+data.bsicInfo.CRNCY_NAME+'</dd></dl></div></div></div>';
				
				$(htmlObj).insertBefore($(".typeAreaInfoList"));
        	}
        	fn_comm_setList("#tbody", data, "#listTemplate", "#noListTemplate", "#rowCount", ".pagination");
        	fn_setCtgyList(data);
        }
   	});
}

/************************************************************************
함수명 : fn_setCtgyList
설 명 : 3DEP 카테고리 세팅 및 1DEP 칼럼 병합
인 자 : data(게시물 리스트)
작성자 : [대외경제정보 통합 플랫폼] 포털파트
수정일              수정자                                   수정내용
----------  ---------------------   ------------------
2021-03-12  [대외경제정보 통합 플랫폼]      최초 생성
************************************************************************/
function fn_setCtgyList(data){
	if(null != data.dataList && '' != data.dataList){
		var cnt = 1;
		for(var idx=data.dataList.length -1; idx>= 0; idx--){
			var ctgyList = data.dataList[idx].ctgyList;
			var cmmnCtgrySn = data.dataList[idx].CMMN_CTGRY_SN;
			var sortSn = data.dataList[idx].SORT_SN;
			var dataLength =  data.dataList.length;
			var prevSortSn = "";
			
			if(!idx == 0){
				prevSortSn = data.dataList[idx-1].SORT_SN;
			}else{
				prevSortSn = "99";
			}
			
			//3dep 데이터 세팅
			if(null != ctgyList && '' != ctgyList){
				var obj = '';
				
				for(var idx2=0; idx2<ctgyList.length; idx2++){
					obj += '<a href="javascript:void(0)" target="_self" onclick="fn_viewCtgy('+sortSn+','+data.dataList[idx].CMMN_CTGRY_SN+','+ctgyList[idx2].CMMN_CTGRY_SN+')">'+ctgyList[idx2].CMMN_CTGRY_NAME;
					obj += '</a>&nbsp;';
					if(idx2==(ctgyList.length-1) && cmmnCtgrySn == '411'){
						var paramRegnCd = $("[name=pRegnCd]:checked").val();
						var paramNatCd = $("[name=pNatCd]:checked").val();
						if('Y' == 'Y' || data.EtcYn == 'Y'){
							obj += '<a href="javascript:void(0)" target="_self" onclick="window.open(\'/dream/cms/com/index.do?MENU_ID=4030&pRegnCd='+paramRegnCd+'&pNatCd='+paramNatCd+'\')">품목별 인증정보';
							obj += '</a>&nbsp;';							
						} 
					}
				}
				
				$(obj).appendTo($("#tbody tr[data-idno="+cmmnCtgrySn+"]").find('.subLv3'));
			}
			
			//1dep 칼럼 병합
			if(sortSn == prevSortSn){
				$("#tbody th[data-idno="+sortSn+"_"+cmmnCtgrySn+"]").remove();
				cnt = cnt + 1;
			}else{
				$("#tbody th[data-idno="+sortSn+"_"+cmmnCtgrySn+"]").attr("rowspan", cnt);
				cnt = 1;
			}
		}
	}
}

/************************************************************************
함수명 : fn_view
설 명 : 상세페이지 이동
인 자 : uperCd, ctgySn
작성자 : [대외경제정보 통합 플랫폼] 포털파트
수정일              수정자                                   수정내용
----------  ---------------------   ------------------
2021-03-12  [대외경제정보 통합 플랫폼]      최초 생성
************************************************************************/
function fn_view(uperCd, ctgySn){
	$("#sendForm [name=uperCd]").val(uperCd);	
	$("#sendForm [name=ctgySn]").val(ctgySn);
	
	location.href = "/kotranews/cms/nation/actionNatIemDetail.do?" + $("#sendForm").serialize();
}

/************************************************************************
함수명 : fn_viewCtgy
설 명 : 상세페이지 (선택카테고리)이동
인 자 : uperCd, ctgySn, lowerCtgySn
작성자 : [대외경제정보 통합 플랫폼] 포털파트
수정일              수정자                                   수정내용
----------  ---------------------   ------------------
2021-03-12  [대외경제정보 통합 플랫폼]      최초 생성
************************************************************************/
function fn_viewCtgy(uperCd, ctgySn, lowerCtgySn){
	$("#sendForm [name=uperCd]").val(uperCd);	
	$("#sendForm [name=ctgySn]").val(ctgySn);
	$("#sendForm [name=lowerCtgySn]").val(lowerCtgySn);
	location.href = "/kotranews/cms/nation/actionNatIemDetail.do?" + $("#sendForm").serialize();
}

/************************************************************************
함수명 : fn_nationPdfDown
설 명 : 국가정보 PDF 다운로드 
인 자 : -
작성자 : [대외경제정보 통합 플랫폼] 포털파트
 수정일              수정자                                   수정내용
----------  ---------------------   ------------------
2021-03-15  [대외경제정보 통합 플랫폼]      최초 생성
************************************************************************/
function fn_nationPdfDown(){
	var chkNatSn = $("#sendForm input:hidden[name=chkNatSn]").val();
	//location.href = "/ajaxa/frNation/nationPdfDown.do?chkNatSn=" + chkNatSn;
	var pUrl = "/ajaxa/frNation/nationPdfDown.do?chkNatSn=" + chkNatSn;
	
	var pFilename = $("label[for='nat"+$("[name=pNatCd]:checked").val()+"']").text() + ".pdf";
	
	fn_filedown_progress(pUrl, pFilename);
}

/************************************************************************
함수명 : fn_nationIemPdfDown
설 명 : 국가정보 PDF 다운로드 
인 자 : -
작성자 : [대외경제정보 통합 플랫폼] 포털파트
 수정일              수정자                                   수정내용
----------  ---------------------   ------------------
2021-03-15  [대외경제정보 통합 플랫폼]      최초 생성
************************************************************************/
function fn_nationIemPdfDown(){
	
	if($("[name=iemChk]:checked").length < 1){
		alert('항목을 선택하세요.');
		return;
	}
	
	//location.href = "/ajaxa/frNation/nationIemPdfDown.do?"+ $("#sendForm").serialize();
	 
	var pUrl = "/ajaxa/frNation/nationIemPdfDown.do?"+ $("#sendForm").serialize();
	
	var pFilename = "";
	 
	if($("[name=iemChk]:checked").length > 1){
		pFilename = $("label[for='nat"+$("[name=pNatCd]:checked").val()+"']").text() + "_국가정보_항목.zip";
	}else if ($("[name=iemChk]:checked").length == 1){
		pFilename = $("label[for='nat"+$("[name=pNatCd]:checked").val()+"']").text()+ " [" + $("label[for='"+$("[name=iemChk]:checked").attr('id')+"']").text() +"].pdf";
	}
	
	fn_filedown_progress(pUrl, pFilename);
}

/************************************************************************
함수명 : isWithin5Days
설 명 : update 아이콘 표시 5일동안
인 자 : updtDt(수정일)
작성자 : [대외경제정보 통합 플랫폼] 포털파트
 수정일              수정자                                   수정내용
----------  ---------------------   ------------------
2026-06-12  [대외경제정보 통합 플랫폼]      최초 생성
************************************************************************/
function isWithin5Days(updtDt){
	
	if(!updtDt) return false;
	
	var updt = new Date(Number(updtDt)); //타임스탬프 밀리초 -> Date
	var now = new Date();
	now.setHours(0,0,0,0);
	updt.setHours(0,0,0,0);
	var diffDays = (now - updt) / (1000 * 60 * 60 * 24);
	
	return diffDays >=0 && diffDays <=4;  // 5일까지 표시
}
