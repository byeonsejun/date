import { NextResponse } from 'next/server';
import {
  GooglePlaceResultSchema,
  GooglePlacesTextSearchResponseSchema,
  RestaurantRequestSchema,
  type NormalizedRestaurant,
  type RestaurantRequest,
} from '@/types/external-api';
import { z } from 'zod';
import {
  GRID_STEP,
  createTtlCache,
  isInSeoulBounds,
  isValidPhotoReference,
  readJsonBody,
  signPhotoReference,
  snapToGrid,
  verifyPhotoSignature,
} from '@/server/upstream-guard';

const GOOGLE_MAPS_SERVER_KEY = process.env.GOOGLE_MAPS_SERVER_KEY;

/**
 * 앱 언어 코드 → Google Places `language` 파라미터 코드 매핑.
 * ko/en/ja는 ISO 639-1 그대로지만, 중국어는 `zh`가 아니라 `zh-CN`(간체)/`zh-TW`(번체)만 받는다.
 * (OpenWeather의 `zh_cn`과 달리 하이픈 표기임에 주의)
 */
const PLACES_LANG_BY_APP_LANG: Record<RestaurantRequest['lang'], string> = {
  ko: 'ko',
  en: 'en',
  ja: 'ja',
  zh: 'zh-CN',
};

/** 앱이 실제로 쓰는 사진 폭. 다른 값은 받지 않아 캐시 키가 늘어나지 않게 한다. */
const PHOTO_WIDTH = 250;

const PhotoRequestSchema = z.object({
  photoReference: z.string().refine(isValidPhotoReference),
  maxwidth: z.coerce.number().refine((w) => w === PHOTO_WIDTH),
  sig: z.string().nullable(),
});

/** 맛집 목록은 500m 칸·언어별로 1시간 동안 다시 쓴다. */
const RESTAURANTS_TTL_MS = 60 * 60 * 1000;
const restaurantsCache = createTtlCache<unknown>(1000, RESTAURANTS_TTL_MS);

/**
 * 요청에서 origin(protocol + host)을 추출. 프록시 환경을 위해 x-forwarded-* 를 우선 사용하고,
 * 없으면 요청 URL 기준으로 폴백. 도메인을 하드코딩하지 않는다.
 */
function getRequestOrigin(req: Request): string {
  const url = new URL(req.url);
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? url.host;
  const protocol = (req.headers.get('x-forwarded-proto') ?? url.protocol.replace(':', ''))
    .split(',')[0]
    .trim();
  return `${protocol}://${host}`;
}

/**
 * imgSrc 절대화 여부 결정.
 * - 웹 자체(브라우저, 동일 출처) 호출 → 상대경로면 충분하고, next/image 가 remotePatterns 없이 동작.
 * - 외부 클라이언트(RN 등) → 절대 URL이 필요. `X-Client: rn` 또는 `X-Absolute-Img: 1` 헤더로 옵트인.
 *
 * 절대/상대 어느 쪽이든 이미지는 항상 자체 프록시(`/api/restaurants?photoReference=...`)를 거치므로 키 은닉은 유지된다.
 * @returns imgSrc 앞에 붙일 베이스. 절대화 불필요 시 빈 문자열('')이면 상대경로가 된다.
 */
function getImageBaseUrl(req: Request): string {
  const wantsAbsolute =
    req.headers.get('x-client')?.toLowerCase() === 'rn' ||
    req.headers.get('x-absolute-img') === '1';
  return wantsAbsolute ? getRequestOrigin(req) : '';
}

