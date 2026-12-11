import { useTranslation } from 'react-i18next';
import RetryNotice from '../ui/RetryNotice';

/** 구글 지도 스크립트는 한 페이지에서 다시 부를 수 없어, 다시 시도는 새로고침이다. */
export default function MapError() {
  const { t } = useTranslation();
  return (
    <div className="w-full h-full min-h-[60vh] flex items-center justify-center bg-[#e8e8e8] rounded-lg p-4">
      <RetryNotice message={t('map.loadError')} onRetry={() => window.location.reload()} />
    </div>
  );
}
