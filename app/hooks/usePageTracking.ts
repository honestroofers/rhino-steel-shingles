// app/hooks/usePageTracking.ts
import { useEffect } from 'react';

export function usePageTracking(token: string | null | undefined, pageType: string) {
  useEffect(() => {
    // Only track if we have a valid token
    if (!token) return;

    // Track the page view
    const trackPageView = async () => {
      try {
        await fetch('/api/track-page-view', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            token,
            page_type: pageType,
          }),
        });
      } catch (error) {
        // Silent fail - we don't want tracking errors to affect user experience
        console.error('Failed to track page view:', error);
      }
    };

    // Track immediately when component mounts
    trackPageView();

    // Optionally track when tab becomes visible again (user returns to tab)
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        trackPageView();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [token, pageType]);
}