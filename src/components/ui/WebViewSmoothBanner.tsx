import { useState } from 'react';
import { Check, Copy, ExternalLink, X } from 'lucide-react';
import { getInAppWebViewName } from '../../utils/mobile';

interface WebViewSmoothBannerProps {
  onDismiss: () => void;
}

export function WebViewSmoothBanner({ onDismiss }: WebViewSmoothBannerProps) {
  const [copied, setCopied] = useState(false);
  const appName = getInAppWebViewName();

  const handleOpenOrCopy = async () => {
    const url = window.location.href;
    const ua = navigator.userAgent || '';
    const isAndroid = /Android/i.test(ua);

    // On Android WebView, try launching Chrome/system browser via intent URI first
    if (isAndroid && /^https?:\/\//i.test(url)) {
      try {
        const clean = url.replace(/^https?:\/\//i, '');
        const scheme = url.startsWith('https') ? 'https' : 'http';
        const intentUrl = `intent://${clean}#Intent;scheme=${scheme};action=android.intent.action.VIEW;end`;
        window.location.href = intentUrl;
      } catch {
        // Fallback to clipboard copy below
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 3200);
    } catch {
      const input = document.createElement('input');
      input.value = url;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 3200);
    }
  };

  return (
    <div
      role="status"
      className="fixed top-2 left-1/2 -translate-x-1/2 z-50 w-[min(94vw,620px)] px-3 py-1.5 rounded-xl bg-slate-950/92 text-slate-100 border border-slate-700/80 shadow-lg flex items-center justify-between gap-2 pointer-events-auto"
    >
      <div className="min-w-0 flex-1 text-xs leading-tight truncate">
        <span className="font-semibold text-amber-300">{appName}</span>
        <span className="mx-1.5 text-slate-500" aria-hidden="true">
          ·
        </span>
        <span className="text-slate-200">
          {copied
            ? 'Đã chép link! Dán vào Safari / Chrome để chơi siêu mượt'
            : 'Đã tự bật Siêu Mượt chống lag'}
        </span>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={handleOpenOrCopy}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5" />
              <span>Đã sao chép</span>
            </>
          ) : (
            <>
              <ExternalLink className="w-3.5 h-3.5 hidden sm:inline" />
              <Copy className="w-3.5 h-3.5 sm:hidden" />
              <span>Mở Safari/Chrome</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Ẩn gợi ý trình duyệt"
          className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
