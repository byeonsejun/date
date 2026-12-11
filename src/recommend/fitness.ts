import type { Condition } from './condition';

/** 장소를 날씨 관점에서 나눈 것. mixed 는 실내인지 알 수 없는 "기타" 시설(보신각 · 세빛섬 등) */
export type Setting = 'indoor' | 'mixed' | 'park' | 'walk';

/**
 * 날씨별로 어디가 얼마나 어울리는지(0~1)와, 걷는 코스를 몇 분까지 후보에 둘지.
 * 추천 느낌을 바꾸고 싶으면 이 표만 고치면 된다.
 */
export const FITNESS: Record<Condition, Record<Setting, number> & { maxWalkMinutes: number }> = {
  storm: { indoor: 1, mixed: 0.5, park: 0, walk: 0, maxWalkMinutes: 60 },
  rain: { indoor: 1, mixed: 0.5, park: 0.2, walk: 0.1, maxWalkMinutes: 120 },
  snow: { indoor: 1, mixed: 0.5, park: 0.3, walk: 0.2, maxWalkMinutes: 120 },
  extremeHeat: { indoor: 1, mixed: 0.5, park: 0.2, walk: 0, maxWalkMinutes: 60 },
  freezing: { indoor: 1, mixed: 0.5, park: 0.3, walk: 0.2, maxWalkMinutes: 120 },
  hot: { indoor: 0.9, mixed: 0.7, park: 0.5, walk: 0.4, maxWalkMinutes: 120 },
  cold: { indoor: 0.9, mixed: 0.7, park: 0.5, walk: 0.5, maxWalkMinutes: 120 },
  clear: { indoor: 0.6, mixed: 0.6, park: 1, walk: 1, maxWalkMinutes: 240 },
  cloudy: { indoor: 0.7, mixed: 0.7, park: 0.9, walk: 0.9, maxWalkMinutes: 240 },
};

/** 날씨를 모를 때도 하루 데이트로 걷기 힘든 코스(최대 17시간)는 뺀다. */
export const DEFAULT_MAX_WALK_MINUTES = 240;
