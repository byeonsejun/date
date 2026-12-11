import { findDistrict } from '@/constants/districts';
import type { FacilityPlace, LatLng, Place, TrailPlace } from '@/types/place';
import { distanceKm } from '@/utils/distance';
import type { Setting } from './fitness';

/** 추천 후보 하나. 시설은 한 곳, 두드림길은 여러 지점을 묶은 코스다. */
export type Candidate = {
  id: string;
  /** 지도에서 열 장소. 코스는 기준점에서 가장 가까운 지점이다. */
  place: Place;
  /** 거리를 잴 지점들 */
  points: Place[];
  setting: Setting;
  /** 소개 · 사진 · 연락처가 얼마나 채워져 있는지 0~1 */
  info: number;
  course?: { name: string; km: number; minutes: number; level?: string };
};

/**
 * 이보다 멀면 좌표가 틀린 것으로 본다. 2026-12 데이터에서 주소와 좌표가 어긋난 세 곳이
 * 8.5km 이상이었고, 실제로 먼 곳(수락산 · 율현공원 등)은 7.5km 안쪽이었다.
 */
const MAX_FROM_CENTER_KM = 8;
/** 소개 글은 있는지보다 읽을 만한지가 중요해서 이 길이까지 분량으로 점수를 준다. */
const FULL_DESC_LENGTH = 80;

const center = ({ lat, lon }: { lat: number; lon: number }): LatLng => ({ lat, lng: lon });
export const nearestTo = (point: LatLng, places: Place[]): Place =>
  places.reduce((best, place) =>
    distanceKm(point, place) < distanceKm(point, best) ? place : best
  );

/** 이 구의 중심이 districts 중 가장 가까운지 */
const isNearestDistrict = (point: LatLng, district: string, districts: string[]) => {
  const distanceTo = (name: string) => {
    const found = findDistrict(name);
    return found ? distanceKm(point, center(found)) : Infinity;
  };
  return districts.every((name) => distanceTo(district) <= distanceTo(name));
};

const descScore = (desc = '') =>
  Math.min(desc.replace(/<[^>]*>|\s+/g, '').length / FULL_DESC_LENGTH, 1);
const infoScore = (desc: string | undefined, fields: (string | undefined)[]) =>
  (descScore(desc) + fields.filter((field) => field?.trim()).length) / (fields.length + 1);

/** "1시간30분" · " 2시간 " · "40분" → 분 */
const toMinutes = (text = '') =>
  Number(text.match(/(\d+)\s*시간/)?.[1] ?? 0) * 60 + Number(text.match(/(\d+)\s*분/)?.[1] ?? 0);

const facilityCandidate = (place: FacilityPlace): Candidate => ({
  id: place.id,
  place,
  points: [place],
  setting: place.type === '공원' ? 'park' : place.contentType === '기타' ? 'mixed' : 'indoor',
  info: infoScore(place.desc, [place.img, place.phone, place.address, place.url]),
});

const courseCandidate = (name: string, points: TrailPlace[], from: LatLng): Candidate => {
  const [{ distance, leadTime, level, detailCourse, desc }] = points;
  return {
    id: `course:${name}`,
    place: nearestTo(from, points),
    points,
    setting: 'walk',
    // 코스에는 사진이 없어 그만큼 빠진다.
    info: infoScore(desc, [undefined, distance, leadTime, detailCourse]),
    course: { name, km: parseFloat(distance ?? '0'), minutes: toMinutes(leadTime), level },
  };
};

/** 구의 장소 목록을 추천 후보로 바꾼다. 좌표가 틀린 곳과 다른 구의 코스는 여기서 뺀다. */
export function toCandidates(places: Place[], district: string): Candidate[] {
  const found = findDistrict(district);
  if (!found) return [];
  const middle = center(found);

  const courses = new Map<string, TrailPlace[]>();
  const facilities: Candidate[] = [];
  for (const place of places) {
    if (place.type !== '두드림길') facilities.push(facilityCandidate(place));
    else if (place.courseName)
      courses.set(place.courseName, [...(courses.get(place.courseName) ?? []), place]);
  }

  // 원본이 "관악구,금천구"처럼 여러 구로 묶은 코스는, 그중 이 구에 가까운 지점이 있을 때만 넣는다.
  const passesHere = (points: TrailPlace[]) =>
    points.some((point) => isNearestDistrict(point, district, point.districts ?? []));
  const walks = [...courses]
    .filter(([, points]) => passesHere(points))
    .map(([name, points]) => courseCandidate(name.trim(), points, middle));

  return [...facilities, ...walks].filter(
    ({ place }) => distanceKm(middle, place) <= MAX_FROM_CENTER_KM
  );
}
