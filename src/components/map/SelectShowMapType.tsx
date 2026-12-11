import { useTranslation } from 'react-i18next';
import useMapStore from '@/stores/useMapStore';
import type { PlaceCategory } from '@/types/place';
import { getCategoryLabel } from '@/utils/label';

const CATEGORIES: { name: PlaceCategory; className: string }[] = [
  { name: '전체', className: 'select_color_all' },
  { name: '문화공간', className: 'select_color_moon' },
  { name: '공원', className: 'select_color_gong' },
  { name: '두드림길', className: 'select_color_do' },
];

export default function SelectShowMapType() {
  const { t, i18n } = useTranslation();
  const language = i18n.language;
  const selectedType = useMapStore((state) => state.selectedType);
  const setSelectedType = useMapStore((state) => state.setSelectedType);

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
