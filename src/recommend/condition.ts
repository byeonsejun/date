import type { WeatherBundle } from '@/types/weather';

/** 추천이 보는 그날의 날씨. 여러 개가 겹치면 위에 있는 것이 이긴다. */
export const CONDITIONS = [
  'storm',
  'rain',
  'snow',
  'extremeHeat',
  'freezing',
  'hot',
  'cold',
  'clear',
  'cloudy',
] as const;
export type Condition = (typeof CONDITIONS)[number];

type Slot = { main: { temp: number }; weather: { icon: string; id?: number }[] };
type Sky = 'storm' | 'rain' | 'snow' | 'clear' | 'cloudy';

/** 데이트할 만한 시간. 새벽에만 오는 비로 그날 추천이 바뀌지 않게 한다. */
const DAYTIME = { from: 9, to: 21 };
/** 33도는 기상청 폭염주의보 기준이고, 나머지는 야외 활동을 기준으로 정한 값이다. */
const TEMP = { extremeHeat: 33, hot: 28, cold: 5, freezing: 0 };

/** OpenWeather 날씨 번호 중 강한 비와 어는 비. 2xx(뇌우)는 따로 본다. */
const HEAVY_RAIN_IDS = [502, 503, 504, 511, 522, 531];
const SKY_BY_ICON: Record<string, Sky> = {
  '01': 'clear',
  '02': 'clear',
  '09': 'rain',
  '10': 'rain',
  '11': 'storm',
  '13': 'snow',
};

function skyOf({ weather: [sky] }: Slot): Sky {
  if (sky?.id && HEAVY_RAIN_IDS.includes(sky.id)) return 'storm';
  return SKY_BY_ICON[sky?.icon.slice(0, 2) ?? ''] ?? 'cloudy';
}

/** day 는 오늘 0 · 내일 1 … 그날 예보가 없으면 undefined */
export function dayCondition(
  { today, forecast }: WeatherBundle,
  day: number
): Condition | undefined {
  const ofDay = forecast.filter((item) => item.day_value === day);
  const daytime = ofDay.filter(({ date }) => {
    const hour = date.getHours();
    return hour >= DAYTIME.from && hour <= DAYTIME.to;
  });
  const slots: Slot[] = day === 0 ? [today, ...daytime] : daytime.length > 0 ? daytime : ofDay;
  if (slots.length === 0) return undefined;

  const skies = slots.map(skyOf);
  const high = Math.max(...slots.map((slot) => slot.main.temp));
  if (skies.includes('storm')) return 'storm';
  if (skies.includes('rain')) return 'rain';
  if (skies.includes('snow')) return 'snow';
  if (high >= TEMP.extremeHeat) return 'extremeHeat';
  if (high < TEMP.freezing) return 'freezing';
  if (high >= TEMP.hot) return 'hot';
  if (high < TEMP.cold) return 'cold';
  return skies.filter((sky) => sky === 'clear').length * 2 >= skies.length ? 'clear' : 'cloudy';
}
