import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import '@/i18n/config';
import useRecommendStore from '@/stores/useRecommendStore';
import { stubFetch, withSwr } from '@/test/render';
import RecommendFood from './RecommendFood';

const initial = useRecommendStore.getState();
const restaurant = {
  placeId: 'p1',
  name: '시험식당',
  rating: 4.5,
  userRatingsTotal: 3,
  openNow: true,
  lat: 37.5,
  lon: 127,
  imgSrc: '/a.png',
};

describe('RecommendFood', () => {
  afterEach(() => {
    cleanup();
    useRecommendStore.setState(initial, true);
    vi.unstubAllGlobals();
  });

  it('맛집 요청이 실패해도 화면이 살아 있고 다시 시도할 수 있다', async () => {
    let down = true;
    const calls = stubFetch(() =>
      down ? { status: 500, body: { message: 'x' } } : { body: [restaurant] }
    );
    render(<RecommendFood />, { wrapper: withSwr });
    expect(calls).toHaveLength(0);
    fireEvent.click(screen.getByTitle('추천 식당 보기'));
    expect(await screen.findByRole('alert')).toHaveTextContent('맛집 정보를 불러오지 못했습니다');
    down = false;
    fireEvent.click(screen.getByRole('button', { name: '다시 시도' }));
    expect(await screen.findByText('시험식당')).toBeInTheDocument();
  });

  it('추천할 맛집이 없으면 빈 칸 대신 안내한다', async () => {
    stubFetch(() => ({ body: [] }));
    render(<RecommendFood />, { wrapper: withSwr });
    fireEvent.click(screen.getByTitle('추천 식당 보기'));
    expect(await screen.findByText('표시할 데이터가 없습니다.')).toBeInTheDocument();
  });
});
