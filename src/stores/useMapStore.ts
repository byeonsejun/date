import { create } from 'zustand';
import type { Place, PlaceCategory } from '@/types/place';

/** 마커는 위도로 구분한다. */
type MarkerId = number | null | undefined;

type MapState = {
  showPoint: Place[] | undefined;
  setShowPoint: (places: Place[]) => void;

  overMarker: MarkerId;
  selectedMarker: MarkerId;
  setSelectedMarker: (marker: MarkerId) => void;
  handleMarker: (type: 'in' | 'out' | 'click', lat?: number) => void;

  selectedType: PlaceCategory;
  setSelectedType: (type: PlaceCategory) => void;
  onClickRecommendMaker: (lat: number) => void;
};

const useMapStore = create<MapState>()((set) => ({
  showPoint: undefined,
  setShowPoint: (places) => set({ showPoint: places }),

  overMarker: undefined,
  selectedMarker: undefined,
  setSelectedMarker: (marker) => set({ selectedMarker: marker }),
  handleMarker: (type, lat) => {
    switch (type) {
      case 'in':
        set({ overMarker: lat });
        break;
      case 'out':
        set({ overMarker: null });
        break;
      case 'click':
        set({ selectedMarker: lat });
        break;
    }
  },

  selectedType: '전체',
  setSelectedType: (type) => set({ selectedType: type }),
  onClickRecommendMaker: (lat) => set({ selectedMarker: lat, selectedType: '전체' }),
}));

export default useMapStore;
