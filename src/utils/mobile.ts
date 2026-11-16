import { useEffect, useState } from 'react';
import { TouchControlsMode } from '../types/campus';

export function detectTouchCapability(): boolean {
  if (typeof window === 'undefined') return false;
  const hasTouch =
    'ontouchstart' in window ||
    (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);
  const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  return hasTouch || coarsePointer;
}

export function isInAppWebView(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /FBAN|FBAV|FB_IAB|FBIOS|FB4A|Messenger|Instagram|Zalo|Line\/|TikTok|BytedanceWebview|MicroMessenger|; wv\)/i.test(
    ua
  );
}

export function getInAppWebViewName(): string {
  if (typeof navigator === 'undefined') return 'Trình duyệt nhúng';
  const ua = navigator.userAgent || '';
  if (/Messenger/i.test(ua)) return 'Messenger';
  if (/FBAN|FBAV|FB_IAB|FBIOS|FB4A/i.test(ua)) return 'Facebook';
  if (/Zalo/i.test(ua)) return 'Zalo';
  if (/TikTok|BytedanceWebview/i.test(ua)) return 'TikTok';
  if (/Instagram/i.test(ua)) return 'Instagram';
  return 'Trình duyệt nhúng';
}

export function isMobileGpuDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)) {
    return true;
  }
  if (isInAppWebView()) {
    return true;
  }
  // Handle iPadOS Safari reporting Macintosh UA with multi-touch screen (never match Windows touchscreen laptops)
  if (/\bMacintosh\b/i.test(ua) && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 1) {
    return true;
  }
  return false;
}

export function shouldDefaultLowQuality(): boolean {
  return isInAppWebView();
}

export function useShowTouchControls(mode: TouchControlsMode): boolean {
  const [hasTouch, setHasTouch] = useState<boolean>(() => detectTouchCapability());

  useEffect(() => {
    if (mode !== 'auto') return;
    const update = () => setHasTouch(detectTouchCapability());
    update();
    const mq = window.matchMedia?.('(pointer: coarse)');
    mq?.addEventListener?.('change', update);
    window.addEventListener('resize', update);
    return () => {
      mq?.removeEventListener?.('change', update);
      window.removeEventListener('resize', update);
    };
  }, [mode]);

  if (mode === 'on') return true;
  if (mode === 'off') return false;
  return hasTouch;
}
