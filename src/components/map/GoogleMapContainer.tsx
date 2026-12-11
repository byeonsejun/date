'use client';

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  GoogleMap,
  InfoWindow,
  MarkerClustererF,
  useJsApiLoader,
  type Libraries,
} from '@react-google-maps/api';
import { useTranslation } from 'react-i18next';
import usePlaces from '@/hooks/usePlaces';
import useRestaurants from '@/hooks/useRestaurants';
import useLocationStore from '@/stores/useLocationStore';
import useMapStore, { CURRENT_LOCATION_MARKER, restaurantMarkerId } from '@/stores/useMapStore';
import type { LatLng } from '@/types/place';
import { getPoiDisplayTitle } from '@/utils/label';
import { groupBySpot, type Spot } from '@/utils/spot';
import { findStorageItem } from '@/utils/util';
import ModalPortal from '../ui/ModalPortal';
import TextInfoModal from '../ui/TextInfoModal';
import { CurrentLocationMarker, RestaurantMarkers, SpotMarkers } from './MapMarkers';
import MapError from './MapError';
import PlaceDetail from './PlaceDetail';
import RestaurantDetail from './RestaurantDetail';
import SelectShowMapType from './SelectShowMapType';
import SpotPlaceList from './SpotPlaceList';
import useMapCamera, { DEFAULT_CENTER } from './useMapCamera';

declare global {
  interface Window {
    gm_authFailure?: () => void;
  }
}

const LIBRARIES: Libraries = ['places'];
const CLUSTER_OPTIONS = { minimumClusterSize: 3, gridSize: 56 };

const mapOptionsBase = {
  disableDefaultUI: true,
  fullscreenControl: true,
  zoomControl: true,
  gestureHandling: 'greedy',
  keyboardShortcuts: false,
  minZoom: 11.5,
  restriction: {
    latLngBounds: {
      north: 37.7015,
      south: 37.4305,
      west: 126.762,
      east: 127.1845,
    },
  },
};

