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

export function isMobileGpuDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)) {
    return true;
  }
  // Handle iPadOS / tablet Safari reporting Macintosh UA with touch screen
  const minScreen = Math.min(window.screen?.width ?? 1200, window.screen?.height ?? 1200);
  return detectTouchCapability() && minScreen <= 1024;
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
