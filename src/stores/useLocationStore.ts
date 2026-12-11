import { create } from 'zustand';
import { DEFAULT_DISTRICT } from '@/constants/districts';
import type { GeoInfo } from '@/utils/geo';

type LocationState = {
  /** 선택한 구의 한국어 이름, 또는 '현재 위치' */
  location: string;
  setLocation: (location: string) => void;

  myGeoInfo: GeoInfo | undefined;
  setMyGeoInfo: (info: GeoInfo) => void;
};

const useLocationStore = create<LocationState>()((set) => ({
  location: DEFAULT_DISTRICT,
  setLocation: (location) => set({ location }),

  myGeoInfo: undefined,
  setMyGeoInfo: (info) => set({ myGeoInfo: info }),
}));

export default useLocationStore;
