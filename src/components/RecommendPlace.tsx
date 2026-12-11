'use client';

import usePlaces from '@/hooks/usePlaces';
import useMapStore from '@/stores/useMapStore';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FaMapLocationDot } from 'react-icons/fa6';
import type { Place } from '@/types/place';
import { getCategoryLabel, getPoiDisplayTitle } from '@/utils/label';
import { pickRandomPlaces } from '@/utils/spot';

// 값(로직 비교·필터 키)은 KO 정본 유지, 표시만 t()로 변환 (RN PoiCard 패리티)
const selectType = ['추천', '인기'];

export default function RecommendPlace() {
  const { t, i18n } = useTranslation();
  const { places, failed, isLoading, retry } = usePlaces();
  const onClickRecommendMaker = useMapStore((state) => state.onClickRecommendMaker);
  const [selectedType, setSelectedType] = useState('추천');
  const [recommendContent, setRecommendContent] = useState<Place[] | undefined>(undefined);
  const [popularContent, setPopularContent] = useState<Place[] | undefined>(undefined);

  useEffect(() => {
    setRecommendContent(pickRandomPlaces(places));
    setPopularContent(pickRandomPlaces(places));
  }, [places]);

  return (
    <div className="border border-[#ededed] w-full min-h-[200px] rounded-lg p-2 flex flex-col gap-2">
      <div className="flex">
        <ul className="flex gap-2" role="tablist" aria-label={t('recommend.tabSelectLabel')}>
          {selectType.map((type) => (
            <li key={type} role="presentation">
              <button
                type="button"
                role="tab"
                aria-selected={type === selectedType}
                className={`border border-[#ededed] rounded-lg p-2 ${
                  type === selectedType ? 'bg-[#f986bd] text-black' : 'hover:bg-slate-100'
                }`}
                onClick={() => setSelectedType(type)}
              >
                {type === '추천' ? t('recommend.recommendTab') : t('recommend.popularTab')}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <p className="break-words">
        {selectedType === '추천' ? t('recommend.recommendDesc') : t('recommend.popularDesc')}
      </p>
      <div>
        {isLoading && <p className="text-xs">{t('recommend.loadingPlaces')}</p>}
        {failed && (
          <div role="alert" className="flex items-center justify-between gap-2 text-xs">
            <p>{t('recommend.placesError')}</p>
            <button
              type="button"
              className="shrink-0 border border-[#ededed] rounded-lg px-2 py-1 hover:bg-slate-100"
              onClick={retry}
            >
              {t('common.retry')}
            </button>
          </div>
        )}
        <ul className="flex flex-col gap-2">
          {(selectedType === '추천' ? recommendContent : popularContent)?.map((item) => {
            return (
              <li
                key={item.id}
                className="w-full h-20 flex border border-[#ededed] rounded-lg overflow-hidden"
              >
                <div id={`type_${item.type}`} className="w-2 min-w-2 h-full" />
                <div className="flex flex-col p-2 overflow-y-auto w-full scroll_min">
                  <p className="text-base flex justify-between">
                    <span>{getPoiDisplayTitle(item, i18n.language)}</span>
                    <button
                      type="button"
                      className="text-black cursor-pointer"
                      onClick={() => onClickRecommendMaker(item.id)}
                      aria-label={t('poi.viewOnMapLabel', {
                        title: getPoiDisplayTitle(item, i18n.language),
                      })}
                    >
                      <FaMapLocationDot />
                    </button>
                  </p>
                  <p className="text-xs">
                    {getCategoryLabel(item.type, i18n.language)} /{' '}
                    {item.type === '두드림길' ? ` ${item.detailCourse} ` : item.phone}
                  </p>
                  {item.type !== '두드림길' && <p className="text-xs">{item.address}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
