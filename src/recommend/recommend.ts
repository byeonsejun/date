import type { LatLng } from '@/types/place';
import { distanceKm } from '@/utils/distance';
import { nearestTo, type Candidate } from './candidates';
import type { Condition } from './condition';
import { DEFAULT_MAX_WALK_MINUTES, FITNESS } from './fitness';

export type Reason =
  | { factor: 'weather'; condition: Condition }
  | { factor: 'distance' }
  | { factor: 'info' };

export type Recommendation = {
  candidate: Candidate;
  /** 0~1. 같은 종류가 이미 뽑혀 낮춘 점수는 순서에만 쓰고 여기에는 넣지 않는다. */
  score: number;
  reason: Reason;
  /** 현재 위치에서의 거리. 현재 위치를 모르면 undefined */
  km?: number;
};

type Options = {
  /** 날씨를 모르면 undefined */
  condition: Condition | undefined;
  /** 현재 위치. 동의하지 않았거나 다른 구를 보고 있으면 undefined */
  me: LatLng | undefined;
  /** 추천할 날(YYYY-MM-DD). 점수가 같은 곳의 순서를 날마다 바꾸는 데 쓴다. */
  date: string;
};

const PAGE_SIZE = 3;
const WEIGHTS = { weather: 50, distance: 30, info: 20 };
/** 이 거리부터 거리 점수가 0점이다 */
const FAR_KM = 5;
/** 같은 묶음에 같은 종류가 하나 나올 때마다 곱하는 값. 세부 종류(미술관 등)까지 같으면 더 낮춘다. */
const SAME_TYPE = 0.7;
const SAME_CONTENT = 0.8;
/**
 * 날씨에 맞지 않는 곳(이 값 이하)은 순서에서 절반으로 낮춘다.
 * 가깝거나 다양하다는 이유만으로 비 오는 날 공원이 실내보다 앞서지 않게 한다.
 */
const POOR_WEATHER_FIT = 0.3;
const POOR_WEATHER = 0.5;
/** 날씨 점수가 이보다 높아야 "이 날씨에 어울린다"고 말한다 */
const GOOD_WEATHER_FIT = 0.5;

/** 문자열 → 0 이상의 정수(FNV-1a). 동점일 때 날짜마다 다른, 그러나 늘 같은 순서를 만든다. */
function hash(text: string): number {
  let value = 2166136261;
  for (let i = 0; i < text.length; i += 1) value = Math.imul(value ^ text.charCodeAt(i), 16777619);
  return value >>> 0;
}

function evaluate(candidate: Candidate, { condition, me }: Options): Recommendation {
  const place = me ? nearestTo(me, candidate.points) : candidate.place;
  const km = me && distanceKm(me, place);
  const fit = condition && FITNESS[condition][candidate.setting];

  // 모르는 항목은 빼고, 남은 가중치가 1이 되게 나눈다.
  const parts = [
    { factor: 'weather' as const, weight: WEIGHTS.weather, value: fit },
    {
      factor: 'distance' as const,
      weight: WEIGHTS.distance,
      value: km === undefined ? undefined : Math.max(0, 1 - km / FAR_KM),
    },
    { factor: 'info' as const, weight: WEIGHTS.info, value: candidate.info },
  ].flatMap(({ value, ...part }) => (value === undefined ? [] : [{ ...part, value }]));
  const total = parts.reduce((sum, { weight }) => sum + weight, 0);
  const score = parts.reduce((sum, { weight, value }) => sum + weight * value, 0) / total;

  const [top] = parts
    .filter(
      ({ factor, value }) =>
        factor !== 'weather' || (candidate.setting !== 'mixed' && value > GOOD_WEATHER_FIT)
    )
    .sort((a, b) => b.weight * b.value - a.weight * a.value);
  const reason: Reason =
    top.factor === 'weather' && condition
      ? { factor: 'weather', condition }
      : { factor: top.factor === 'distance' ? 'distance' : 'info' };

  return { candidate: { ...candidate, place }, score, reason, km };
}

/**
 * 거르기 → 점수 매기기 → 다양하게 고르기. 3곳씩 묶은 순위를 준다.
 * 난수를 쓰지 않아 같은 날 같은 조건이면 결과가 늘 같다.
 */
export function recommend(candidates: Candidate[], options: Options): Recommendation[][] {
  const maxMinutes = options.condition
    ? FITNESS[options.condition].maxWalkMinutes
    : DEFAULT_MAX_WALK_MINUTES;
  const rest = candidates
    .filter(({ course }) => !course || course.minutes <= maxMinutes)
    .map((candidate) => ({
      item: evaluate(candidate, options),
      order: hash(`${options.date}:${candidate.id}`),
    }))
    .sort((a, b) => a.order - b.order || (a.item.candidate.id < b.item.candidate.id ? -1 : 1))
    .map(({ item }) => item);

  const pages: Recommendation[][] = [];
  while (rest.length > 0) {
    const page: Recommendation[] = [];
    while (page.length < PAGE_SIZE && rest.length > 0) {
      const adjusted = ({ candidate, score }: Recommendation) => {
        const fit = options.condition && FITNESS[options.condition][candidate.setting];
        const start = fit !== undefined && fit <= POOR_WEATHER_FIT ? score * POOR_WEATHER : score;
        return page.reduce((value, { candidate: picked }) => {
          if (picked.place.type !== candidate.place.type) return value;
          const sameContent = picked.place.contentType === candidate.place.contentType;
          return value * SAME_TYPE * (sameContent ? SAME_CONTENT : 1);
        }, start);
      };
      let best = 0;
      let bestScore = adjusted(rest[0]);
      for (let i = 1; i < rest.length; i += 1) {
        const value = adjusted(rest[i]);
        // 소수 오차로 동점 순서가 바뀌지 않게 아주 작은 차이는 같은 점수로 본다.
        if (value > bestScore + 1e-9) {
          best = i;
          bestScore = value;
        }
      }
      page.push(...rest.splice(best, 1));
    }
    pages.push(page);
  }
  return pages;
}
