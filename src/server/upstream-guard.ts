import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * 유료 외부 API(Google Geocoding·Places, OpenWeather)를 부르는 BFF 라우트가 같이 쓰는 방어 장치.
 *
 * 라우트는 인증 없이 열려 있어서, 막지 않으면 요청 하나가 그대로 유료 호출 하나가 된다.
 * 여기서는 키를 쓰기 전에 세 가지를 건다.
 * - 서비스 지역(서울) 밖 좌표는 외부 호출 없이 끝낸다.
 * - 좌표를 격자에 맞춰 반올림해, 같은 칸의 요청은 같은 결과를 쓰게 한다.
 * - 반올림한 값으로 인스턴스 메모리에 잠깐 캐시한다(POST 도 CDN 없이 재사용되도록).
 * 전체 지출 상한은 Google Cloud 할당량·예산과 Vercel 방화벽이 맡는다(ADR 0007).
 */

/** 서울 전체(북위 37.413~37.715, 동경 126.734~127.269)를 덮는 사각형에 0.02° 여유를 둔 범위. */
export const SEOUL_BOUNDS = {
  minLat: 37.39,
  maxLat: 37.74,
  minLon: 126.71,
  maxLon: 127.29,
} as const;

export function isInSeoulBounds(lat: number, lon: number): boolean {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return false;
  return (
    lat >= SEOUL_BOUNDS.minLat &&
    lat <= SEOUL_BOUNDS.maxLat &&
    lon >= SEOUL_BOUNDS.minLon &&
    lon <= SEOUL_BOUNDS.maxLon
  );
}

/** 격자 간격(step, 도 단위)에 맞춰 반올림한다. 부동소수 잡음은 소수 6자리에서 자른다. */
export function snapToGrid(value: number, step: number): number {
  return Number((Math.round(value / step) * step).toFixed(6));
}

/** 용도별 격자 간격. 0.001° ≈ 100m, 0.005° ≈ 500m, 0.01° ≈ 1km. */
export const GRID_STEP = {
  location: 0.001,
  restaurants: 0.005,
  weather: 0.01,
} as const;

type Entry<T> = { expiresAt: number; value: Promise<T> };

/**
 * 크기와 수명이 정해진 메모리 캐시. 같은 키로 동시에 들어온 요청은 진행 중인 호출 하나를 같이 기다린다.
 * 실패한 호출은 캐시에 남기지 않는다.
 */
export function createTtlCache<T>(maxEntries: number, ttlMs: number) {
  const map = new Map<string, Entry<T>>();
  return {
    get(key: string, load: () => Promise<T>, now: number = Date.now()): Promise<T> {
      const hit = map.get(key);
      if (hit && hit.expiresAt > now) return hit.value;
      if (hit) map.delete(key);
      const value = load();
      map.set(key, { expiresAt: now + ttlMs, value });
      value.catch(() => {
        if (map.get(key)?.value === value) map.delete(key);
      });
      while (map.size > maxEntries) {
        const oldest = map.keys().next().value;
        if (oldest === undefined) break;
        map.delete(oldest);
      }
      return value;
    },
    get size() {
      return map.size;
    },
  };
}

/** Google Place Photo 참조값 형식. 실제 값은 영문·숫자·`_`·`-` 로만 되어 있다. */
const PHOTO_REFERENCE_PATTERN = /^[A-Za-z0-9_-]{1,2048}$/;

export function isValidPhotoReference(ref: string): boolean {
  return PHOTO_REFERENCE_PATTERN.test(ref);
}

/**
 * 서버가 내려준 사진 참조값에만 붙는 서명. 사진 프록시는 서명이 맞는 참조값만 Google 에 요청한다.
 * 키는 이미 서버에만 있는 GOOGLE_MAPS_SERVER_KEY 에서 파생하므로 환경 변수를 새로 두지 않는다.
 */
export function signPhotoReference(ref: string, secret: string): string {
  return createHmac('sha256', secret)
    .update(`place-photo:v1:${ref}`)
    .digest('base64url')
    .slice(0, 32);
}

export function verifyPhotoSignature(ref: string, sig: string | null, secret: string): boolean {
  if (!sig) return false;
  const expected = Buffer.from(signPhotoReference(ref, secret));
  const given = Buffer.from(sig);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/** 요청 본문 JSON 을 읽는다. 깨진 본문은 예외 대신 null 로 돌려 라우트가 400 을 주게 한다. */
export async function readJsonBody(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await req.json();
    return body && typeof body === 'object' ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
