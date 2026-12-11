import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@/i18n/config';
import useLocationStore from '@/stores/useLocationStore';
import useUiStore from '@/stores/useUiStore';
import { stubFetch, withSwr } from '@/test/render';
import NoticeToast from './NoticeToast';
import SelectFilter from './SelectFilter';

const initialLocation = useLocationStore.getState();
const initialUi = useUiStore.getState();

type Measure = (ok: PositionCallback, fail: PositionErrorCallback) => void;
const stubGeolocation = (measure: Measure, permission: PermissionState = 'prompt') =>
  vi.stubGlobal('navigator', {
    geolocation: { getCurrentPosition: measure },
    permissions: { query: async () => ({ state: permission }) },
  });
const found: Measure = (ok) =>
  ok({ coords: { latitude: 37.5, longitude: 127.03 } } as GeolocationPosition);
const failed =
  (code: number): Measure =>
  (_ok, fail) =>
    fail({ code } as GeolocationPositionError);

const component = (long_name: string, type: string) => ({ long_name, types: [type] });
const inGangnam = {
  plus_code: { compound_code: 'X 대한민국 서울특별시 강남구' },
  results: [
    {
      address_components: [
        component('역삼동', 'sublocality_level_2'),
        component('강남구', 'sublocality_level_1'),
      ],
      geometry: { location: { lat: 37.5, lng: 127.03 } },
    },
  ],
};

const setup = () =>
  render(
    <>
      <SelectFilter />
      <NoticeToast />
    </>,
    { wrapper: withSwr }
  );
const choose = (value: string) =>
  fireEvent.change(screen.getByRole('combobox'), { target: { value } });
const chosen = () => useLocationStore.getState().location;

describe('SelectFilter 현재 위치', () => {
  beforeEach(() => {
    useLocationStore.setState(initialLocation, true);
    useUiStore.setState(initialUi, true);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('서울 안이면 측정한 좌표를 저장하고 현재 위치에 머문다', async () => {
    stubGeolocation(found);
    stubFetch(() => ({ body: inGangnam }));
    setup();
    choose('현재 위치');
    await waitFor(() => expect(useLocationStore.getState().myGeoInfo?.gu.long_name).toBe('강남구'));
    expect(chosen()).toBe('현재 위치');
  });

  it.each([
    ['권한 거부', failed(1), inGangnam, 200, '위치정보 제공을 차단'],
    ['시간 초과', failed(3), inGangnam, 200, '현재 위치를 확인하지 못했습니다'],
    ['주소 조회 실패', found, { message: 'x' }, 502, '현재 위치를 확인하지 못했습니다'],
    [
      '구를 알 수 없음',
      found,
      { plus_code: inGangnam.plus_code, results: [] },
      200,
      '현재 위치를 확인하지 못했습니다',
    ],
    [
      '서울 밖',
      found,
      { plus_code: { compound_code: '' }, results: [] },
      200,
      '서울 지역만 서비스',
    ],
  ])('%s: 보던 구로 돌아가고 이유를 알린다', async (_name, measure, body, status, message) => {
    stubGeolocation(measure);
    stubFetch(() => ({ status, body }));
    setup();
    choose('종로구');
    choose('현재 위치');
    expect(await screen.findByRole('status')).toHaveTextContent(message);
    expect(chosen()).toBe('종로구');
  });

  it('재는 중에 다른 구를 고르면 늦게 온 결과를 버린다', async () => {
    let finish = () => {};
    stubGeolocation((_ok, fail) => {
      finish = () => fail({ code: 3 } as GeolocationPositionError);
    });
    setup();
    choose('현재 위치');
    choose('강남구');
    await act(async () => finish());
    expect(chosen()).toBe('강남구');
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('위치 권한을 이미 허용했으면 첫 접속에서 바로 잰다', async () => {
    stubGeolocation(found, 'granted');
    stubFetch(() => ({ body: inGangnam }));
    setup();
    await waitFor(() => expect(chosen()).toBe('현재 위치'));
  });
});
