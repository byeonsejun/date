// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { DISTRICT_SLUGS } from '@/constants/districts';
import type { Place } from '@/types/place';
import { GET, generateStaticParams } from './route';

const get = (district: string) =>
  GET(new Request(`http://localhost/api/places/${district}`), {
    params: Promise.resolve({ district }),
  });

describe('/api/places/[district]', () => {
  it('25개 구를 모두 미리 만들고, 어느 구든 장소가 있고 id 가 겹치지 않는다', async () => {
    expect(generateStaticParams()).toHaveLength(25);
    for (const slug of DISTRICT_SLUGS) {
      const places: Place[] = await (await get(slug)).json();
      expect(places.length, slug).toBeGreaterThan(0);
      expect(new Set(places.map((p) => p.id)).size, slug).toBe(places.length);
    }
  });

  it('없는 구는 404 다', async () => {
    expect((await get('busan')).status).toBe(404);
  });
});
