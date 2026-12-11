import type { WeatherCurrentResponse, WeatherForecastResponse } from '@/types/external-api';

/** 예보 한 칸에 화면이 쓰는 값을 붙인 것. day_value 는 오늘 0 · 내일 1 … */
export type ForecastItem = WeatherForecastResponse['list'][number] & {
  date: Date;
  time: string;
  day_value: number;
};

export type WeatherBundle = {
  today: WeatherCurrentResponse | undefined;
  forecast: ForecastItem[] | undefined;
};
