import { useEffect, useMemo, useState } from 'react';
import {
  Disc3,
  ExternalLink,
  Link2,
  ListMusic,
  Mic2,
  Music2,
  Pause,
  Play,
  Radio,
  Search,
  SkipBack,
  SkipForward,
  Tv,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  buildSpotifyEmbedUrl,
  fetchSpotifyPlaylistTracks,
  formatSecondsClock,
  formatTrackDuration,
  getBuiltInSpotifyPlaylist,
  resolveSpotifyLink,
  SPOTIFY_PLAYLIST_PRESETS,
} from '../../services/spotifyService';
import {
  KaraokeTrackInfo,
  StadiumKaraokeState,
} from '../../types/campus';
import { KaraokeAudioSnapshot } from '../../utils/karaokeAudio';

interface KaraokeSpeakerModalProps {
  open: boolean;
  karaokeState: StadiumKaraokeState;
  audioSnap: KaraokeAudioSnapshot;
  resolvingFullTrack: boolean;
  showMvScreen: boolean;
  localMuted: boolean;
  localVolume: number;
  regionalListenerCount: number;
  playlistTracks: KaraokeTrackInfo[];
  onTracksLoaded: (playlistId: string, title: string, tracks: KaraokeTrackInfo[]) => void;
  onSelectTrack: (
    track: KaraokeTrackInfo,
    playlistId: string,
    playlistTitle: string
  ) => void;
  onChangeAudioVariant: (variant: 'vocal' | 'karaoke') => void;
  onToggleMvScreen: () => void;
  onSeek: (seconds: number) => void;
  onTogglePlay: () => void;
  onNextTrack: () => void;
  onPrevTrack: () => void;
  onSetPlaybackMode: (mode: 'speaker' | 'spotify_embed', embedUri?: string) => void;
  onVolumeChange: (vol: number) => void;
  onToggleLocalMute: () => void;
  onUnlockAudio: () => void;
  onClose: () => void;
}

