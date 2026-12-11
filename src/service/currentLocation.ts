import type { GoogleGeocodeResponse } from '@/types/external-api';
import type { LocationFailure } from '@/stores/useUiStore';
import { fetchJson } from '@/utils/fetchJson';
import { parseGeoInfo, type GeoInfo } from '@/utils/geo';

/** 권한 창에 답하는 시간은 들어가지 않는다. 정해 두지 않으면 응답이 없을 때 끝없이 기다린다. */
const MEASURE_TIMEOUT_MS = 10_000;

export class LocationError extends Error {
  constructor(readonly reason: LocationFailure) {
    super(`current location: ${reason}`);
  }
}

const measure = () =>
  new Promise<GeolocationCoordinates>((resolve, reject) => {
    if (!navigator.geolocation) return reject(new LocationError('unresolved'));
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve(coords),
      // 1 은 권한 거부, 2 는 위치를 알 수 없음, 3 은 시간 초과
      ({ code }) => reject(new LocationError(code === 1 ? 'denied' : 'unresolved')),
      { enableHighAccuracy: true, maximumAge: 0, timeout: MEASURE_TIMEOUT_MS }
    );
  });

/** 현재 위치를 재서 서울의 어느 구인지까지 확인한다. 실패하면 이유가 담긴 LocationError 를 던진다. */
export async function locateInSeoul(): Promise<GeoInfo> {
  const { latitude, longitude } = await measure();
  const { plus_code, results } = await fetchJson<GoogleGeocodeResponse>(
    `/api/location?lat=${latitude}&lon=${longitude}`
  );
  if (plus_code.compound_code.split(' ')[2] !== '서울특별시') throw new LocationError('outside');
  const geoInfo = parseGeoInfo(results);
  if (!geoInfo) throw new LocationError('unresolved');
  return geoInfo;
}
