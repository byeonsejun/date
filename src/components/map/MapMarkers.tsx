import { memo, type ComponentProps } from 'react';
import { MarkerF, type MarkerClustererF } from '@react-google-maps/api';
import useMapStore, { CURRENT_LOCATION_MARKER, restaurantMarkerId } from '@/stores/useMapStore';
import type { NormalizedRestaurant } from '@/types/external-api';
import type { LatLng, Place } from '@/types/place';
import type { Spot } from '@/utils/spot';

type Clusterer = Parameters<ComponentProps<typeof MarkerClustererF>['children']>[0];

const PIN_PATH =
  'M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z';

const PLACE_COLOR: Record<Place['type'], string> = {
  문화공간: '#7f388c',
  공원: '#000080',
  두드림길: '#006400',
};

const pin = (fillColor: string, scale = 1) => ({
  icon: { fillColor, strokeColor: '#ffffff', fillOpacity: 1, scale, path: PIN_PATH },
});

const CURRENT_LOCATION_PIN = pin('#d81919', 1.2);
const RESTAURANT_PIN = pin('#12c1ed');

const hoverIn = (id: string) => useMapStore.getState().handleMarker('in', id);
const hoverOut = () => useMapStore.getState().handleMarker('out');
const select = (id: string) => useMapStore.getState().handleMarker('click', id);

export function CurrentLocationMarker({ position, title }: { position: LatLng; title: string }) {
  return (
    <MarkerF
      position={position}
      title={title}
      onMouseOver={() => hoverIn(CURRENT_LOCATION_MARKER)}
      onMouseOut={hoverOut}
      options={CURRENT_LOCATION_PIN}
    />
  );
}

export const SpotMarkers = memo(function SpotMarkers({
  spots,
  titleOf,
  clusterer,
}: {
  spots: Spot[];
  titleOf: (spot: Spot) => string;
  clusterer: Clusterer;
}) {
  return spots.map((spot) => (
    <MarkerF
      key={spot.id}
      clusterer={clusterer}
      position={spot.position}
      title={titleOf(spot)}
      onMouseOver={() => hoverIn(spot.id)}
      onMouseOut={hoverOut}
      onClick={() => select(spot.id)}
      options={pin(PLACE_COLOR[spot.places[0].type])}
    />
  ));
});

export const RestaurantMarkers = memo(function RestaurantMarkers({
  restaurants,
  clusterer,
}: {
  restaurants: NormalizedRestaurant[];
  clusterer: Clusterer;
}) {
  return restaurants.map(({ placeId, name, lat, lon }) => {
    const id = restaurantMarkerId(placeId);
    return (
      <MarkerF
        key={id}
        clusterer={clusterer}
        position={{ lat, lng: lon }}
        title={name}
        onMouseOver={() => hoverIn(id)}
        onMouseOut={hoverOut}
        onClick={() => select(id)}
        options={RESTAURANT_PIN}
      />
    );
  });
});
