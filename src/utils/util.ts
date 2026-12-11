import { fromUnixTime } from 'date-fns';

type CurrentTimeType = 'year' | 'month' | 'day' | 'hours' | 'minutes';

export function getCurrentTime(type?: CurrentTimeType): string {
  const today = new Date();
  const year = today.getFullYear();
  const month = ('0' + (today.getMonth() + 1)).slice(-2);
  const day = ('0' + today.getDate()).slice(-2);
  const hours = ('0' + today.getHours()).slice(-2);
  const minutes = ('0' + today.getMinutes()).slice(-2);
  let timeString = `${year} / ${month} / ${day}  ${hours}:${minutes}`;
  if (type) {
    const timeUnits: Record<CurrentTimeType, string | number> = {
      year: year,
      month: month,
      day: day,
      hours: hours,
      minutes: minutes,
    };
    timeString = String(timeUnits[type]);
  }
  return timeString;
}

export function fromUnixTimeToG(time: number): Date {
  return fromUnixTime(time);
}

export function getInteger(number: number): number {
  return Math.trunc(number);
}

export function findStorageItem(item: string): string | null {
  return window.localStorage.getItem(item);
}

export function createStorageItem(item: string, value: string): void {
  window.localStorage.setItem(item, value);
}

export function removeStorageItem(item: string): void {
  window.localStorage.removeItem(item);
}

export function getRandomIndexItem<T>(array: T[]): T {
  const randomIndex = Math.floor(Math.random() * array.length);
  return array[randomIndex];
}
