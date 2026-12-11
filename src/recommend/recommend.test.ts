import { describe, expect, it } from 'vitest';
import type { Place, TrailPlace } from '@/types/place';
import { toCandidates } from './candidates';
import type { Condition } from './condition';
import { recommend } from './recommend';

const JUNG = '중구';
const AT = { lat: 37.561, lng: 126.995 };
const DATE = '2026-06-10';

const facility = (
  title: string,
  type: '문화공간' | '공원',
  contentType: string,
  more: Partial<Place> = {}
): Place => ({
  id: title,
  type,
  title,
  contentType,
  ...AT,
  img: 'a.jpg',
  url: 'https://example.com',
  phone: '02-1',
  address: '서울 중구',
  desc: '가'.repeat(100),
  ...(more as object),
});
const trail = (
  courseName: string,
  leadTime: string,
  more: Partial<TrailPlace> = {}
): TrailPlace => ({
  id: `${courseName}-${more.title ?? '입구'}`,
  type: '두드림길',
  title: '입구',
  contentType: '생태문화길',
  ...AT,
  courseName,
  leadTime,
  distance: '2.0Km',
  level: '1',
  detailCourse: '입구~출구',
  desc: '가'.repeat(100),
  districts: [JUNG],
  ...more,
});

const places: Place[] = [
  facility('미술관', '문화공간', '미술관/갤러리'),
  facility('공연장', '문화공간', '공연장'),
  facility('도서관', '문화공간', '도서관'),
  facility('공원1', '공원', '공원'),
  facility('공원2', '공원', '공원'),
  trail('짧은 길', '40분'),
  trail('긴 길', '3시간'),
];

const run = (condition: Condition | undefined, input = places, me?: typeof AT, date = DATE) =>
  recommend(toCandidates(input, JUNG), { condition, me, date });
const first = (...args: Parameters<typeof run>) => run(...args)[0].map((r) => r.candidate);

describe('toCandidates', () => {
  it('두드림길은 지점이 아니라 코스 하나로 묶는다', () => {
    const candidates = toCandidates(
      [trail('남산길', '1시간 30분'), trail('남산길', '1시간 30분', { title: '정류장' })],
      JUNG
    );
    expect(candidates).toHaveLength(1);
    expect(candidates[0].course).toMatchObject({ name: '남산길', km: 2, minutes: 90 });
  });

  it('구 중심에서 8km 넘게 떨어진 곳은 좌표가 틀린 것으로 보고 뺀다', () => {
    const wrong = facility('좌표 오류', '문화공간', '도서관', { lat: 37.65, lng: 127.05 });
    expect(toCandidates([wrong], JUNG)).toEqual([]);
  });

  it('여러 구에 걸친 코스는 이 구를 지날 때만 넣는다', () => {
    const districts = ['중구', '용산구'];
    const here = trail('중구 쪽', '40분', { districts });
    const there = trail('용산 쪽', '40분', { districts, lat: 37.531, lng: 126.98 });
    expect(toCandidates([here, there], JUNG).map((c) => c.course?.name)).toEqual(['중구 쪽']);
  });

  it('원본이 묶어 둔 구들 중에서만 비교해, 어느 구에서도 빠지는 코스가 없다', () => {
    // 덕수궁: 중구 · 용산구로 묶여 있지만 25개 구 중심 중에서는 종로구가 가장 가깝다
    const deoksugung = trail('덕수궁 산책길', '40분', {
      districts: ['용산구', '중구'],
      lat: 37.5658,
      lng: 126.9751,
    });
    expect(toCandidates([deoksugung], '중구')).toHaveLength(1);
    expect(toCandidates([deoksugung], '용산구')).toHaveLength(0);
  });
});

