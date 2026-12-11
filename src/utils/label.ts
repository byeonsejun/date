import i18n from '@/i18n/config';
import type { District, Place } from '@/types/place';

/**
 * 값 겸용 문자열(카테고리·구 이름·POI 제목)의 표시 라벨 변환.
 *
 * 내부 저장값(한국어 정본)은 로직 비교·필터 키·데이터 타입으로 쓰이므로 그대로 두고,
 * 표시 시점에만 언어별 라벨로 바꾼다. (RN 저장소 portfolio-rn의
 * entities/map|location|poi/lib/label.ts 이식)
 *
 * `i18n.getFixedT(language)`로 요청 언어 고정 t를 얻어, React 훅 없이도
 * (예: 목록 map 콜백, 지도 마커 title prop) 호출 가능하다.
 */

/** 지도 카테고리 표시 라벨 ("전체"/"공원"/"문화공간"/"두드림길"). */
export const getCategoryLabel = (category: string, language: string): string => {
  const t = i18n.getFixedT(language);
  switch (category) {
    case '전체':
      return t('map.category.all');
    case '공원':
      return t('map.category.park');
    case '문화공간':
      return t('map.category.culturalSpace');
    case '두드림길':
      return t('map.category.dodreamgil');
    default:
      return category;
  }
};

/**
 * 구 이름 표시 라벨.
 * 영어 모드에서만 `location_en`으로 치환하고, 값이 없으면 한국어로 폴백한다.
 * (내부 저장값 `district.location`은 그대로 유지)
 */
export const getDistrictLabel = (district: District | undefined, language: string): string => {
  // 일본어는 location_ja -> location_en -> location(ko) 순으로 폴백한다.
  // (일본어 사용자에게는 한국어 원문보다 영어 표기가 유용. docs/i18n-cjk-naming.md §6)
  if (language === 'ja')
    return district?.location_ja ?? district?.location_en ?? district?.location ?? '';
  // 중국어는 location_zh -> location_en -> location(ko) 순으로 폴백한다. (docs/i18n-cjk-naming.md §7-6)
  if (language === 'zh')
    return district?.location_zh ?? district?.location_en ?? district?.location ?? '';
  if (language === 'en' && district?.location_en) return district.location_en;
  return district?.location ?? '';
};

/**
 * POI 표시 title.
 * 영어 모드에서만 `titleEn`으로 치환하고, 값이 없으면 한국어 title로 폴백한다.
 * (내부 저장값 `title`은 그대로 유지)
 */
export const getPoiDisplayTitle = (
  poi: Pick<Place, 'title' | 'titleEn' | 'titleJa' | 'titleZh'> | undefined,
  language: string
): string => {
  // 일본어는 titleJa -> titleEn -> title(ko) 순으로 폴백한다. (docs/i18n-cjk-naming.md §6)
  if (language === 'ja') return poi?.titleJa ?? poi?.titleEn ?? poi?.title ?? '';
  // 중국어는 titleZh -> titleEn -> title(ko) 순으로 폴백한다. (docs/i18n-cjk-naming.md §7-6)
  if (language === 'zh') return poi?.titleZh ?? poi?.titleEn ?? poi?.title ?? '';
  if (language === 'en' && poi?.titleEn) return poi.titleEn;
  return poi?.title ?? '';
};
