'use client';

import { useState } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { FaMapLocationDot } from 'react-icons/fa6';
import { WEATHER_DAY_KEYS } from '@/constants/weatherDays';
import useRecommendation from '@/hooks/useRecommendation';
import type { Candidate } from '@/recommend/candidates';
import type { Recommendation } from '@/recommend/recommend';
import useMapStore from '@/stores/useMapStore';
import { getCategoryLabel, getPoiDisplayTitle } from '@/utils/label';
import RetryNotice from './ui/RetryNotice';

function reasonText({ candidate, reason }: Recommendation, t: TFunction): string {
  if (reason.factor !== 'weather') return t(`recommend.reason.${reason.factor}`);
  if (candidate.setting !== 'indoor')
    return t(`recommend.reason.${candidate.setting}.${reason.condition}`);
  return t(`recommend.reason.indoor.${reason.condition}`);
}

/** 코스 이름은 한국어 원본뿐이라, 다른 언어에서는 번역된 지점 이름으로 부른다. */
function titleText({ course, place }: Candidate, t: TFunction, language: string): string {
  if (!course) return getPoiDisplayTitle(place, language);
  if (language === 'ko') return course.name;
  return t('recommend.courseVia', { place: getPoiDisplayTitle(place, language) });
}

function durationText(minutes: number, t: TFunction): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [
    hours > 0 && t('recommend.hours', { value: hours }),
    rest > 0 && t('recommend.minutes', { value: rest }),
  ]
    .filter(Boolean)
    .join(' ');
}

function RecommendList({ pages }: { pages: Recommendation[][] }) {
  const { t, i18n } = useTranslation();
  const [page, setPage] = useState(0);
  const openOnMap = useMapStore((state) => state.onClickRecommendMaker);

  if (pages.length === 0) return <p className="text-xs">{t('common.noData')}</p>;
  return (
    <>
      <ul className="flex flex-col gap-2">
        {pages[page].map((item) => {
          const { place, course } = item.candidate;
          const title = titleText(item.candidate, t, i18n.language);
          const detail = course
            ? `${course.km}km · ${durationText(course.minutes, t)}`
            : place.type !== '두드림길' && place.phone;
          return (
            <li
              key={item.candidate.id}
              className="w-full min-h-20 flex border border-[#ededed] rounded-lg overflow-hidden"
            >
              <div id={`type_${place.type}`} className="w-2 min-w-2" />
              <div className="flex flex-col gap-0.5 p-2 w-full min-w-0">
                <p className="text-base flex justify-between gap-2">
                  <span className="break-words min-w-0">{title}</span>
                  <button
                    type="button"
                    className="text-black cursor-pointer shrink-0"
                    onClick={() => openOnMap(place.id)}
                    aria-label={t('poi.viewOnMapLabel', { title })}
                  >
                    <FaMapLocationDot />
                  </button>
                </p>
                <p className="text-xs text-[#b0216b]">
                  {reasonText(item, t)}
                  {item.km !== undefined && ` · ${item.km.toFixed(1)}km`}
                </p>
                <p className="text-xs">
                  {[getCategoryLabel(place.type, i18n.language), detail]
                    .filter(Boolean)
                    .join(' / ')}
                </p>
                {place.type !== '두드림길' && <p className="text-xs">{place.address}</p>}
              </div>
            </li>
          );
        })}
      </ul>
      {pages.length > 1 && (
        <button
          type="button"
          className="w-full mt-2 border border-[#ededed] rounded-lg p-2 text-sm hover:bg-slate-100"
          onClick={() => setPage((page + 1) % pages.length)}
        >
          {t('recommend.more')}
        </button>
      )}
    </>
  );
}

export default function RecommendPlace() {
  const { t } = useTranslation();
  const { day, pages, key, failed, loading, retry } = useRecommendation();

  return (
    <div className="border border-[#ededed] w-full min-h-[200px] rounded-lg p-2 flex flex-col gap-2">
      <p className="break-words">{t('recommend.dayDesc', { day: t(WEATHER_DAY_KEYS[day]) })}</p>
      {failed ? (
        <RetryNotice message={t('recommend.placesError')} onRetry={retry} />
      ) : loading ? (
        <p className="text-xs">{t('recommend.loadingPlaces')}</p>
      ) : (
        <RecommendList key={key} pages={pages} />
      )}
    </div>
  );
}
