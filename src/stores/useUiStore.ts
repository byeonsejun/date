import { create } from 'zustand';

/** 현재 위치를 쓰지 못한 이유. 안내 문구를 고르는 데 쓴다. */
export type LocationFailure = 'denied' | 'outside' | 'unresolved';

type UiState = {
  notice: LocationFailure | null;
  setNotice: (notice: LocationFailure | null) => void;

  /** 날씨 탭에서 고른 날. 오늘 0 · 내일 1 … 추천도 이 날의 날씨로 고른다. */
  weatherDay: number;
  setWeatherDay: (day: number) => void;
};

const useUiStore = create<UiState>()((set) => ({
  notice: null,
  setNotice: (notice) => set({ notice }),

  weatherDay: 0,
  setWeatherDay: (day) => set({ weatherDay: day }),
}));

export default useUiStore;
