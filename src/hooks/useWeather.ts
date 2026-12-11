import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { getWeather } from '@/service/weather';
import { useSelectedPoint } from '@/stores/useLocationStore';

/**
 * 지금 선택한 지점의 날씨. 요청이 지점과 언어로 구분돼서, 늦게 온 이전 지점의 응답이
 * 새로 고른 지점을 덮지 않는다.
 */
export default function useWeather() {
  const { i18n } = useTranslation();
  const point = useSelectedPoint();
  const { data, error, isLoading, mutate } = useSWR(
    point ? ['weather', point.lat, point.lon, i18n.language] : null,
    ([, lat, lon, lang]: [string, number, number, string]) => getWeather(lat, lon, lang)
  );
  return {
    weather: data,
    failed: Boolean(error) && !data && !isLoading,
    // 현재 위치를 재는 동안에는 아직 요청할 좌표가 없다.
    loading: isLoading || !point,
    retry: () => void mutate(),
  };
}
