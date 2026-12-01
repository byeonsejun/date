// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * 유료 외부 API 를 부르는 BFF 라우트가 키를 쓰기 전에 막는지 본다(ADR 0007).
 * fetch 는 가짜로 바꿔서, 몇 번 불렸는지와 어떤 주소로 불렸는지만 센다. 실제 네트워크는 쓰지 않는다.
 */

const SEOUL = { lat: 37.5665, lon: 126.978 };
const BUSAN = { lat: 35.18, lon: 129.08 };

const geocodeBody = {
  plus_code: { compound_code: 'XXXX+XX 대한민국 서울특별시' },
  results: [],
};
const placesBody = {
  results: [
    {
      place_id: 'p1',
      name: '식당',
      rating: 4.5,
      user_ratings_total: 10,
      formatted_address: '서울',
      geometry: { location: { lat: 37.5, lng: 127 } },
      photos: [{ photo_reference: 'AWU5eFh_ref-1' }],
    },
  ],
};
const weatherBody = { weather: [{ description: '맑음', icon: '01d' }], main: { temp: 3 } };

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });
}

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv('GOOGLE_MAPS_SERVER_KEY', 'dummy-google');
  vi.stubEnv('WEATHER_API_KEY', 'dummy-weather');
  fetchMock = vi.fn(async (url: string) => {
    if (url.includes('/geocode/')) return jsonResponse(geocodeBody);
    if (url.includes('/textsearch/')) return jsonResponse(placesBody);
    if (url.includes('/place/photo')) {
      return new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'image/jpeg' } });
    }
    if (url.includes('openweathermap')) return jsonResponse(weatherBody);
    throw new Error(`unexpected fetch ${url}`);
  });
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('/api/location', () => {
  it('서울 밖 좌표는 Google 을 부르지 않고 서울 밖 응답을 준다', async () => {
    const { GET } = await import('./location/route');
    const res = await GET(new Request(`http://x/api/location?lat=${BUSAN.lat}&lon=${BUSAN.lon}`));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.plus_code.compound_code.split(' ')[2]).not.toBe('서울특별시');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('같은 100m 칸의 서울 좌표는 한 번만 부른다(POST 포함)', async () => {
    const { GET, POST } = await import('./location/route');
    await GET(new Request(`http://x/api/location?lat=37.5662&lon=126.97801`));
    await GET(new Request(`http://x/api/location?lat=37.5663&lon=126.97799`));
    await POST(
      new Request('http://x/api/location', {
        method: 'POST',
        body: JSON.stringify({ lat: 37.5661, lon: 126.978 }),
      })
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain('latlng=37.566,126.978&');
  });

  it('깨진 POST 본문은 400', async () => {
    const { POST } = await import('./location/route');
    const res = await POST(new Request('http://x/api/location', { method: 'POST', body: '{' }));
    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('/api/weather', () => {
  it('서울 밖 좌표는 400, 호출 없음', async () => {
    const { GET } = await import('./weather/route');
    const res = await GET(
      new Request(`http://x/api/weather?type=weather&lat=${BUSAN.lat}&lon=${BUSAN.lon}`)
    );
    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('같은 1km 칸·언어는 한 번만 부르고, CDN 캐시 헤더를 단다', async () => {
    const { GET } = await import('./weather/route');
    const r1 = await GET(new Request(`http://x/api/weather?type=weather&lat=37.5665&lon=126.978`));
    await GET(new Request(`http://x/api/weather?type=weather&lat=37.5681&lon=126.9811`));
    expect(r1.status).toBe(200);
    expect(r1.headers.get('cache-control')).toContain('s-maxage=600');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('/api/restaurants', () => {
  it('서울 밖 좌표는 빈 목록, 호출 없음', async () => {
    const { GET } = await import('./restaurants/route');
    const res = await GET(
      new Request(`http://x/api/restaurants?lat=${BUSAN.lat}&lon=${BUSAN.lon}`)
    );
    expect(await res.json()).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('목록의 사진 주소에는 서명이 붙고, 그 주소로는 사진을 받는다', async () => {
    const { GET } = await import('./restaurants/route');
    const list = await (
      await GET(new Request(`http://x/api/restaurants?lat=${SEOUL.lat}&lon=${SEOUL.lon}`))
    ).json();
    expect(list).toHaveLength(1);
    expect(list[0].imgSrc).toMatch(
      /^\/api\/restaurants\?photoReference=AWU5eFh_ref-1&maxwidth=250&sig=/
    );

    const photo = await GET(new Request(`http://x${list[0].imgSrc}`));
    expect(photo.status).toBe(200);
    expect(photo.headers.get('content-type')).toBe('image/jpeg');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('서명이 없거나 틀린 사진 요청, 다른 폭, 이상한 참조값은 Google 을 부르지 않는다', async () => {
    const { GET } = await import('./restaurants/route');
    const urls = [
      'http://x/api/restaurants?photoReference=AWU5eFh_ref-1&maxwidth=250',
      'http://x/api/restaurants?photoReference=AWU5eFh_ref-1&maxwidth=250&sig=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
      'http://x/api/restaurants?photoReference=a%26key%3Dx&maxwidth=250&sig=x',
      'http://x/api/restaurants?photoReference=AWU5eFh_ref-1&maxwidth=1600&sig=x',
    ];
    for (const u of urls) {
      const res = await GET(new Request(u));
      expect([400, 403]).toContain(res.status);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('같은 500m 칸·언어의 목록은 한 번만 부른다', async () => {
    const { GET, POST } = await import('./restaurants/route');
    await GET(new Request(`http://x/api/restaurants?lat=37.5665&lon=126.978`));
    await POST(
      new Request('http://x/api/restaurants', {
        method: 'POST',
        body: JSON.stringify({ lat: 37.5664, lon: 126.9779 }),
      })
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
