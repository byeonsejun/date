import type {
  CulturalSpaceRecord,
  DistrictGroup,
  FacilityPlace,
  ParkRecord,
  Place,
  PlaceCategory,
  PlaceSources,
  TrailPlace,
  TrailRecord,
} from '@/types/place';
import { isInSeoulBounds } from '@/server/upstream-guard';

/** id 는 변환이 끝난 뒤 withId 가 붙인다 */
type WithoutId<T> = Omit<T, 'id'>;

/** 원본은 연락처나 홈페이지가 없으면 "없음" 같은 글자를 넣어 둔다. 그대로 쓰면 "없음"으로 가는 링크가 생긴다. */
const filled = (text: string | null | undefined): string | undefined =>
  text && !/^\s*(없음|정보\s*없음|-)?\s*$/.test(text) ? text : undefined;

const toCulturePlace = (record: CulturalSpaceRecord): WithoutId<FacilityPlace> => ({
  type: '문화공간',
  lat: Number(record.X_COORD),
  lng: Number(record.Y_COORD),
  title: record.FAC_NAME,
  titleEn: record.FAC_NAME_en,
  titleJa: record.FAC_NAME_ja,
  titleZh: record.FAC_NAME_zh,
  contentType: record.SUBJCODE,
  desc: record.FAC_DESC,
  img: record.MAIN_IMG,
  url: filled(record.HOMEPAGE),
  phone: filled(record.PHNE),
  address: record.address,
});

const toParkPlace = (record: ParkRecord): WithoutId<FacilityPlace> => ({
  type: '공원',
  lat: Number(record.latitude),
  lng: Number(record.longitude),
  title: record.p_park,
  titleEn: record.p_park_en,
  titleJa: record.p_park_ja,
  titleZh: record.p_park_zh,
  contentType: '공원',
  desc: record.p_list_content,
  img: record.p_img ?? undefined,
  url: filled(record.template_url),
  phone: filled(record.p_admintel),
  address: record.p_addr,
  inCharge: record.p_name,
});

const toTrailPlace = (record: TrailRecord, districts: string[]): WithoutId<TrailPlace> => ({
  type: '두드림길',
  lat: Number(record.latitude),
  lng: Number(record.longitude),
  title: record.CPI_NAME,
  titleEn: record.CPI_NAME_en,
  titleJa: record.CPI_NAME_ja,
  titleZh: record.CPI_NAME_zh,
  contentType: record.COURSE_CATEGORY_NM,
  desc: record.CONTENT,
  courseName: record.COURSE_NAME,
  distance: record.DISTANCE,
  leadTime: record.LEAD_TIME,
  detailCourse: record.DETAIL_COURSE,
  level: record.COURSE_LEVEL,
  districts,
});

const withId = <T extends WithoutId<Place>>(place: T) => ({
  ...place,
  id: `${place.type}:${place.title}@${place.lat.toFixed(6)},${place.lng.toFixed(6)}`,
});

/** 같은 장소가 여러 번 있으면 먼저 나온 것을 남긴다 */
function uniqueById(places: Place[]): Place[] {
  const seen = new Set<string>();
  return places.filter(({ id }) => !seen.has(id) && seen.add(id));
}

const recordsOf = <T>(groups: DistrictGroup<T>[], district: string): T[] =>
  groups.find((group) => group.location === district)?.data ?? [];

/**
 * 두드림길 그룹의 `location`은 "종로구" 하나이거나 "강북구,도봉구,종로구"처럼 여러 구다.
 * 첫 번째로 맞는 그룹만 쓰면 뒤에 있는 단일 구 전용 그룹이 통째로 빠진다
 * (예전에 종로구가 117건 중 6건만 나왔다). 그래서 맞는 그룹을 모두 모은다.
 * 여러 그룹에 겹쳐 들어 있는 지점은 id 가 같아 uniqueById 가 하나만 남긴다.
 * (RN 저장소 portfolio-rn cb541ad 와 같은 규칙)
 */
const trailsOf = (groups: DistrictGroup<TrailRecord>[], district: string) =>
  groups
    .map(({ location, data }) => ({
      data,
      districts: location.split(',').map((name) => name.trim()),
    }))
    .filter(({ districts }) => districts.includes(district))
    .flatMap(({ data, districts }) => data.map((record) => toTrailPlace(record, districts)));

/**
 * 한 구의 장소 목록. 구 이름은 한국어 원문이고, 데이터에 없는 구면 빈 목록이다.
 * 좌표를 읽을 수 없거나 서울 밖인 장소(원본 오류)는 뺀다.
 */
export function getPlaces(
  category: PlaceCategory,
  district: string,
  sources: PlaceSources
): Place[] {
  const includes = (type: Place['type']) => category === '전체' || category === type;
  const places: Place[] = [
    ...(includes('문화공간') ? recordsOf(sources.culturalSpaceInfo, district) : []).map((record) =>
      withId(toCulturePlace(record))
    ),
    ...(includes('공원') ? recordsOf(sources.parkInfo, district) : []).map((record) =>
      withId(toParkPlace(record))
    ),
    ...(includes('두드림길') ? trailsOf(sources.dodreamgilInfo, district) : []).map(withId),
  ];
  return uniqueById(places.filter((place) => isInSeoulBounds(place.lat, place.lng)));
}
