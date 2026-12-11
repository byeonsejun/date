import { useEffect } from 'react';
import { CURRENT_LOCATION } from '@/constants/districts';
import { LocationError, locateInSeoul } from '@/service/currentLocation';
import useLocationStore from '@/stores/useLocationStore';
import useUiStore from '@/stores/useUiStore';

/**
 * '현재 위치'를 고를 때마다 위치를 새로 잰다. 실패하면 보던 구로 돌아가고 이유를 알린다.
 * 재는 중에 다른 구를 고르면 늦게 온 결과는 버린다.
 */
export default function useCurrentLocation() {
  const location = useLocationStore((state) => state.location);

  useEffect(() => {
    if (location !== CURRENT_LOCATION) return;
    const { setMyGeoInfo } = useLocationStore.getState();
    let cancelled = false;
    setMyGeoInfo(undefined);
    locateInSeoul()
      .then((geoInfo) => {
        if (!cancelled) setMyGeoInfo(geoInfo);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const expected = error instanceof LocationError;
        if (!expected) console.error('[useCurrentLocation]', error);
        const { lastDistrict, setLocation } = useLocationStore.getState();
        setLocation(lastDistrict);
        useUiStore.getState().setNotice(expected ? error.reason : 'unresolved');
      });
    return () => {
      cancelled = true;
    };
  }, [location]);

  // 위치 권한을 이미 허용한 사람은 첫 접속에서 바로 잰다. 아니면 권한 창을 먼저 띄우지 않는다.
  useEffect(() => {
    let cancelled = false;
    navigator.permissions
      ?.query({ name: 'geolocation' })
      .then(({ state }) => {
        if (!cancelled && state === 'granted')
          useLocationStore.getState().setLocation(CURRENT_LOCATION);
      })
      .catch(() => {
        // 권한 조회를 지원하지 않는 브라우저. 사용자가 직접 고르면 된다.
      });
    return () => {
      cancelled = true;
    };
  }, []);
}
