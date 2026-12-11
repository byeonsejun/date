import { create } from 'zustand';
import { CURRENT_LOCATION, DEFAULT_DISTRICT, findDistrict } from '@/constants/districts';
import type { GeoInfo } from '@/utils/geo';

type LocationState = {
  /** 선택한 구의 한국어 이름, 또는 '현재 위치' */
  location: string;
  /** 마지막으로 고른 구. 현재 위치를 확인하지 못하면 여기로 돌아간다. */
  lastDistrict: string;
  setLocation: (location: string) => void;

  /** 측정한 현재 위치. 재는 중이거나 실패하면 undefined */
  myGeoInfo: GeoInfo | undefined;
  setMyGeoInfo: (info: GeoInfo | undefined) => void;
};

const useLocationStore = create<LocationState>()((set) => ({
  location: DEFAULT_DISTRICT,
  lastDistrict: DEFAULT_DISTRICT,
  setLocation: (location) =>
    set(location === CURRENT_LOCATION ? { location } : { location, lastDistrict: location }),

  myGeoInfo: undefined,
  setMyGeoInfo: (info) => set({ myGeoInfo: info }),
}));

/** 날씨와 맛집을 찾을 기준 좌표. 현재 위치를 아직 모르면 undefined */
export const useSelectedPoint = (): { lat: number; lon: number } | undefined => {
  const location = useLocationStore((state) => state.location);
  const myPoint = useLocationStore((state) => state.myGeoInfo?.point);
  if (location === CURRENT_LOCATION) return myPoint && { lat: myPoint.lat, lon: myPoint.lng };
  return findDistrict(location);
};

export default useLocationStore;
