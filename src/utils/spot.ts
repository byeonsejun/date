import type { LatLng, Place } from '@/types/place';
import { PLACE_TYPES } from '@/types/place';
import { getRandomIndexItem } from '@/utils/util';

/** 지도의 마커 하나. 예술의전당처럼 한 좌표에 여러 장소가 있으면 마커 하나로 묶는다. */
export type Spot = { id: string; position: LatLng; places: Place[] };

export function groupBySpot(places: Place[]): Spot[] {
  const spots = new Map<string, Spot>();
  for (const place of places) {
    const id = `spot:${place.lat.toFixed(6)},${place.lng.toFixed(6)}`;
    const spot = spots.get(id);
    if (spot) spot.places.push(place);
    else spots.set(id, { id, position: { lat: place.lat, lng: place.lng }, places: [place] });
  }
  return [...spots.values()];
}

/** 종류마다 하나씩 무작위로 고른다. 그 구에 없는 종류는 건너뛴다. */
export function pickRandomPlaces(places: Place[]): Place[] {
  return PLACE_TYPES.flatMap((type) => {
    const candidates = places.filter((place) => place.type === type);
    return candidates.length > 0 ? [getRandomIndexItem(candidates)] : [];
  });
}
