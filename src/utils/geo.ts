import type { GoogleGeocodeResponse } from '@/types/external-api';
import type { LatLng } from '@/types/place';

type GeocodeResult = GoogleGeocodeResponse['results'][number];
type AddressComponent = GeocodeResult['address_components'][number];

/** 측정한 현재 위치. 좌표와 구가 모두 있을 때만 만든다. */
export type GeoInfo = {
  point: LatLng;
  address: GeocodeResult;
  gu: AddressComponent;
  dong: AddressComponent;
};

const componentOf = (address: GeocodeResult, type: string) =>
  address.address_components.find((component) => component.types.includes(type));

/** 역지오코딩 결과 중 동까지 나온 마지막 주소를 쓴다. 구나 동을 모르면 undefined. */
export function parseGeoInfo(results: GeocodeResult[]): GeoInfo | undefined {
  const address = results.filter((item) => componentOf(item, 'sublocality_level_2')).at(-1);
  if (!address) return undefined;
  const gu = componentOf(address, 'sublocality_level_1');
  const dong = componentOf(address, 'sublocality_level_2');
  if (!gu || !dong) return undefined;
  return { point: address.geometry.location, address, gu, dong };
}
