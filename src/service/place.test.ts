import { describe, expect, it } from 'vitest';
import type { PlaceSources } from '@/types/place';
import { getPlaces } from './place';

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

  it.each(['없음', '정보없음', '정보 없음', '-', ' '])(
    '연락처와 홈페이지에 적힌 "%s"은 빈 값으로 바꾼다',
    (blank) => {
      const record = sources.culturalSpaceInfo[0].data[0];
      const data = [{ ...record, PHNE: blank, HOMEPAGE: blank }];
      const [place] = getPlaces('문화공간', '중구', {
        ...sources,
        culturalSpaceInfo: [{ location: '중구', data }],
      });
      expect(place).toMatchObject({ phone: undefined, url: undefined });
    }
  );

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

  it('서울 밖 좌표는 뺀다', () => {
    const outside: PlaceSources = {
      ...sources,
      dodreamgilInfo: [{ location: '노원구', data: [trail('영휘원', 35.299, 129.797)] }],
    };
    expect(getPlaces('두드림길', '노원구', outside)).toEqual([]);
  });

  it('위도가 같아도 장소마다 다른 id 를 준다', () => {
    const same: PlaceSources = {
      ...sources,
      dodreamgilInfo: [
        {
          location: '중구',
          data: [
            trail('가', 37.55, 126.98),
            trail('나', 37.55, 126.98),
            trail('가', 37.55, 126.99),
          ],
        },
      ],
    };
    const ids = getPlaces('두드림길', '중구', same).map((p) => p.id);
    expect(new Set(ids).size).toBe(3);
  });

  it('문화공간에 두 번 들어 있는 같은 장소는 한 번만 준다', () => {
    const record = sources.culturalSpaceInfo[0].data[0];
    const twice = { ...sources, culturalSpaceInfo: [{ location: '중구', data: [record, record] }] };
    expect(getPlaces('문화공간', '중구', twice)).toHaveLength(1);
  });

  it('데이터에 없는 구면 빈 목록이다', () => {
    expect(getPlaces('전체', '하남시', sources)).toEqual([]);
  });
});
