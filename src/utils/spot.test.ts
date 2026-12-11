import { describe, expect, it } from 'vitest';
import type { Place } from '@/types/place';
import { groupBySpot, pickRandomPlaces } from './spot';

const place = (
  title: string,
  lat: number,
  lng: number,
  type: '문화공간' | '공원' = '문화공간'
): Place => ({
  id: `${title}@${lat},${lng}`,
  type,
  title,
  lat,
  lng,
  contentType: '',
});

describe('groupBySpot', () => {
  it('좌표가 같은 장소를 한 지점으로 묶는다', () => {
    const spots = groupBySpot([
      place('예술의전당', 37.47, 127.01),
      place('남산', 37.55, 126.98),
      place('한가람미술관', 37.47, 127.01),
    ]);
    expect(spots.map((s) => s.places.map((p) => p.title))).toEqual([
      ['예술의전당', '한가람미술관'],
      ['남산'],
    ]);
  });

  it('위도만 같고 경도가 다르면 다른 지점이다', () => {
    expect(groupBySpot([place('가', 37.5, 127.0), place('나', 37.5, 127.1)])).toHaveLength(2);
  });

  it('지점 id 는 장소 id 와 겹치지 않고 지점마다 다르다', () => {
    const spots = groupBySpot([place('가', 37.5, 127.0), place('나', 37.6, 127.0)]);
    expect(new Set(spots.map((s) => s.id)).size).toBe(2);
  });
});

describe('pickRandomPlaces', () => {
  it('종류마다 하나씩 고르고, 없는 종류는 건너뛴다', () => {
    const picked = pickRandomPlaces([
      place('가', 37.5, 127.0),
      place('나', 37.6, 127.0),
      place('다', 37.7, 127, '공원'),
    ]);
    expect(picked.map((p) => p.type)).toEqual(['문화공간', '공원']);
  });
});