export default function GoogleMapContainer() {
  const { t, i18n } = useTranslation();
  const language = i18n.language;
  const [isDesktop, setIsDesktop] = useState(false);
  const [openGuide, setOpenGuide] = useState(true);
  const [authFailed, setAuthFailed] = useState(false);
  const camera = useMapCamera(isDesktop);

  const { places } = usePlaces();
  const myPoint = useLocationStore((state) => state.myGeoInfo?.point);
  const selectedType = useMapStore((state) => state.selectedType);
  const overMarker = useMapStore((state) => state.overMarker);
  const selectedMarker = useMapStore((state) => state.selectedMarker);
  const setSelectedMarker = useMapStore((state) => state.setSelectedMarker);
  const { restaurants } = useRestaurants();

  const spots = useMemo(
    () =>
      groupBySpot(
        selectedType === '전체' ? places : places.filter((place) => place.type === selectedType)
      ),
    [places, selectedType]
  );

  const titleOf = useCallback(
    ({ places: [first, ...others] }: Spot) => {
      const title = getPoiDisplayTitle(first, language);
      return others.length > 0 ? t('map.sameSpotHover', { title, count: others.length }) : title;
    },
    [language, t]
  );

  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? '',
    libraries: LIBRARIES,
    version: 'quarterly',
    language: 'ko',
  });

  const mapOptions = useMemo(
    () => ({
      ...mapOptionsBase,
      // Mobile/tablet often cannot sustain vector rendering reliably.
      // Use mapId only on desktop to avoid repeated vector->raster fallback errors.
      mapId: isDesktop ? process.env.NEXT_PUBLIC_GOOGLE_MAPS_ID : undefined,
      // 전체화면 버튼을 기본 위치(우상단)에서 줌 컨트롤과 같은 우하단으로 옮겨,
      // 우상단 카테고리 필터와 겹치지 않게 하고 지도 뷰 컨트롤끼리 한 그룹으로 묶는다.
      // ControlPosition은 Maps API 로드 후에만 존재하므로 isLoaded로 가드한다.
      ...(isLoaded && typeof google !== 'undefined'
        ? {
            fullscreenControlOptions: { position: google.maps.ControlPosition.RIGHT_BOTTOM },
            zoomControlOptions: { position: google.maps.ControlPosition.RIGHT_BOTTOM },
          }
        : {}),
    }),
    [isDesktop, isLoaded]
  );

  useEffect(() => {
    const updateViewport = () => setIsDesktop(window.innerWidth >= 1024);
    updateViewport();
    window.addEventListener('resize', updateViewport);
    return () => window.removeEventListener('resize', updateViewport);
  }, []);

  useEffect(() => {
    if (!isDesktop || findStorageItem('googleMapTextModal')) setOpenGuide(false);
  }, [isDesktop]);

  // 키 인증이 거절되면 구글이 이 전역 함수를 부른다. 그대로 두면 구를 바꿀 때 마커 묶기가 죽는다.
  useEffect(() => {
    window.gm_authFailure = () => setAuthFailed(true);
    return () => {
      delete window.gm_authFailure;
    };
  }, []);

  if (loadError || authFailed) return <MapError />;

  if (!isLoaded) {
    return (
      <div
        className="w-full h-full min-h-[60vh] flex items-center justify-center bg-[#e8e8e8] rounded-lg"
        aria-hidden="true"
      >
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-[#f986bd] border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-500">{t('map.loadingMap')}</p>
        </div>
      </div>
    );
  }

  const hover = ((): { position: LatLng; title: string } | undefined => {
    if (!overMarker) return undefined;
    if (overMarker === CURRENT_LOCATION_MARKER)
      return myPoint && { position: myPoint, title: t('map.currentLocationTitle') };
    const spot = spots.find(({ id }) => id === overMarker);
    if (spot) return { position: spot.position, title: titleOf(spot) };
    const restaurant = restaurants.find(
      ({ placeId }) => restaurantMarkerId(placeId) === overMarker
    );
    return (
      restaurant && {
        position: { lat: restaurant.lat, lng: restaurant.lon },
        title: restaurant.name,
      }
    );
  })();

  const selected = ((): { position: LatLng; content: ReactNode } | undefined => {
    if (!selectedMarker) return undefined;
    const restaurant = restaurants.find(
      ({ placeId }) => restaurantMarkerId(placeId) === selectedMarker
    );
    if (restaurant)
      return {
        position: { lat: restaurant.lat, lng: restaurant.lon },
        content: <RestaurantDetail restaurant={restaurant} />,
      };
    const spot = spots.find(
      ({ id, places: inSpot }) =>
        id === selectedMarker || inSpot.some((place) => place.id === selectedMarker)
    );
    if (!spot) return undefined;
    const place =
      spot.places.length === 1
        ? spot.places[0]
        : spot.places.find(({ id }) => id === selectedMarker);
    return {
      position: spot.position,
      content: place ? (
        <PlaceDetail key={place.id} place={place} />
      ) : (
        <SpotPlaceList places={spot.places} onSelect={setSelectedMarker} />
      ),
    };
  })();

  const infoWindowOptions = { pixelOffset: new google.maps.Size(12, 0) };

  return (
    <div className="w-full h-full relative">
      <SelectShowMapType />
      <GoogleMap
        heading={0}
        tilt={camera.tilt}
        zoom={16.5}
        center={DEFAULT_CENTER}
        mapContainerClassName="map-container"
        options={mapOptions}
        onLoad={camera.onLoad}
        onZoomChanged={camera.onZoomChanged}
      >
        {isDesktop && openGuide && (
          <ModalPortal>
            <TextInfoModal onClose={() => setOpenGuide(false)} />
          </ModalPortal>
        )}
        {myPoint && (
          <CurrentLocationMarker position={myPoint} title={t('map.currentLocationTitle')} />
        )}
        <MarkerClustererF options={CLUSTER_OPTIONS}>
          {(clusterer) => (
            <>
              <SpotMarkers spots={spots} titleOf={titleOf} clusterer={clusterer} />
              <RestaurantMarkers restaurants={restaurants} clusterer={clusterer} />
            </>
          )}
        </MarkerClustererF>
        {hover && (
          <InfoWindow position={hover.position} zIndex={0} options={infoWindowOptions}>
            <div className="map-hover-tooltip">
              <span className="text-xs font-black whitespace-nowrap">{hover.title}</span>
            </div>
          </InfoWindow>
        )}
        {selected && (
          <InfoWindow
            position={selected.position}
            zIndex={1}
            onCloseClick={() => setSelectedMarker(null)}
            options={infoWindowOptions}
          >
            {selected.content}
          </InfoWindow>
        )}
      </GoogleMap>
    </div>
  );
}
