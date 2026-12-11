import Image from 'next/image';
import { useTranslation } from 'react-i18next';
import ReactStars from 'react-stars';
import type { NormalizedRestaurant } from '@/types/external-api';

export default function RestaurantDetail({ restaurant }: { restaurant: NormalizedRestaurant }) {
  const { t } = useTranslation();
  const { name, imgSrc, openNow, formattedAddress, rating, userRatingsTotal } = restaurant;
  return (
    <div className="w-[250px] h-[300px] mt-3 px-1 flex flex-col gap-3 overflow-x-hidden overflow-y-auto font-normal">
      <div className="w-full h-[150px] min-h-[150px] relative">
        <Image
          src={imgSrc}
          alt={t('poi.representativeImageAlt', { name })}
          sizes="250px"
          fill
          className="object-cover"
        />
        <h3 className="absolute bottom-2 left-2 max-w-[calc(100%-1rem)] truncate text-xs font-bold text-white p-2 bg-black bg-opacity-50">
          {name}
        </h3>
      </div>
      <div className="flex flex-col gap-1 px-4">
        <h3 className="text-xs font-bold break-words">
          {name}{' '}
          <span className="text-xs font-normal">
            / {openNow ? t('common.openNow') : t('common.closed')}
          </span>
        </h3>
        <p className="text-xs font-normal">{formattedAddress}</p>
        <div className="flex items-center gap-1">
          <span className="text-xs">{rating}</span>
          <ReactStars
            count={5}
            value={rating}
            size={12}
            color1="#dadce0"
            color2="#ffd700"
            edit={false}
          />
          <span className="text-xs">{`(${userRatingsTotal})`}</span>
        </div>
      </div>
    </div>
  );
}
