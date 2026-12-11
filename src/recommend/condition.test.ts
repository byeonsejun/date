import { describe, expect, it } from 'vitest';
import type { WeatherBundle } from '@/types/weather';
import { dayCondition } from './condition';

const CLEAR = { icon: '01d', id: 800 };
const CLOUDY = { icon: '04d', id: 804 };
const RAIN = { icon: '10d', id: 500 };
const HEAVY_RAIN = { icon: '10d', id: 502 };

type Sky = { icon: string; id?: number };
const slot = (day: number, hour: number, temp: number, sky: Sky) => ({
  dt: 0,
  date: new Date(2026, 5, 10 + day, hour),
  time: '',
  day_value: day,
  main: { temp },
  weather: [{ description: '', ...sky }],
});
const bundle = (now: [number, Sky], forecast: ReturnType<typeof slot>[] = []): WeatherBundle => ({
  today: { main: { temp: now[0] }, weather: [{ description: '', ...now[1] }] },
  forecast,
});

describe('dayCondition', () => {
  it('지금은 맑아도 낮에 비 예보가 하나라도 있으면 비다', () => {
    const weather = bundle([20, CLEAR], [slot(0, 12, 20, CLEAR), slot(0, 15, 19, RAIN)]);
    expect(dayCondition(weather, 0)).toBe('rain');
  });

  it('새벽에만 오는 비는 데이트할 시간이 아니라서 세지 않는다', () => {
    const weather = bundle([20, CLEAR], [slot(1, 3, 15, RAIN), slot(1, 12, 20, CLEAR)]);
    expect(dayCondition(weather, 1)).toBe('clear');
  });

  it('고른 날의 예보만 본다', () => {
    const weather = bundle([20, RAIN], [slot(1, 12, 20, CLOUDY)]);
    expect(dayCondition(weather, 0)).toBe('rain');
    expect(dayCondition(weather, 1)).toBe('cloudy');
  });

  it.each([
    ['강한 비', 20, HEAVY_RAIN, 'storm'],
    ['뇌우', 20, { icon: '11d', id: 211 }, 'storm'],
    ['눈', -1, { icon: '13d', id: 600 }, 'snow'],
    ['날씨 번호가 없으면 아이콘으로 본다', 20, { icon: '09d' }, 'rain'],
    ['33도 이상', 33, CLEAR, 'extremeHeat'],
    ['28도 이상', 28, CLEAR, 'hot'],
    ['5도 미만', 4, CLEAR, 'cold'],
    ['종일 영하', -1, CLEAR, 'freezing'],
    ['맑음', 20, CLEAR, 'clear'],
    ['안개', 20, { icon: '50d', id: 701 }, 'cloudy'],
  ])('%s', (_name, temp, sky, expected) => {
    expect(dayCondition(bundle([temp, sky]), 0)).toBe(expected);
  });

  it('그날 예보가 없으면 모른다고 한다', () => {
    expect(dayCondition(bundle([20, CLEAR]), 3)).toBeUndefined();
  });
});
