'use client';

import { useEffect, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import useUiStore, { type LocationFailure } from '@/stores/useUiStore';
import CloseIcon from './ui/CloseIcon';

const AUTO_DISMISS_MS = 5000;

const MESSAGE_KEY: Record<LocationFailure, string> = {
  denied: 'location.blockedAlert',
  outside: 'location.seoulOnlyToast',
  unresolved: 'location.unresolvedToast',
};

/** 현재 위치를 쓰지 못한 이유를 잠깐 보여 준다. */
export default function NoticeToast() {
  const { t } = useTranslation();
  const notice = useUiStore((s) => s.notice);
  const setNotice = useUiStore((s) => s.setNotice);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const close = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    setNotice(null);
  }, [setNotice]);

  useEffect(() => {
    if (!notice) return;
    timerRef.current = setTimeout(close, AUTO_DISMISS_MS);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [notice, close]);

  if (!notice) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] flex items-center gap-3 px-4 py-3 min-w-[280px] max-w-[90vw] rounded-lg bg-neutral-900/90 text-white text-sm shadow-lg border border-neutral-700"
      onMouseEnter={() => {
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = null;
      }}
      onMouseLeave={() => {
        if (!timerRef.current) timerRef.current = setTimeout(close, AUTO_DISMISS_MS);
      }}
    >
      <p className="flex-1">{t(MESSAGE_KEY[notice])}</p>
      <button
        type="button"
        onClick={close}
        className="shrink-0 p-1 rounded hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white/50"
        aria-label={t('common.closeNotification')}
      >
        <CloseIcon />
      </button>
    </div>
  );
}
