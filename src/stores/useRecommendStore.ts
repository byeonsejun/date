import { create } from 'zustand';
import type { NormalizedRestaurant } from '@/types/external-api';

type RecommendState = {
  recommendData: NormalizedRestaurant[] | undefined;
  setRecommendData: (restaurants: NormalizedRestaurant[]) => void;
  expansion: boolean;
  setExpansion: (expansion: boolean) => void;
};

const useRecommendStore = create<RecommendState>()((set) => ({
  recommendData: undefined,
  setRecommendData: (restaurants) => set({ recommendData: restaurants }),
  expansion: false,
  setExpansion: (expansion) => set({ expansion }),
}));

export default useRecommendStore;
