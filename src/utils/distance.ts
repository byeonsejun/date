import type { LatLng } from '@/types/place';

const EARTH_RADIUS_KM = 6371;
const rad = (degree: number) => (degree * Math.PI) / 180;

/** 두 지점의 직선거리(km). 서울 안처럼 가까운 거리에서는 평면으로 봐도 충분하다. */
export function distanceKm(a: LatLng, b: LatLng): number {
  const x = rad(b.lng - a.lng) * Math.cos(rad((a.lat + b.lat) / 2));
  return EARTH_RADIUS_KM * Math.hypot(x, rad(b.lat - a.lat));
}
