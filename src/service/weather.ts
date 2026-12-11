import { DEFAULT_DISTRICT } from '@/constants/districts';
import i18n from '@/i18n/config';
import type {
  GoogleGeocodeResponse,
  WeatherCurrentResponse,
  WeatherForecastResponse,
} from '@/types/external-api';
import type { ForecastItem } from '@/types/weather';
import { parseGeoInfo, type GeoInfo } from '@/utils/geo';
import { createStorageItem, removeStorageItem } from '@/utils/util';
import { format, fromUnixTime } from 'date-fns';

async function fetchJsonOrThrow<T>(url: string): Promise<T> {
  const res = await fetch(url);
  const contentType = res.headers.get('content-type') ?? '';
  const isJson = contentType.includes('application/json');
  if (!res.ok) {
    if (isJson) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody?.message || `Request failed: ${res.status}`);
    }
    const text = await res.text();
    throw new Error(text?.slice(0, 120) || `Request failed: ${res.status}`);
  }
  if (!isJson) {
    const text = await res.text();
    throw new Error(text?.slice(0, 120) || 'Expected JSON response');
  }
  return res.json();
}

// 오늘의 날씨정보 받아오기 (lang: OpenWeather description 언어. 미전달 시 BFF가 ko 기본)
export const getRealTimeWeather = async (lat: number, lon: number, lang?: string) => {
  const type = 'weather';
  const langParam = lang ? `&lang=${lang}` : '';
  const todayWeather = await fetchJsonOrThrow<WeatherCurrentResponse>(
    `/api/weather?type=${type}&lat=${lat}&lon=${lon}${langParam}`
  );
  return todayWeather;
};

// 미래의 날씨정보 받아오기
export const getForecastWeather = async (
  lat: number,
  lon: number,
  lang?: string
): Promise<ForecastItem[]> => {
  const langParam = lang ? `&lang=${lang}` : '';
  const { list } = await fetchJsonOrThrow<WeatherForecastResponse>(
    `/api/weather?type=forecast&lat=${lat}&lon=${lon}${langParam}`
  );
  const now = Date.now();
  return list.map((item) => {
    const date = fromUnixTime(item.dt);
    const endOfItemDay = fromUnixTime(item.dt);
    endOfItemDay.setHours(23, 59, 59);
    return {
      ...item,
      date,
      time: format(date, 'ha'),
      day_value: Math.floor((endOfItemDay.getTime() - now) / (1000 * 60 * 60 * 24)),
    };
  });
};

export const getUserGeoInfo = (
  getRealTimeLocation: (coords: GeolocationCoordinates) => void,
  setMyGeoInfo: (info: GeoInfo) => void,
  getSelectLocation: (district: string) => void,
  setLocation: (district: string) => void,
  onSeoulOnlyNotice?: () => void
) => {
  removeStorageItem('outside');
  navigator.geolocation.getCurrentPosition(
    async ({ coords }) => {
      try {
        const res = await fetch(`/api/location?lat=${coords.latitude}&lon=${coords.longitude}`);
        const data: GoogleGeocodeResponse = await res.json();
        if (data.plus_code.compound_code.split(' ')[2] !== '서울특별시') {
          onSeoulOnlyNotice?.();
          setLocation(DEFAULT_DISTRICT);
          getSelectLocation(DEFAULT_DISTRICT);
          removeStorageItem('locationAgree');
          createStorageItem('outside', 'true');
          return;
        }

        const geoInfo = parseGeoInfo(data.results);
        // 예전에는 빈 객체를 저장해서, 좌표를 읽는 지도가 그대로 멈췄다.
        if (!geoInfo) throw new Error('현재 위치의 구를 알 수 없습니다.');
        getRealTimeLocation(coords);
        setMyGeoInfo(geoInfo);
        createStorageItem('locationAgree', 'true');
      } catch (error) {
        console.error('[getUserGeoInfo] failed to resolve current location:', error);
        alert(i18n.getFixedT(i18n.language)('location.dataRequestError'));
      }
    },
    () => {
      // 권한 거부(1) · 위치를 알 수 없음(2) · 시간 초과(3)
      setLocation(DEFAULT_DISTRICT);
      getSelectLocation(DEFAULT_DISTRICT);
      removeStorageItem('locationAgree');
    },
    { enableHighAccuracy: true, maximumAge: 0 }
  );
};
