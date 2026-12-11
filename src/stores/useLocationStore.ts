import { create } from 'zustand';
import type { District, LocationInfo, PlaceSources } from '@/types/place';
import type { GeoInfo } from '@/utils/geo';

type LocationState = PlaceSources & {
  /** 선택한 구의 한국어 이름, 또는 '현재 위치' */
  location: string;
  setLocation: (location: string) => void;

  allDistrictInfo: District[];
  setLocationInfo: (info: LocationInfo) => void;

  myGeoInfo: GeoInfo | undefined;
  setMyGeoInfo: (info: GeoInfo) => void;
};

const useLocationStore = create<LocationState>()((set) => ({
  location: '중구',
  setLocation: (location) => set({ location }),

  allDistrictInfo: [],
  culturalSpaceInfo: [],
  dodreamgilInfo: [],
  parkInfo: [],
  setLocationInfo: ({ localInfoData, culturalSpaceInfo, dodreamgilInfo, parkInfo }) =>
    set({ allDistrictInfo: localInfoData, culturalSpaceInfo, dodreamgilInfo, parkInfo }),

  myGeoInfo: undefined,
  setMyGeoInfo: (info) => set({ myGeoInfo: info }),
}));

export default useLocationStore;
