import { beforeEach, describe, expect, it } from 'vitest';
import useMapStore from './useMapStore';

const initial = useMapStore.getState();

describe('useMapStore', () => {
  beforeEach(() => useMapStore.setState(initial, true));

  it('handleMarker 로 올린 마커와 고른 마커를 따로 바꾼다', () => {
    useMapStore.getState().handleMarker('in', 'a');
    expect(useMapStore.getState().overMarker).toBe('a');

    useMapStore.getState().handleMarker('click', 'b');
    expect(useMapStore.getState().selectedMarker).toBe('b');

    useMapStore.getState().handleMarker('out');
    expect(useMapStore.getState().overMarker).toBeNull();
  });
});
