import { create } from 'zustand';

/** 현재 위치를 쓰지 못한 이유. 안내 문구를 고르는 데 쓴다. */
export type LocationFailure = 'denied' | 'outside' | 'unresolved';

type UiState = {
  notice: LocationFailure | null;
  setNotice: (notice: LocationFailure | null) => void;
};

const useUiStore = create<UiState>()((set) => ({
  notice: null,
  setNotice: (notice) => set({ notice }),
}));

export default useUiStore;
