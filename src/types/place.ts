/**
 * 지도 · 추천이 함께 쓰는 장소 타입.
 * 서울시 원본 세 종류는 필드 이름도 좌표 형식도 서로 달라서(문화공간은 X_COORD 가 위도인 문자열,
 * 두드림길은 숫자), 화면은 원본을 직접 보지 않고 service/place.ts 가 바꾼 Place 만 본다.
 */

export const PLACE_TYPES = ['문화공간', '공원', '두드림길'] as const;
export type PlaceType = (typeof PLACE_TYPES)[number];
/** 지도 상단 필터 값. 한국어 원문이 비교 키이고, 화면 글자는 getCategoryLabel 이 만든다. */
export type PlaceCategory = '전체' | PlaceType;

export type LatLng = { lat: number; lng: number };

type PlaceBase = LatLng & {
  /** 종류 · 이름 · 좌표로 만든 고유 값. 마커와 추천이 이 값으로 장소를 가리킨다. */
  id: string;
  title: string;
  titleEn?: string;
  titleJa?: string;
  titleZh?: string;
  contentType: string;
  desc?: string;
};

/** 시설(문화공간 · 공원) — 한 지점이고 주소와 전화가 있다. */
export type FacilityPlace = PlaceBase & {
  type: '문화공간' | '공원';
  img?: string;
  url?: string;
  phone?: string;
  address?: string;
  inCharge?: string;
};

/** 두드림길 — 코스를 이루는 지점 하나. 거리 · 시간 · 난이도는 지점이 아니라 코스의 값이다. */
export type TrailPlace = PlaceBase & {
  type: '두드림길';
  courseName?: string;
  distance?: string;
  leadTime?: string;
  detailCourse?: string;
  level?: string;
  /** 원본이 이 코스를 묶어 둔 구. 여러 구면 실제로 어느 구를 지나는지는 좌표로 확인해야 한다. */
  districts?: string[];
};

export type Place = FacilityPlace | TrailPlace;

// ── 원본(data/*.json) ──────────────────────────────────────────────

export type CulturalSpaceRecord = {
  /** 이름과 달리 X 가 위도, Y 가 경도다(서울시 원본이 그렇다). */
  X_COORD: string;
  Y_COORD: string;
  FAC_NAME: string;
  FAC_NAME_en?: string;
  FAC_NAME_ja?: string;
  FAC_NAME_zh?: string;
  SUBJCODE: string;
  FAC_DESC?: string;
  MAIN_IMG?: string;
  HOMEPAGE?: string;
  PHNE?: string;
  address?: string;
};

export type ParkRecord = {
  latitude: string;
  longitude: string;
  p_park: string;
  p_park_en?: string;
  p_park_ja?: string;
  p_park_zh?: string;
  p_list_content?: string;
  p_img?: string | null;
  template_url?: string | null;
  p_admintel?: string;
  p_addr?: string;
  p_name?: string;
};

export type TrailRecord = {
  latitude: number;
  longitude: number;
  CPI_NAME: string;
  CPI_NAME_en?: string;
  CPI_NAME_ja?: string;
  CPI_NAME_zh?: string;
  COURSE_CATEGORY_NM: string;
  CONTENT?: string;
  COURSE_NAME?: string;
  DISTANCE?: string;
  LEAD_TIME?: string;
  DETAIL_COURSE?: string;
  COURSE_LEVEL?: string;
};

/** 원본은 구별로 묶여 있다. 두드림길의 location 은 "강북구,도봉구"처럼 여러 구일 수 있다. */
export type DistrictGroup<T> = { location: string; data: T[] };

export type PlaceSources = {
  culturalSpaceInfo: DistrictGroup<CulturalSpaceRecord>[];
  parkInfo: DistrictGroup<ParkRecord>[];
  dodreamgilInfo: DistrictGroup<TrailRecord>[];
};

export type District = {
  /** 한국어 구 이름. 상태 · 필터의 비교 키다. */
  location: string;
  location_en: string;
  location_ja?: string;
  location_zh?: string;
  lat: number;
  lon: number;
};
