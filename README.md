## 1) 프로젝트 소개 (Project Overview)

![CI](https://img.shields.io/github/actions/workflow/status/byeonsejun/date/ci.yml?branch=main&label=CI)
![Lighthouse](https://img.shields.io/badge/Lighthouse%20mobile-91-brightgreen)
![License](https://img.shields.io/badge/license-MIT-blue)
![Tech](https://img.shields.io/badge/Next.js-16%20App%20Router-black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6)

**서울 데이트 의사결정을 "날씨 × 위치 × 장소 데이터"로 압축한, 지도 중심 실시간 추천 플랫폼입니다.**

이 프로젝트는 단순 정보 나열이 아니라, 사용자의 **현재 위치/선택한 자치구**를 기준으로 날씨·데이트 스팟·맛집을 한 화면에서 연결해 **즉시 행동 가능한 선택지**를 제공하도록 설계했습니다.  
핵심은 "정보 조회"가 아니라 **결정 피로를 줄이는 UX 흐름**입니다.

- 위치 동의/거부 흐름과 서울 외 지역 예외 처리
- 구 단위 필터링 + 지도 마커 인터랙션(클러스터링 포함)
- 고른 날의 날씨 예보 · 거리 · 정보량으로 점수를 매겨 3곳을 추천하고, 왜 추천하는지 카드에 표시
- **한/영/일/중 4개 언어 다국어(i18n)** — UI 문구부터 서울 전역 POI 이름(공원·문화공간·두드림길)까지 번역, 언어별 지도·날씨·맛집 응답 ([다국어 섹션](#4-다국어-internationalization))
- 반응형 웹으로 데스크톱/태블릿/모바일 대응(디바이스별 지도 렌더 최적화) + 동일 서비스를 RN 네이티브 앱으로 확장

### 🧭 아키텍처 다이어그램

```mermaid
flowchart LR
  User["User"]
  Browser["Browser / Client Components"]
  NextApp["Next.js App Router"]
  Route["/app/api/* Route Handlers"]
  OpenWeather["OpenWeather API"]
  GoogleMaps["Google Maps API"]
  DataJSON["data/*.json"]
  Zustand["Zustand Store"]
  MapUI["Map UI"]
  WeatherUI["Weather UI"]
  RecommendUI["Recommend UI"]

  User -->|"위치 동의/구 선택"| Browser
  Browser --> NextApp
  NextApp -->|BFF 호출| Route
  Route --> OpenWeather
  Route --> GoogleMaps
  NextApp --> DataJSON
  NextApp --> Zustand
  Zustand --> MapUI
  Zustand --> WeatherUI
  Zustand --> RecommendUI
```

### 🔄 데이터/상태 시퀀스

```mermaid
sequenceDiagram
  participant U as User
  participant C as Client(UI)
  participant S as Zustand
  participant A as /api (BFF)
  participant W as OpenWeather
  participant G as Google APIs

  U->>C: 위치 동의 또는 자치구 선택
  C->>S: location 상태 업데이트
  C->>A: 날씨/지오코딩/식당 요청
  A->>W: weather, forecast 조회
  A->>G: geocoding, places 조회
  W-->>A: 날씨 데이터 반환
  G-->>A: 장소/주소 데이터 반환
  A-->>C: 가공된 응답 반환
  C->>S: 위치 · 선택한 마커 반영 (응답은 SWR 캐시)
  S-->>C: Map/Weather/Recommend 동기 렌더
```

### 🔗 Links

- Live Demo: [https://date-eight-navy.vercel.app/](https://date-eight-navy.vercel.app/)
- Project Repository: [https://github.com/byeonsejun/date/tree/d0d4b60e4ecf717acd052406ba370e50874cf08c](https://github.com/byeonsejun/date/tree/d0d4b60e4ecf717acd052406ba370e50874cf08c)

### 권장 환경

- 브라우저: **Chrome** 권장 (Google Maps WebGL·지도 인터랙션 기준)
- 데스크톱: **1024px 이상**에서 3D(Vector) 지도 + 사용법 가이드 등 전체 기능 제공
- 모바일/태블릿: **반응형 레이아웃** 지원. WebGL 안정성을 위해 1024px 미만에서는 2D(Raster) 지도로 동작

### 🚀 Run Locally

패키지 매니저: `npm`  
권장 Node 버전: `.nvmrc` 기준 `20` (최소 `>=18.17`)

```bash
npm install
npm run dev
```

> 개발 서버는 Turbopack의 Route Handler 컴파일 이슈(`ComponentMod.handler is not a function`로 인한 `/api/*` 500)를 피하기 위해 `next dev --webpack`로 고정되어 있습니다.

#### Environment Variables

`.env.local`에 아래 키를 설정해야 합니다.

- `WEATHER_API_KEY` (서버 전용)
- `GOOGLE_MAPS_SERVER_KEY` (서버 전용)
- `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` (클라이언트 지도 SDK용)
- `NEXT_PUBLIC_GOOGLE_MAPS_ID`

#### Security

- `.env.local`은 **Git에 커밋하지 마세요.** (이미 `.gitignore`에 포함되어 있어야 합니다.)
- API 키·`mapId` 값은 **공개 저장소·스크린샷·이슈 본문**에 노출하지 마세요.
- 서버 전용 키(`WEATHER_API_KEY`, `GOOGLE_MAPS_SERVER_KEY`)는 **도메인/IP 제한**을 적용하고, 클라이언트 키는 **HTTP referrer 제한**을 반드시 설정하세요.
- `/api/*` 는 로그인 없이 열려 있어서, 서울 밖 좌표는 외부 호출 없이 끝내고 좌표를 격자 단위로 캐시하며 맛집 사진은 서버가 서명한 참조값만 받습니다([ADR 0007](docs/adr/0007-guard-paid-upstream-calls.md)). 지출의 최종 상한은 Google Cloud 할당량·예산 알림과 Vercel Firewall 요청 제한으로 함께 걸어 두세요.

### 📸 스크린샷 가이드

데스크톱 메인/지역변경/추천식당 동작과 모바일·태블릿 뷰포트 캡처를 README에 표시합니다.

```text
docs/images/
├─ 01-hero.png
├─ 02-location-change.mp4      # 지역 변경 동작
├─ 03-weather-recommend.mp4    # 날씨 탭에 따라 바뀌는 추천
├─ 05-culture-spot-detail.mp4  # 문화공간 마커 · 상세 팝업
├─ 06-restaurants.mp4          # 추천 식당 · 맛집 연동
├─ mobile-iphone12-home.png    # iPhone 12 (390×844)
└─ mobile-ipadmini-home.png    # iPad mini (768×1024)
```

![메인 진입](docs/images/01-hero.png)

[지역 변경 동작 영상 (mp4)](docs/images/02-location-change.mp4)

[날씨 탭에 따라 바뀌는 추천 영상 (mp4)](docs/images/03-weather-recommend.mp4)

[문화공간 상세 팝업 영상 (mp4)](docs/images/05-culture-spot-detail.mp4)

[추천 식당 · 맛집 연동 영상 (mp4)](docs/images/06-restaurants.mp4)

모바일/태블릿 뷰포트 캡처:

- iPhone 12 (Home): [mobile-iphone12-home.png](docs/images/mobile-iphone12-home.png)
- iPad mini (Home): [mobile-ipadmini-home.png](docs/images/mobile-ipadmini-home.png)

---

## 2) 기술 스택 및 도입 배경 (Tech Stack & Why)

- **Next.js 16 (App Router)**  
  서버 컴포넌트와 클라이언트 컴포넌트를 분리해, 데이터 로딩(Header/정적 데이터)과 인터랙션(Map/Weather)을 책임 분리하기 위해 도입.
- **Route Handlers (`/app/api/*`)**  
  외부 API 키 노출 및 CORS 이슈를 줄이기 위해 BFF 형태의 서버 프록시 계층을 구성.
- **Zustand**  
  지도/마커/위치/추천 데이터처럼 전역에서 얕고 빠르게 공유해야 하는 상태를 보일러플레이트 최소화로 관리하기 위해 선택.
- **SWR**  
  클라이언트 fetch 정책을 중앙에서 통제하고, 재검증 전략을 단순화해 예측 가능한 데이터 패칭 경험을 확보.
- **Google Maps JS API (WebGL Vector + mapId)**  
  데스크톱에서는 3D/틸트/밀도 높은 인터랙션으로 몰입형 탐색을, 모바일/태블릿(1024px 미만)에서는 WebGL 실패(Vector→Raster fallback)를 막기 위해 2D 지도로 분기.
- **OpenWeather API**  
  추천 경험에 시간성(현재/예보)을 결합해 "오늘 갈 만한 장소"라는 맥락 기반 추천을 강화.
- **Tailwind CSS**  
  빠른 UI 실험과 컴포넌트 단위 스타일 캡슐화, 그리고 반응형 레이아웃(모바일 스크롤/푸터 래핑 등)을 위해 유틸리티 퍼스트 방식 채택.
- **i18next + react-i18next**  
  한/영/일/중 UI 문구 번역과 런타임 언어 전환을 위해 도입. 선택 언어는 `localStorage`에 persist하고 `<html lang>`에 반영해, CJK 본문 폰트(Noto Sans JP/SC)를 언어별로 전환.
- **TypeScript + zod**  
  외부 API(OpenWeather/Google Places/Geocode) 응답을 타입과 런타임 스키마로 함께 검증해 안정성을 강화.
- **Vitest + Testing Library**  
  유틸/스토어/훅 단위 테스트로 회귀를 방지하고, Husky + lint-staged로 커밋 전 품질 게이트를 적용.

---

## 3) 아키텍처 및 폴더 구조 (Architecture)

### 폴더 구조 (요약)

```text
portfolio-next/
├─ data/                      # 공원/문화공간/두드림길 원천 데이터(JSON)
├─ src/
│  ├─ app/
│  │  ├─ api/                 # weather/location/restaurants/places route handlers (.ts)
│  │  ├─ statistics/          # 통계 라우트(현재 홈으로 redirect)
│  │  ├─ layout.tsx
│  │  └─ page.tsx
│  ├─ components/             # UI/지도/날씨/추천 컴포넌트 (.tsx)
│  │  ├─ map/                 # 지도 · 마커 · 상세 팝업 · 카메라 이동
│  │  └─ ui/                  # 셀렉트, 모달, 공통 UI
│  ├─ constants/              # 자치구 목록
│  ├─ context/                # SWRConfig
│  ├─ hooks/                  # useWeather, usePlaces, useRestaurants, useCurrentLocation
│  ├─ recommend/              # 추천: 거르기 · 날씨표 · 점수
│  ├─ service/                # 외부/로컬 데이터 접근, 장소 변환(place.ts)
│  ├─ stores/                 # Zustand 전역 상태(도메인 슬라이스)
│  ├─ types/                  # 외부 API · 장소 · 날씨 타입
│  ├─ utils/                  # 마커 묶기(spot.ts), 위치 해석(geo.ts), 공통 유틸
│  └─ proxy.ts                # /api CORS 정책
└─ public/
```

### 설계 포인트

- **UI vs 비즈니스 로직 분리**  
  `components`는 표현/인터랙션에 집중, `hooks/*`와 `service/*`가 데이터 가공/흐름 제어를 담당.
- **BFF 패턴으로 외부 API 추상화**  
  클라이언트는 `/api/*`만 호출하고, 외부 API 세부사항/키/응답 가공은 서버 라우트에서 처리.
- **장소 타입 하나로 통일**  
  서울시 원본 세 종류는 필드 이름도 좌표 형식도 다릅니다(문화공간은 `X_COORD` 가 위도인 문자열, 두드림길은 숫자). `service/place.ts` 가 이를 `Place` 하나로 바꾸고 화면은 `Place` 만 봅니다.
- **타입 검사를 끄지 않음**  
  `@ts-nocheck` · `@ts-ignore` · `any` 는 ESLint 오류라 CI 를 통과하지 못합니다.
- **화면 상태와 서버 데이터 분리**  
  고른 구 · 선택한 마커 같은 화면 상태는 Zustand, 날씨 · 장소 · 맛집 응답은 SWR 이 맡습니다. 요청이 지점과 언어로 구분돼 같은 요청은 한 번만 나가고, 늦게 온 응답이 새로 고른 구를 덮지 않습니다.
- **이유를 말할 수 있는 추천**  
  무작위로 뽑던 추천을 거르기 → 점수(날씨 50 · 거리 30 · 정보 20) → 다양하게 고르기로 바꿨습니다. 비 예보가 있으면 실내 세 곳이, 맑으면 공원 · 걷는 길 · 실내가 하나씩 나옵니다. 난수를 쓰지 않아 날씨별 시나리오를 테스트로 고정했습니다([ADR 0009](docs/adr/0009-weather-recommendation.md)).
- **실패해도 나머지는 남음**  
  날씨 · 장소 · 맛집은 각자의 칸에서 안내와 다시 시도 버튼을 보여 줍니다. 지도 오류는 지도 칸에서 막아 날씨 · 추천 · 맛집 목록은 계속 쓸 수 있습니다. 현재 위치를 확인하지 못하면 보던 구로 돌아가 이유를 알립니다.
- **고른 구의 장소만 전송**  
  원본 JSON 은 약 **4MB** 인데 화면은 한 번에 구 하나만 보여 줍니다. 25개 구를 빌드할 때 `/api/places/[district]` 정적 응답으로 나눠 두고, 고른 구만 받습니다. 첫 HTML 이 **4.6MB → 26KB** 로 줄었습니다([ADR 0008](docs/adr/0008-places-per-district.md)).
- **좌표가 같은 장소도 모두 열림**  
  예술의전당처럼 한 좌표에 여러 장소가 있으면 마커 하나로 묶고, 누르면 고를 수 있는 목록을 보여 줍니다. 예전에는 마커를 위도로 구분해 58곳을 열 수 없었습니다.

### 데이터 흐름 (핵심)

`사용자 입력(위치/구 선택)`  
→ `Zustand 상태 변경`  
→ `hook/service에서 API 호출`  
→ `SWR 이 날씨 · 장소 · 맛집 응답을 화면에 전달`  
→ `지도/사이드패널 동기 렌더`

---

## 4) 🌐 다국어 (Internationalization)

이 서비스의 **핵심 차별점**입니다. UI 문구부터 서울 전역 POI 이름까지 **한국어·영어·일본어·중국어(간체) 4개 언어**를 지원합니다.

### 설계 요약

- **지원 언어 단일 소스** — `src/i18n/config.ts`의 `LANGUAGES` 배열 한 곳에 언어를 추가하면 지원 목록·타입·언어 토글이 자동 반영됩니다. UI 문구는 `src/i18n/locales/{ko,en,ja,zh}.json`(언어당 95개 키).
- **값–라벨 분리(도메인 로직 무손상)** — POI·자치구 데이터는 **한국어를 정본 값으로 저장**하고 `_en/_ja/_zh` 필드를 병기합니다. 필터·비교 같은 로직은 한국어 정본을 그대로 사용하고, 표시 시점에만 `utils/label.ts`(`getPoiDisplayTitle`·`getDistrictLabel`·`getCategoryLabel`)가 현재 언어로 해석합니다(예: 일본어 = `titleJa ?? titleEn ?? 한국어`). 언어를 늘려도 지도·필터·상태 로직은 바뀌지 않습니다.
- **BFF 언어 파라미터** — 클라이언트가 `/api/*`에 `lang`(ko/en/ja/zh)을 전달하면 서버가 외부 API 언어 코드로 매핑해 호출합니다.
  - 날씨(OpenWeather): `ko→kr`, `en→en`, `ja→ja`, **`zh→zh_cn`**(언더스코어 예외)
  - 맛집(Google Places): `ko/en/ja`는 그대로, **`zh→zh-CN`**(하이픈 — OpenWeather 표기와 다름)
  - 지오코딩(주소): 항상 `ko`(주소는 한국어 정본)
- **POI 번역 규모** — 공원 132 · 문화공간 1,033 · 두드림길(무장애 자락길) 1,443 = **언어당 2,608건**을 일본어·중국어까지 번역. RN 레포가 번역 자산의 단일 소스이고, 웹은 키로 값을 복사해 두 플랫폼이 동일한 번역을 공유합니다.
- **CJK 표기 기준** — 한자권 지명 표기 원칙(일본어는 표음문자(가타카나)가 있어 **음차 우선**, 중국어는 표음문자가 없어 **의역 우선** 등 정반대 원칙)과 케이스 로그는 RN 레포 [`docs/i18n-cjk-naming.md`](https://github.com/byeonsejun/date-rn/blob/main/docs/i18n-cjk-naming.md)에 정리되어 있습니다.
- **언어별 폰트** — `next/font/google`로 Jua(디스플레이) + **Noto Sans JP(일본어)·Noto Sans SC(중국어)**를 로드하고, `<html lang>` 값에 따라(`common.css`) 본문 폰트를 전환합니다. CJK 폰트는 용량이 커 `preload`를 끄고 지연 로드합니다.
- **언어 선택 영속화** — `zustand` persist로 선택 언어를 `localStorage`에 저장하고, 마운트 시 rehydrate해 `<html lang>`에 반영합니다(`context/I18nProvider.tsx`).

### 데이터 흐름 (언어)

`언어 토글 선택`  
→ `languageStore(persist) + i18next.changeLanguage`  
→ `<html lang> 갱신(→ 본문 폰트 전환)`  
→ `label 해석기가 POI/구/카테고리를 현재 언어로 표시` + `/api/* 호출에 lang 부착 → 날씨·맛집 응답 언어 전환`

---

## 5) 🔥 핵심 트러블슈팅 및 기술적 고민 (Troubleshooting)

### 5-1) 지도 초기 렌더 시 회색 화면 + 구 변경 후에만 표시되는 문제

**Situation**  
초기 렌더에서 Google Map이 회색으로 남고, 구를 변경해야만 지도가 정상 표시되는 현상 발생.

**Cause**  
초기 로딩 시점에는 `allDistrictInfo`가 아직 비어 있고, 지도 중심 적용 effect가 필요한 시점에 재실행되지 않아 `panTo`가 누락됨.

**Solution/Action**

- `onLoad`에서 초기 중심 적용을 즉시 실행
- `allDistrictInfo`를 의존성에 포함해 데이터 로드 후 재적용 보장 (지금은 구 목록이 상수라 기다릴 데이터가 없고, 이 로직은 `components/map/useMapCamera.ts` 에 있음)
- 기본 center fallback으로 초기 공백 상태 방지

```jsx
onLoad={(map) => {
  mapRef.current = map;
  syncTiltByZoom();
  handleCenterPosition(location);
}}
```

### 5-2) 지도 이동 중 이전 위치로 튀는(되돌아가는) 카메라 점프

**Situation**  
드래그/마커 hover·click 시 지도 중심이 과거 위치로 되돌아가는 현상이 간헐적으로 발생.

**Cause**  
`GoogleMap`에 `center`를 지속 주입하는 controlled 패턴과 내부 `panTo`가 충돌하여, 리렌더 때마다 중심이 재강제됨.

**Solution/Action**

- `center` 대신 `defaultCenter`로 초기값만 주입
- 이후 카메라 이동은 `panTo`로만 제어하는 단일 경로로 통합

```jsx
const initialCenterRef = useRef(getCenterPosition() ?? DEFAULT_CENTER);
<GoogleMap defaultCenter={initialCenterRef.current} ... />
```

### 5-3) WebGL `CONTEXT_LOST`/`INVALID_OPERATION` 및 심한 프레임 드랍

**Situation**  
3D 지도(WebGL)에서 이동/확대 반복 시 `CONTEXT_LOST_WEBGL`과 버퍼 관련 에러가 발생, 체감 랙이 급증.

**Cause**  
고정 3D 틸트 + 잦은 줌 이벤트 + 다량 마커 렌더가 겹치며 GPU 부하가 임계치를 넘음.

**Solution/Action**

- 줌 레벨 기반으로 3D 활성화 구간을 제한
- 동일 값 상태 업데이트를 차단해 리렌더 빈도 감소
- 지도 옵션 객체를 안정적으로 유지해 재초기화 리스크 축소
- 밀집 구간 마커는 클러스터링으로 묶어 렌더링 부담 완화

```jsx
const nextTilt = currentZoom >= 16 ? 45 : 0;
if (map.getTilt() !== nextTilt) map.setTilt(nextTilt);
setMapTilt((prev) => (prev === nextTilt ? prev : nextTilt));
```

### 5-4) 모바일/태블릿에서 "Vector Map 로드 실패 → Raster fallback" 콘솔 에러

**Situation**  
모바일·태블릿에서 진입 시 `Attempted to load a Vector Map, but failed. Falling back to Raster` 경고가 콘솔에 지속 노출.

**Cause**  
저사양/모바일 GPU 환경에서 `mapId` 기반 Vector(3D) 지도 초기화가 실패하는데, 데스크톱과 동일한 옵션을 그대로 주입하고 있었음.

**Solution/Action**

- 뷰포트 폭(`< 1024px`)으로 `isDesktop`을 판별해 모바일/태블릿에서는 `mapId`를 `undefined`, `tilt`를 `0`으로 강제
- 의미 없는 지도 사용법 가이드(`TextInfoModal`, Shift 드래그 안내)는 데스크톱에서만 렌더

```jsx
const mapOptions = useMemo(
  () => ({
    ...mapOptionsBase,
    mapId: isDesktop ? process.env.NEXT_PUBLIC_GOOGLE_MAPS_ID : undefined,
  }),
  [isDesktop]
);
```

### 5-5) `/api/weather` 500 + 클라이언트 `Unexpected token '<'`

**Situation**  
날씨 호출이 간헐적으로 500을 반환하고, 클라이언트에서 `Unexpected token '<'`(HTML 응답 파싱)으로 크래시.

**Cause**  
Turbopack 개발 서버의 Route Handler 컴파일 이슈(`ComponentMod.handler is not a function`)로 `/api/*`가 JSON 대신 HTML 에러 페이지를 반환. 클라이언트는 이를 무조건 `res.json()`으로 파싱.

**Solution/Action**

- `dev` 스크립트를 `next dev --webpack`로 고정해 컴파일 이슈 회피
- `fetchJson`(`utils/fetchJson.ts`)이 성공이 아닌 응답을 데이터로 쓰지 않고 에러로 바꿈
- 로딩과 실패 상태는 SWR 이 관리해, 실패하면 날씨 칸에 안내와 다시 시도 버튼이 나옴

### 5-6) 통계 차트 "Maximum update depth exceeded" 무한 렌더 루프

**Situation**  
통계 화면 진입 시 `BarChart`에서 setState 무한 루프가 발생해 페이지가 멈춤.

**Cause**  
파생 데이터가 매 렌더마다 새 참조로 생성되어 `useEffect` 의존성이 항상 바뀌고, 그 안에서 다시 setState가 호출됨.

**Solution/Action**

- 파생 데이터(`filteredData`, `baseGenderData`)를 `useMemo`로 안정화
- `setGenderData`는 안정화된 값이 실제로 바뀔 때만 호출하도록 조건화

> 통계 페이지 자체는 데모성 데이터(허위정보 소지)라 판단해 라우트를 홈으로 `redirect` 처리했고, 차트 컴포넌트는 2026-12 에 코드에서도 지웠습니다(쓰지 않는 코드가 타입 오류 92건을 안고 있었습니다).

### 5-7) 모바일 반응형 레이아웃(스크롤/메뉴/푸터)

**Situation**  
모바일에서 세로 스크롤이 막히고, 네비 메뉴가 화면 밖으로 튀어나오며, 370px 미만에서 푸터 문구가 깨짐.

**Cause**  
루트 레이아웃의 `h-full` + `overflow-hidden` 고정, 데스크톱 전용 메뉴 구조, 줄바꿈 미고려 푸터 마크업.

**Solution/Action**

- `body`를 `min-h-screen`, `main`을 `overflow-visible lg:overflow-hidden`으로 변경해 모바일 스크롤 복구
- 사용하지 않는 모바일 메뉴 UI 제거(`NavComponent`는 위치 초기화 로직만 유지)
- 푸터는 `max-[370px]`에서 2줄로 래핑되도록 처리

### 5-8) 접근성(키보드 내비게이션 / 스크린리더 / 모달 포커스)

**Situation**  
탭형 UI와 모달이 `<li onClick>`·장식성 마크업 위주로 구성되어, 키보드만 사용하는 사용자나 스크린리더 사용자가 날씨 기간 전환·지도 타입 필터·위치 동의 모달에 접근하기 어려웠음.

**Cause**  
인터랙션 요소가 시맨틱 버튼이 아니라 클릭 핸들러만 달린 비포커서블 요소였고, 탭 UI에 역할/선택 상태 정보가 없었으며, 모달은 열린 뒤에도 포커스가 배경에 머물러 있었음.

**Solution/Action**

- 탭형 UI(날씨 기간 / 지도 타입)를 실제 `<button>`으로 교체하고 `role="tablist"`·`role="tab"`·`role="presentation"`과 `aria-selected`, `aria-controls`/`aria-labelledby`를 부여해 `Tab`/`Enter` 키보드 동작과 상태 노출을 확보 (`Weather.tsx`, `SelectShowMapType.tsx`)
- 위치 동의 모달에 `focus-trap-react`로 포커스 트랩을 적용하고 `role="dialog"`·`aria-modal="true"`·`aria-label`을 부여 (`LocationConsentModal.tsx`)
- 이미지 `alt`를 의미 기반으로 정리: 추천/식당/지도 대표 이미지는 `"{name} 대표 이미지"`, 날씨 아이콘은 날씨 설명 텍스트, 순수 장식 이미지는 `alt=""` + `aria-hidden="true"`
- 측정 결과: Lighthouse Accessibility **97** (아래 측정 지표 섹션 참고)

> 마커 이동 버튼 등 지도 인터랙션 요소에는 `aria-label`(예: `"{title} 위치로 지도 이동"`)을 부여. 추가 스크린리더 시나리오 검증은 후속 과제로 둔다.

---

## 6) 📊 측정 지표 (Measured Metrics)

측정 대상: 운영 사이트 (`https://date-eight-navy.vercel.app/`), Lighthouse 12

- Home (`/`) 모바일, 2026-12-11. 전은 고도화 작업 전 3회, 후는 작업 뒤 5회의 중앙값
  - 접근성 **97** / Best Practices **100** / SEO **100**, 데스크톱 성능 **98** (전 70)
  - CLS 0.04
  - 2026-06-01 의 첫 측정은 Performance 29, TBT 3,950ms 였습니다.

  | 항목        | 전       | 후       |
  | ----------- | -------- | -------- |
  | Performance | 60       | 91       |
  | FCP         | 5.2s     | 1.9s     |
  | LCP         | 6.6s     | 3.2s     |
  | TBT         | 220ms    | 100ms    |
  | 전체 전송량 | 2,869KiB | 1,595KiB |

- 장소 데이터를 구 단위로 나누기 전과 후 (2026-12-11, 로컬 프로덕션 빌드, Lighthouse 12 모바일 3회 중앙값)

  | 항목              | 전       | 후       |
  | ----------------- | -------- | -------- |
  | 첫 HTML (압축 전) | 4.6MB    | 26KB     |
  | 전체 전송량       | 3,008KiB | 1,639KiB |
  | Performance       | 59       | 82       |
  | FCP               | 6.2s     | 2.4s     |
  | LCP               | 7.5s     | 4.1s     |
  | TBT               | 170ms    | 120ms    |

- Bundle 분석
  - `@next/bundle-analyzer` 도입, `npm run analyze`로 리포트 생성
  - 리포트 경로: `.next/analyze/client.html`, `.next/analyze/nodejs.html`, `.next/analyze/edge.html`
  - 현재 빌드 기준 First Load JS: Home **103kB**
- 식당 추천 API payload 비교 (`/api/restaurants`, 중구 좌표 기준 5건)
  - 현재(URL 반환): **9,935 bytes**
  - 기존(base64 내장 가정 시뮬레이션): **314,546 bytes**
  - 응답 크기 절감: **304,611 bytes (96.84%)**
- 지도 인터랙션 평균 FPS (Chrome DevTools Performance Trace, 2026-06-11)
  - 시나리오: `종로구` + `전체` 마커 (데이터 기준 **259개**)
  - 측정 방식: 확대/축소 + 드래그 반복 8회 구간 Trace에서 `DrawFrame` 이벤트 기반 계산
  - 결과: **26.72 FPS** (`eventCount: 250`, `duration: 9.35s`)

> Long task / context loss rate 자동 계측은 후속 계획으로 유지하고 있습니다.

### 검색 노출

운영 SEO 점수는 이 작업 전에도 이미 100이었습니다(2026-11-26, Lighthouse 13.4.1, 모바일). 그래서 점수를 올린 게 아니라 점수가 보지 않는 빈틈을 채웠습니다. `/robots.txt` 와 `/sitemap.xml` 은 404였고, 공유 카드와 구조화 데이터가 없었고, 메타 설명은 화면 어디에도 없는 문장이었습니다. 지금은 robots · 사이트맵 · `llms.txt` · canonical · 공유 카드 · WebApplication JSON-LD 가 있고, 메타 설명은 화면에 실제로 나오는 한국어 문구를 이어 붙여(문구 사이를 잇는 말만 더해) 만들었고, 구조화 데이터의 언어 값은 화면의 언어 토글과 같습니다. 공유 이미지는 예전 README 첫 그림의 푸터가 2024년 표기라서 쓰지 않고, 현재 운영 화면을 다시 찍었습니다.

메타는 계속 한국어로 고정했고 언어별 주소(hreflang)는 만들지 않았습니다. 이 앱은 언어가 URL이 아니라 화면 안에서 바뀌어서, hreflang 을 하려면 라우팅부터 바꿔야 하기 때문입니다(ADR 0005, ADR 0006). 노출 대상은 `/` 하나이고 `/statistics` 는 홈으로 redirect 만 하는 페이지라 사이트맵에서 뺐습니다.

확인한 것은 이렇습니다(2026-11-26). 로컬 빌드에서 `/robots.txt` · `/sitemap.xml` · `/llms.txt` · `/og.png` 가 200이고 `/statistics` 는 307로 홈에 갑니다. schema.org 검증기는 오류 0, 경고 0이었습니다(페이지 전체는 검증기 크기 제한을 넘어서 `<head>` 와 JSON-LD 만 잘라 넣었습니다). 로컬 Lighthouse SEO(13.4.1, 모바일)는 두 번 모두 100에 실패 감사 없음이었습니다. 미리보기 배포는 처음에 막히지 않았습니다. 이 Vercel 프로젝트에 `VERCEL_ENV` 라는 사용자 변수가 따로 있어 시스템 값을 가렸기 때문이고, 판정을 `VERCEL_TARGET_ENV` 로 바꿔 해결했습니다. 그 사용자 변수는 코드 어디에서도 읽지 않는 것을 확인하고 지웠습니다. 새 미리보기에서 robots.txt 는 `Disallow: /` 만 나오고, 홈 HTML 에 noindex 메타가 있고, canonical 은 운영 주소를 가리키는 것까지 확인했습니다. 구글 리치 결과 테스트는 자동으로 돌릴 수 없어 하지 않았습니다.

---

## ADR Index

- [ADR 0001: Why Zustand Over Redux](docs/adr/0001-why-zustand-over-redux.md)
- [ADR 0002: Why App Router Over Pages Router](docs/adr/0002-why-app-router-over-pages.md)
- [ADR 0003: BFF Pattern for API Keys](docs/adr/0003-bff-pattern-for-api-keys.md)
- [ADR 0004: Why Marker Clustering Was Added Later](docs/adr/0004-why-no-clustering-initially-then-added.md)
- [ADR 0005: Client-Side i18n — Korean Default and Korean-Only Metadata](docs/adr/0005-client-side-i18n-metadata-stays-korean.md)
- [ADR 0006: Search Exposure With Korean-Only Metadata](docs/adr/0006-search-exposure-with-korean-metadata.md)
- [ADR 0007: Guard Paid Upstream Calls in the BFF](docs/adr/0007-guard-paid-upstream-calls.md)
- [ADR 0008: 장소 데이터를 구 단위로 나눠 보낸다](docs/adr/0008-places-per-district.md)
- [ADR 0009: 추천은 거르기 → 점수 → 다양하게 고르기로 정한다](docs/adr/0009-weather-recommendation.md)

---

## 7) 향후 계획 (Next Steps)

- 현재 지도/날씨/추천 흐름을 기준으로, 성능 계측(long task, context loss rate) 자동화
- `/api` 계층 고도화(응답 캐싱, 장애 fallback, rate limit 대응)로 운영 안정성 강화
- 상태 구조를 도메인 기준으로 재정렬해 테스트 가능한 단위(Selector/Action) 확장

---

## 8) 🧩 크로스 플랫폼 확장 (Cross-Platform)

이 레포는 **반응형 웹(Next.js App Router)** 구현체이며, 동일 서비스를 **React Native 네이티브 앱으로 별도 레포에서 재구현**했습니다. 두 구현체는 소스를 공유하지 않습니다 — 다만 그 이유는 _언어가 달라서가 아닙니다_. **웹·RN 모두 TypeScript**이며, 갈라지는 지점은 **프레임워크·런타임·아키텍처**입니다(웹: Next.js App Router / RN: Expo + expo-router + FSD(Feature-Sliced Design)). 런타임과 UI 계층이 근본적으로 달라 화면 코드를 그대로 옮길 수는 없습니다.

핵심은 같은 제품을 **두 번 만든** 것이 아니라, **재사용 가능한 경계(도메인 로직·상태 모델·BFF API 계약)를 UI에서 분리해 그어둔** 덕분에, RN에서는 그 경계를 그대로 따르고 **UI만 다시 구현**하면 됐다는 점입니다. 실제로 RN은 웹과 같은 `/api/*` BFF 계약을 프록시 전용으로 공유합니다(아래 API 항목 참고).

- **상태** — 웹의 단일 `LocationStore`를 RN에서는 FSD 원칙에 따라 entity별 Zustand 스토어(location / weather / map / restaurant 등)로 분해.
- **데이터** — 서울 자치구 정적 데이터·차트 데이터(`chartData.json` 등)는 웹 자산을 옮겨와 RN 타입으로 재가공.
- **번역 자산** — 서울 전역 POI 이름의 다국어 값(`_en/_ja/_zh`, 언어당 2,608건)은 **RN 레포를 단일 소스**로 두고 웹으로 복사해, 두 플랫폼이 동일한 번역을 공유(위 [다국어 섹션](#4-다국어-internationalization) 참고).
- **API** — RN도 웹과 **동일한 `/api/*` BFF 계약을 프록시 전용으로 공유**한다. 모든 데이터 호출(날씨/위치/맛집)이 `EXPO_PUBLIC_API_BASE_URL`(웹 배포 도메인)의 `/api/*`로 향하며(미설정 시 명시적 에러), 외부 API 키는 앱 번들에 두지 않고 웹 서버에만 존재한다.

### 링크 / 배포

- 📱 React Native 앱 저장소: [github.com/byeonsejun/date-rn](https://github.com/byeonsejun/date-rn)
- 📦 APK 다운로드: [v1.0.0 APK](https://github.com/byeonsejun/date-rn/releases/download/v1.0.0/application-ee38c224-aa77-4725-8989-20ec94b234b7.apk)

> **설치 안내**: APK는 **Android 전용**이며, 스토어 미출시 상태라 설치 시 기기에서 **"알 수 없는 출처(출처를 알 수 없는 앱) 설치 허용"** 을 켜야 합니다. (iOS는 사이드로딩 제약으로 APK 설치 불가)

> **상태**: EAS Build(`preview` = APK) 기반 **내부 테스트 단계**입니다. 핵심 기능(지도·위치 동의·날씨·추천·맛집)은 웹과 대응되며, 웹 플랫폼용 지도 화면 등 일부를 보강 중입니다. (통계는 데모 데이터라 웹·앱 모두 `/statistics`를 홈으로 redirect 처리해 입구를 제거했습니다.) 스토어 출시는 진행하지 않았습니다.
