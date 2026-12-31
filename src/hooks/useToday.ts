import { useEffect, useState } from 'react';
import { getTodayYmd } from '../utils/date';

/**
 * Tracks current local calendar date (YYYY-MM-DD) and updates automatically
 * when the day rolls over or when the PWA resumes from background.
 */
export function useToday(): string {
  const [today, setToday] = useState<string>(() => getTodayYmd());

  useEffect(() => {
    const refresh = () => {
      const current = getTodayYmd();
      setToday((prev) => (prev === current ? prev : current));
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        refresh();
      }
    };

    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', handleVisibility);
    const timer = window.setInterval(refresh, 30_000);

    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.clearInterval(timer);
    };
  }, []);

  return today;
}
