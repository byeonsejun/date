'use client';

import { useEffect, useState } from 'react';
import { getCurrentTime } from '@/utils/util';

export default function AccessTime() {
  const [currentTime, setCurrentTime] = useState<string | null>(null);

  useEffect(() => {
    const updateDisplay = () => setCurrentTime(getCurrentTime());
    updateDisplay();

    // 다음 분이 시작될 때 한 번 맞추고, 그 뒤로 1분마다 갱신한다
    let interval: ReturnType<typeof setInterval> | undefined;
    const now = new Date();
    const msUntilNextMinute = (60 - now.getSeconds()) * 1000 - now.getMilliseconds();
    const timeout = setTimeout(() => {
      updateDisplay();
      interval = setInterval(updateDisplay, 60_000);
    }, msUntilNextMinute);

    return () => {
      clearTimeout(timeout);
      clearInterval(interval);
    };
  }, []);

  return <div className="text-black">{currentTime}</div>;
}
