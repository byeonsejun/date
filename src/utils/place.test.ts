import { describe, expect, it } from 'vitest';
import type { PlaceSources } from '@/types/place';
import { getPlaces, pickRandomPlaces } from './place';

const trail = (name: string, latitude: number, longitude: number) => ({
  latitude,
  longitude,
  CPI_NAME: name,
  COURSE_CATEGORY_NM: '생태문화길',
  COURSE_NAME: '중구 코스',
  DISTANCE: '1.0km',
  LEAD_TIME: '20분',
  DETAIL_COURSE: 'A~B',
  COURSE_LEVEL: '1',
});

const sources: PlaceSources = {
  culturalSpaceInfo: [
    {
      location: '중구',
      data: [
        {
          X_COORD: '37.56',
          Y_COORD: '126.99',
          FAC_NAME: '문화센터',
          SUBJCODE: '공연장',
          MAIN_IMG: 'img.jpg',
          PHNE: '02-1234-5678',
          address: '서울 중구',
        },
      ],
    },
  ],
  parkInfo: [
    {
      location: '중구',
      data: [
        {
          latitude: '37.57',
          longitude: '127.0',
          p_park: '남산공원',
          p_img: null,
          template_url: null,
        },
      ],
    },
  ],
  dodreamgilInfo: [
    { location: '종로구,중구', data: [trail('흥인지문', 37.57, 127.01)] },
    { location: '중구', data: [trail('남산골', 37.55, 126.98), trail('흥인지문', 37.57, 127.01)] },
    { location: '중랑구', data: [trail('용마산', 37.58, 127.09)] },
  ],
};

describe('getPlaces', () => {
  it('전체는 문화공간 · 공원 · 두드림길을 이 순서로 합친다', () => {
    const places = getPlaces('전체', '중구', sources);
    expect(places.map((p) => p.type)).toEqual(['문화공간', '공원', '두드림길', '두드림길']);
  });

  it('카테고리를 고르면 그 종류만 준다', () => {
    expect(getPlaces('공원', '중구', sources).map((p) => p.title)).toEqual(['남산공원']);
  });

  it('문자열 좌표를 숫자로 바꾸고, 문화공간은 X 를 위도로 읽는다', () => {
    const [culture] = getPlaces('문화공간', '중구', sources);
    expect(culture).toMatchObject({ lat: 37.56, lng: 126.99 });
  });

  it('원본의 null 은 undefined 로 바꿔 화면이 빈 값으로 다루게 한다', () => {
    const [park] = getPlaces('공원', '중구', sources);
    expect(park).toMatchObject({ img: undefined, url: undefined });
  });

  it('여러 구에 걸친 두드림길을 포함하고, 겹치는 지점은 한 번만 준다', () => {
    const titles = getPlaces('두드림길', '중구', sources).map((p) => p.title);
    expect(titles).toEqual(['흥인지문', '남산골']);
  });

  it('좌표를 읽을 수 없는 장소는 뺀다', () => {
    const broken: PlaceSources = {
      ...sources,
      culturalSpaceInfo: [
        {
          location: '중구',
          data: [
            { X_COORD: '37.57~2', Y_COORD: '126.98', FAC_NAME: '깨진 좌표', SUBJCODE: '기타' },
          ],
        },
      ],
    };
    expect(getPlaces('문화공간', '중구', broken)).toEqual([]);
  });

  it('데이터에 없는 구면 빈 목록이다', () => {
    expect(getPlaces('전체', '하남시', sources)).toEqual([]);
  });
});

describe('pickRandomPlaces', () => {
  it('종류마다 하나씩 고른다', () => {
    expect(pickRandomPlaces('중구', sources).map((p) => p.type)).toEqual([
      '문화공간',
      '공원',
      '두드림길',
    ]);
  });

  it('그 구에 없는 종류는 건너뛴다', () => {
    expect(pickRandomPlaces('중랑구', sources).map((p) => p.title)).toEqual(['용마산']);
  });
});
