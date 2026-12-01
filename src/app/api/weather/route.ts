import { NextResponse } from 'next/server';
import {
  WeatherCurrentResponseSchema,
  WeatherForecastResponseSchema,
  WeatherRequestSchema,
  type WeatherCurrentResponse,
  type WeatherForecastResponse,
  type WeatherLang,
} from '@/types/external-api';
import {
  GRID_STEP,
  createTtlCache,
  isInSeoulBounds,
  readJsonBody,
  snapToGrid,
} from '@/server/upstream-guard';

const WEATHER_API_KEY = process.env.WEATHER_API_KEY ?? process.env.NEXT_PUBLIC_WEATHER_API_KEY;

/**
 * 앱 언어 코드 → OpenWeather `lang` 파라미터 코드 매핑.
 * OpenWeather는 한국어를 ISO 639-1 `ko`가 아니라 자체 코드 `kr`로 받는다(공식 문서 기준 알려진 예외).
 * 중국어(간체)도 `zh`가 아니라 `zh_cn`으로 받는다(번체는 `zh_tw`). `kr`과 같은 예외.
 */
const OPENWEATHER_LANG_BY_APP_LANG: Record<WeatherLang, string> = {
  ko: 'kr',
  en: 'en',
  ja: 'ja',
  zh: 'zh_cn',
};

/** 날씨는 1km 칸·언어별로 묶는다. 현재 날씨는 10분, 예보는 30분 동안 다시 쓴다. */
const TTL_MS = { weather: 10 * 60 * 1000, forecast: 30 * 60 * 1000 } as const;
const weatherCache = createTtlCache<unknown>(1000, TTL_MS.weather);
const forecastCache = createTtlCache<unknown>(1000, TTL_MS.forecast);

/** CDN 에도 같은 시간만큼 둔다(GET 에만 적용된다). */
function cacheHeaders(type: 'weather' | 'forecast') {
  return { 'Cache-Control': `public, s-maxage=${TTL_MS[type] / 1000}` };
}

async function fetchWeather(input: unknown) {
  if (!WEATHER_API_KEY) {
    return NextResponse.json({ message: 'Missing WEATHER_API_KEY' }, { status: 500 });
  }

  const parseResult = WeatherRequestSchema.safeParse(input);
  if (!parseResult.success) {
    return NextResponse.json({ message: 'type, lat, lon are required' }, { status: 400 });
  }
  const { type, lat, lon, lang } = parseResult.data;
  if (!isInSeoulBounds(lat, lon)) {
    return NextResponse.json({ message: 'Only Seoul is supported' }, { status: 400 });
  }
  const openWeatherLang = OPENWEATHER_LANG_BY_APP_LANG[lang];
  const gLat = snapToGrid(lat, GRID_STEP.weather);
  const gLon = snapToGrid(lon, GRID_STEP.weather);

  const cache = type === 'weather' ? weatherCache : forecastCache;
  const data = await cache
    .get(`${lang}:${gLat},${gLon}`, () =>
      fetch(
        `https://api.openweathermap.org/data/2.5/${type}?lat=${gLat}&lon=${gLon}&appid=${WEATHER_API_KEY}&lang=${openWeatherLang}&units=metric`
      ).then((res) => {
        if (!res.ok) throw new Error(`openweather ${res.status}`);
        return res.json();
      })
    )
    .catch(() => null);

  if (type === 'weather') {
    const validated = WeatherCurrentResponseSchema.safeParse(data);
    if (!validated.success) {
      return NextResponse.json(
        { message: 'Invalid OpenWeather weather response' },
        { status: 502 }
      );
    }
    const response: WeatherCurrentResponse & { date: Date } = {
      ...validated.data,
      date: new Date(),
    };
    return NextResponse.json(response, { headers: cacheHeaders('weather') });
  }

  const validated = WeatherForecastResponseSchema.safeParse(data);
  if (!validated.success) {
    return NextResponse.json({ message: 'Invalid OpenWeather forecast response' }, { status: 502 });
  }
  const response: WeatherForecastResponse & { date: Date } = {
    ...validated.data,
    date: new Date(),
  };
  return NextResponse.json(response, { headers: cacheHeaders('forecast') });
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const type = searchParams.get('type');
  const lat = searchParams.get('lat');
  const lon = searchParams.get('lon');
  const lang = searchParams.get('lang') ?? undefined;

  return fetchWeather({ type, lat, lon, lang });
}

export async function POST(req: Request) {
  const body = await readJsonBody(req);
  if (!body) return NextResponse.json({ message: 'type, lat, lon are required' }, { status: 400 });
  return fetchWeather({ type: body.type, lat: body.lat, lon: body.lon, lang: body.lang });
}
