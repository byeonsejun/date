import useRestaurants from '@/hooks/useRestaurants';
import useRecommendStore from '@/stores/useRecommendStore';
import useMapStore, { restaurantMarkerId } from '@/stores/useMapStore';
import Image from 'next/image';
import { useTranslation } from 'react-i18next';
import { IoRestaurantOutline } from 'react-icons/io5';
import { PuffLoader } from 'react-spinners';
import ReactStars from 'react-stars';
import RetryNotice from './ui/RetryNotice';

export default function RecommendFood() {
  const { t } = useTranslation();
  const { restaurants, failed, loading, retry } = useRestaurants();
  const expansion = useRecommendStore((state) => state.expansion);
  const setExpansion = useRecommendStore((state) => state.setExpansion);
  const handleMarker = useMapStore((state) => state.handleMarker);

  return (
    <div
      className={`
      flex absolute bottom-2 left-2 border border-[#ededed] rounded-lg z-10 shadow-md transition-all duration-200 ease-out 
      ${expansion ? 'w-64 h-[50%] shadow-lg bg-white' : 'w-[50px] h-[50px] cursor-pointer bg-[#12c1ed]'} 
    `}
    >
      {expansion ? (
        <div className="w-full h-full p-2 pr-0 overflow-hidden relative flex flex-col">
          <div className="flex items-start justify-between gap-2 pr-2 pb-2 shrink-0">
            <h3 className="text-base flex-1 min-w-0 break-keep">{t('recommend.foodListTitle')}</h3>
            <button
              className="w-6 h-6 shrink-0 border border-[#ededed] rounded-lg text-xs hover:bg-slate-100 hover:font-bold"
              onClick={() => setExpansion(false)}
            >
              X
            </button>
          </div>
          <div className="border-t border-[#ededed] w-full flex-1 min-h-0 overflow-y-auto">
            {loading ? (
              <PuffLoader
                color="#12c1ed"
                loading={loading}
                size={50}
                cssOverride={{
                  position: 'absolute',
                  left: '50%',
                  top: '50%',
                  transform: 'translate(-50%, -50%)',
                }}
              />
            ) : failed ? (
              <div className="p-2 pl-0">
                <RetryNotice message={t('recommend.foodFetchError')} onRetry={retry} />
              </div>
            ) : restaurants.length === 0 ? (
              <p className="p-2 pl-0 text-xs">{t('common.noData')}</p>
            ) : (
              <ul className="flex flex-col">
                {restaurants.map((item) => (
                  <li
                    key={`place-id-${item.placeId}`}
                    className="border-b border-[#ededed] w-full h-[80px] py-2 flex justify-between"
                  >
                    <div className="grow">
                      <p className="text-base line-clamp-1" title={item.name}>
                        {item.name}
                      </p>
                      <div className="flex items-center gap-1">
                        <span className="text-xs">{item.rating}</span>
                        <ReactStars
                          count={5}
                          value={item.rating}
                          size={12}
                          color1={'#dadce0'}
                          color2={'#ffd700'}
                          edit={false}
                        />
                        <span className="text-xs">{`(${item.userRatingsTotal})`}</span>
                      </div>
                      <p className="text-xs">
                        {item.openNow ? t('common.openNow') : t('common.closed')}
                      </p>
                    </div>
                    <div className="max-w-[84px] min-w-[84px] w-[84px] h-full relative mr-2">
                      <Image
                        src={item.imgSrc}
                        alt={t('poi.representativeImageAlt', { name: item.name })}
                        sizes="84px"
                        fill
                        className="absolute object-cover cursor-pointer"
                        onClick={() => handleMarker('click', restaurantMarkerId(item.placeId))}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : (
        <div
          className={`
          w-12 h-12 transition ease-in-out delay-150 hover:scale-110 hover:shadow-lg text-white
          ${expansion && 'invisible'}
        `}
          onClick={() => setExpansion(true)}
          title={t('recommend.viewFoodButton')}
        >
          <IoRestaurantOutline className="w-full h-full p-2" />
        </div>
      )}
    </div>
  );
}
