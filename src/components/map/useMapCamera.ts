import { useCallback, useEffect, useRef, useState } from 'react';
import { CURRENT_LOCATION, findDistrict } from '@/constants/districts';
import useLocationStore from '@/stores/useLocationStore';
import useMapStore from '@/stores/useMapStore';

/** 중구 */
export const DEFAULT_CENTER = { lat: 37.560825, lng: 126.995069 };
const TILT_ENABLE_ZOOM = 16;
const DISTRICT_ZOOM = 15;

/** 선택한 구(또는 현재 위치)로 지도를 옮기고, 데스크톱에서만 확대에 맞춰 기울인다. */
export default function useMapCamera(isDesktop: boolean) {
  const mapRef = useRef<google.maps.Map | null>(null);
  const [tilt, setTilt] = useState(45);
  const location = useLocationStore((state) => state.location);
  const myPoint = useLocationStore((state) => state.myGeoInfo?.point);
  const setSelectedMarker = useMapStore((state) => state.setSelectedMarker);

  const applyTilt = useCallback((map: google.maps.Map, next: number) => {
    if (map.getTilt() !== next) map.setTilt(next);
    setTilt(next);
  }, []);

  const syncTiltByZoom = () => {
    const map = mapRef.current;
    if (!map) return;
    applyTilt(map, isDesktop && (map.getZoom() ?? 0) >= TILT_ENABLE_ZOOM ? 45 : 0);
  };

  const moveToLocation = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    if (location === CURRENT_LOCATION && !myPoint) return;
    const district = findDistrict(location);
    const center =
      location === CURRENT_LOCATION && myPoint
        ? myPoint
        : district
          ? { lat: district.lat, lng: district.lon }
          : DEFAULT_CENTER;
    setSelectedMarker(null);
    map.setZoom(DISTRICT_ZOOM);
    applyTilt(map, isDesktop ? 45 : 0);
    map.panTo(center);
  }, [applyTilt, isDesktop, location, myPoint, setSelectedMarker]);

  useEffect(() => {
    moveToLocation();
  }, [moveToLocation]);

  const onLoad = (map: google.maps.Map) => {
    mapRef.current = map;
    syncTiltByZoom();
    moveToLocation();
  };

  return { tilt, onLoad, onZoomChanged: syncTiltByZoom };
}
