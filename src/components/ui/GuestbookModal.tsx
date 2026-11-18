import { FormEvent, useEffect, useState } from 'react';
import { BookHeart, Send, Wifi, WifiOff, X } from 'lucide-react';
import { multiplayerClient } from '../../services/multiplayerService';
import {
  GuestbookEntry,
  GuestbookHotspot,
  MultiplayerStatus,
} from '../../types/campus';
import { validateUserText } from '../../utils/moderation';

interface GuestbookModalProps {
  hotspot: GuestbookHotspot;
  defaultAuthor: string;
  defaultClass: string;
  multiplayerStatus: MultiplayerStatus;
  onSubmitted?: () => void;
  onClose: () => void;
}

function formatTime(ts: number): string {
  try {
    return new Date(ts).toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
    });
  } catch {
    return '';
  }
}

export function GuestbookModal({
  hotspot,
  defaultAuthor,
  defaultClass,
  multiplayerStatus,
  onSubmitted,
  onClose,
}: GuestbookModalProps) {
  const [entries, setEntries] = useState<GuestbookEntry[]>([]);
  const [message, setMessage] = useState('');
  const [authorName, setAuthorName] = useState(defaultAuthor);
  const [authorClass, setAuthorClass] = useState(defaultClass);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [lastSubmitAt, setLastSubmitAt] = useState(0);

  useEffect(() => {
    const unsub = multiplayerClient.subscribeGuestbook(
      hotspot.id,
      setEntries
    );
    return () => unsub();
  }, [hotspot.id]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const now = Date.now();
    if (now - lastSubmitAt < 3000) {
      setFormError('Vui lòng chờ 3 giây trước khi gửi dòng lưu bút tiếp theo.');
      return;
    }

    const authorCheck = validateUserText(authorName, {
      maxLen: 28,
      required: true,
      fieldLabel: 'Tên của bạn',
    });
    if (!authorCheck.ok) {
      setFormError(authorCheck.reason ?? 'Tên không hợp lệ.');
      return;
    }

    const classCheck = validateUserText(authorClass, {
      maxLen: 24,
      required: false,
      fieldLabel: 'Khóa / Khoa',
    });
    if (!classCheck.ok) {
      setFormError(classCheck.reason ?? 'Khóa / Khoa không hợp lệ.');
      return;
    }

    const msgCheck = validateUserText(message, {
      maxLen: 180,
      required: true,
      fieldLabel: 'Lời nhắn lưu bút',
    });
    if (!msgCheck.ok) {
      setFormError(msgCheck.reason ?? 'Lời nhắn chứa nội dung không phù hợp.');
      return;
    }

    setFormError(null);
    setSubmitting(true);
    const created = await multiplayerClient.addGuestbookEntry(hotspot.id, {
      authorName: authorCheck.cleaned,
      authorClass: classCheck.cleaned,
      message: msgCheck.cleaned,
    });
    setSubmitting(false);

    if (created) {
      setLastSubmitAt(Date.now());
      setMessage('');
      onSubmitted?.();
      if (multiplayerStatus !== 'online') {
        setEntries((prev) => [created, ...prev]);
      }
    } else {
      setFormError('Không thể gửi lời nhắn này. Vui lòng kiểm tra lại nội dung.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6 bg-slate-950/65 backdrop-blur-sm pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label={hotspot.title}
    >
      <div
        data-allow-scroll="true"
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#faf8f4] text-slate-900 border border-stone-300 shadow-2xl"
      >
        <div className="sticky top-0 z-10 px-5 py-4 bg-slate-900 text-white flex items-center justify-between gap-3 border-b border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <BookHeart className="w-5 h-5 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-semibold leading-tight truncate">
                {hotspot.title}
              </h2>
              <p className="text-[11px] text-slate-300 truncate">
                {hotspot.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold ${
                multiplayerStatus === 'online'
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-white/10 text-slate-300'
              }`}
            >
              {multiplayerStatus === 'online' ? (
                <Wifi className="w-3 h-3" />
              ) : (
                <WifiOff className="w-3 h-3" />
              )}
              <span>
                {multiplayerStatus === 'online' ? 'Đồng bộ Online' : 'Lưu cục bộ'}
              </span>
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng sổ lưu bút"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span className="hidden sm:inline">Đóng</span>
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6 space-y-4">
          {/* Write New Guestbook Message */}
          <form
            onSubmit={handleSubmit}
            className="rounded-xl bg-white border border-stone-200 p-3.5 sm:p-4 space-y-3 shadow-sm"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Tên của bạn
                </label>
                <input
                  type="text"
                  maxLength={28}
                  required
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-stone-50 border border-stone-300 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Khóa / Khoa
                </label>
                <input
                  type="text"
                  maxLength={24}
                  value={authorClass}
                  onChange={(e) => setAuthorClass(e.target.value)}
                  placeholder="VD: K24 CNTT"
                  className="w-full px-3 py-1.5 rounded-lg bg-stone-50 border border-stone-300 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Viết lời nhắn kỷ niệm (tối đa 180 ký tự)
              </label>
              <textarea
                rows={2}
                maxLength={180}
                required
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (formError) setFormError(null);
                }}
                placeholder="Gửi lời chúc hoặc kỷ niệm của bạn tại đây cho tất cả sinh viên ĐHHP cùng đọc..."
                className="w-full px-3 py-2 rounded-lg bg-stone-50 border border-stone-300 text-xs resize-none focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            {formError && (
              <p className="text-xs text-rose-600 font-medium">{formError}</p>
            )}

            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-500 tabular-nums">
                {message.length}/180 ký tự · Không đăng SĐT hay đường link lạ
              </span>
              <button
                type="submit"
                disabled={submitting || !message.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-40 transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5 text-amber-400" />
                <span>{submitting ? 'Đang gửi...' : 'Ghi vào Sổ Lưu Bút'}</span>
              </button>
            </div>
          </form>

          {/* Guestbook Feed */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
              <span>Những dòng lưu bút đã để lại ({entries.length})</span>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {entries.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-xl bg-white border border-stone-200 p-3 shadow-xs"
                >
                  <p className="text-xs sm:text-sm text-slate-800 leading-relaxed mb-1.5">
                    “{entry.message}”
                  </p>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-semibold text-slate-900 truncate">
                        {entry.authorName}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-medium text-[10px] shrink-0">
                        {entry.authorClass}
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400 tabular-nums shrink-0">
                      {formatTime(entry.createdAt)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
