'use client';

import type { ReactNode } from 'react';
import { SWRConfig } from 'swr';
import { fetchJson } from '@/utils/fetchJson';

/**
 * 실패하면 화면에 "다시 시도"를 보여 주므로 자동 재시도는 끈다.
 * 날씨와 맛집은 유료 API 라, 장애가 났을 때 열린 탭마다 계속 부르지 않게 한다.
 */
const options = { fetcher: fetchJson, revalidateOnFocus: false, shouldRetryOnError: false };

export default function SWRConfigContext({ children }: { children: ReactNode }) {
  return <SWRConfig value={options}>{children}</SWRConfig>;
}
