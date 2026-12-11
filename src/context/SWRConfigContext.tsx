'use client';

import type { ReactNode } from 'react';
import { SWRConfig } from 'swr';

async function fetchJson(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  return res.json();
}

export default function SWRConfigContext({ children }: { children: ReactNode }) {
  return <SWRConfig value={{ fetcher: fetchJson, revalidateOnFocus: false }}>{children}</SWRConfig>;
}
