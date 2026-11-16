import { X } from 'lucide-react';
import { DEFAULT_SETTINGS } from '../../data/campusData';
import {
  CameraMode,
  GameSettings,
  QualityPreset,
  TouchControlsMode,
} from '../../types/campus';

interface SettingsModalProps {
  settings: GameSettings;
  onUpdate: (next: GameSettings) => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  onUpdate,
  onClose,
}: SettingsModalProps) {
  const setQuality = (quality: QualityPreset) =>
    onUpdate({ ...settings, quality });

  const setCameraMode = (cameraMode: CameraMode) =>
    onUpdate({ ...settings, cameraMode });

  const setTouchControlsMode = (touchControlsMode: TouchControlsMode) =>
    onUpdate({ ...settings, touchControlsMode });

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-slate-950/70 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div
        data-allow-scroll="true"
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-[#faf8f4] text-slate-900 border border-stone-200 shadow-2xl p-5 sm:p-8"
      >
        <div className="flex items-center justify-between gap-4 pb-4 mb-6 border-b border-stone-200">
          <h2
            id="settings-modal-title"
            className="font-display text-2xl font-semibold text-slate-900"
          >
            Cài đặt
          </h2>
          <button
            onClick={onClose}
            aria-label="Đóng cài đặt"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-stone-200/70 hover:bg-stone-300/80 text-slate-700 text-xs font-medium transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>Đóng</span>
          </button>
        </div>

        <div className="space-y-6">
          <div>
            <div className="text-sm font-semibold text-slate-900 mb-1">
              Chất lượng đồ họa & Ánh sáng
            </div>
            <p className="text-xs text-slate-500 mb-2.5">
              Siêu mượt tối ưu chống lag cho điện thoại & Messenger/Facebook; Trung bình bật bóng đổ cân bằng; Cao dùng độ nét tối đa.
            </p>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-stone-200/80">
              <button
                onClick={() => setQuality('low')}
                className={`py-2 px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  settings.quality === 'low'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Thấp · Siêu mượt
              </button>
              <button
                onClick={() => setQuality('high')}
                className={`py-2 px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  settings.quality === 'high'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Trung bình · Cân bằng
              </button>
              <button
                onClick={() => setQuality('ultra')}
                className={`py-2 px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  settings.quality === 'ultra'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Cao · Siêu nét
              </button>
            </div>
          </div>

          <div>
            <div className="text-sm font-semibold text-slate-900 mb-1">
              Cách xoay camera
            </div>
            <p className="text-xs text-slate-500 mb-2.5">
              Kéo chuột hoạt động ổn định trên mọi trình duyệt; Khóa con trỏ cho phép xoay tự do.
            </p>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-stone-200/80">
              <button
                onClick={() => setCameraMode('drag')}
                className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  settings.cameraMode === 'drag'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Kéo chuột để xoay
              </button>
              <button
                onClick={() => setCameraMode('pointerlock')}
                className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  settings.cameraMode === 'pointerlock'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Khóa con trỏ chuột
              </button>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-sm font-semibold text-slate-900 mb-2">
              <label htmlFor="sensitivity-slider">Độ nhạy camera</label>
              <span className="font-mono-key text-xs text-slate-600 tabular-nums">
                {settings.sensitivity.toFixed(1)}x
              </span>
            </div>
            <input
              id="sensitivity-slider"
              type="range"
              min={0.4}
              max={2.0}
              step={0.1}
              value={settings.sensitivity}
              onChange={(e) =>
                onUpdate({ ...settings, sensitivity: parseFloat(e.target.value) })
              }
              className="w-full accent-slate-900 cursor-pointer"
            />
          </div>

          <div className="space-y-3 pt-1">
            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <span className="text-sm font-medium text-slate-800">
                Camera tự xoay nhẹ theo hướng di chuyển (Q căn giữa)
              </span>
              <input
                type="checkbox"
                checked={settings.autoFollowCamera}
                onChange={(e) =>
                  onUpdate({ ...settings, autoFollowCamera: e.target.checked })
                }
                className="w-4 h-4 accent-slate-900 cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <span className="text-sm font-medium text-slate-800">
                Đảo ngược trục dọc camera (Y-Axis)
              </span>
              <input
                type="checkbox"
                checked={settings.invertY}
                onChange={(e) =>
                  onUpdate({ ...settings, invertY: e.target.checked })
                }
                className="w-4 h-4 accent-slate-900 cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <span className="text-sm font-medium text-slate-800">
                Âm thanh sân trường (Nhạc Lo-fi, gió, chim hót & hiệu ứng)
              </span>
              <input
                type="checkbox"
                checked={settings.soundEnabled}
                onChange={(e) =>
                  onUpdate({ ...settings, soundEnabled: e.target.checked })
                }
                className="w-4 h-4 accent-slate-900 cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <span className="text-sm font-medium text-slate-800">
                Hiển thị thanh hướng dẫn phím
              </span>
              <input
                type="checkbox"
                checked={settings.showControls}
                onChange={(e) =>
                  onUpdate({ ...settings, showControls: e.target.checked })
                }
                className="w-4 h-4 accent-slate-900 cursor-pointer"
              />
            </label>
          </div>

          <div>
            <div className="text-sm font-semibold text-slate-900 mb-1">
              Điều khiển cảm ứng ảo (Mobile)
            </div>
            <p className="text-xs text-slate-500 mb-2.5">
              Tự động bật joystick ảo và cụm nút E/V/Lên/Xuống khi phát hiện màn hình cảm ứng.
            </p>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-stone-200/80">
              {(
                [
                  { id: 'auto', label: 'Tự động' },
                  { id: 'on', label: 'Luôn bật' },
                  { id: 'off', label: 'Tắt' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setTouchControlsMode(opt.id)}
                  className={`py-2 px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    settings.touchControlsMode === opt.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-6 mt-6 border-t border-stone-200">
          <button
            onClick={() => onUpdate(DEFAULT_SETTINGS)}
            className="text-xs font-medium text-slate-600 hover:text-slate-900 underline underline-offset-2 cursor-pointer"
          >
            Khôi phục mặc định
          </button>
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Xong
          </button>
        </div>
      </div>
    </div>
  );
}
