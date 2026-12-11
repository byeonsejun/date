'use client';

import BaseSelect from './ui/BaseSelect';
import { DISTRICTS } from '@/constants/districts';
import useLocationStore from '@/stores/useLocationStore';
import useCurrentLocation from '@/hooks/useCurrentLocation';
import { useTranslation } from 'react-i18next';
import { getDistrictLabel } from '@/utils/label';

export default function SelectFilter() {
  const { t, i18n } = useTranslation();
  const language = i18n.language;
  const location = useLocationStore((state) => state.location);
  const setLocation = useLocationStore((state) => state.setLocation);

  useCurrentLocation();

  return (
    <div className="w-full flex flex-col gap-2 mb-4">
      <div className="flex items-center justify-between gap-6">
        <div className="w-full">
          <BaseSelect
            id="location-select"
            label={t('home.districtSelectLabel')}
            onChange={setLocation}
            selected={location}
          >
            {DISTRICTS.map((item) => (
              <option key={item.location} value={item.location}>
                {getDistrictLabel(item, language)}
              </option>
            ))}
          </BaseSelect>
        </div>
      </div>
    </div>
  );
}
