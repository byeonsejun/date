import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import '@/i18n/config';
import MapErrorBoundary from './MapErrorBoundary';

const Broken = (): never => {
  throw new Error('지도 오류');
};

describe('MapErrorBoundary', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('지도에서 오류가 나도 나머지 화면은 남는다', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <>
        <p>날씨</p>
        <MapErrorBoundary>
          <Broken />
        </MapErrorBoundary>
      </>
    );
    expect(screen.getByText('날씨')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('지도를 불러오지 못했습니다');
  });
});
