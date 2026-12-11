import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@/i18n/config';
import useLocationStore from '@/stores/useLocationStore';
import { stubFetch, withSwr } from '@/test/render';
import Weather from './Weather';

const initial = useLocationStore.getState();
const isForecast = (url: URL) => url.searchParams.get('type') === 'forecast';
const weather = (temp: number) => ({
  weather: [{ description: '맑음', icon: '01d' }],
  main: { temp },
});
const ok = (url: URL, temp = 20) => ({ body: isForecast(url) ? { list: [] } : weather(temp) });

describe('Weather', () => {
  beforeEach(() => useLocationStore.setState(initial, true));
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('첫 접속에서 현재 날씨와 예보를 한 번씩만 부른다', async () => {
    const calls = stubFetch((url) => ok(url));
    render(<Weather />, { wrapper: withSwr });
    await screen.findAllByText('20');
    expect(calls.map((url) => url.searchParams.get('type')).sort()).toEqual([
      'forecast',
      'weather',
    ]);
  });

  it('실패하면 안내를 보여 주고, 다시 시도하면 날씨가 나온다', async () => {
    let down = true;
    stubFetch((url) => (down ? { status: 502, body: { message: 'x' } } : ok(url)));
    render(<Weather />, { wrapper: withSwr });
    expect(await screen.findByRole('alert')).toHaveTextContent('날씨 정보를 불러오지 못했습니다');
    down = false;
    fireEvent.click(screen.getByRole('button', { name: '다시 시도' }));
    expect((await screen.findAllByText('20')).length).toBeGreaterThan(0);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('늦게 온 이전 구의 날씨가 새로 고른 구를 덮지 않는다', async () => {
    let releaseOld = () => {};
    const held = new Promise<void>((resolve) => (releaseOld = resolve));
    stubFetch(async (url) => {
      const old = url.searchParams.get('lat')?.startsWith('37.5608');
      if (old) await held;
      return ok(url, old ? 1 : 25);
    });
    render(<Weather />, { wrapper: withSwr });
    act(() => useLocationStore.getState().setLocation('강남구'));
    await screen.findAllByText('25');
    await act(async () => {
      releaseOld();
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    expect(screen.getAllByText('25').length).toBeGreaterThan(0);
    expect(screen.getByText('강남구')).toBeInTheDocument();
  });

  it('현재 위치를 재는 동안 이전 구의 날씨를 현재 위치 것처럼 보여 주지 않는다', async () => {
    stubFetch((url) => ok(url));
    vi.stubGlobal('navigator', { geolocation: { getCurrentPosition: vi.fn() } });
    render(<Weather />, { wrapper: withSwr });
    await screen.findAllByText('20');
    act(() => useLocationStore.getState().setLocation('현재 위치'));
    await waitFor(() => expect(screen.queryByText('현재 위치')).toBeNull());
    expect(screen.queryAllByText('20')).toHaveLength(0);
  });
});
