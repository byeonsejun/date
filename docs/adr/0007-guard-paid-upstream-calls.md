# ADR 0007: 유료 외부 API 호출을 BFF 에서 먼저 거른다

- Status: Accepted
- Date: 2026-12-01

## Context

ADR 0003 으로 외부 API 키는 서버(BFF)에만 두었다. 키는 숨겼지만, `/api/location`·`/api/weather`·`/api/restaurants` 는 로그인 없이 누구나 부를 수 있고, 요청 하나가 그대로 Google·OpenWeather 유료 호출 하나가 됐다.

2026-11-30 보안 점검에서 아래를 네트워크를 끊은 환경에서 재현했다.

- 서울과 상관없는 좌표(0,1 같은 값)로도 Geocoding·Places Text Search·OpenWeather 호출이 그대로 나갔다. "서울만 지원" 확인은 브라우저에서, 그것도 유료 Geocoding 을 한 번 부른 뒤에 하고 있었다.
- 사진 프록시는 아무 `photoReference` 나 받아 Google Place Photo 를 불렀고, 값을 조금씩 바꾸면 CDN 캐시도 매번 비껴갔다.
- `next.config.mjs` 의 이미지 허용 목록이 앱이 쓰지 않는 `lh3.googleusercontent.com`·`maps.googleapis.com` 전체를 열어 두어, 남의 이미지를 이 사이트의 이미지 최적화 비용으로 변환시킬 수 있었다.

## Decision

키를 쓰기 전에 서버에서 거른다. 공통 코드는 `src/server/upstream-guard.ts` 에 둔다.

1. **서비스 지역 밖은 부르지 않는다.** 서울을 덮는 사각형(여유 0.02°) 밖 좌표는 외부 호출 없이 끝낸다.
   - `/api/location`: 빈 `compound_code` 를 돌려준다. 웹과 RN 모두 이 값으로 "서울 밖" 안내를 띄우므로 화면 흐름은 그대로다.
   - `/api/restaurants`: 빈 목록.
   - `/api/weather`: 400. 날씨는 서울 구 좌표나 서울로 확인된 현재 위치로만 부르기 때문에 정상 사용에서는 나오지 않는다.
2. **좌표를 격자에 맞추고 재사용한다.** 위치 100m, 맛집 500m, 날씨 1km 칸으로 반올림하고, 반올림한 값으로 인스턴스 메모리에 캐시한다(위치 24시간, 맛집 1시간, 날씨 10분·예보 30분). RN 은 POST 를 써서 CDN 캐시를 못 타므로 메모리 캐시가 필요하다. GET 응답에는 같은 시간의 `s-maxage` 도 붙인다.
3. **사진은 서버가 내려준 것만 받는다.** 맛집 목록을 만들 때 `photoReference` 마다 HMAC 서명(`sig`)을 붙이고, 사진 프록시는 서명이 맞을 때만 Google 을 부른다. 서명 키는 이미 서버에만 있는 `GOOGLE_MAPS_SERVER_KEY` 에서 파생해서 환경 변수를 새로 만들지 않았다. 폭은 앱이 쓰는 250 만 받는다.
4. **이미지 허용 목록을 실제 쓰는 경로로 줄인다.** `openweathermap.org/img/wn/**` 하나만 남긴다.

## Consequences

- 공격자가 만들 수 있는 서로 다른 유료 호출의 수가 "서울 안 격자 칸 수"로 묶인다. 그 안에서도 같은 칸은 캐시가 받는다.
- 메모리 캐시는 인스턴스마다 따로라서 전체 호출 수의 절대 상한은 아니다. 지출의 마지막 상한은 코드 밖에 둔다.
  - Google Cloud: Geocoding·Places API 일일 할당량, 결제 예산 알림, 서버 키 API 제한
  - Vercel Firewall: `/api/*` 요청 제한 규칙
- 이전에 받아 둔 서명 없는 사진 주소는 403 이 된다. 목록을 다시 받으면 새 주소가 내려오므로 웹·RN 모두 다음 조회부터 정상이다.
- 격자 반올림 때문에 맛집 검색 중심이 최대 약 350m 움직인다. 검색 반경이 1km 라 추천 결과 차이는 작다.
