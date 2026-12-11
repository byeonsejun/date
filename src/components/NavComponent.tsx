'use client';

import { useEffect } from 'react';
import useLocationStore from '@/stores/useLocationStore';
import type { LocationInfo } from '@/types/place';

export default function NavComponent({ locationInfo }: { locationInfo: LocationInfo }) {
  const setLocationInfo = useLocationStore((state) => state.setLocationInfo);

  useEffect(() => {
    setLocationInfo(locationInfo);
  }, [locationInfo, setLocationInfo]);

  return null;
}