async function fetchRestaurants(input: unknown, imgBaseUrl: string) {
  if (!GOOGLE_MAPS_SERVER_KEY) {
    return NextResponse.json({ message: 'Missing GOOGLE_MAPS_SERVER_KEY' }, { status: 500 });
  }

  const parseResult = RestaurantRequestSchema.safeParse(input);
  if (!parseResult.success) {
    return NextResponse.json({ message: 'lat and lon are required' }, { status: 400 });
  }
  const { lat, lon, lang } = parseResult.data;
  // 서울 밖은 추천할 맛집이 없다. 유료 Text Search 를 부르지 않고 빈 목록을 준다.
  if (!isInSeoulBounds(lat, lon)) {
    return NextResponse.json([]);
  }
  const placesLang = PLACES_LANG_BY_APP_LANG[lang];
  const gLat = snapToGrid(lat, GRID_STEP.restaurants);
  const gLon = snapToGrid(lon, GRID_STEP.restaurants);

  const restaurantData = await restaurantsCache
    .get(`${lang}:${gLat},${gLon}`, () =>
      fetch(
        `https://maps.googleapis.com/maps/api/place/textsearch/json?query=맛집&location=${gLat},${gLon}&radius=1000&language=${placesLang}&key=${GOOGLE_MAPS_SERVER_KEY}&types=restaurant`
      ).then((res) => {
        if (!res.ok) throw new Error(`places ${res.status}`);
        return res.json();
      })
    )
    .catch(() => null);

  const validated = GooglePlacesTextSearchResponseSchema.safeParse(restaurantData);
  if (!validated.success) {
    return NextResponse.json({ message: 'Invalid places response' }, { status: 502 });
  }

  const filteredData = validated.data.results
    .filter((item) => item.photos)
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    .slice(0, 5);

  const normalized = filteredData.flatMap<NormalizedRestaurant>((item) => {
    const photoReference = item.photos?.[0]?.photo_reference;
    if (!photoReference) {
      return [];
    }
    const parsed = GooglePlaceResultSchema.parse(item);
    // 이미지는 외부(Google) URL을 직접 노출하지 않고 항상 자체 프록시를 거친다.
    // imgBaseUrl 이 비어있으면 상대경로(웹 자체), origin 이면 절대 URL(외부/RN).
    // sig 는 이 서버가 내려준 참조값이라는 표시다. 사진 프록시는 sig 가 맞을 때만 Google 을 부른다.
    const sig = signPhotoReference(photoReference, GOOGLE_MAPS_SERVER_KEY);
    const imgSrc = `${imgBaseUrl}/api/restaurants?photoReference=${encodeURIComponent(photoReference)}&maxwidth=${PHOTO_WIDTH}&sig=${sig}`;
    return [
      {
        placeId: parsed.place_id,
        name: parsed.name,
        rating: parsed.rating,
        userRatingsTotal: parsed.user_ratings_total,
        formattedAddress: parsed.formatted_address,
        openNow: parsed.opening_hours?.open_now,
        lat: parsed.geometry.location.lat,
        lon: parsed.geometry.location.lng,
        imgSrc,
      },
    ];
  });

  return NextResponse.json(normalized, {
    headers: { 'Cache-Control': `public, s-maxage=${RESTAURANTS_TTL_MS / 1000}` },
  });
}

async function fetchPhoto(input: unknown) {
  if (!GOOGLE_MAPS_SERVER_KEY) {
    return NextResponse.json({ message: 'Missing GOOGLE_MAPS_SERVER_KEY' }, { status: 500 });
  }

  const parseResult = PhotoRequestSchema.safeParse(input);
  if (!parseResult.success) {
    return NextResponse.json({ message: 'photoReference is required' }, { status: 400 });
  }
  const { photoReference, sig } = parseResult.data;
  if (!verifyPhotoSignature(photoReference, sig, GOOGLE_MAPS_SERVER_KEY)) {
    return NextResponse.json({ message: 'Invalid photo signature' }, { status: 403 });
  }

  const imageResponse = await fetch(
    `https://maps.googleapis.com/maps/api/place/photo?photoreference=${encodeURIComponent(photoReference)}&maxwidth=${PHOTO_WIDTH}&key=${GOOGLE_MAPS_SERVER_KEY}`
  );

  const contentType = imageResponse.headers.get('content-type') ?? '';
  if (!imageResponse.ok || !contentType.startsWith('image/')) {
    return NextResponse.json({ message: 'Failed to fetch place photo' }, { status: 502 });
  }

  const imageBuffer = await imageResponse.arrayBuffer();

  return new NextResponse(imageBuffer, {
    headers: {
      'Content-Type': contentType,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=86400, s-maxage=86400',
    },
  });
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const photoReference = searchParams.get('photoReference');
  const maxwidth = searchParams.get('maxwidth') ?? String(PHOTO_WIDTH);
  const sig = searchParams.get('sig');
  const lat = searchParams.get('lat');
  const lon = searchParams.get('lon');
  const lang = searchParams.get('lang') ?? undefined;

  if (photoReference) {
    return fetchPhoto({ photoReference, maxwidth, sig });
  }

  return fetchRestaurants({ lat, lon, lang }, getImageBaseUrl(req));
}

export async function POST(req: Request) {
  const body = await readJsonBody(req);
  if (!body) return NextResponse.json({ message: 'lat and lon are required' }, { status: 400 });
  return fetchRestaurants({ lat: body.lat, lon: body.lon, lang: body.lang }, getImageBaseUrl(req));
}