describe('recommend', () => {
  it('맑은 날은 공원 · 걷는 길 · 실내를 하나씩 고르고 야외가 앞에 온다', () => {
    const types = first('clear').map((c) => c.place.type);
    expect(new Set(types).size).toBe(3);
    expect(types[2]).toBe('문화공간');
  });

  it('비 오는 날은 셋 다 실내이고 서로 다른 종류다', () => {
    const picked = first('rain');
    expect(picked.map((c) => c.setting)).toEqual(['indoor', 'indoor', 'indoor']);
    expect(new Set(picked.map((c) => c.place.contentType)).size).toBe(3);
  });

  it.each<Condition>(['rain', 'storm', 'snow', 'extremeHeat', 'freezing'])(
    '%s 이면 바로 옆 공원보다 조금 먼 실내가 먼저다',
    (condition) => {
      const me = { lat: AT.lat + 0.02, lng: AT.lng };
      const beside = facility('옆 공원', '공원', '공원', me);
      const picked = first(condition, [beside, ...places], me);
      expect(picked.map((c) => c.setting)).toEqual(['indoor', 'indoor', 'indoor']);
    }
  );

  it('비 오는 날은 실내인지 모르는 시설이 확실한 실내를 밀어내지 않는다', () => {
    const picked = first('rain', [facility('보신각', '문화공간', '기타'), ...places]);
    expect(picked.map((c) => c.setting)).toEqual(['indoor', 'indoor', 'indoor']);
  });

  it.each<[Condition, boolean]>([
    ['storm', false],
    ['extremeHeat', false],
    ['clear', true],
  ])('%s 일 때 긴 코스를 후보에 두는지: %s', (condition, included) => {
    const names = run(condition)
      .flat()
      .map((r) => r.candidate.course?.name);
    expect(names.includes('긴 길')).toBe(included);
    expect(names).toContain('짧은 길');
  });

  it('현재 위치를 알면 같은 조건에서 가까운 곳이 앞에 온다', () => {
    const near = facility('가까운 곳', '공원', '공원');
    const far = facility('먼 곳', '공원', '공원', { lat: AT.lat + 0.03 });
    const [page] = run('clear', [far, near], AT);
    expect(page[0].candidate.place.title).toBe('가까운 곳');
    expect(page[0].km).toBeCloseTo(0);
    expect(page[1].km).toBeCloseTo(3.3, 1);
  });

  it('현재 위치를 모르면 거리를 빼고, 점수는 여전히 1점 만점이다', () => {
    const [[best]] = run('clear');
    expect(best.km).toBeUndefined();
    expect(best.score).toBeCloseTo(1);
  });

  it('날씨를 모르면 날씨를 빼고 추천한다', () => {
    const [page] = run(undefined);
    expect(page).toHaveLength(3);
    expect(page.every((r) => r.reason.factor !== 'weather')).toBe(true);
  });

  it('소개가 부실한 곳은 뒤로 간다', () => {
    const [page] = run('clear', [
      facility('부실', '공원', '공원', { desc: '', phone: undefined } as Partial<Place>),
      facility('충실', '공원', '공원'),
    ]);
    expect(page.map((r) => r.candidate.place.title)).toEqual(['충실', '부실']);
  });

  it('점수를 가장 크게 올린 이유를 알려 준다', () => {
    expect(run('rain')[0][0].reason).toEqual({ factor: 'weather', condition: 'rain' });
    const [[park]] = run('rain', [facility('공원', '공원', '공원')], AT);
    expect(park.reason.factor).toBe('distance');
  });

  it('실내인지 알 수 없는 "기타" 시설은 날씨를 이유로 들지 않는다', () => {
    const [[other]] = run('rain', [facility('보신각', '문화공간', '기타')]);
    expect(other.reason.factor).not.toBe('weather');
  });

  it('같은 날 같은 조건이면 순서가 달라도 같은 결과이고, 동점은 날짜에 따라 바뀐다', () => {
    const many = Array.from({ length: 30 }, (_, i) => facility(`전시${i}`, '문화공간', '공연장'));
    const ids = (input: Place[], date = DATE) =>
      first('rain', input, undefined, date).map((c) => c.id);
    expect(ids([...many].reverse())).toEqual(ids(many));
    expect(ids(many, '2026-06-11')).not.toEqual(ids(many));
  });

  it('다음 묶음은 앞에서 나온 곳을 다시 보여 주지 않고, 모든 후보를 한 번씩 담는다', () => {
    const all = run('clear')
      .flat()
      .map((r) => r.candidate.id);
    expect(new Set(all).size).toBe(all.length);
    expect(all).toHaveLength(places.length);
  });
});
