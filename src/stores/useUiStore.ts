import { create } from 'zustand';

type UiState = {
  seoulOnlyToastVisible: boolean;
  setSeoulOnlyToastVisible: (visible: boolean) => void;
  showSeoulOnlyToast: () => void;
};

const useUiStore = create<UiState>()((set) => ({
  seoulOnlyToastVisible: false,
  setSeoulOnlyToastVisible: (visible) => set({ seoulOnlyToastVisible: visible }),
  showSeoulOnlyToast: () => set({ seoulOnlyToastVisible: true }),
}));

export default useUiStore;
