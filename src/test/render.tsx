import type { ReactNode } from 'react';
import { SWRConfig } from 'swr';
import { vi } from 'vitest';
import SWRConfigContext from '@/context/SWRConfigContext';

/** 앱과 같은 SWR 설정을 쓰되 테스트마다 캐시를 비운다. */
export const withSwr = ({ children }: { children: ReactNode }) => (
  <SWRConfigContext>
    <SWRConfig value={{ provider: () => new Map() }}>{children}</SWRConfig>
  </SWRConfigContext>
);

type Reply = { status?: number; body: unknown } | Promise<{ status?: number; body: unknown }>;

/** 주소별 응답을 정한 fetch. 부른 주소를 calls 에 남긴다. */
export function stubFetch(reply: (url: URL) => Reply) {
  const calls: URL[] = [];
  vi.stubGlobal('fetch', async (input: string) => {
    const url = new URL(input, 'http://localhost');
    calls.push(url);
    const { status = 200, body } = await reply(url);
    return new Response(JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json' },
    });
  });
  return calls;
}
