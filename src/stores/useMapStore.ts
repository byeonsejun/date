import { create } from 'zustand';
import type { PlaceCategory } from '@/types/place';

/** 장소 id(Place.id) · 지점 id(Spot.id) · 식당 id(restaurantMarkerId) 중 하나 */
type MarkerId = string | null;

type MapState = {
  overMarker: MarkerId;
  selectedMarker: MarkerId;
  setSelectedMarker: (marker: MarkerId) => void;
  handleMarker: (type: 'in' | 'out' | 'click', id?: string) => void;

  selectedType: PlaceCategory;
  setSelectedType: (type: PlaceCategory) => void;
  onClickRecommendMaker: (id: string) => void;
};

export const CURRENT_LOCATION_MARKER = 'me';
export const restaurantMarkerId = (placeId: string) => `restaurant:${placeId}`;

const useMapStore = create<MapState>()((set) => ({
  overMarker: null,
  selectedMarker: null,
  setSelectedMarker: (marker) => set({ selectedMarker: marker }),
  handleMarker: (type, id) => {
    switch (type) {
      case 'in':
        set({ overMarker: id ?? null });
        break;
      case 'out':
        set({ overMarker: null });
        break;
      case 'click':
        set({ selectedMarker: id ?? null });
        break;
    }
  },

  selectedType: '전체',
  setSelectedType: (type) => set({ selectedType: type }),
  onClickRecommendMaker: (id) => set({ selectedMarker: id, selectedType: '전체' }),
}));

export default useMapStore;