export function KaraokeSpeakerModal({
  open,
  karaokeState,
  audioSnap,
  resolvingFullTrack,
  showMvScreen,
  localMuted,
  localVolume,
  regionalListenerCount,
  playlistTracks,
  onTracksLoaded,
  onSelectTrack,
  onChangeAudioVariant,
  onToggleMvScreen,
  onSeek,
  onTogglePlay,
  onNextTrack,
  onPrevTrack,
  onSetPlaybackMode,
  onVolumeChange,
  onToggleLocalMute,
  onUnlockAudio,
  onClose,
}: KaraokeSpeakerModalProps) {
  const [selectedPlaylistId, setSelectedPlaylistId] = useState(
    karaokeState.playlistId || SPOTIFY_PLAYLIST_PRESETS[0].id
  );
  const [loadingList, setLoadingList] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [customLink, setCustomLink] = useState('');
  const [resolvingLink, setResolvingLink] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'speaker' | 'embed'>(
    karaokeState.playbackMode === 'spotify_embed' ? 'embed' : 'speaker'
  );
  const [activePlaylistTitle, setActivePlaylistTitle] = useState(
    karaokeState.playlistTitle || 'Top 50 Việt Nam'
  );

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoadError(null);

    // Show the built-in 50-song Spotify chart immediately (zero empty state even offline/cloud-blocked)
    const builtIn = getBuiltInSpotifyPlaylist(selectedPlaylistId);
    if (builtIn.tracks.length > 0) {
      setActivePlaylistTitle(builtIn.title);
      onTracksLoaded(selectedPlaylistId, builtIn.title, builtIn.tracks);
      setLoadingList(false);
    } else {
      setLoadingList(true);
    }

    fetchSpotifyPlaylistTracks(selectedPlaylistId)
      .then((res) => {
        if (cancelled) return;
        setActivePlaylistTitle(res.title);
        if (res.tracks.length > 0) {
          onTracksLoaded(res.playlistId, res.title, res.tracks);
        }
      })
      .catch(() => {
        // Built-in playlist is already populated above
      })
      .finally(() => {
        if (!cancelled) setLoadingList(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, selectedPlaylistId, onTracksLoaded]);

  const filteredTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return playlistTracks;
    return playlistTracks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q)
    );
  }, [playlistTracks, searchQuery]);

  if (!open) return null;

  const handleResolveCustomLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customLink.trim() || resolvingLink) return;
    onUnlockAudio();
    setResolvingLink(true);
    setLinkError(null);
    try {
      const res = await resolveSpotifyLink(customLink);
      if (res.kind === 'playlist') {
        setSelectedPlaylistId(res.playlistId);
        setActivePlaylistTitle(res.title);
        onTracksLoaded(res.playlistId, res.title, res.tracks);
        const firstTrack = res.tracks[0];
        if (firstTrack) {
          onSelectTrack(firstTrack, res.playlistId, res.title);
        }
        setCustomLink('');
      } else {
        onSelectTrack(res.track, selectedPlaylistId, activePlaylistTitle);
        setCustomLink('');
      }
    } catch (err) {
      setLinkError(
        err instanceof Error
          ? err.message
          : 'Không đọc được link Spotify / YouTube.'
      );
    } finally {
      setResolvingLink(false);
    }
  };

  const displayDurationSec =
    audioSnap.durationSec > 35
      ? audioSnap.durationSec
      : Math.max(60, Math.round((karaokeState.durationMs || 200_000) / 1000));

  const progressPct =
    displayDurationSec > 0
      ? Math.min(
          100,
          Math.max(0, (audioSnap.currentTimeSec / displayDurationSec) * 100)
        )
      : 0;

  const embedUrl = buildSpotifyEmbedUrl(
    karaokeState.embedUri ||
      karaokeState.uri ||
      `spotify:playlist:${selectedPlaylistId}`
  );

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (displayDurationSec <= 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    onUnlockAudio();
    onSeek(ratio * displayDurationSec);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-950/75"
      onClick={onClose}
    >
      <div
        data-allow-scroll="true"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[92vh] flex flex-col rounded-2xl bg-[#0c1218] text-slate-100 border border-emerald-400/35 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 py-3 sm:px-5 sm:py-3.5 bg-[#111922] border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#1ed760] text-slate-950 flex items-center justify-center shrink-0 shadow">
              <Mic2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-bold text-white truncate">
                Loa Karaoke Khán đài Nam · Phát Trọn Bài
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                Phát cả bài hát đồng bộ cho mọi người đang ngồi & đứng tại Sân vận động ĐHHP
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng Loa Karaoke"
            className="p-2 rounded-xl bg-white/8 hover:bg-white/16 text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Now Playing Deck */}
        <div className="px-4 py-3 sm:px-5 bg-[#121c24] border-b border-white/10 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="w-12 h-12 rounded-xl bg-[#192632] border border-white/10 overflow-hidden flex items-center justify-center shrink-0">
                {karaokeState.coverUrl ? (
                  <img
                    src={karaokeState.coverUrl}
                    alt={karaokeState.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Disc3 className="w-6 h-6 text-[#1ed760]" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#1ed760]">
                  <Radio className="w-3 h-3 shrink-0" />
                  <span className="truncate">
                    {resolvingFullTrack || audioSnap.isBuffering
                      ? 'Đang nạp cả bài hát...'
                      : karaokeState.isPlaying
                      ? karaokeState.audioVariant === 'karaoke'
                        ? 'Đang phát Beat Karaoke (Full bài)'
                        : 'Đang phát trọn bài trên Loa SVĐ'
                      : 'Đang tạm dừng'}{' '}
                    · {karaokeState.playlistTitle}
                  </span>
                </div>
                <div className="text-sm sm:text-base font-bold text-white truncate mt-0.5">
                  {karaokeState.title}
                </div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-300 mt-0.5">
                  <span className="truncate">
                    {karaokeState.artist} · DJ:{' '}
                    <span className="text-amber-300 font-semibold">
                      {karaokeState.djName}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-bold text-emerald-300 shrink-0">
                    <Users className="w-3 h-3" />
                    <span>
                      Đồng bộ SVĐ · {Math.max(1, regionalListenerCount)} người nghe cùng đoạn
                    </span>
                  </span>
                </div>
              </div>
            </div>

            {/* Transport Controls */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onUnlockAudio();
                  onPrevTrack();
                }}
                title="Bài trước"
                className="p-2 rounded-xl bg-white/8 hover:bg-white/15 text-slate-200 cursor-pointer transition-colors"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  onUnlockAudio();
                  onTogglePlay();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1ed760] hover:bg-[#3be477] text-slate-950 text-xs sm:text-sm font-extrabold cursor-pointer transition-colors shadow"
              >
                {karaokeState.isPlaying ? (
                  <>
                    <Pause className="w-4 h-4" />
                    <span>Tạm dừng</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    <span>Phát cả bài</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  onUnlockAudio();
                  onNextTrack();
                }}
                title="Bài tiếp theo"
                className="p-2 rounded-xl bg-white/8 hover:bg-white/15 text-slate-200 cursor-pointer transition-colors"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Full-Song Seekable Progress Bar + Spatial Volume */}
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
            <div className="flex items-center gap-2 flex-1 min-w-[180px]">
              <span className="tabular-nums text-[10px] text-slate-400 shrink-0">
                {formatSecondsClock(audioSnap.currentTimeSec)}
              </span>
              <div
                onClick={handleProgressClick}
                title="Bấm để tua đến đoạn bất kỳ (đồng bộ tức thì cho mọi người trong SVĐ)"
                className="flex-1 h-2 rounded bg-white/12 overflow-hidden cursor-pointer relative"
              >
                <div
                  className={`h-full transition-all duration-200 ${
                    karaokeState.isPlaying ? 'bg-[#1ed760]' : 'bg-amber-400'
                  }`}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <span className="tabular-nums text-[10px] text-slate-300 font-semibold shrink-0">
                {formatSecondsClock(displayDurationSec)}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onToggleLocalMute}
                title={localMuted ? 'Bật tiếng loa riêng bạn' : 'Tắt tiếng loa riêng bạn'}
                className="p-1.5 rounded-lg bg-white/8 hover:bg-white/15 text-slate-200 cursor-pointer transition-colors"
              >
                {localMuted || localVolume <= 0.01 ? (
                  <VolumeX className="w-3.5 h-3.5 text-rose-400" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-[#1ed760]" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={100}
                value={localMuted ? 0 : Math.round(localVolume * 100)}
                onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
                aria-label="Âm lượng Loa Karaoke"
                className="w-20 sm:w-24 accent-[#1ed760] cursor-pointer"
              />
              <a
                href={karaokeState.spotifyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/8 hover:bg-white/15 text-[11px] font-semibold text-emerald-300 transition-colors"
              >
                <ExternalLink className="w-3 h-3" />
                <span className="hidden sm:inline">Gốc</span>
              </a>
            </div>
          </div>

          {/* Vocal vs Karaoke Beat + Lyrics Screen Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/8">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onUnlockAudio();
                  onChangeAudioVariant('vocal');
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                  karaokeState.audioVariant !== 'karaoke'
                    ? 'bg-[#1ed760] text-slate-950'
                    : 'bg-white/8 hover:bg-white/15 text-slate-300'
                }`}
              >
                <Music2 className="w-3.5 h-3.5" />
                <span>Bản gốc (Ca sĩ hát full)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onUnlockAudio();
                  onChangeAudioVariant('karaoke');
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                  karaokeState.audioVariant === 'karaoke'
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-white/8 hover:bg-white/15 text-slate-300'
                }`}
              >
                <Mic2 className="w-3.5 h-3.5" />
                <span>Beat Karaoke (Hát có chữ)</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleMvScreen}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors border ${
                showMvScreen
                  ? 'bg-sky-400/20 border-sky-400 text-sky-200'
                  : 'bg-white/6 hover:bg-white/12 border-white/12 text-slate-300'
              }`}
            >
              <Tv className="w-3.5 h-3.5" />
              <span>{showMvScreen ? 'Đang bật màn hình chữ' : 'Bật màn hình chữ / MV'}</span>
            </button>
          </div>

          {audioSnap.autoplayBlocked && karaokeState.isPlaying && (
            <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/50 text-xs text-amber-200">
              <span>Trình duyệt đang chờ bạn chạm 1 lần để mở âm thanh Loa Karaoke.</span>
              <button
                type="button"
                onClick={onUnlockAudio}
                className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-bold text-[11px] cursor-pointer shrink-0"
              >
                Nghe ngay
              </button>
            </div>
          )}
        </div>

        {/* Mode Switch Tabs */}
        <div className="px-4 py-2 sm:px-5 bg-[#0f161e] border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setActiveTab('speaker');
                onSetPlaybackMode('speaker');
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                activeTab === 'speaker'
                  ? 'bg-[#1ed760] text-slate-950'
                  : 'bg-white/8 hover:bg-white/15 text-slate-300'
              }`}
            >
              <ListMusic className="w-3.5 h-3.5" />
              <span>BXH Spotify Hot (Loa 3D cả bài)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('embed');
                onSetPlaybackMode(
                  'spotify_embed',
                  karaokeState.uri || `spotify:playlist:${selectedPlaylistId}`
                );
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                activeTab === 'embed'
                  ? 'bg-[#1ed760] text-slate-950'
                  : 'bg-white/8 hover:bg-white/15 text-slate-300'
              }`}
            >
              <Disc3 className="w-3.5 h-3.5" />
              <span>Spotify Widget</span>
            </button>
          </div>
          <span className="text-[11px] text-slate-400">
            Âm lượng to ở Khán đài Nam & giảm dần khi rời sân
          </span>
        </div>

        {/* Scrollable Body */}
        <div
          data-allow-scroll="true"
          className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4"
        >
          {activeTab === 'embed' ? (
            <div className="space-y-3">
              <div className="text-xs text-slate-300 leading-relaxed">
                Widget nhúng của <strong className="text-[#1ed760]">Spotify</strong>{' '}
                (lưu ý: nếu trình duyệt chưa đăng nhập tài khoản Spotify thì widget của Spotify chỉ cho nghe thử 30 giây — hãy dùng tab{' '}
                <strong className="text-[#1ed760]">BXH Spotify Hot (Loa 3D cả bài)</strong>{' '}
                bên cạnh để phát trọn vẹn cả bài hát miễn phí cho mọi người cùng nghe!).
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SPOTIFY_PLAYLIST_PRESETS.map((preset) => {
                  const active =
                    karaokeState.embedUri === `spotify:playlist:${preset.id}`;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setSelectedPlaylistId(preset.id);
                        onSetPlaybackMode('spotify_embed', `spotify:playlist:${preset.id}`);
                      }}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#1ed760] text-slate-950 font-bold'
                          : 'bg-white/8 hover:bg-white/15 text-slate-200'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
              <div className="rounded-xl overflow-hidden border border-white/15 bg-black">
                <iframe
                  title="Spotify Embed Player"
                  src={embedUrl}
                  width="100%"
                  height="352"
                  allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                  loading="lazy"
                  className="border-0 block"
                />
              </div>
            </div>
          ) : (
            <>
              {/* Playlist Presets */}
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Bảng xếp hạng đang Hot trên Spotify (Phát trọn bài)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {SPOTIFY_PLAYLIST_PRESETS.map((preset) => {
                    const active = selectedPlaylistId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setSelectedPlaylistId(preset.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#1ed760] text-slate-950 font-bold'
                            : 'bg-white/8 hover:bg-white/15 text-slate-200'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Paste Any Spotify / YouTube Link + Search Filter */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <form onSubmit={handleResolveCustomLink} className="flex gap-1.5">
                  <div className="relative flex-1 min-w-0">
                    <Link2 className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={customLink}
                      onChange={(e) => setCustomLink(e.target.value)}
                      placeholder="Dán link Spotify hoặc YouTube bất kỳ..."
                      className="w-full pl-8 pr-2.5 py-2 rounded-xl bg-white/8 border border-white/12 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-[#1ed760]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={resolvingLink || !customLink.trim()}
                    className="px-3 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 text-xs font-bold cursor-pointer shrink-0 transition-colors"
                  >
                    {resolvingLink ? 'Đang tải...' : 'Phát ngay'}
                  </button>
                </form>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={`Tìm bài hát trong ${activePlaylistTitle}...`}
                    className="w-full pl-8 pr-2.5 py-2 rounded-xl bg-white/8 border border-white/12 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-[#1ed760]"
                  />
                </div>
              </div>

              {linkError && (
                <div className="px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-400/40 text-xs text-rose-200">
                  {linkError}
                </div>
              )}

              {loadError && (
                <div className="px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-400/40 text-xs text-amber-200">
                  {loadError}
                </div>
              )}

              {/* Live Track List - All 50/50 Tracks Play Full Length */}
              <div className="space-y-1.5">
                {loadingList ? (
                  <div className="py-10 text-center text-xs text-slate-400">
                    Đang tải danh sách nhạc hot từ Spotify...
                  </div>
                ) : filteredTracks.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400">
                    Không tìm thấy bài hát phù hợp.
                  </div>
                ) : (
                  filteredTracks.map((track, idx) => {
                    const isCurrent = karaokeState.trackId === track.trackId;
                    return (
                      <button
                        key={track.trackId}
                        type="button"
                        onClick={() => {
                          onUnlockAudio();
                          onSelectTrack(
                            track,
                            selectedPlaylistId,
                            activePlaylistTitle
                          );
                        }}
                        className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                          isCurrent
                            ? 'bg-[#1ed760]/18 border-[#1ed760]/60 text-white'
                            : 'bg-white/5 hover:bg-white/10 border-white/8 text-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <span
                            className={`w-6 text-center text-xs font-bold tabular-nums shrink-0 ${
                              isCurrent ? 'text-[#1ed760]' : 'text-slate-400'
                            }`}
                          >
                            {isCurrent && karaokeState.isPlaying ? '▶' : idx + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs sm:text-sm font-semibold truncate">
                              {track.title}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate">
                              {track.artist}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[11px] text-slate-300 font-medium tabular-nums">
                            {formatTrackDuration(track.durationMs)}
                          </span>
                          <span
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold ${
                              isCurrent
                                ? 'bg-[#1ed760] text-slate-950'
                                : 'bg-white/10 text-emerald-300'
                            }`}
                          >
                            {isCurrent ? 'Đang phát' : 'Phát cả bài'}
                          </span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
