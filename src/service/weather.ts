import { format, fromUnixTime } from 'date-fns';
import type { WeatherCurrentResponse, WeatherForecastResponse } from '@/types/external-api';
import type { ForecastItem, WeatherBundle } from '@/types/weather';
import { fetchJson } from '@/utils/fetchJson';

const DAY_MS = 1000 * 60 * 60 * 24;

const toForecastItem =
  (now: number) =>
  (item: WeatherForecastResponse['list'][number]): ForecastItem => {
    const date = fromUnixTime(item.dt);
    const endOfItemDay = fromUnixTime(item.dt);
    endOfItemDay.setHours(23, 59, 59);
    return {
      ...item,
      date,
      time: format(date, 'ha'),
      day_value: Math.floor((endOfItemDay.getTime() - now) / DAY_MS),
    };
  };

/** 한 지점의 현재 날씨와 예보. lang 은 날씨 설명의 언어다. */
export async function getWeather(lat: number, lon: number, lang: string): Promise<WeatherBundle> {
  const query = `lat=${lat}&lon=${lon}&lang=${lang}`;
  const [today, { list }] = await Promise.all([
    fetchJson<WeatherCurrentResponse>(`/api/weather?type=weather&${query}`),
    fetchJson<WeatherForecastResponse>(`/api/weather?type=forecast&${query}`),
  ]);
  return { today, forecast: list.map(toForecastItem(Date.now())) };
}
