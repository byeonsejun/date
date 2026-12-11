'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import MapSkeleton from './MapSkeleton';
import MapErrorBoundary from './map/MapErrorBoundary';

const GoogleMapContainer = dynamic(() => import('./map/GoogleMapContainer'), {
  ssr: false,
  loading: () => <MapSkeleton />,
});
const RecommendFood = dynamic(() => import('./RecommendFood'), { ssr: false });

export default function Map() {
  return (
    <div
      className="grow w-full h-[60vh] lg:h-full min-h-[60vh] border border-[#ededed] relative"
      id="map"
    >
      <MapErrorBoundary>
        <GoogleMapContainer />
      </MapErrorBoundary>
      {/* 지도를 불러오지 못해도 맛집 목록은 볼 수 있게 밖에 둔다. */}
      <RecommendFood />
    </div>
  );
}
