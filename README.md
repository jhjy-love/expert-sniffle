# Business Basecamp OS — 비즈니스 진단 브리프 (1:1 이메일 진단)

Business Basecamp OS 보너스 **「내 사업 1:1 이메일 진단 (1회)」**의 작성 웹페이지입니다.

- 저장소: https://github.com/jhjy-love/expert-sniffle (Business Basecamp OS · 1:1 이메일 진단 브리프)
- 즉시 접속 URL (GitHub 저장소 → jsDelivr CDN): https://cdn.jsdelivr.net/gh/jhjy-love/expert-sniffle@main/index.html
- GitHub Pages URL (저장소 Settings → Pages → Deploy from a branch → `main` / `/ (root)` 저장 시): https://jhjy-love.github.io/expert-sniffle/
- 구성: `index.html` · `styles.css` · `app.js` · `fonts/PretendardVariable.woff2` · `favicon.svg` · `og.png`
- 별도 빌드·서버 없이 정적 파일 그대로 GitHub Pages에서 동작합니다.

## 질문 구조 (작성 시트 PART 1~5 그대로)

1. **PART 1. 지금 하는 사업 기본 정보** — 1-0 브랜드·사업명 / 1-1 사업 형태 / 1-2 한 줄 설명 / 1-3 단계 / 1-4 판매 채널 / 1-5 인원
2. **PART 2. 핵심 숫자** — 2-0 생존계산기 `요약 복사` 붙여넣기(자동 입력) / 2-1 판매가 / 2-2 원가 / 2-3 수수료율 / 2-4 월 고정비 / 2-5 월 광고비 / 2-6 평균 매출·주문 수 / 2-7 월별 기록 / 2-8 원하는 순수익
   - 실시간 자동 계산: 건당 남는 돈(공헌이익) · 마진율 · 본전 판매 개수 · 목표 순수익까지 필요한 판매 개수
3. **PART 3. 지금 어디가 막혔는가** — 3-1 상품 / 3-2 전환 / 3-3 트래픽 (체크 + 짧은 서술)
4. **PART 4. 제일 급한 고민과 원하는 결과** — 4-1 1순위 / 4-2 30일 뒤 모습 / 4-3 안 통했던 시도
5. **PART 5. 답장 받을 곳과 참고 링크** — 5-1 이메일 / 5-2 이름 / 5-3 참고 링크 / 5-4 추가 메모

## 기능

- 브라우저 `localStorage` 자동 임시저장 (새로고침 후 이어서 작성)
- PC(1024px+): 좌측 작성 패널 + 우측 실시간 「내 비즈니스 진단 브리프」 프리뷰 (완성도 0→100%)
- 모바일: 하단 「내 브리프 미리보기」 시트
- 완료 화면: 접수 번호 `BC-YYYYMMDD-XXXX` · 전체 복사 · `mailto:` 메일 열기 · `.txt` / `.html` 저장 · 인쇄/PDF
- 2-0 생존계산기 요약 붙여넣기 → 판매가·원가·수수료·고정비·광고비·목표 순수익 자동 추출

## CONFIG (app.js 상단)

```js
const CONFIG = {
  brand: "Business Basecamp",
  product: "BASECAMP OS",
  recipientEmail: "ijj9876659@gmail.com", // mailto 수신 주소 (화면 문구에는 표시하지 않음)
  submitEndpoint: "",                     // Apps Script Web App 등 POST 엔드포인트. 넣으면 「온라인으로 바로 제출」 버튼 활성화
  storageKey: "basecamp.diagnosis.draft.v1",
  timeZone: "Asia/Seoul"
};
```

`submitEndpoint`에 Apps Script Web App URL을 넣으면 완료 화면에 「온라인으로 바로 제출」 버튼이 나타나고,
아래 JSON을 `text/plain` POST로 보냅니다.

```json
{ "receipt": "BC-20261230-XXXX", "completedAt": 0, "completedAtText": "2026. 12. 30.", "completeness": 100, "answers": {}, "unknown": {}, "text": "..." }
```

운영자용 부록(회신 프레임워크)은 웹페이지에 포함하지 않았습니다.
