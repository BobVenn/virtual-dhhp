import { useState } from 'react';
import { Calendar, Check, MapPin, Navigation, Users, X } from 'lucide-react';
import {
  EVENT_2011_INFO,
  EVENT_2011_REWARD_COINS,
  EVENT_2011_REWARD_REP,
} from '../../data/event2011';
import { FACULTIES } from '../../data/studentProfile';
import { EventRsvpEntry, MultiplayerStatus } from '../../types/campus';

interface Event2011InviteModalProps {
  attendees: EventRsvpEntry[];
  localSessionId: string;
  multiplayerStatus: MultiplayerStatus;
  rewardClaimed: boolean;
  onToggleJoin: (joining: boolean) => Promise<void>;
  onGoToAuditorium: () => void;
  onClose: () => void;
}

export function Event2011InviteModal({
  attendees,
  localSessionId,
  multiplayerStatus,
  rewardClaimed,
  onToggleJoin,
  onGoToAuditorium,
  onClose,
}: Event2011InviteModalProps) {
  const [submitting, setSubmitting] = useState(false);

  const hasJoined = attendees.some((entry) => entry.sessionId === localSessionId);

  const handleRsvpClick = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await onToggleJoin(!hasJoined);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-sm pointer-events-auto"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-2011-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl bg-[#0e1726] text-slate-100 border border-white/15 shadow-2xl overflow-hidden"
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 px-5 py-4 sm:px-6 sm:py-5 border-b border-white/10 bg-gradient-to-r from-[#10243e] via-[#132b49] to-[#4c1020]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-amber-300/95 font-medium">
              <span>{EVENT_2011_INFO.dateLabel}</span>
              <span aria-hidden="true" className="text-white/40">
                ·
              </span>
              <span className="tabular-nums">{EVENT_2011_INFO.timeRange}</span>
              <span aria-hidden="true" className="text-white/40">
                ·
              </span>
              <span>{EVENT_2011_INFO.address}</span>
            </div>
            <h2
              id="event-2011-title"
              className="mt-1 font-display text-lg sm:text-2xl font-bold text-white tracking-tight text-balance"
            >
              {EVENT_2011_INFO.title}
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm text-slate-300">
              {EVENT_2011_INFO.subtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng thiệp mời"
            className="shrink-0 w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
          {/* Left Column: Invitation & Program Timeline */}
          <div className="lg:col-span-7 p-5 sm:p-6 space-y-5">
            <p className="text-sm sm:text-[15px] leading-relaxed text-slate-200">
              {EVENT_2011_INFO.invitationNote}
            </p>

            <div className="border-t border-white/10 pt-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300 mb-3">
                <Calendar className="w-4 h-4 shrink-0" />
                <span>Lịch trình sự kiện 20/11</span>
              </div>

              <div className="divide-y divide-white/10">
                {EVENT_2011_INFO.schedule.map((slot) => (
                  <div
                    key={slot.time}
                    className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4"
                  >
                    <span className="font-mono text-xs font-semibold text-amber-300 tabular-nums shrink-0 sm:w-28">
                      {slot.time}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white">
                        {slot.title}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400">
                        <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                        <span>{slot.location}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-white/10 pt-3 space-y-1 text-xs text-slate-400">
              <div>
                Đơn vị mô phỏng: <span className="text-slate-200">{EVENT_2011_INFO.organizer}</span>
              </div>
              <p className="text-[11px] text-slate-400/90">
                Lưu ý: Thiệp mời 20/11 là sự kiện giao lưu giả lập trong bản đồ 3D fan-made, không phải thông báo hành chính chính thức của Nhà trường.
              </p>
            </div>
          </div>

          {/* Right Column: Live RSVP & Attendees */}
          <div className="lg:col-span-5 p-5 sm:p-6 border-t lg:border-t-0 lg:border-l border-white/10 bg-slate-950/35 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <div className="text-xs text-slate-400">Số người xác nhận tham dự</div>
                  <div className="mt-0.5 flex items-baseline gap-2">
                    <span className="text-2xl font-bold text-white tabular-nums">
                      {attendees.length}
                    </span>
                    <span className="text-xs text-slate-300">thành viên ĐHHP</span>
                  </div>
                </div>
                <span className="text-[11px] text-slate-400 shrink-0">
                  {multiplayerStatus === 'online' ? 'Đồng bộ trực tuyến' : 'Lưu cục bộ'}
                </span>
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleRsvpClick()}
                className={`mt-4 w-full min-h-[44px] px-4 py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 ${
                  hasJoined
                    ? 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-400/60'
                    : 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-lg'
                }`}
              >
                {hasJoined ? (
                  <>
                    <Check className="w-4 h-4 shrink-0" />
                    <span>
                      {submitting ? 'Đang cập nhật...' : 'Đã đăng ký tham gia (Bấm để hủy)'}
                    </span>
                  </>
                ) : (
                  <>
                    <Users className="w-4 h-4 shrink-0" />
                    <span>
                      {submitting ? 'Đang xác nhận...' : 'Xác nhận Tham gia'}
                    </span>
                  </>
                )}
              </button>

              <p className="mt-2 text-xs text-slate-400">
                {rewardClaimed
                  ? 'Bạn đã nhận thưởng điểm danh sự kiện 20/11.'
                  : `Nhận ngay +${EVENT_2011_REWARD_COINS} Xu · +${EVENT_2011_REWARD_REP} ĐRL khi xác nhận tham gia lần đầu.`}
              </p>
            </div>

            {/* Attendee Roster */}
            <div className="border-t border-white/10 pt-3">
              <div className="text-xs font-semibold text-slate-300 mb-2">
                Danh sách tham dự gần đây
              </div>
              <div className="max-h-44 overflow-y-auto divide-y divide-white/8 pr-1">
                {attendees.map((person) => {
                  const facultyShort =
                    FACULTIES.find((f) => f.id === person.facultyId)?.shortName ?? 'ĐHHP';
                  const isYou = person.sessionId === localSessionId;
                  return (
                    <div
                      key={person.id}
                      className="py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <span
                        className={`truncate font-medium ${
                          isYou ? 'text-amber-300 font-semibold' : 'text-slate-100'
                        }`}
                      >
                        {person.name}
                        {isYou ? ' (Bạn)' : ''}
                      </span>
                      <span className="shrink-0 text-slate-400 truncate max-w-[130px]">
                        {person.classGroup || facultyShort}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 sm:px-6 border-t border-white/10 bg-slate-950/60 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onGoToAuditorium}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/18 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Navigation className="w-4 h-4 text-amber-300 shrink-0" />
            <span>Đến Hội trường A1</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-white/8 hover:bg-white/15 text-slate-200 text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            Đóng (Esc)
          </button>
        </div>
      </div>
    </div>
  );
}
