import { useMemo } from 'react';
import { CURRENT_LOCATION } from '@/constants/districts';
import { toCandidates } from '@/recommend/candidates';
import { dayCondition } from '@/recommend/condition';
import { recommend } from '@/recommend/recommend';
import useLocationStore from '@/stores/useLocationStore';
import useUiStore from '@/stores/useUiStore';
import usePlaces from './usePlaces';
import useWeather from './useWeather';

const HOUR_MS = 60 * 60 * 1000;

/** 오늘부터 day 일 뒤의 서울 날짜(YYYY-MM-DD) */
const seoulDate = (day: number) =>
  new Date(Date.now() + (9 + day * 24) * HOUR_MS).toISOString().slice(0, 10);

/** 고른 구와 날짜에 맞춘 추천. 날씨를 받지 못하면 날씨를 빼고 추천한다. */
export default function useRecommendation() {
  const { places, district, failed, isLoading, retry } = usePlaces();
  const { weather, loading: weatherLoading } = useWeather();
  const day = useUiStore((state) => state.weatherDay);
  const me = useLocationStore((state) =>
    state.location === CURRENT_LOCATION ? state.myGeoInfo?.point : undefined
  );

  const condition = weather && dayCondition(weather, day);
  const date = seoulDate(day);
  const candidates = useMemo(
    () => (district ? toCandidates(places, district) : []),
    [places, district]
  );
  const pages = useMemo(
    () => recommend(candidates, { condition, me, date }),
    [candidates, condition, me, date]
  );

  return {
    day,
    pages,
    /** 추천이 새로 만들어지면 바뀌는 값. 보던 묶음을 처음으로 돌리는 데 쓴다. */
    key: [district, condition, date, me?.lat, me?.lng].join('|'),
    failed,
    // 날씨가 늦게 오면 추천이 한 번 바뀌어 보이므로 같이 기다린다.
    loading: isLoading || weatherLoading,
    retry,
  };
}
