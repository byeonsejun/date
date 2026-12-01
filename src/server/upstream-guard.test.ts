// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import {
  createTtlCache,
  isInSeoulBounds,
  isValidPhotoReference,
  readJsonBody,
  signPhotoReference,
  snapToGrid,
  verifyPhotoSignature,
} from './upstream-guard';

describe('isInSeoulBounds', () => {
  it('서울 시청과 서울 끝자락은 안, 부산·적도·NaN 은 밖', () => {
    expect(isInSeoulBounds(37.5665, 126.978)).toBe(true);
    expect(isInSeoulBounds(37.7, 127.1)).toBe(true); // 도봉·노원 쪽
    expect(isInSeoulBounds(37.43, 126.9)).toBe(true); // 관악 남쪽
    expect(isInSeoulBounds(35.18, 129.08)).toBe(false);
    expect(isInSeoulBounds(0, 0)).toBe(false);
    expect(isInSeoulBounds(Number.NaN, 127)).toBe(false);
    expect(isInSeoulBounds(Number.POSITIVE_INFINITY, 127)).toBe(false);
  });
});

describe('snapToGrid', () => {
  it('간격에 맞춰 반올림하고 부동소수 잡음을 남기지 않는다', () => {
    expect(snapToGrid(37.56649, 0.001)).toBe(37.566);
    expect(snapToGrid(37.5665, 0.01)).toBe(37.57);
    expect(snapToGrid(126.9781, 0.005)).toBe(126.98);
  });
});

describe('createTtlCache', () => {
  it('수명 안에서는 한 번만 부르고, 지나면 다시 부른다', async () => {
    const cache = createTtlCache<number>(10, 1000);
    const load = vi.fn(async () => 1);
    await cache.get('k', load, 0);
    await cache.get('k', load, 999);
    expect(load).toHaveBeenCalledTimes(1);
    await cache.get('k', load, 1000);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('동시에 들어온 같은 키는 진행 중인 호출 하나를 같이 기다린다', async () => {
    const cache = createTtlCache<number>(10, 1000);
    const load = vi.fn(async () => 7);
    const [a, b] = await Promise.all([cache.get('k', load, 0), cache.get('k', load, 0)]);
    expect([a, b]).toEqual([7, 7]);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('실패는 캐시하지 않는다', async () => {
    const cache = createTtlCache<number>(10, 1000);
    await expect(cache.get('k', async () => Promise.reject(new Error('x')), 0)).rejects.toThrow();
    await Promise.resolve();
    const load = vi.fn(async () => 2);
    await expect(cache.get('k', load, 1)).resolves.toBe(2);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('최대 개수를 넘으면 가장 오래된 키를 버린다', async () => {
    const cache = createTtlCache<number>(2, 1000);
    for (const k of ['a', 'b', 'c']) await cache.get(k, async () => 1, 0);
    expect(cache.size).toBe(2);
  });
});

describe('사진 참조 서명', () => {
  const secret = 'dummy-server-key';
  const ref = 'AWU5eFh_abc-123';

  it('서버가 서명한 참조값만 통과한다', () => {
    const sig = signPhotoReference(ref, secret);
    expect(verifyPhotoSignature(ref, sig, secret)).toBe(true);
    expect(verifyPhotoSignature('AWU5eFh_other', sig, secret)).toBe(false);
    expect(verifyPhotoSignature(ref, sig, 'other-key')).toBe(false);
    expect(verifyPhotoSignature(ref, null, secret)).toBe(false);
    expect(verifyPhotoSignature(ref, 'short', secret)).toBe(false);
  });

  it('참조값 형식은 영문·숫자·_·- 만 받는다', () => {
    expect(isValidPhotoReference(ref)).toBe(true);
    expect(isValidPhotoReference('a&key=x')).toBe(false);
    expect(isValidPhotoReference('a#b')).toBe(false);
    expect(isValidPhotoReference('')).toBe(false);
  });
});

describe('readJsonBody', () => {
  it('깨진 본문은 null', async () => {
    const bad = new Request('http://x/api', { method: 'POST', body: '{nope' });
    expect(await readJsonBody(bad)).toBeNull();
    const ok = new Request('http://x/api', { method: 'POST', body: '{"lat":1}' });
    expect(await readJsonBody(ok)).toEqual({ lat: 1 });
  });
});
