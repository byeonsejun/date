import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useShallow } from 'zustand/react/shallow';
import useLocationStore from '@/stores/useLocationStore';
import useMapStore from '@/stores/useMapStore';
import type { PlaceCategory } from '@/types/place';
import { getCategoryLabel } from '@/utils/label';
import { getPlaces } from '@/utils/place';
import { findStorageItem } from '@/utils/util';

const CATEGORIES: { name: PlaceCategory; className: string }[] = [
  { name: '전체', className: 'select_color_all' },
  { name: '문화공간', className: 'select_color_moon' },
  { name: '공원', className: 'select_color_gong' },
  { name: '두드림길', className: 'select_color_do' },
];

export default function SelectShowMapType() {
  const { t, i18n } = useTranslation();
  const language = i18n.language;
  const { location, myGeoInfo, parkInfo, dodreamgilInfo, culturalSpaceInfo } = useLocationStore(
    useShallow((state) => ({
      location: state.location,
      myGeoInfo: state.myGeoInfo,
      parkInfo: state.parkInfo,
      dodreamgilInfo: state.dodreamgilInfo,
      culturalSpaceInfo: state.culturalSpaceInfo,
    }))
  );
  const { setShowPoint, selectedType, setSelectedType } = useMapStore(
    useShallow((state) => ({
      setShowPoint: state.setShowPoint,
      selectedType: state.selectedType,
      setSelectedType: state.setSelectedType,
    }))
  );

  useEffect(() => {
    if (findStorageItem('locationAgree') && !myGeoInfo) return;
    const district = location === '현재 위치' ? myGeoInfo?.gu.long_name : location;
    if (!district) return;
    setShowPoint(
      getPlaces(selectedType, district, { culturalSpaceInfo, parkInfo, dodreamgilInfo })
    );
  }, [
    parkInfo,
    dodreamgilInfo,
    culturalSpaceInfo,
    myGeoInfo,
    location,
    selectedType,
    setShowPoint,
  ]);

  return (
    <ul
      className="flex items-center justify-center gap-2 absolute z-10 top-2 left-2 right-2 sm:right-auto"
      role="tablist"
      aria-label={t('map.typeFilterLabel')}
    >
      {CATEGORIES.map(({ name, className }) => (
        <li key={name} role="presentation">
          <button
            type="button"
            role="tab"
            aria-selected={selectedType === name}
            className={`${
              selectedType === name ? `${className} text-white` : 'bg-white hover:bg-slate-100'
            } max-w-[88px] sm:max-w-none px-2 py-1.5 leading-tight rounded-lg`}
            onClick={() => setSelectedType(name)}
          >
            {getCategoryLabel(name, language)}
          </button>
        </li>
      ))}
    </ul>
  );
}
