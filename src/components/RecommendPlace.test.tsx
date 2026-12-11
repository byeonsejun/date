import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@/i18n/config';
import useMapStore from '@/stores/useMapStore';
import useUiStore from '@/stores/useUiStore';
import { stubFetch, withSwr } from '@/test/render';
import RecommendPlace from './RecommendPlace';

const initial = useUiStore.getState();
const facility = (title: string, type: string, contentType: string) => ({
  id: title,
  type,
  title,
  contentType,
  lat: 37.561,
  lng: 126.995,
  img: 'a',
  url: 'b',
  phone: 'c',
  address: 'd',
  desc: '가'.repeat(100),
});
const places = [
  facility('미술관', '문화공간', '미술관/갤러리'),
  facility('공연장', '문화공간', '공연장'),
  facility('도서관', '문화공간', '도서관'),
  facility('공원', '공원', '공원'),
];
const sky = (icon: string) => ({ main: { temp: 20 }, weather: [{ description: '', icon }] });

/** 오늘은 맑고 내일 정오에는 비 */
const serve = (weatherDown = false) =>
  stubFetch((url) => {
    if (url.pathname.startsWith('/api/places')) return { body: places };
    if (weatherDown) return { status: 502, body: {} };
    if (url.searchParams.get('type') === 'weather') return { body: sky('01d') };
    const noon = new Date();
    noon.setDate(noon.getDate() + 1);
    noon.setHours(12, 0, 0, 0);
    return { body: { list: [{ dt: noon.getTime() / 1000, ...sky('10d') }] } };
  });
const titles = () =>
  screen.getAllByRole('listitem').map((li) => li.querySelector('span')?.textContent);

describe('RecommendPlace', () => {
  beforeEach(() => useUiStore.setState(initial, true));
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('날씨 탭을 바꾸면 그날 날씨로 다시 추천한다', async () => {
    serve();
    render(<RecommendPlace />, { wrapper: withSwr });
    expect(await screen.findByText('맑은 날씨라 공원이 좋아요')).toBeInTheDocument();
    expect(titles()[0]).toBe('공원');
    act(() => useUiStore.getState().setWeatherDay(1));
    expect(await screen.findAllByText('비 예보가 있어 실내로')).toHaveLength(3);
    expect(titles()).not.toContain('공원');
  });

  it('다른 추천 보기를 누르면 다음 묶음이 나오고, 끝나면 처음으로 돌아온다', async () => {
    serve();
    render(<RecommendPlace />, { wrapper: withSwr });
    const more = await screen.findByRole('button', { name: '다른 추천 보기' });
    const before = titles();
    fireEvent.click(more);
    expect(titles()).toHaveLength(1);
    expect(before).not.toContain(titles()[0]);
    fireEvent.click(more);
    expect(titles()).toEqual(before);
  });

  it('날씨를 못 받아도 추천은 나온다', async () => {
    serve(true);
    render(<RecommendPlace />, { wrapper: withSwr });
    expect(await screen.findAllByRole('listitem')).toHaveLength(3);
  });

  it('지도 버튼을 누르면 그 장소를 연다', async () => {
    serve();
    render(<RecommendPlace />, { wrapper: withSwr });
    fireEvent.click(await screen.findByRole('button', { name: /^공원/ }));
    expect(useMapStore.getState().selectedMarker).toBe('공원');
  });
});
