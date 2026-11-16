import { useState } from 'react';
import { Camera, Check, Download, Share2, X } from 'lucide-react';

export interface CapturedPhotoData {
  dataUrl: string;
  filename: string;
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const parts = dataUrl.split(',');
  const mimeMatch = parts[0]?.match(/:(.*?);/);
  const mime = mimeMatch?.[1] || 'image/png';
  const binary = atob(parts[1] || '');
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export function triggerBlobDownload(dataUrl: string, filename: string): boolean {
  try {
    const blob = dataUrlToBlob(dataUrl);
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => {
      URL.revokeObjectURL(blobUrl);
    }, 15000);
    return true;
  } catch {
    return false;
  }
}

interface CapturedPhotoModalProps {
  photo: CapturedPhotoData;
  isInAppBrowser: boolean;
  onClose: () => void;
}

export function CapturedPhotoModal({
  photo,
  isInAppBrowser,
  onClose,
}: CapturedPhotoModalProps) {
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const canNativeShareFiles = (() => {
    if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
      return false;
    }
    return true;
  })();

  const handleSaveOrShare = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const blob = dataUrlToBlob(photo.dataUrl);
      const file = new File([blob], photo.filename, { type: 'image/png' });

      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        (!navigator.canShare || navigator.canShare({ files: [file] }))
      ) {
        await navigator.share({
          files: [file],
          title: 'Ảnh kỷ niệm Đại học Hải Phòng',
        });
        setStatusMessage('Đã mở bảng Lưu / Chia sẻ ảnh về máy!');
        setSaving(false);
        return;
      }

      if (!isInAppBrowser) {
        const ok = triggerBlobDownload(photo.dataUrl, photo.filename);
        if (ok) {
          setStatusMessage(
            'Đã tải file PNG! Nếu dùng iPhone, bạn cũng có thể nhấn giữ vào ảnh 1 giây rồi chọn Lưu vào Ảnh.'
          );
          setSaving(false);
          return;
        }
      }

      setStatusMessage(
        'Trình duyệt Messenger/Zalo chặn tự tải file: hãy nhấn giữ ngón tay trực tiếp vào bức ảnh bên trên 1 giây rồi chọn "Lưu ảnh" nhé!'
      );
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name !== 'AbortError') {
        triggerBlobDownload(photo.dataUrl, photo.filename);
        setStatusMessage(
          'Hãy nhấn giữ trực tiếp vào bức ảnh bên trên 1 giây rồi chọn "Lưu ảnh" để lưu vào Thư viện máy.'
        );
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/88 pointer-events-auto allow-image-save"
      role="dialog"
      aria-modal="true"
      aria-label="Xem và lưu ảnh kỷ niệm vừa chụp"
    >
      <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-700/80 shadow-2xl overflow-hidden text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            <Camera className="w-4 h-4 text-amber-400 shrink-0" />
            <h2 className="text-sm sm:text-base font-semibold text-white truncate">
              Ảnh kỷ niệm vừa chụp
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng khung xem ảnh"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Captured Image Frame (Long-press enabled for Messenger / Zalo / iOS / Android) */}
        <div className="p-3 sm:p-4 bg-slate-950 flex flex-col items-center">
          <div className="w-full rounded-xl overflow-hidden border border-slate-800 bg-slate-900 flex items-center justify-center">
            <img
              src={photo.dataUrl}
              alt="Ảnh check-in Đại học Hải Phòng"
              referrerPolicy="no-referrer"
              className="w-full max-h-[54vh] object-contain block select-auto pointer-events-auto"
            />
          </div>

          <p className="mt-2.5 text-xs leading-relaxed text-slate-300 text-center max-w-md">
            Trên điện thoại hoặc Messenger/Zalo: bấm nút{' '}
            <strong className="text-amber-300 font-semibold">Lưu / Chia sẻ ảnh</strong>{' '}
            bên dưới, hoặc{' '}
            <strong className="text-white font-semibold">
              nhấn giữ ngón tay trực tiếp vào ảnh 1 giây
            </strong>{' '}
            rồi chọn <strong className="text-amber-300 font-semibold">Lưu ảnh</strong> để
            vào thẳng Thư viện máy.
          </p>

          {statusMessage && (
            <div className="mt-2.5 w-full rounded-lg bg-slate-900 border border-amber-400/40 px-3 py-2 text-xs text-amber-200 flex items-start gap-2">
              <Check className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>{statusMessage}</span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2.5 px-4 py-3 border-t border-slate-800 bg-slate-900">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Chụp tiếp
          </button>
          <button
            type="button"
            onClick={handleSaveOrShare}
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {canNativeShareFiles ? (
              <Share2 className="w-4 h-4 shrink-0" />
            ) : (
              <Download className="w-4 h-4 shrink-0" />
            )}
            <span>{saving ? 'Đang xử lý...' : 'Lưu / Chia sẻ ảnh'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
