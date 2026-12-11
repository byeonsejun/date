import { create } from 'zustand';

type RecommendState = {
  /** 추천 식당 목록을 펼쳤는지 */
  expansion: boolean;
  setExpansion: (expansion: boolean) => void;
};

const useRecommendStore = create<RecommendState>()((set) => ({
  expansion: false,
  setExpansion: (expansion) => set({ expansion }),
}));

export default useRecommendStore;
