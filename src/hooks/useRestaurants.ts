import { useTranslation } from 'react-i18next';
import useSWRImmutable from 'swr/immutable';
import { useSelectedPoint } from '@/stores/useLocationStore';
import useRecommendStore from '@/stores/useRecommendStore';
import type { NormalizedRestaurant } from '@/types/external-api';

const NO_RESTAURANTS: NormalizedRestaurant[] = [];

/** 선택한 지점 근처의 맛집. 목록을 펼쳤을 때만 부르고, 목록과 지도 마커가 같은 응답을 쓴다. */
export default function useRestaurants() {
  const { i18n } = useTranslation();
  const point = useSelectedPoint();
  const expansion = useRecommendStore((state) => state.expansion);
  const { data, error, isLoading, mutate } = useSWRImmutable<NormalizedRestaurant[]>(
    expansion && point
      ? `/api/restaurants?lat=${point.lat}&lon=${point.lon}&lang=${i18n.language}`
      : null
  );
  return {
    restaurants: data ?? NO_RESTAURANTS,
    failed: Boolean(error) && !data && !isLoading,
    loading: isLoading || !point,
    retry: () => void mutate(),
  };
}
