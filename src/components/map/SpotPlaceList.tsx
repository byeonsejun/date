import { useTranslation } from 'react-i18next';
import type { Place } from '@/types/place';
import { getCategoryLabel, getPoiDisplayTitle } from '@/utils/label';

/** 한 좌표에 장소가 여러 곳일 때(예술의전당 등) 어느 곳을 볼지 고르는 목록 */
export default function SpotPlaceList({
  places,
  onSelect,
}: {
  places: Place[];
  onSelect: (id: string) => void;
}) {
  const { t, i18n } = useTranslation();
  return (
    <div className="w-[230px] max-h-[260px] overflow-y-auto px-1 pb-4 font-normal text-gray-900">
      <p className="text-xs font-bold mb-2">{t('map.sameSpotTitle', { count: places.length })}</p>
      <ul className="flex flex-col gap-1">
        {places.map((place) => (
          <li key={place.id}>
            <button
              type="button"
              className="w-full min-h-11 text-left border border-[#ededed] rounded-lg px-2 py-1 hover:bg-slate-100"
              onClick={() => onSelect(place.id)}
            >
              <span className="block text-sm break-words">
                {getPoiDisplayTitle(place, i18n.language)}
              </span>
              <span className="block text-[11px] text-gray-600">
                {getCategoryLabel(place.type, i18n.language)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
