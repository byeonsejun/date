import type { LatLng, Place } from '@/types/place';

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
