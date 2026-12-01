import { NextResponse } from 'next/server';
import {
  GoogleGeocodeResponseSchema,
  LatLonRequestSchema,
  type GoogleGeocodeResponse,
} from '@/types/external-api';
import {
  GRID_STEP,
  createTtlCache,
  isInSeoulBounds,
  readJsonBody,
  snapToGrid,
} from '@/server/upstream-guard';

const GOOGLE_MAPS_SERVER_KEY = process.env.GOOGLE_MAPS_SERVER_KEY;

/**
 * 서울 밖 좌표에 돌려주는 응답. Google 을 부르지 않는다.
 * 웹·RN 모두 `plus_code.compound_code` 의 세 번째 토큰이 '서울특별시' 인지로 서울 여부를 판단하므로,
 * 빈 값이면 기존과 똑같이 "서울 밖" 안내 흐름으로 간다.
 */
const OUTSIDE_SERVICE_AREA: GoogleGeocodeResponse = {
  plus_code: { compound_code: '' },
  results: [],
};

/** 같은 100m 칸의 역지오코딩 결과는 하루 동안 다시 쓴다(주소는 거의 바뀌지 않는다). */
const geocodeCache = createTtlCache<GoogleGeocodeResponse | null>(2000, 24 * 60 * 60 * 1000);

async function fetchLocation(input: unknown) {
  if (!GOOGLE_MAPS_SERVER_KEY) {
    return NextResponse.json({ message: 'Missing GOOGLE_MAPS_SERVER_KEY' }, { status: 500 });
  }

  const parseResult = LatLonRequestSchema.safeParse(input);
  if (!parseResult.success) {
    return NextResponse.json({ message: 'lat and lon are required' }, { status: 400 });
  }
  const { lat, lon } = parseResult.data;

  if (!isInSeoulBounds(lat, lon)) {
    return NextResponse.json(OUTSIDE_SERVICE_AREA);
  }

  const gLat = snapToGrid(lat, GRID_STEP.location);
  const gLon = snapToGrid(lon, GRID_STEP.location);

  const data = await geocodeCache
    .get(`${gLat},${gLon}`, async () => {
      const locationData = await fetch(
        `https://maps.googleapis.com/maps/api/geocode/json?latlng=${gLat},${gLon}&language=ko&key=${GOOGLE_MAPS_SERVER_KEY}`
      ).then((res) => res.json());
      const validated = GoogleGeocodeResponseSchema.safeParse(locationData);
      if (!validated.success) throw new Error('invalid geocode response');
      return validated.data;
    })
    .catch(() => null);

  if (!data) {
    return NextResponse.json({ message: 'Invalid geocode response' }, { status: 502 });
  }
  return NextResponse.json(data);
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const lat = searchParams.get('lat');
  const lon = searchParams.get('lon');

  return fetchLocation({ lat, lon });
}

export async function POST(req: Request) {
  const body = await readJsonBody(req);
  if (!body) return NextResponse.json({ message: 'lat and lon are required' }, { status: 400 });
  return fetchLocation({ lat: body.lat, lon: body.lon });
}
