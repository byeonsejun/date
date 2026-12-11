import useSWRImmutable from 'swr/immutable';
import { CURRENT_LOCATION, districtSlug } from '@/constants/districts';
import useLocationStore from '@/stores/useLocationStore';
import type { Place } from '@/types/place';

const NO_PLACES: Place[] = [];

/**
 * 지금 선택한 구의 장소 목록. 지도와 추천이 같이 부르지만 SWR 이 요청을 하나로 합치고,
 * 한 번 받은 구는 다시 받지 않는다.
 */
export default function usePlaces() {
  const district = useLocationStore((state) =>
    state.location === CURRENT_LOCATION ? state.myGeoInfo?.gu.long_name : state.location
  );
  const slug = district && districtSlug(district);
  const { data, error, isLoading, mutate } = useSWRImmutable<Place[]>(
    slug ? `/api/places/${slug}` : null
  );
  return {
    places: data ?? NO_PLACES,
    district,
    failed: Boolean(error) && !data && !isLoading,
    // 현재 위치를 재는 동안에는 아직 구를 모른다.
    isLoading: isLoading || !slug,
    retry: () => void mutate(),
  };
}
