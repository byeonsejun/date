import { describe, expect, it } from 'vitest';
import { parseGeoInfo } from './geo';

const gu = { long_name: '강남구', types: ['political', 'sublocality', 'sublocality_level_1'] };
const dong = { long_name: '역삼동', types: ['political', 'sublocality', 'sublocality_level_2'] };
const result = (components: (typeof gu)[], lat: number) => ({
  address_components: components,
  geometry: { location: { lat, lng: 127.03 } },
});

describe('parseGeoInfo', () => {
  it('구와 동이 있는 마지막 주소에서 좌표와 구를 읽는다', () => {
    const info = parseGeoInfo([
      result([gu, dong], 37.1),
      result([gu, dong], 37.5),
      result([gu], 37.9),
    ]);
    expect(info?.point).toEqual({ lat: 37.5, lng: 127.03 });
    expect(info?.gu.long_name).toBe('강남구');
    expect(info?.dong.long_name).toBe('역삼동');
  });

  it('동까지 나온 주소가 없으면 빈 객체가 아니라 undefined 다', () => {
    expect(parseGeoInfo([])).toBeUndefined();
    expect(parseGeoInfo([result([gu], 37.5)])).toBeUndefined();
  });

  it('구를 알 수 없으면 undefined 다', () => {
    expect(parseGeoInfo([result([dong], 37.5)])).toBeUndefined();
  });
});
