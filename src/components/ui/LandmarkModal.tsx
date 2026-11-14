import { FormEvent, useState } from 'react';
import { BookOpen, Building2, Camera, Map as MapIcon, X } from 'lucide-react';
import { REFERENCE_MAP_URL } from '../../data/campusData';
import { CampusMemory, LandmarkData } from '../../types/campus';

interface LandmarkModalProps {
  landmark: LandmarkData;
  userMemories: CampusMemory[];
  onAddMemory: (landmarkId: string, memory: Omit<CampusMemory, 'id'>) => void;
  onClose: () => void;
}

export function LandmarkModal({
  landmark,
  userMemories,
  onAddMemory,
  onClose,
}: LandmarkModalProps) {
  const hasRealPhoto = Boolean(landmark.photoUrl);
  const [mediaTab, setMediaTab] = useState<'photo' | 'map'>(
    hasRealPhoto ? 'photo' : 'map'
  );
  const [imgFailed, setImgFailed] = useState(false);
  const [author, setAuthor] = useState('');
  const [classYear, setClassYear] = useState('');
  const [quote, setQuote] = useState('');
  const [showForm, setShowForm] = useState(false);

  const allMemories = [...userMemories, ...landmark.memories];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!author.trim() || !quote.trim()) return;
    onAddMemory(landmark.id, {
      author: author.trim(),
      classYear: classYear.trim() || 'Sinh viên ĐHHP',
      quote: quote.trim(),
      isUserAdded: true,
    });
    setAuthor('');
    setClassYear('');
    setQuote('');
    setShowForm(false);
  };

  const activeImageSrc =
    mediaTab === 'photo' && landmark.photoUrl
      ? landmark.photoUrl
      : REFERENCE_MAP_URL;

  const activeCaption =
    mediaTab === 'photo' && landmark.photoCaption
      ? landmark.photoCaption
      : 'Sơ đồ mặt bằng thực tế các khu giảng đường Đại học Hải Phòng (171 Phan Đăng Lưu, Kiến An).';

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 sm:p-6 bg-slate-950/65 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="landmark-modal-title"
    >
      <div
        data-allow-scroll="true"
        className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#faf8f4] text-slate-900 border border-stone-200 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 px-6 sm:px-8 pt-6 pb-4 border-b border-stone-200">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
              <span>{landmark.category}</span>
              <span aria-hidden="true">·</span>
              <span>{landmark.subtitle}</span>
            </div>
            <h2
              id="landmark-modal-title"
              className="font-display text-2xl sm:text-3xl font-semibold text-slate-900"
            >
              {landmark.name}
            </h2>
          </div>

          <button
            onClick={onClose}
            aria-label="Đóng bảng thông tin"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-stone-200/70 hover:bg-stone-300/80 text-slate-700 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <X className="w-4 h-4" />
            <span>Đóng</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 sm:p-8">
          <div className="lg:col-span-6 flex flex-col gap-4">
            {hasRealPhoto && (
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-stone-200/80">
                <button
                  onClick={() => {
                    setImgFailed(false);
                    setMediaTab('photo');
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    mediaTab === 'photo'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Ảnh thực tế</span>
                </button>
                <button
                  onClick={() => {
                    setImgFailed(false);
                    setMediaTab('map');
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    mediaTab === 'map'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <MapIcon className="w-3.5 h-3.5" />
                  <span>Sơ đồ vị trí</span>
                </button>
              </div>
            )}

            <figure className="rounded-xl overflow-hidden border border-stone-200 bg-stone-100">
              {!imgFailed ? (
                <img
                  src={activeImageSrc}
                  alt={activeCaption}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className={`w-full aspect-[4/3] block ${
                    mediaTab === 'photo' && landmark.photoCropTop
                      ? 'object-cover object-top'
                      : mediaTab === 'photo'
                      ? 'object-cover object-center'
                      : 'object-contain bg-slate-900/5'
                  }`}
                />
              ) : (
                <div className="w-full aspect-[4/3] flex flex-col items-center justify-center bg-stone-200 text-stone-600 p-6 text-center">
                  <Building2 className="w-8 h-8 mb-2" />
                  <span className="text-sm font-medium">{landmark.name}</span>
                </div>
              )}
              <figcaption className="px-4 py-3 text-xs text-slate-600 bg-stone-100 border-t border-stone-200 leading-relaxed">
                {activeCaption}
              </figcaption>
            </figure>

            {landmark.needsRealPhoto && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 flex items-start gap-2.5 text-xs text-amber-900">
                <Camera className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold mb-0.5">
                    Trạng thái tư liệu hình ảnh
                  </div>
                  <p className="text-amber-800 leading-relaxed">
                    {landmark.photoStatusNote}
                  </p>
                </div>
              </div>
            )}

            <div className="rounded-xl bg-stone-100/90 border border-stone-200 p-4">
              <h3 className="text-xs font-semibold text-slate-900 mb-1.5">
                Đặc điểm kiến trúc & định vị
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {landmark.architectureNote}
              </p>
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col justify-between gap-5">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 mb-1.5">
                Đơn vị / Khoa trực thuộc
              </h3>
              <p className="text-sm text-amber-900 font-medium mb-4">
                {landmark.departments.join(' · ')}
              </p>

              <h3 className="text-sm font-semibold text-slate-900 mb-1.5">
                Giới thiệu địa điểm
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed mb-6">
                {landmark.summary}
              </p>

              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <BookOpen className="w-4 h-4 text-amber-700" />
                  <span>Kỷ niệm sinh viên</span>
                </h3>
                <button
                  onClick={() => setShowForm((v) => !v)}
                  className="text-xs font-semibold text-amber-800 hover:text-amber-900 underline underline-offset-2 cursor-pointer whitespace-nowrap shrink-0"
                >
                  {showForm ? 'Hủy' : 'Viết kỷ niệm'}
                </button>
              </div>

              {showForm && (
                <form
                  onSubmit={handleSubmit}
                  className="mb-4 p-4 rounded-xl bg-white border border-stone-200 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      required
                      placeholder="Họ và tên"
                      value={author}
                      onChange={(e) => setAuthor(e.target.value)}
                      className="px-3 py-2 text-xs rounded-lg border border-stone-300 bg-stone-50 focus:outline-none focus:border-slate-900"
                    />
                    <input
                      type="text"
                      placeholder="Khóa / Khoa (vd: CNTT K22)"
                      value={classYear}
                      onChange={(e) => setClassYear(e.target.value)}
                      className="px-3 py-2 text-xs rounded-lg border border-stone-300 bg-stone-50 focus:outline-none focus:border-slate-900"
                    />
                  </div>
                  <textarea
                    required
                    rows={2}
                    placeholder="Chia sẻ một kỷ niệm của bạn tại khu vực này..."
                    value={quote}
                    onChange={(e) => setQuote(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 bg-stone-50 focus:outline-none focus:border-slate-900 resize-none"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      Lưu kỷ niệm
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-3">
                {allMemories.map((memory) => (
                  <blockquote
                    key={memory.id}
                    className="rounded-xl bg-white border border-stone-200 p-4"
                  >
                    <p className="text-sm text-slate-700 leading-relaxed mb-2">
                      “{memory.quote}”
                    </p>
                    <footer className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-slate-800">
                        {memory.author}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{memory.classYear}</span>
                      {memory.isUserAdded && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-amber-700 font-medium">
                            Bạn đã thêm
                          </span>
                        </>
                      )}
                    </footer>
                  </blockquote>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-stone-200 flex items-center justify-between gap-4">
              <span className="text-xs text-slate-500">
                Nhấn <strong className="font-mono-key text-slate-700">E</strong> hoặc{' '}
                <strong className="font-mono-key text-slate-700">Esc</strong> để
                tiếp tục tham quan
              </span>
              <button
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Tiếp tục tham quan
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
