import { create } from 'zustand';
import type { WeatherBundle } from '@/types/weather';

type WeatherState = {
  myLocalWeather: WeatherBundle;
  setMyLocalWeather: (weather: WeatherBundle) => void;
  showWeather: WeatherBundle;
  setShowWeather: (weather: WeatherBundle) => void;
};

const EMPTY: WeatherBundle = { today: undefined, forecast: undefined };

const useWeatherStore = create<WeatherState>()((set) => ({
  myLocalWeather: EMPTY,
  setMyLocalWeather: (weather) => set({ myLocalWeather: weather }),
  showWeather: EMPTY,
  setShowWeather: (weather) => set({ showWeather: weather }),
}));

export default useWeatherStore;
