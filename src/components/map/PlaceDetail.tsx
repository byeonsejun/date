import { useState } from 'react';
import dynamic from 'next/dynamic';
import DOMPurify from 'dompurify';
import { useTranslation } from 'react-i18next';
import PuffLoader from 'react-spinners/PuffLoader';
import type { FacilityPlace, Place, TrailPlace } from '@/types/place';
import { getPoiDisplayTitle } from '@/utils/label';

const sanitizeHtml = (html: string) => DOMPurify.sanitize(html);
const QRCode = dynamic(() => import('qrcode.react').then((module) => module.default), {
  ssr: false,
});

const NO_FACILITY: Partial<FacilityPlace> = {};
const NO_COURSE: Partial<TrailPlace> = {};

/** 장소 팝업 본문. 장소가 바뀌면 key 로 새로 만들어 이미지 로딩 상태를 처음부터 센다. */
export default function PlaceDetail({ place }: { place: Place }) {
  const { t, i18n } = useTranslation();
  const [imageReady, setImageReady] = useState(false);
  const { contentType, desc } = place;
  const { img, phone, address, inCharge, url } = place.type === '두드림길' ? NO_FACILITY : place;
  const { courseName, distance, level, leadTime, detailCourse } =
    place.type === '두드림길' ? place : NO_COURSE;
  // 표시만 변환 — 데이터 원본 title(KO)은 그대로 유지
  const displayTitle = getPoiDisplayTitle(place, i18n.language);
  return (
    <div
      id="select_pop"
      className="w-[250px] h-[300px] px-1 flex flex-col gap-3 overflow-x-hidden overflow-y-auto font-normal"
    >
      {img && (
        <div className="w-full h-[150px] min-h-[150px] relative">
          <PuffLoader
            color="#f986bd"
            loading={!imageReady}
            size={50}
            cssOverride={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              transform: 'translate(-50%, -50%)',
              zIndex: 1,
            }}
          />
          {/* 공원/문화공간 이미지는 외부 http·다중 도메인(parks/botanicpark/culture.seoul.go.kr)
              정부 엔드포인트라 next/image 옵티마이저를 우회해 일반 img로 직접 로드한다. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={img}
            alt={t('poi.representativeImageAlt', { name: displayTitle })}
            className="absolute inset-0 w-full h-full object-cover z-[2]"
            onLoad={() => setImageReady(true)}
            onError={(e) => {
              // 불안정한 http 엔드포인트 실패 시: 깨진 이미지 아이콘을 숨겨 레이아웃 유지 + 로더 종료.
              e.currentTarget.style.display = 'none';
              setImageReady(true);
            }}
          />
          <h3 className="absolute bottom-2 left-2 max-w-[calc(100%-1rem)] truncate text-xs font-bold text-white p-2 bg-black bg-opacity-50 z-[3]">
            {displayTitle}
          </h3>
        </div>
      )}
      <div className="flex flex-col gap-1 px-4">
        <h3 className="text-xs font-bold break-words">
          {displayTitle} {phone && <span className="text-xs font-normal"> / {phone} </span>}{' '}
          {contentType && <span className="text-xs">{contentType}</span>}
        </h3>
        {courseName && <p className="text-xs">{courseName}</p>}
        {distance && (
          <p className="text-[12px]">
            {t('map.trailLabel')}: <span className="text-[11px]">{distance}</span>{' '}
            {level && (
              <span>
                / {t('map.levelLabel')}: <span className="text-[11px]">{level}</span>
              </span>
            )}{' '}
            {leadTime && (
              <span>
                / {t('map.durationLabel')}: <span className="text-[11px]">{leadTime}</span>
              </span>
            )}
          </p>
        )}
        {detailCourse && (
          <p>
            {t('map.courseGuideLabel')}: <span className="text-[11px]">{detailCourse}</span>
          </p>
        )}
        {address && <p className="text-xs">{address}</p>}
        {inCharge && <p>{inCharge}</p>}
        {desc && (
          <div
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(desc) }}
            className="overflow-x-auto window_info"
          />
        )}
        {url && (
          <p>
            <a href={url} target="blank" rel="noreferrer" className="line-clamp-1 mb-2">
              {url} .
            </a>
            <QRCode value={url} size={64} className="mb-2" />
          </p>
        )}
      </div>
    </div>
  );
}
