import { useTranslation } from 'react-i18next';

/** 불러오지 못했을 때 이유와 다시 시도 버튼. 글자색은 놓인 자리를 따른다. */
export default function RetryNotice({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div role="alert" className="flex items-center justify-between gap-2 text-xs">
      <p className="break-keep">{message}</p>
      <button
        type="button"
        className="shrink-0 border border-current rounded-lg px-2 py-1 hover:opacity-70"
        onClick={onRetry}
      >
        {t('common.retry')}
      </button>
    </div>
  );
}
