# MMK 부동산 통계

이 저장소의 GitHub Pages에서 지역별 부동산 통계를 제공합니다. 저장소 소유자와 권한을 부여받은 사람만 원본 파일을 수정할 수 있습니다.

## 구성

- `index.html`, `style.css`, `app.js`는 화면과 조회 기능입니다.
- `explorer.js`, `explorer.css`는 지표 비교 그래프와 선택 지표 표입니다. 지표와 지역을 각각 추가하고 최대 12개까지 비교할 수 있습니다.
- `reb-prices.json`은 한국부동산원의 평균 매매·전세가격과 아파트 가격지수를 지역별 월별로 정리한 자료입니다. 금액 단위는 만원입니다.
- `prices.json`은 월별 매매·전세·월세 변동률과 전세가율·전환율·금리 자료입니다.
- `supply.json`은 인허가·착공·준공·분양, `unsold-snapshot.json`은 미분양 자료입니다.
- `population-map.json`, `population-history.json`, `province-boundaries.json`은 인구 및 지도 자료입니다.
- `official.json`은 연간 공동주택 공시가격 변동률과 일부 지역의 공개 평균 공시가격입니다. 평균 금액의 단위는 만원입니다.

## 관리

비교 그래프의 기준 100은 선택 기간 내 각 지표의 첫 0이 아닌 관측값을 기준으로 계산합니다. 변동률은 %로 표시합니다. 원래 단위 보기에서는 단위별 축을 사용합니다. 자료가 없는 월은 연결하지 않습니다. 연간 공시가격 자료는 해당 연도 1월 위치에 표시합니다.

평균가격은 조사 표본의 가격 수준이며 개별 실거래가와 다릅니다. 인허가 등 월간 공급량은 연중 누계의 월별 차이로 계산합니다. 지역별 자료 범위와 최신 월은 지표마다 다릅니다.

GitHub에서 파일을 수정하고 커밋하면 Pages가 다시 배포됩니다. 화면은 저장된 통계 스냅샷을 사용합니다. 정부 자료의 자동 수집이나 원본 사이트와의 자동 동기화는 설정되어 있지 않습니다. 메모는 브라우저별 로컬 저장소에 보관됩니다.

공개 업데이트 기록은 [notes.json](notes.json)을 GitHub에서 편집해 관리합니다. 배열에 다음 형식으로 기록을 추가합니다.

```json
[
  {"region":"서울","date":"2026-12-19","text":"서울 지역 통계 확인 기록"}
]
```

지역 이름은 전국 또는 화면에 표시되는 지역명과 일치해야 합니다. 공개 기록은 방문자가 읽을 수 있으며 저장소에 쓰기 권한이 있는 사람만 원본을 변경할 수 있습니다.

## 출처

[한국부동산원 전국주택가격동향조사 월간 시계열 통계표](https://www.reb.or.kr/r-one/portal/bbs/rpt/selectBulletinPage.do?bbCd=RPT&seq=3267)의 2026년 11월 원본 통계표에서 평균가격 및 가격지수를 추출했습니다. 지역명은 기존 대시보드의 지역과 대응되는 경우만 수록했습니다.

공급·미분양은 국토교통 통계누리, 가격 변동률과 전세가율은 한국부동산원 R-ONE, 인구는 행정안전부 주민등록 인구통계입니다. 기존 공개 대시보드(https://housing-permits-kr-2007.thebe2ng.chatgpt.site/)에 공개된 통계 스냅샷을 이전했습니다.

공시가격 변동률 2007~2022는 [한국부동산연구원](https://kreri.re.kr/42/?bmode=view&idx=13266915)의 국토교통부 연차보고서 정리 자료입니다. 2023~2026은 국토교통부 결정·공시 발표 자료를 사용했습니다. [2023](https://www.aurum.re.kr/Research/PostView.aspx?mm=1&pid=28316&ss=1) · [2024](https://aptsau.com/인사이틋/c-16695) · [2025](https://gonggam.korea.kr/newsContentView.es?b_list=10&code_cd=&content=NC002&mid=a12700000000&nPage=22&news_id=25c08e2b-2460-4063-a86e-774bc5421f39&section_id=NCCD_PUBLISH) · [2026](https://www.korea.kr/multi/visualNewsView.do?newsId=148963738).

일부 평균 공시가격 금액은 [2023 서울](https://www.krihs.re.kr/galleryPdfView.es?bid=0024&list_no=30020&seq=1), [2024](https://www.mt.co.kr/estate/2024/04/30/2024042923213812007), [2026](https://www.yna.co.kr/view/AKR20260429057051003) 공개 발표 보도를 참고했습니다. 없는 금액은 추정하지 않습니다.

지도 경계는 통계청 SGIS, [vuski/admdongkor](https://github.com/vuski/admdongkor), [DevMinGeonPark/mapcn-kr](https://github.com/DevMinGeonPark/mapcn-kr)의 가공 자료이며 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 출처표시 조건을 따릅니다. 시군구 단위로 통합·단순화된 경계를 사용합니다.
