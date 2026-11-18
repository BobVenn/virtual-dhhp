import { MutableRefObject, useState } from 'react';
import {
  Armchair,
  Award,
  Backpack,
  BatteryCharging,
  Bike,
  BookMarked,
  BookOpen,
  Calendar,
  Camera,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Coins,
  Compass,
  CreditCard,
  Crosshair,
  DoorOpen,
  Dumbbell,
  Eye,
  EyeOff,
  Flame,
  Gem,
  Gift,
  Headphones,
  Home,
  Keyboard,
  Layers,
  List,
  Map as MapIcon,
  MessageCircle,
  Mic,
  MicOff,
  Music2,
  Pause,
  PhoneOff,
  Printer,
  Radio,
  RotateCcw,
  Settings,
  Shirt,
  ShoppingBag,
  Sparkles,
  Timer,
  Trophy,
  Tv,
  Users,
  UtensilsCrossed,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import * as THREE from 'three';
import { LANDMARKS } from '../../data/campusData';
import {
  BANH_DA_CUA_MENU_ITEMS,
  BANH_DA_CUA_SEAT_PREFIX,
} from '../../data/banhDaCuaStall';
import { CANTEEN_MENU_ITEMS } from '../../data/interactables';
import { CampusNpcDef } from '../../data/npcs';
import { KARAOKE_SPEAKER_ID } from '../../data/stadium';
import { ACHIEVEMENT_BADGES, UNIFORM_OUTFITS } from '../../data/studentProfile';
import {
  CheckinSpotDef,
  DailyTreasureSpot,
  DiningOrderState,
  EmoteType,
  FootballHUDState,
  GameSettings,
  GuestbookHotspot,
  HeldItemType,
  InteriorLocationState,
  LandmarkData,
  MultiplayerStatus,
  PhotoFrameStyle,
  QualityPreset,
  QuestStep,
  RemotePlayerState,
  ResolvedCampusWeather,
  StadiumKaraokeState,
  StudentProfile,
  WeatherMode,
  WorldInteractable,
} from '../../types/campus';
import type { KaraokeAudioSnapshot } from '../../utils/karaokeAudio';
import {
  VOICE_PROXIMITY_MAX_M,
  type VoiceChatStatus,
  type VoicePeerInfo,
} from '../../hooks/usePlayerVoiceChat';
import { CampusMinimap } from './CampusMinimap';
import type { RewardsModalTab } from './CampusRewardsModal';
import { QuestTracker } from './QuestTracker';
import { WeatherBadgeHUD } from './WeatherBadgeHUD';

interface GameHUDProps {
  settings: GameSettings;
  studentProfile: StudentProfile;
  unlockedBadgesCount: number;
  multiplayerStatus: MultiplayerStatus;
  onlineCount: number;
  remotePlayers: RemotePlayerState[];
  showTouchControls: boolean;
  canFly?: boolean;
  isFlying: boolean;
  energy: number;
  heldItem: HeldItemType | null;
  questStep: QuestStep;
  hasStudentCard: boolean;
  photoMode: boolean;
  photoFlash: boolean;
  hudNotice: { id: number; text: string; tone: 'tv' | 'energy' | 'info' } | null;
  nearbyLandmark: LandmarkData | null;
  nearbyNpc: CampusNpcDef | null;
  nearbyGuestbook: GuestbookHotspot | null;
  nearbyInteractable: WorldInteractable | null;
  nearbyBikeHost?: RemotePlayerState | null;
  ridingBikeHost?: RemotePlayerState | null;
  seatedInteractable: WorldInteractable | null;
  diningOrder?: DiningOrderState | null;
  diningWaitSeconds?: number;
  interiorLocation: InteriorLocationState;
  visitedIds: Set<string>;
  playerPosRef: MutableRefObject<THREE.Vector3>;
  playerYawRef: MutableRefObject<number>;
  hudHidden: boolean;
  toolboxOpen: boolean;
  showMinimap: boolean;
  showQuestPanel: boolean;
  showChatPanel: boolean;
  showStatusPanel: boolean;
  onInspect: () => void;
  onBoardBike?: () => void;
  onDismountBike?: () => void;
  onStandUp: () => void;
  onOpenSeatOrderMenu?: () => void;
  onFinishEating?: () => void;
  onToggleFly: () => void;
  onReturnToGate: () => void;
  onPause: () => void;
  onOpenSettings: () => void;
  onOpenReferenceMap: () => void;
  onOpenProfile: () => void;
  onSetQuality: (quality: QualityPreset) => void;
  onToggleSound: () => void;
  onTakePhoto: () => void;
  onCapturePhotoNow: () => void;
  onExitPhotoMode: () => void;
  onTriggerEmote: (emote: EmoteType) => void;
  onFastTravelLandmark: (landmark: LandmarkData) => void;
  onToggleHudHidden: () => void;
  onToggleToolbox: () => void;
  onCloseToolbox: () => void;
  onToggleMinimap: () => void;
  onToggleQuestPanel: () => void;
  onToggleChatPanel: () => void;
  onToggleStatusPanel: () => void;
  onToggleControlsHint: () => void;
  onToggleAutoFollow: () => void;
  onRecenterCamera: () => void;
  footballHUD: FootballHUDState;
  onShootBall: () => void;
  onResetFootballMatch: () => void;
  coins: number;
  repPoints: number;
  dailyCompletedCount: number;
  streakCanClaim: boolean;
  currentStreak: number;
  dailyTreasures: DailyTreasureSpot[];
  collectedTreasureIds: string[];
  nearbyCheckinSpot: CheckinSpotDef | null;
  photoFrame: PhotoFrameStyle;
  checkinBonusClaimedToday: boolean;
  onSelectPhotoFrame: (frame: PhotoFrameStyle) => void;
  foodBuffSeconds: number;
  trackRaceHUD: {
    active: boolean;
    checkpointIdx: number;
    elapsedSec: number;
    bestLapSec: number | null;
  };
  onOpenRewardsTab: (tab: RewardsModalTab) => void;
  onCancelTrackRace?: () => void;
  weather: ResolvedCampusWeather;
  weatherRefreshing?: boolean;
  onChangeWeatherMode: (mode: WeatherMode) => void;
  onRefreshWeather: () => void;
  karaokeState: StadiumKaraokeState;
  karaokeAudioSnap: KaraokeAudioSnapshot;
  karaokeLocalMuted: boolean;
  onOpenKaraokeModal: () => void;
  onToggleKaraokeMute: () => void;
  onUnlockKaraokeAudio: () => void;
  onOpenVoiceChat: () => void;
  voiceStatus: VoiceChatStatus;
  voiceMicEnabled: boolean;
  voiceIsMuted: boolean;
  voiceIsDeafened: boolean;
  voiceGainBoost: number;
  voiceClearVocalMode: boolean;
  voiceNoiseSuppression: boolean;
  voiceAudioNormalization: boolean;
  voicePushToTalkMode: boolean;
  voicePttHolding: boolean;
  voiceLocalSpeaking: boolean;
  voicePeers: VoicePeerInfo[];
  voiceMutedPeerIds: Set<string>;
  voiceErrorMessage: string | null;
  voiceAudioUnlockNeeded: boolean;
  onUnlockVoiceAudio: () => void;
  onJoinVoice: (withMic: boolean) => void;
  onLeaveVoice: () => void;
  onToggleVoiceMic: () => void;
  onToggleVoiceDeafen: () => void;
  onSetVoiceGainBoost: (boost: number) => void;
  onSetVoiceClearVocalMode: (clear: boolean) => void;
  onSetVoiceNoiseSuppression: (enabled: boolean) => void;
  onSetVoiceAudioNormalization: (enabled: boolean) => void;
  onSetVoicePushToTalkMode: (ptt: boolean) => void;
  onSetVoicePushToTalkPressed: (pressed: boolean) => void;
  onToggleMuteVoicePeer: (peerId: string) => void;
}

export function GameHUD({
  settings,
  studentProfile,
  unlockedBadgesCount,
  multiplayerStatus,
  onlineCount,
  remotePlayers,
  showTouchControls,
  canFly = false,
  isFlying,
  energy,
  heldItem,
  questStep,
  hasStudentCard,
  photoMode,
  photoFlash,
  hudNotice,
  nearbyLandmark,
  nearbyNpc,
  nearbyGuestbook,
  nearbyInteractable,
  nearbyBikeHost = null,
  ridingBikeHost = null,
  seatedInteractable,
  diningOrder = null,
  diningWaitSeconds = 0,
  interiorLocation,
  visitedIds,
  playerPosRef,
  playerYawRef,
  hudHidden,
  toolboxOpen,
  showMinimap,
  showQuestPanel,
  showChatPanel,
  showStatusPanel,
  onInspect,
  onBoardBike,
  onDismountBike,
  onStandUp,
  onOpenSeatOrderMenu,
  onFinishEating,
  onToggleFly,
  onReturnToGate,
  onPause,
  onOpenSettings,
  onOpenReferenceMap,
  onOpenProfile,
  onSetQuality,
  onToggleSound,
  onTakePhoto,
  onCapturePhotoNow,
  onExitPhotoMode,
  onTriggerEmote,
  onFastTravelLandmark,
  onToggleHudHidden,
  onToggleToolbox,
  onCloseToolbox,
  onToggleMinimap,
  onToggleQuestPanel,
  onToggleChatPanel,
  onToggleStatusPanel,
  onToggleControlsHint,
  onToggleAutoFollow,
  onRecenterCamera,
  footballHUD,
  onShootBall,
  onResetFootballMatch,
  coins,
  repPoints,
  dailyCompletedCount,
  streakCanClaim,
  currentStreak,
  dailyTreasures,
  collectedTreasureIds,
  nearbyCheckinSpot,
  photoFrame,
  checkinBonusClaimedToday,
  onSelectPhotoFrame,
  foodBuffSeconds,
  trackRaceHUD,
  onOpenRewardsTab,
  onCancelTrackRace,
  weather,
  weatherRefreshing = false,
  onChangeWeatherMode,
  onRefreshWeather,
  karaokeState,
  karaokeAudioSnap,
  karaokeLocalMuted,
  onOpenKaraokeModal,
  onToggleKaraokeMute,
  onUnlockKaraokeAudio,
  onOpenVoiceChat,
  voiceStatus,
  voiceMicEnabled,
  voiceIsMuted,
  voiceIsDeafened,
  voiceGainBoost,
  voiceClearVocalMode,
  voiceNoiseSuppression,
  voiceAudioNormalization,
  voicePushToTalkMode,
  voicePttHolding,
  voiceLocalSpeaking,
  voicePeers,
  voiceMutedPeerIds,
  voiceErrorMessage,
  voiceAudioUnlockNeeded,
  onUnlockVoiceAudio,
  onJoinVoice,
  onLeaveVoice,
  onToggleVoiceMic,
  onToggleVoiceDeafen,
  onSetVoiceGainBoost,
  onSetVoiceClearVocalMode,
  onSetVoiceNoiseSuppression,
  onSetVoiceAudioNormalization,
  onSetVoicePushToTalkMode,
  onSetVoicePushToTalkPressed,
  onToggleMuteVoicePeer,
}: GameHUDProps) {
  const [statusCompact, setStatusCompact] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 768
  );
  const [voiceMenuOpen, setVoiceMenuOpen] = useState(false);

  const collectedTreasureCount = dailyTreasures.filter((t) =>
    collectedTreasureIds.includes(t.id)
  ).length;

  if (photoMode) {
    return (
      <>
        <div
          className={`fixed inset-0 z-20 pointer-events-none transition-opacity duration-200 ${
            photoFlash ? 'bg-white/85 opacity-100' : 'bg-transparent opacity-0'
          }`}
        />

        {nearbyCheckinSpot && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-30 pointer-events-none max-w-[92vw]">
            <div className="px-3.5 py-2 rounded-xl bg-slate-950/92 text-white border border-amber-400/60 shadow-xl flex items-center gap-2 text-xs">
              <Camera className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="font-semibold truncate">{nearbyCheckinSpot.title}</span>
              {!checkinBonusClaimedToday && (
                <span className="px-2 py-0.5 rounded bg-emerald-500 text-slate-950 text-[10px] font-extrabold shrink-0">
                  +20 Xu · +10 ĐRL
                </span>
              )}
            </div>
          </div>
        )}

        <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-30 pointer-events-auto max-w-[96vw] flex flex-col items-center gap-2 px-3 py-2.5 rounded-2xl bg-slate-950/92 text-white border border-white/15 shadow-2xl">
          {/* Row 1: Postcard Frame Selector & Quick Pose */}
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {(
              [
                { id: 'none', label: 'Ảnh gốc' },
                { id: 'postcard_dhhp', label: 'Postcard ĐHHP' },
                { id: 'ky_yeu', label: 'Khung Kỷ yếu' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelectPhotoFrame(opt.id)}
                className={`min-h-[36px] px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  photoFrame === opt.id
                    ? 'bg-sky-400 text-slate-950'
                    : 'bg-white/10 hover:bg-white/20 text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}

            <span className="hidden sm:inline text-white/20 px-0.5">|</span>

            {(
              [
                { id: 'wave' as const, label: '👋 Vẫy tay' },
                { id: 'celebrate' as const, label: '🎉 Ăn mừng' },
                { id: 'heart' as const, label: '❤️ Thả tim' },
              ]
            ).map((pose) => (
              <button
                key={pose.id}
                type="button"
                onClick={() => onTriggerEmote(pose.id)}
                className="min-h-[36px] px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                {pose.label}
              </button>
            ))}
          </div>

          {/* Row 2: Hint + Shutter + Exit */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="hidden md:inline text-[11px] text-slate-300 px-1">
              Kéo xoay góc · Cuộn Zoom · <strong className="text-white">H / Esc</strong> thoát
            </span>
            <button
              type="button"
              onClick={onCapturePhotoNow}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold hover:bg-amber-300 active:scale-[0.98] transition-all cursor-pointer shadow whitespace-nowrap shrink-0"
            >
              <Camera className="w-4 h-4 shrink-0" />
              <span>Chụp & Lưu PNG</span>
            </button>
            <button
              type="button"
              onClick={onExitPhotoMode}
              className="min-h-[44px] inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-white/15 text-white text-xs sm:text-sm font-semibold hover:bg-white/25 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <X className="w-4 h-4 shrink-0" />
              <span>Thoát</span>
            </button>
          </div>
        </div>
      </>
    );
  }

  const insideBuilding = interiorLocation.buildingId !== null;
  const activeInteractablePrompt =
    !isFlying && !seatedInteractable && !ridingBikeHost ? nearbyInteractable : null;
  const activeBikePrompt =
    !isFlying && !seatedInteractable && !ridingBikeHost && !activeInteractablePrompt
      ? nearbyBikeHost
      : null;
  const activeNpcPrompt =
    !isFlying &&
    !seatedInteractable &&
    !ridingBikeHost &&
    !activeInteractablePrompt &&
    !activeBikePrompt
      ? nearbyNpc
      : null;
  const activeGuestbookPrompt =
    !isFlying &&
    !seatedInteractable &&
    !ridingBikeHost &&
    !activeInteractablePrompt &&
    !activeBikePrompt &&
    !activeNpcPrompt
      ? nearbyGuestbook
      : null;
  const activeLandmarkPrompt =
    !isFlying &&
    !seatedInteractable &&
    !ridingBikeHost &&
    !activeInteractablePrompt &&
    !activeBikePrompt &&
    !activeNpcPrompt &&
    !activeGuestbookPrompt
      ? nearbyLandmark
      : null;

  const allFoodItems = [...CANTEEN_MENU_ITEMS, ...BANH_DA_CUA_MENU_ITEMS];
  const heldItemInfo = heldItem ? allFoodItems.find((i) => i.id === heldItem) : null;
  const diningDishInfo = diningOrder
    ? allFoodItems.find((i) => i.id === diningOrder.dishId) ?? null
    : null;
  const isSidewalkDiningSeat = Boolean(
    seatedInteractable?.id.startsWith(BANH_DA_CUA_SEAT_PREFIX)
  );
  const currentOutfitInfo =
    UNIFORM_OUTFITS.find((o) => o.id === studentProfile.outfit) ?? UNIFORM_OUTFITS[0];

  const renderInteractOverlays = () => (
    <>
      {!isFlying && !seatedInteractable && !ridingBikeHost && (
        <div className="fixed inset-0 pointer-events-none flex items-center justify-center">
          <div
            className={`w-2 h-2 rounded-full border border-white/80 transition-transform duration-150 ${
              activeInteractablePrompt || activeBikePrompt
                ? 'bg-amber-400 scale-150 shadow-[0_0_10px_rgba(251,191,36,0.95)]'
                : 'bg-white/60 scale-100'
            }`}
          />
        </div>
      )}

      {!isFlying && (
        <div
          className={`fixed left-1/2 -translate-x-1/2 z-20 pointer-events-none flex flex-col items-center gap-1.5 max-w-[92vw] ${
            hudHidden
              ? showTouchControls
                ? 'bottom-24 md:bottom-5'
                : 'bottom-5'
              : showTouchControls
              ? 'bottom-28 md:bottom-12'
              : 'bottom-12'
          }`}
        >
          {ridingBikeHost && (
            <button
              type="button"
              onClick={onDismountBike ?? onStandUp}
              className="pointer-events-auto flex items-center gap-2 sm:gap-2.5 px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl bg-sky-950/92 text-white border border-sky-400/70 shadow-2xl hover:bg-sky-900 active:scale-[0.98] transition-all cursor-pointer"
            >
              <Bike className="w-4 h-4 text-sky-300 shrink-0" />
              <div className="text-left text-[11px] sm:text-xs">
                <span className="font-semibold">
                  Đang ngồi sau xe của <strong className="text-amber-300">{ridingBikeHost.name}</strong>
                </span>
                <span className="text-sky-200 ml-1.5 hidden sm:inline">
                  · Bấm Space hoặc E để xuống xe
                </span>
              </div>
            </button>
          )}

          {activeBikePrompt &&
            (showTouchControls ? (
              <div className="pointer-events-none px-3 py-1 rounded-lg bg-slate-950/78 text-slate-100 border border-amber-400/45 shadow text-[11px] font-medium flex items-center gap-1.5 truncate">
                <Bike className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span className="truncate">
                  Ngồi sau xe của {activeBikePrompt.name}
                </span>
              </div>
            ) : (
              <button
                type="button"
                onClick={onBoardBike ?? onInspect}
                className="pointer-events-auto flex items-center gap-2 sm:gap-2.5 px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl bg-slate-950/92 text-white border border-amber-400/75 shadow-2xl hover:bg-slate-900 active:scale-[0.98] transition-all cursor-pointer"
              >
                <span className="font-mono-key inline-flex items-center justify-center w-6 h-6 rounded-md bg-amber-400 text-slate-950 text-xs font-bold shrink-0">
                  E
                </span>
                <div className="text-left min-w-0">
                  <div className="text-xs sm:text-sm font-semibold leading-tight flex items-center gap-1.5">
                    <Bike className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span className="truncate">
                      Ngồi sau xe của {activeBikePrompt.name}
                    </span>
                  </div>
                  <div className="text-[10px] sm:text-[11px] text-slate-300 mt-0.5 truncate">
                    {activeBikePrompt.classGroup
                      ? `${activeBikePrompt.classGroup} · Chở 2 dạo quanh ĐHHP`
                      : 'Cùng dạo quanh sân trường ĐHHP'}
                  </div>
                </div>
              </button>
            ))}
          {activeInteractablePrompt &&
            (showTouchControls ? (
              activeInteractablePrompt.kind === 'karaoke_speaker' ? null : (
                <div className="pointer-events-none px-3 py-1 rounded-lg bg-slate-950/78 text-slate-100 border border-amber-400/40 shadow text-[11px] font-medium flex items-center gap-1.5 truncate">
                  {activeInteractablePrompt.kind === 'canteen_vendor' && (
                    <UtensilsCrossed className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  )}
                  {activeInteractablePrompt.kind === 'tv' && (
                    <Tv className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                  )}
                  {activeInteractablePrompt.kind === 'seat' && (
                    <Armchair className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                  )}
                  {(activeInteractablePrompt.kind === 'bookshelf' ||
                    activeInteractablePrompt.kind === 'librarian' ||
                    activeInteractablePrompt.kind === 'chalkboard') && (
                    <BookOpen className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  )}
                  {activeInteractablePrompt.kind === 'fitness_equipment' && (
                    <Dumbbell className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                  )}
                  {activeInteractablePrompt.kind === 'track_start' && (
                    <Timer className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  )}
                  {activeInteractablePrompt.kind === 'office_service' && (
                    <Printer className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                  )}
                  {activeInteractablePrompt.kind === 'event_billboard' && (
                    <Calendar className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  )}
                  <span className="truncate">
                    {activeInteractablePrompt.promptLabel} · {activeInteractablePrompt.title}
                  </span>
                </div>
              )
            ) : (
              <button
                onClick={onInspect}
                className="pointer-events-auto flex items-center gap-2 sm:gap-2.5 px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl bg-slate-950/92 text-white border border-amber-400/70 shadow-2xl hover:bg-slate-900 active:scale-[0.98] transition-all cursor-pointer"
              >
                <span className="font-mono-key inline-flex items-center justify-center w-6 h-6 rounded-md bg-amber-400 text-slate-950 text-xs font-bold shrink-0">
                  E
                </span>
                <div className="text-left min-w-0">
                  <div className="text-xs sm:text-sm font-semibold leading-tight flex items-center gap-1.5">
                    {activeInteractablePrompt.kind === 'canteen_vendor' && (
                      <UtensilsCrossed className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    )}
                    {activeInteractablePrompt.kind === 'tv' && (
                      <Tv className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                    )}
                    {activeInteractablePrompt.kind === 'seat' && (
                      <Armchair className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                    )}
                    {(activeInteractablePrompt.kind === 'bookshelf' ||
                      activeInteractablePrompt.kind === 'librarian' ||
                      activeInteractablePrompt.kind === 'chalkboard') && (
                      <BookOpen className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    )}
                    {activeInteractablePrompt.kind === 'fitness_equipment' && (
                      <Dumbbell className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                    )}
                    {activeInteractablePrompt.kind === 'track_start' && (
                      <Timer className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    )}
                    {activeInteractablePrompt.kind === 'office_service' && (
                      <Printer className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                    )}
                    {activeInteractablePrompt.kind === 'karaoke_speaker' && (
                      <Music2 className="w-3.5 h-3.5 text-[#1ed760] shrink-0" />
                    )}
                    {activeInteractablePrompt.kind === 'event_billboard' && (
                      <Calendar className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    )}
                    <span className="truncate">
                      Tương tác · {activeInteractablePrompt.promptLabel}
                    </span>
                  </div>
                  <div className="text-[10px] sm:text-[11px] text-slate-300 mt-0.5 truncate">
                    {activeInteractablePrompt.title}
                  </div>
                </div>
              </button>
            ))}

          {!seatedInteractable && diningOrder?.status === 'carrying' && diningDishInfo && (
            <div className="pointer-events-none px-3 py-1.5 rounded-xl bg-amber-950/90 text-amber-100 border border-amber-400/60 shadow-lg text-[11px] sm:text-xs font-medium text-center">
              Đang bưng <strong>{diningDishInfo.name}</strong> · Lại ghế trống trên vỉa hè bấm{' '}
              <strong className="text-amber-300">[E]</strong> để ngồi ăn
            </div>
          )}

          {!seatedInteractable && diningOrder?.status === 'waiting_15s' && diningDishInfo && (
            <div className="pointer-events-none px-3 py-1.5 rounded-xl bg-sky-950/90 text-sky-100 border border-sky-400/60 shadow-lg text-[11px] sm:text-xs font-medium text-center">
              Cô đang làm <strong>{diningDishInfo.name}</strong> ({diningWaitSeconds}s) · Chọn ghế trống trên vỉa hè bấm{' '}
              <strong className="text-sky-300">[E]</strong> để ngồi chờ!
            </div>
          )}

          {seatedInteractable && isSidewalkDiningSeat ? (
            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950/90 text-white border border-amber-400/55 shadow-xl">
              {diningOrder?.status === 'eating' && diningDishInfo ? (
                <>
                  <UtensilsCrossed className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span className="text-[11px] sm:text-xs font-semibold">
                    Đang thưởng thức <strong className="text-amber-300">{diningDishInfo.name}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={onFinishEating ?? onStandUp}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] sm:text-xs font-extrabold cursor-pointer transition-colors shadow"
                  >
                    Ăn xong (Rời vị trí · E)
                  </button>
                </>
              ) : diningOrder?.status === 'waiting_15s' && diningDishInfo ? (
                <>
                  <UtensilsCrossed className="w-3.5 h-3.5 text-sky-300 shrink-0 animate-pulse" />
                  <span className="text-[11px] sm:text-xs font-semibold">
                    Cô đang làm <strong>{diningDishInfo.name}</strong> · Mang ra sau{' '}
                    <strong className="text-amber-300 tabular-nums">{diningWaitSeconds}s</strong>
                  </span>
                  <button
                    type="button"
                    onClick={onStandUp}
                    className="px-2.5 py-1 rounded-lg bg-white/12 hover:bg-white/22 text-slate-200 text-[11px] font-semibold cursor-pointer transition-colors"
                  >
                    Hủy / Rời chỗ (E)
                  </button>
                </>
              ) : (
                <>
                  <Armchair className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                  <span className="text-[11px] sm:text-xs font-semibold">
                    Bàn vỉa hè Quán Bánh Đa Cua
                  </span>
                  {onOpenSeatOrderMenu && (
                    <button
                      type="button"
                      onClick={onOpenSeatOrderMenu}
                      className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-bold cursor-pointer transition-colors"
                    >
                      Gọi món (15s)
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onStandUp}
                    className="px-2.5 py-1 rounded-lg bg-white/12 hover:bg-white/22 text-slate-200 text-[11px] font-semibold cursor-pointer transition-colors"
                  >
                    Đứng dậy (E)
                  </button>
                </>
              )}
            </div>
          ) : seatedInteractable ? (
            <button
              onClick={onStandUp}
              className="pointer-events-auto flex items-center gap-2 sm:gap-2.5 px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl bg-emerald-950/92 text-white border border-emerald-400/60 shadow-2xl hover:bg-emerald-900 transition-all cursor-pointer"
            >
              {seatedInteractable.kind === 'fitness_equipment' ? (
                <Dumbbell className="w-4 h-4 text-emerald-300 shrink-0" />
              ) : (
                <Armchair className="w-4 h-4 text-emerald-300 shrink-0" />
              )}
              <div className="text-left text-[11px] sm:text-xs">
                <span className="font-semibold">
                  {seatedInteractable.kind === 'fitness_equipment'
                    ? `Đang tập: ${seatedInteractable.title} (+Năng lượng)`
                    : seatedInteractable.title.includes('Bàn học') ||
                      seatedInteractable.title.includes('Phòng học')
                    ? `Đang ngồi học: ${seatedInteractable.title} (+Năng lượng)`
                    : seatedInteractable.id.startsWith('campus-bench-') ||
                      seatedInteractable.id.startsWith('c2-pergola-seat-')
                    ? 'Đang ngồi ghế đá sân trường (+Năng lượng)'
                    : 'Đang ngồi nghỉ ngơi (+Năng lượng)'}
                </span>
                <span className="text-emerald-200 ml-1.5 hidden sm:inline">
                  · Bấm WASD, Space hoặc E để{' '}
                  {seatedInteractable.kind === 'fitness_equipment' ? 'dừng' : 'đứng dậy'}
                </span>
              </div>
            </button>
          ) : null}
        </div>
      )}

      {!showTouchControls &&
        footballHUD.nearBall &&
        !isFlying &&
        !seatedInteractable &&
        !activeInteractablePrompt && (
          <div className="fixed bottom-24 md:bottom-20 left-1/2 -translate-x-1/2 z-20 pointer-events-auto">
            <button
              type="button"
              onClick={onShootBall}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-950/92 hover:bg-emerald-900 text-white border-2 border-emerald-400/80 shadow-2xl text-xs sm:text-sm font-bold cursor-pointer active:scale-95 transition-all"
            >
              <span className="font-mono-key px-1.5 py-0.5 rounded bg-emerald-400 text-slate-950 text-xs font-extrabold">
                F / Click
              </span>
              <span>Sút bóng</span>
            </button>
          </div>
        )}

      {footballHUD.inStadium && footballHUD.goalBanner && (
        <div className="fixed top-20 md:top-24 left-1/2 -translate-x-1/2 z-30 pointer-events-none max-w-lg w-[92%] sm:w-auto">
          <div
            className={`px-5 py-3 rounded-2xl border-2 shadow-2xl text-center ${
              footballHUD.goalBanner.goalSide === 'red'
                ? 'bg-red-950/95 border-red-400 text-white'
                : 'bg-blue-950/95 border-blue-400 text-white'
            }`}
          >
            <div className="text-sm sm:text-base font-extrabold tracking-wide text-amber-300">
              ⚽ {footballHUD.goalBanner.scorerName} vừa ghi bàn vào{' '}
              {footballHUD.goalBanner.goalSide === 'red' ? 'lưới Đỏ' : 'lưới Xanh'}!
            </div>
            <div className="text-[11px] sm:text-xs font-semibold text-slate-200 mt-0.5 tabular-nums">
              Lưới Đỏ {footballHUD.scoreRed} - {footballHUD.scoreBlue} Lưới Xanh
            </div>
          </div>
        </div>
      )}

      {hudNotice && (
        <div className="fixed top-14 md:top-16 left-1/2 -translate-x-1/2 z-20 pointer-events-none max-w-md w-[88%] sm:w-auto">
          <div
            className={`px-3.5 py-2 md:px-4 md:py-2.5 rounded-xl border shadow-xl text-xs sm:text-sm font-medium flex items-center gap-2 ${
              hudNotice.tone === 'energy'
                ? 'bg-emerald-950/95 text-emerald-50 border-emerald-400/60'
                : hudNotice.tone === 'tv'
                ? 'bg-sky-950/95 text-sky-50 border-sky-400/60'
                : 'bg-slate-950/95 text-white border-white/20'
            }`}
          >
            {hudNotice.tone === 'energy' ? (
              <BatteryCharging className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <Tv className="w-4 h-4 text-sky-300 shrink-0" />
            )}
            <span>{hudNotice.text}</span>
          </div>
        </div>
      )}
    </>
  );

  // Clean Screen Mode ("Ẩn UI"): clear view with single tiny restore button
  if (hudHidden) {
    return (
      <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-2.5 sm:p-4">
        {renderInteractOverlays()}

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onToggleHudHidden}
            title="Hiện lại giao diện (Phím U)"
            className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-950/85 hover:bg-slate-900 text-white border border-white/20 text-xs font-semibold shadow-xl transition-colors cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-amber-300" />
            <span>Hiện UI (U)</span>
          </button>
        </div>

        {(activeNpcPrompt || activeGuestbookPrompt || activeLandmarkPrompt) && (
          <div
            className={`flex justify-center ${
              showTouchControls ? 'mb-20 md:mb-4' : 'mb-2'
            }`}
          >
            {showTouchControls ? (
              <div className="pointer-events-none px-3 py-1 rounded-lg bg-slate-950/80 text-white border border-white/15 shadow text-[11px] font-medium truncate max-w-[60vw]">
                {activeNpcPrompt
                  ? activeNpcPrompt.name
                  : activeGuestbookPrompt
                  ? activeGuestbookPrompt.title
                  : activeLandmarkPrompt
                  ? activeLandmarkPrompt.code
                  : ''}
              </div>
            ) : (
              <>
                {activeNpcPrompt && (
                  <button
                    onClick={onInspect}
                    className="pointer-events-auto flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-950/90 text-white border border-amber-400/60 shadow-xl text-xs font-semibold cursor-pointer"
                  >
                    <span className="font-mono-key px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-bold">
                      E
                    </span>
                    <span>{activeNpcPrompt.name}</span>
                  </button>
                )}
                {activeGuestbookPrompt && (
                  <button
                    onClick={onInspect}
                    className="pointer-events-auto flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0c3570]/95 text-white border border-amber-400/70 shadow-xl text-xs font-semibold cursor-pointer"
                  >
                    <span className="font-mono-key px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-bold">
                      E
                    </span>
                    <span>{activeGuestbookPrompt.title}</span>
                  </button>
                )}
                {activeLandmarkPrompt && (
                  <button
                    onClick={onInspect}
                    className="pointer-events-auto flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-950/90 text-white border border-white/25 shadow-xl text-xs font-semibold cursor-pointer"
                  >
                    <span className="font-mono-key px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-bold">
                      E
                    </span>
                    <span>Xem {activeLandmarkPrompt.code}</span>
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-2.5 sm:p-4">
      {renderInteractOverlays()}

      {/* Backdrop click-away when Kho tiện ích is open */}
      {toolboxOpen && (
        <div
          aria-hidden="true"
          onClick={onCloseToolbox}
          className="fixed inset-0 z-20 pointer-events-auto bg-transparent"
        />
      )}

      {/* Top Row: Left Collapsible Info + Quests | Center Stadium Score Pill (when in stadium) | Right Minimal 4-Button Cluster + Kho Drawer */}
      <div className="flex items-start justify-between gap-2 md:gap-4 relative z-30">
        {trackRaceHUD.active && (
          <div className="pointer-events-auto fixed top-14 sm:top-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-950/94 border border-sky-400/70 text-xs font-bold text-white shadow-2xl whitespace-nowrap">
            <Timer className="w-3.5 h-3.5 text-sky-300 shrink-0" />
            <span className="tabular-nums">
              Piste: Chốt {Math.min(4, trackRaceHUD.checkpointIdx + 1)}/4 ·{' '}
              <strong className="text-amber-300">{trackRaceHUD.elapsedSec.toFixed(1)}s</strong>
            </span>
            {onCancelTrackRace && (
              <button
                type="button"
                onClick={onCancelTrackRace}
                className="px-2 py-0.5 rounded-md bg-white/15 hover:bg-rose-500/80 text-[11px] font-semibold cursor-pointer transition-colors"
              >
                Hủy
              </button>
            )}
          </div>
        )}
        {footballHUD.inStadium && !footballHUD.goalBanner && !trackRaceHUD.active && (
          <div className="hidden lg:flex pointer-events-auto absolute left-1/2 -translate-x-1/2 top-0 items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950/92 border border-white/15 text-xs font-bold text-white shadow-xl">
            <span className="text-red-400">LƯỚI ĐỎ</span>
            <span className="px-1.5 py-0.5 rounded bg-red-600/80 text-white tabular-nums">
              {footballHUD.scoreRed}
            </span>
            <span className="text-slate-400">:</span>
            <span className="px-1.5 py-0.5 rounded bg-blue-600/80 text-white tabular-nums">
              {footballHUD.scoreBlue}
            </span>
            <span className="text-sky-400">LƯỚI XANH</span>
            <button
              type="button"
              onClick={onResetFootballMatch}
              title="Đặt lại tỉ số & bóng về giữa sân"
              className="ml-1 p-1 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>
        )}
        {nearbyInteractable?.id === KARAOKE_SPEAKER_ID &&
          !seatedInteractable &&
          !trackRaceHUD.active && (
            <div className="pointer-events-auto fixed bottom-[106px] sm:bottom-auto sm:top-12 left-1/2 -translate-x-1/2 z-20 max-w-[92vw] flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#0e1720]/94 text-white border border-emerald-400/45 shadow-xl text-[11px] sm:text-xs">
              <Music2 className="w-3.5 h-3.5 text-[#1ed760] shrink-0" />
              <button
                type="button"
                onClick={onOpenKaraokeModal}
                className="min-w-0 max-w-[165px] sm:max-w-[230px] text-left truncate font-semibold hover:text-[#1ed760] transition-colors cursor-pointer"
                title="Bật loa phát nhạc · Chọn & chuyển bài đồng bộ"
              >
                {karaokeState.isPlaying
                  ? `${karaokeState.title} · ${karaokeState.artist}`
                  : 'Loa Nhạc Khán đài Nam · Bấm chọn bài'}
              </button>
              {karaokeAudioSnap.autoplayBlocked && karaokeState.isPlaying ? (
                <button
                  type="button"
                  onClick={onUnlockKaraokeAudio}
                  className="px-2 py-0.5 rounded-md bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-[10px] cursor-pointer shrink-0"
                >
                  Bấm nghe
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onToggleKaraokeMute}
                  title={karaokeLocalMuted ? 'Bật nghe loa' : 'Tắt tiếng loa riêng bạn'}
                  className="p-1 rounded-md bg-white/10 hover:bg-white/20 text-slate-200 cursor-pointer shrink-0"
                >
                  {karaokeLocalMuted ? (
                    <VolumeX className="w-3.5 h-3.5 text-rose-300" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 text-[#1ed760]" />
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={onOpenKaraokeModal}
                className="px-2 py-0.5 rounded-md bg-[#1ed760] hover:bg-[#3be477] text-slate-950 font-extrabold text-[10px] cursor-pointer shrink-0"
              >
                Chọn bài
              </button>
            </div>
          )}
        {/* Top-Left Column */}
        <div className="flex flex-col items-start min-w-0">
          {showStatusPanel && (
            <div className="pointer-events-auto rounded-xl bg-slate-950/90 text-white px-2 py-1.5 sm:px-3 md:px-3.5 md:py-2 border border-white/15 shadow-lg w-[116px] sm:w-[230px] md:w-auto md:min-w-[240px]">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setStatusCompact((c) => !c)}
                  className="flex-1 min-w-0 flex items-center justify-between gap-1.5 text-left cursor-pointer"
                  title={statusCompact ? 'Mở rộng thông tin' : 'Thu gọn thông tin'}
                >
                  <div className="font-display text-xs sm:text-sm font-semibold leading-tight truncate">
                    <span className="md:hidden">ĐH Hải Phòng</span>
                    <span className="hidden md:inline">Đại học Hải Phòng · 171 PĐL</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[10px] font-semibold text-amber-300 tabular-nums">
                      {visitedIds.size}/{LANDMARKS.length}
                    </span>
                    {statusCompact ? (
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                    ) : (
                      <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                    )}
                  </div>
                </button>
              </div>

              {statusCompact ? (
                <div className="mt-1 flex items-center justify-between gap-2 text-[10px] text-slate-300">
                  <span className="truncate font-medium text-white">
                    {studentProfile.name}
                  </span>
                  <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold tabular-nums shrink-0">
                    <BatteryCharging className="w-3 h-3" />
                    {Math.round(energy)}%
                  </span>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2 text-[10px] md:text-xs text-slate-300 mt-0.5 tabular-nums">
                    <div className="flex items-center gap-1 md:gap-1.5">
                      <Compass className="w-3 h-3 text-amber-400 shrink-0" />
                      <span>
                        Đã khám phá {visitedIds.size}/{LANDMARKS.length} địa điểm
                      </span>
                    </div>
                  </div>

                  {hasStudentCard && (
                    <div className="mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/50 text-[10px] font-semibold text-emerald-300">
                      <CreditCard className="w-3 h-3 shrink-0" />
                      <span>Thẻ Sinh Viên HPUni</span>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={onOpenProfile}
                    title="Mở Thẻ Sinh Viên, Đổi đồng phục & Huy hiệu"
                    className="mt-1.5 w-full flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-white/8 hover:bg-white/15 border border-white/10 text-[10px] md:text-[11px] text-slate-200 transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5 min-w-0 truncate">
                      <Shirt className="w-3 h-3 text-sky-300 shrink-0" />
                      <span className="font-semibold text-white truncate">
                        {studentProfile.name}
                      </span>
                      <span className="hidden sm:inline text-slate-400 truncate">
                        · {currentOutfitInfo.shortLabel}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-amber-300 font-semibold shrink-0 tabular-nums">
                      <Award className="w-3 h-3" />
                      {unlockedBadgesCount}/{ACHIEVEMENT_BADGES.length}
                    </span>
                  </button>

                  <div className="mt-1.5 flex items-center gap-1.5">
                    <BatteryCharging className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <div className="flex-1 h-1.5 rounded-full bg-white/15 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          energy > 50 ? 'bg-emerald-400' : energy > 25 ? 'bg-amber-400' : 'bg-rose-400'
                        }`}
                        style={{ width: `${Math.max(4, Math.min(100, Math.round(energy)))}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-semibold text-emerald-300 tabular-nums w-7 text-right">
                      {Math.round(energy)}%
                    </span>
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onOpenRewardsTab('shop')}
                      title="Mở Cửa hàng phụ kiện & xe đạp ĐHHP"
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-400/18 hover:bg-amber-400/28 border border-amber-400/45 text-[10px] font-bold text-amber-200 tabular-nums cursor-pointer transition-colors whitespace-nowrap"
                    >
                      <Coins className="w-3 h-3 text-amber-300 shrink-0" />
                      <span>{coins} Xu</span>
                      <span className="text-white/40">·</span>
                      <span className="text-sky-200">{repPoints} ĐRL</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenRewardsTab('daily')}
                      title="Mở Điểm danh 7 ngày & Săn 5 kho báu hôm nay"
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-bold tabular-nums cursor-pointer transition-colors whitespace-nowrap ${
                        streakCanClaim
                          ? 'bg-amber-400 text-slate-950 border-amber-200 hover:bg-amber-300'
                          : 'bg-white/10 hover:bg-white/18 border-white/15 text-amber-200'
                      }`}
                    >
                      {streakCanClaim ? (
                        <>
                          <Gift className="w-3 h-3 shrink-0" />
                          <span>Điểm danh ({currentStreak}/7)</span>
                        </>
                      ) : (
                        <>
                          <Gem className="w-3 h-3 text-amber-300 shrink-0" />
                          <span>Kho báu {collectedTreasureCount}/5</span>
                        </>
                      )}
                    </button>
                    {foodBuffSeconds > 0 && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/45 text-[10px] font-bold text-emerald-200 tabular-nums">
                        <Zap className="w-2.5 h-2.5 text-emerald-300 shrink-0" />
                        <span>+18% {foodBuffSeconds}s</span>
                      </span>
                    )}
                  </div>

                  {heldItemInfo && (
                    <div className="mt-1 text-[10px] text-amber-300 font-medium flex items-center gap-1 truncate">
                      <UtensilsCrossed className="w-3 h-3 shrink-0" />
                      <span className="truncate">Cầm: {heldItemInfo.name}</span>
                    </div>
                  )}

                  {insideBuilding && (
                    <div className="mt-1 pt-1 border-t border-white/10 space-y-0.5">
                      <div className="text-[11px] text-sky-300 font-semibold flex items-center gap-1 truncate">
                        <DoorOpen className="w-3 h-3 shrink-0" />
                        <span className="truncate">{interiorLocation.buildingName}</span>
                      </div>
                      <div className="text-[10px] text-slate-200 flex items-center gap-1 tabular-nums truncate">
                        <Layers className="w-3 h-3 text-emerald-400 shrink-0" />
                        <span className="truncate">
                          Tầng {interiorLocation.floor}/{interiorLocation.floors} ·{' '}
                          {interiorLocation.roomName ?? 'Hành lang'}
                        </span>
                      </div>
                    </div>
                  )}

                  {!isFlying && nearbyNpc && !activeInteractablePrompt && (
                    <div className="hidden md:block text-[11px] text-sky-300 font-medium mt-1">
                      Đang đứng cạnh: {nearbyNpc.name} ({nearbyNpc.role})
                    </div>
                  )}
                  {!isFlying && !nearbyNpc && nearbyLandmark && !activeInteractablePrompt && (
                    <div className="hidden md:block text-[11px] text-amber-300 font-medium mt-1">
                      Đang ở gần: {nearbyLandmark.name}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {showQuestPanel && (
            <QuestTracker
              questStep={questStep}
              hasStudentCard={hasStudentCard}
              onHide={onToggleQuestPanel}
            />
          )}
        </div>

        {/* Top-Right Compact Bar (4 clean controls) + Collapsible Kho Tiện Ích Drawer */}
        <div className="flex flex-col items-end gap-1.5 relative shrink-0">
          <div className="pointer-events-auto flex items-center justify-end gap-1 sm:gap-1.5">
            {/* Online Status Pill */}
            <div
              title={
                multiplayerStatus === 'online'
                  ? `Đang kết nối Multiplayer (${onlineCount} sinh viên trực tuyến)`
                  : multiplayerStatus === 'connecting'
                  ? 'Đang kết nối máy chủ Firebase...'
                  : 'Chế độ Offline'
              }
              className={`inline-flex items-center gap-1 sm:gap-1.5 px-2 py-1.5 sm:px-2.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-semibold border shadow-lg whitespace-nowrap shrink-0 ${
                multiplayerStatus === 'online'
                  ? 'bg-emerald-950/92 text-emerald-200 border-emerald-400/50'
                  : multiplayerStatus === 'connecting'
                  ? 'bg-amber-950/92 text-amber-200 border-amber-400/50'
                  : 'bg-slate-950/90 text-slate-300 border-white/15'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  multiplayerStatus === 'online'
                    ? 'bg-emerald-400 animate-pulse'
                    : multiplayerStatus === 'connecting'
                    ? 'bg-amber-400 animate-pulse'
                    : 'bg-slate-400'
                }`}
              />
              <span className="tabular-nums">
                {multiplayerStatus === 'online' ? (
                  <>
                    {onlineCount} <span className="hidden sm:inline">online</span>
                  </>
                ) : multiplayerStatus === 'connecting' ? (
                  <span className="hidden sm:inline">Kết nối...</span>
                ) : (
                  'Offline'
                )}
              </span>
            </div>

            {voiceAudioUnlockNeeded && voiceStatus === 'connected' && (
              <button
                type="button"
                onClick={onUnlockVoiceAudio}
                title="Trình duyệt đang tạm khóa loa — Bấm để nghe tiếng bạn bè"
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-bold shadow-lg cursor-pointer animate-pulse whitespace-nowrap shrink-0"
              >
                <Volume2 className="w-3.5 h-3.5 shrink-0" />
                <span>Bật loa</span>
              </button>
            )}

            {/* Player-to-Player WebRTC Voice Chat */}
            <div className="inline-flex items-center rounded-xl overflow-hidden border border-white/15 shadow-lg shrink-0">
              {voiceStatus === 'connected' ? (
                <>
                  {voiceMicEnabled && voicePushToTalkMode ? (
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        onSetVoicePushToTalkPressed(true);
                      }}
                      onPointerUp={() => onSetVoicePushToTalkPressed(false)}
                      onPointerLeave={() => onSetVoicePushToTalkPressed(false)}
                      onPointerCancel={() => onSetVoicePushToTalkPressed(false)}
                      title="Nhấn giữ nút này (hoặc giữ phím V) để nói"
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold transition-colors cursor-pointer whitespace-nowrap touch-none select-none ${
                        voicePttHolding
                          ? 'bg-emerald-500 text-slate-950 animate-pulse'
                          : 'bg-sky-700 hover:bg-sky-600 text-white'
                      }`}
                    >
                      {voicePttHolding ? (
                        <Mic className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <MicOff className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>{voicePttHolding ? 'Đang nói' : 'Giữ nói'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        if (!voiceMicEnabled) {
                          onJoinVoice(true);
                        } else {
                          onToggleVoiceMic();
                        }
                      }}
                      title={
                        !voiceMicEnabled
                          ? 'Đang ở chế độ Chỉ nghe — Bấm để bật Mic nói chuyện'
                          : voiceIsMuted
                          ? 'Mic đang tắt — Bấm để bật Mic'
                          : 'Mic đang bật — Bấm để tắt tiếng Mic'
                      }
                      className={`inline-flex items-center gap-1.5 px-2 py-1.5 sm:px-2.5 sm:py-2 text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        !voiceMicEnabled
                          ? 'bg-sky-700 hover:bg-sky-600 text-white'
                          : voiceIsMuted
                          ? 'bg-amber-900/95 hover:bg-amber-800 text-amber-100'
                          : voiceLocalSpeaking
                          ? 'bg-emerald-500 text-slate-950 animate-pulse'
                          : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      }`}
                    >
                      {!voiceMicEnabled ? (
                        <Headphones className="w-3.5 h-3.5 shrink-0" />
                      ) : voiceIsMuted ? (
                        <MicOff className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <Mic className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span className="hidden sm:inline">
                        {!voiceMicEnabled
                          ? 'Chỉ nghe'
                          : voiceIsMuted
                          ? 'Mic tắt'
                          : voiceLocalSpeaking
                          ? 'Đang nói'
                          : 'Mic bật'}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (toolboxOpen) onCloseToolbox();
                      setVoiceMenuOpen((v) => !v);
                    }}
                    title="Tùy chọn phòng thoại & danh sách người đang nói"
                    aria-expanded={voiceMenuOpen}
                    className={`inline-flex items-center gap-1 px-2 py-1.5 sm:py-2 border-l border-white/15 text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      voiceMenuOpen
                        ? 'bg-slate-800 text-emerald-300'
                        : 'bg-slate-950/92 hover:bg-slate-900 text-slate-200'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5 shrink-0 text-emerald-300" />
                    <span className="tabular-nums">{1 + voicePeers.length}</span>
                    {voiceMenuOpen ? (
                      <ChevronUp className="w-3 h-3 shrink-0" />
                    ) : (
                      <ChevronDown className="w-3 h-3 shrink-0" />
                    )}
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={voiceStatus === 'joining'}
                    onClick={() => {
                      if (toolboxOpen) onCloseToolbox();
                      onJoinVoice(true);
                    }}
                    title="Bật Mic để nói chuyện trực tiếp với người chơi khác"
                    className={`inline-flex items-center gap-1.5 px-2 py-1.5 sm:px-2.5 sm:py-2 text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      voiceStatus === 'joining'
                        ? 'bg-slate-800 text-slate-300 cursor-wait'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    }`}
                  >
                    <Mic className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden sm:inline">
                      {voiceStatus === 'joining' ? 'Đang vào...' : 'Bật Mic'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (toolboxOpen) onCloseToolbox();
                      setVoiceMenuOpen((v) => !v);
                    }}
                    title="Mở cài đặt thoại (Chỉ nghe / Phạm vi / Người tham gia)"
                    aria-expanded={voiceMenuOpen}
                    className={`inline-flex items-center gap-1 px-1.5 py-1.5 sm:px-2 sm:py-2 border-l border-white/15 text-xs transition-colors cursor-pointer ${
                      voiceMenuOpen
                        ? 'bg-slate-800 text-emerald-300'
                        : 'bg-slate-950/92 hover:bg-slate-900 text-slate-200'
                    }`}
                  >
                    {voiceMenuOpen ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                </>
              )}
            </div>

            {/* Map Toggle (M) */}
            <button
              type="button"
              onClick={onToggleMinimap}
              title={showMinimap ? 'Ẩn Radar Bản đồ (Phím M)' : 'Hiện Radar Bản đồ (Phím M)'}
              aria-pressed={showMinimap}
              className={`inline-flex items-center gap-1.5 px-2 py-1.5 sm:px-3 sm:py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-lg ${
                showMinimap
                  ? 'bg-emerald-500 text-slate-950 border-emerald-300 hover:bg-emerald-400'
                  : 'bg-slate-950/90 text-slate-200 border-white/15 hover:bg-slate-900'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">
                {showMinimap ? 'Ẩn Map' : 'Hiện Map'}
              </span>
            </button>

            {/* Kho Tiện Ích Drawer Toggle */}
            <button
              type="button"
              onClick={() => {
                setVoiceMenuOpen(false);
                onToggleToolbox();
              }}
              title="Mở Kho tiện ích (Thẻ SV, Chụp ảnh, Bay, Biểu cảm, Ẩn/Hiện UI, Đồ họa)"
              aria-expanded={toolboxOpen}
              className={`inline-flex items-center gap-1 sm:gap-1.5 px-2 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-lg ${
                toolboxOpen
                  ? 'bg-amber-400 text-slate-950 border-amber-200'
                  : 'bg-[#0c3570] text-white border-sky-400/50 hover:bg-[#124a98]'
              }`}
            >
              <Backpack className="w-3.5 h-3.5 shrink-0" />
              <span className="sm:hidden">Tiện ích</span>
              <span className="hidden sm:inline">Kho tiện ích</span>
              {toolboxOpen ? (
                <ChevronUp className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 shrink-0" />
              )}
            </button>

            {/* Clean Screen / Hide All UI Toggle (U) */}
            <button
              type="button"
              onClick={onToggleHudHidden}
              title="Ẩn toàn bộ giao diện để nhìn thoáng (Phím U)"
              aria-label="Ẩn toàn bộ giao diện"
              className="inline-flex items-center gap-1 px-2 py-1.5 sm:px-2.5 sm:py-2 rounded-xl bg-slate-950/90 text-slate-200 hover:text-white border border-white/15 hover:bg-slate-900 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-lg"
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Ẩn UI</span>
            </button>
          </div>

          {/* Compact Player Voice Chat Popover */}
          {voiceMenuOpen && !toolboxOpen && (
            <div
              data-allow-scroll="true"
              className="pointer-events-auto w-[290px] sm:w-[336px] max-h-[70vh] overflow-y-auto rounded-2xl bg-slate-950/95 text-white border border-emerald-400/35 shadow-2xl p-3 space-y-2.5"
            >
              <div className="flex items-center justify-between pb-2 border-b border-white/10">
                <div className="flex items-center gap-2 min-w-0">
                  <Radio className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-emerald-200 truncate">
                      Thoại Sinh viên trực tiếp
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {voiceStatus === 'connected'
                        ? voiceMicEnabled
                          ? voiceIsMuted
                            ? 'Đã kết nối • Mic đang tắt'
                            : 'Đã kết nối • Mic đang bật'
                          : 'Đã kết nối • Chế độ Chỉ nghe'
                        : voiceStatus === 'joining'
                        ? 'Đang kết nối phòng thoại...'
                        : 'Chưa tham gia phòng thoại'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setVoiceMenuOpen(false)}
                  aria-label="Đóng bảng thoại"
                  className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {voiceErrorMessage && (
                <div className="rounded-xl bg-amber-950/80 border border-amber-400/40 p-2.5 space-y-2 text-[11px] text-amber-100">
                  <p className="leading-relaxed">{voiceErrorMessage}</p>
                  {voiceStatus !== 'connected' && (
                    <button
                      type="button"
                      onClick={() => onJoinVoice(false)}
                      className="w-full py-1.5 px-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold cursor-pointer transition-colors"
                    >
                      Vào chế độ Chỉ nghe (không cần Mic)
                    </button>
                  )}
                </div>
              )}

              {/* Primary Voice Connection Buttons */}
              {voiceStatus !== 'connected' ? (
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={voiceStatus === 'joining'}
                    onClick={() => onJoinVoice(true)}
                    className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer transition-colors"
                  >
                    <Mic className="w-3.5 h-3.5 shrink-0" />
                    <span>Bật Mic</span>
                  </button>
                  <button
                    type="button"
                    disabled={voiceStatus === 'joining'}
                    onClick={() => onJoinVoice(false)}
                    className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-sky-700 hover:bg-sky-600 text-white text-xs font-semibold cursor-pointer transition-colors"
                  >
                    <Headphones className="w-3.5 h-3.5 shrink-0" />
                    <span>Chỉ nghe</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (!voiceMicEnabled) {
                        onJoinVoice(true);
                      } else {
                        onToggleVoiceMic();
                      }
                    }}
                    className={`flex items-center justify-center gap-1 px-2 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                      !voiceMicEnabled
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                        : voiceIsMuted
                        ? 'bg-amber-500/20 text-amber-200 border border-amber-400/40 hover:bg-amber-500/30'
                        : 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40 hover:bg-emerald-500/30'
                    }`}
                  >
                    {!voiceMicEnabled || !voiceIsMuted ? (
                      <Mic className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <MicOff className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>
                      {!voiceMicEnabled
                        ? 'Bật Mic'
                        : voiceIsMuted
                        ? 'Mở Mic'
                        : 'Tắt Mic'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleVoiceDeafen}
                    className={`flex items-center justify-center gap-1 px-2 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                      voiceIsDeafened
                        ? 'bg-rose-500/20 text-rose-200 border border-rose-400/40 hover:bg-rose-500/30'
                        : 'bg-white/10 text-slate-200 border border-white/15 hover:bg-white/15'
                    }`}
                  >
                    {voiceIsDeafened ? (
                      <VolumeX className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>{voiceIsDeafened ? 'Mở loa' : 'Tắt loa'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onLeaveVoice();
                      setVoiceMenuOpen(false);
                    }}
                    className="flex items-center justify-center gap-1 px-2 py-2 rounded-xl bg-rose-600/85 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer transition-colors"
                  >
                    <PhoneOff className="w-3.5 h-3.5 shrink-0" />
                    <span>Ngắt</span>
                  </button>
                </div>
              )}

              {voiceAudioUnlockNeeded && voiceStatus === 'connected' && (
                <button
                  type="button"
                  onClick={onUnlockVoiceAudio}
                  className="w-full py-2 px-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold cursor-pointer transition-colors"
                >
                  🔊 Bấm để cho phép phát tiếng nói từ bạn bè
                </button>
              )}

              {/* Mic Mode: Open Mic vs Push-to-Talk (reduces echo/feedback when 2 devices are in same room) */}
              <div className="space-y-1">
                <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                  Chế độ Mic
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSetVoicePushToTalkMode(false)}
                    className={`px-2 py-1.5 rounded-xl text-[11px] font-semibold border cursor-pointer transition-colors ${
                      !voicePushToTalkMode
                        ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                        : 'bg-white/8 text-slate-300 border-white/10 hover:bg-white/15'
                    }`}
                  >
                    Mở Mic tự do
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetVoicePushToTalkMode(true)}
                    className={`px-2 py-1.5 rounded-xl text-[11px] font-semibold border cursor-pointer transition-colors ${
                      voicePushToTalkMode
                        ? 'bg-sky-500 text-slate-950 border-sky-300'
                        : 'bg-white/8 text-slate-300 border-white/10 hover:bg-white/15'
                    }`}
                  >
                    Nhấn giữ nói (V)
                  </button>
                </div>
              </div>

              {/* Receiver Gain Boost (helps boost quiet phone microphones cleanly) */}
              <div className="space-y-1">
                <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                  Độ lớn tiếng bạn bè
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { label: 'Vừa', value: 1.5 },
                    { label: 'To rõ', value: 2.4 },
                    { label: 'Rất to', value: 3.4 },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onSetVoiceGainBoost(opt.value)}
                      className={`px-2 py-1.5 rounded-xl text-[11px] font-semibold border cursor-pointer transition-colors ${
                        Math.abs(voiceGainBoost - opt.value) < 0.2
                          ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                          : 'bg-white/8 text-slate-300 border-white/10 hover:bg-white/15'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Vocal Clarity Studio EQ Mode */}
              <div className="space-y-1">
                <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                  Chất âm giọng nói
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSetVoiceClearVocalMode(true)}
                    className={`px-2 py-1.5 rounded-xl text-[11px] font-semibold border cursor-pointer transition-colors ${
                      voiceClearVocalMode
                        ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                        : 'bg-white/8 text-slate-300 border-white/10 hover:bg-white/15'
                    }`}
                  >
                    Trong trẻo (Studio)
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetVoiceClearVocalMode(false)}
                    className={`px-2 py-1.5 rounded-xl text-[11px] font-semibold border cursor-pointer transition-colors ${
                      !voiceClearVocalMode
                        ? 'bg-sky-500 text-slate-950 border-sky-300'
                        : 'bg-white/8 text-slate-300 border-white/10 hover:bg-white/15'
                    }`}
                  >
                    Tự nhiên (Gốc)
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                  <button
                    type="button"
                    onClick={() => onSetVoiceNoiseSuppression(!voiceNoiseSuppression)}
                    title="Tự động giảm tiếng ồn nền, tiếng quạt và nhiễu micro khi tạm ngắt lời"
                    className={`px-2 py-1.5 rounded-xl text-[11px] font-semibold border cursor-pointer transition-colors ${
                      voiceNoiseSuppression
                        ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50'
                        : 'bg-white/6 text-slate-400 border-white/10 hover:bg-white/12'
                    }`}
                  >
                    {voiceNoiseSuppression ? '✓ Lọc ồn nền' : 'Lọc ồn nền: Tắt'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetVoiceAudioNormalization(!voiceAudioNormalization)}
                    title="Tự động cân bằng âm lượng (nén động & giới hạn đỉnh) giúp tiếng bạn bè đều và êm"
                    className={`px-2 py-1.5 rounded-xl text-[11px] font-semibold border cursor-pointer transition-colors ${
                      voiceAudioNormalization
                        ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50'
                        : 'bg-white/6 text-slate-400 border-white/10 hover:bg-white/12'
                    }`}
                  >
                    {voiceAudioNormalization ? '✓ Chuẩn hóa tiếng' : 'Chuẩn hóa: Tắt'}
                  </button>
                </div>
              </div>

              {/* Proximity-Only Range Badge */}
              <div className="rounded-xl bg-emerald-950/45 border border-emerald-400/25 px-2.5 py-2 space-y-1">
                <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-emerald-200">
                  <span>Phạm vi thoại: Chỉ khi tới gần</span>
                  <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 text-[10px] tabular-nums">
                    ≤ {VOICE_PROXIMITY_MAX_M}m
                  </span>
                </div>
                <p className="text-[10px] text-slate-300 leading-snug">
                  Chỉ khi đi lại gần nhau (≤ {VOICE_PROXIMITY_MAX_M}m) mới nghe thấy tiếng nói; càng gần nghe càng rõ.
                </p>
                <p className="text-[10px] text-amber-200/90 leading-snug">
                  Mẹo: Nếu test 2 máy cạnh nhau trong cùng phòng, hãy đeo tai nghe hoặc bật{' '}
                  <span className="font-semibold">Nhấn giữ nói</span> để tránh tiếng rè vòng lặp loa–mic.
                </p>
              </div>

              {/* Connected Voice Peers */}
              <div className="space-y-1.5 pt-1 border-t border-white/10">
                <div className="flex items-center justify-between text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                  <span>Trong kênh thoại</span>
                  <span>
                    {voiceStatus === 'connected' ? `${1 + voicePeers.length} người` : `${voicePeers.length} người`}
                  </span>
                </div>

                {voiceStatus === 'connected' && (
                  <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-emerald-950/50 border border-emerald-400/30 text-[11px]">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          voiceLocalSpeaking
                            ? 'bg-emerald-400 animate-pulse'
                            : voiceMicEnabled && !voiceIsMuted
                            ? 'bg-emerald-400/70'
                            : 'bg-slate-400'
                        }`}
                      />
                      <span className="font-semibold text-emerald-100 truncate">
                        {studentProfile.name} (Bạn)
                      </span>
                    </div>
                    <span className="text-[10px] text-emerald-300 shrink-0">
                      {!voiceMicEnabled
                        ? 'Chỉ nghe'
                        : voiceIsMuted
                        ? 'Tắt mic'
                        : voiceLocalSpeaking
                        ? 'Đang nói'
                        : 'Sẵn sàng'}
                    </span>
                  </div>
                )}

                {voicePeers.length === 0 ? (
                  <p className="text-[11px] text-slate-400 leading-relaxed py-1">
                    Chưa có sinh viên nào khác bật thoại. Bạn bè bấm{' '}
                    <span className="text-emerald-300 font-semibold">Bật Mic</span> hoặc{' '}
                    <span className="text-sky-300 font-semibold">Chỉ nghe</span> rồi đứng gần nhau (≤ {VOICE_PROXIMITY_MAX_M}m) là nói chuyện được ngay!
                  </p>
                ) : (
                  <div className="space-y-1 max-h-40 overflow-y-auto pr-0.5">
                    {voicePeers.map((peer) => {
                      const peerLocallyMuted = voiceMutedPeerIds.has(peer.sessionId);
                      return (
                        <div
                          key={peer.sessionId}
                          className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-white/5 border border-white/10 text-[11px]"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`w-2 h-2 rounded-full shrink-0 ${
                                  peer.speaking && !peer.muted && !peerLocallyMuted && peer.inRange
                                    ? 'bg-emerald-400 animate-pulse'
                                    : peer.muted
                                    ? 'bg-slate-500'
                                    : peer.inRange
                                    ? 'bg-sky-400/80'
                                    : 'bg-slate-600'
                                }`}
                              />
                              <span className="font-semibold text-white truncate">
                                {peer.name}
                              </span>
                              {peer.classGroup && (
                                <span className="text-[10px] text-slate-400 truncate">
                                  ({peer.classGroup})
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-400 pl-3.5">
                              {peer.distanceMeters !== null
                                ? peer.inRange
                                  ? `Trong vùng nghe (~${peer.distanceMeters}m)`
                                  : `Ở xa (~${peer.distanceMeters}m) • Lại gần để nghe`
                                : 'Đang đồng bộ vị trí'}
                              {peer.muted
                                ? ' • Đang tắt mic'
                                : peer.speaking && peer.inRange
                                ? ' • Đang nói'
                                : ''}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => onToggleMuteVoicePeer(peer.sessionId)}
                            title={
                              peerLocallyMuted
                                ? `Bỏ tắt tiếng ${peer.name}`
                                : `Tắt tiếng riêng ${peer.name}`
                            }
                            className={`p-1.5 rounded-lg border cursor-pointer transition-colors shrink-0 ${
                              peerLocallyMuted
                                ? 'bg-rose-500/20 border-rose-400/40 text-rose-200'
                                : 'bg-white/8 border-white/10 text-slate-300 hover:text-white hover:bg-white/15'
                            }`}
                          >
                            {peerLocallyMuted ? (
                              <VolumeX className="w-3.5 h-3.5" />
                            ) : (
                              <Volume2 className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Organized Kho Tiện Ích Drawer */}
          {toolboxOpen && (
            <div
              data-allow-scroll="true"
              className="pointer-events-auto w-[280px] sm:w-[330px] max-h-[75vh] overflow-y-auto rounded-2xl bg-slate-950/95 text-white border border-white/20 shadow-2xl p-3 space-y-3"
            >
              <div className="flex items-center justify-between pb-2 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <Backpack className="w-4 h-4 text-amber-300" />
                  <span className="text-xs font-bold tracking-wide text-amber-200 uppercase">
                    Kho tiện ích HPUni
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onCloseToolbox}
                  aria-label="Đóng Kho tiện ích"
                  className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Section 1: Main Actions */}
              <div>
                <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                  Chức năng chính
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onCloseToolbox();
                      onOpenProfile();
                    }}
                    className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-[#0c3570]/90 hover:bg-[#124a98] border border-sky-400/40 text-xs font-semibold text-left cursor-pointer transition-colors"
                  >
                    <CreditCard className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span className="truncate">
                      Thẻ SV ({unlockedBadgesCount}/{ACHIEVEMENT_BADGES.length})
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onCloseToolbox();
                      onTakePhoto();
                    }}
                    className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold text-left cursor-pointer transition-colors"
                  >
                    <Camera className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Chụp ảnh (H)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onCloseToolbox();
                      onOpenVoiceChat();
                    }}
                    className="col-span-2 flex items-center justify-center gap-2 px-2.5 py-2 rounded-xl bg-emerald-600/90 hover:bg-emerald-500 border border-emerald-300/50 text-white text-xs font-bold cursor-pointer transition-colors"
                  >
                    <Mic className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Hỏi đáp Giọng nói trực tiếp (Voice AI)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onCloseToolbox();
                      onOpenReferenceMap();
                    }}
                    className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-white/8 hover:bg-white/15 border border-white/10 text-xs font-medium text-left cursor-pointer transition-colors"
                  >
                    <MapIcon className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                    <span className="truncate">Bản đồ lớn</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onCloseToolbox();
                      onPause();
                    }}
                    className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-white/8 hover:bg-white/15 border border-white/10 text-xs font-medium text-left cursor-pointer transition-colors"
                  >
                    <List className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                    <span className="truncate">17 Địa điểm</span>
                  </button>

                  {(canFly || isFlying) && (
                    <button
                      type="button"
                      onClick={onToggleFly}
                      className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-xs font-semibold text-left cursor-pointer transition-colors ${
                        isFlying
                          ? 'bg-sky-400 text-slate-950 border-white'
                          : 'bg-white/8 hover:bg-white/15 border-white/10 text-white'
                      }`}
                    >
                      <Wind className={`w-3.5 h-3.5 shrink-0 ${isFlying ? 'text-slate-950' : 'text-sky-400'}`} />
                      <span className="truncate">{isFlying ? 'Hạ cánh (V)' : 'Bay tự do (V)'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      onCloseToolbox();
                      onReturnToGate();
                    }}
                    className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-white/8 hover:bg-white/15 border border-white/10 text-xs font-medium text-left cursor-pointer transition-colors"
                  >
                    <Home className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="truncate">Về Cổng B</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onCloseToolbox();
                      onOpenRewardsTab('shop');
                    }}
                    className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/45 text-xs font-semibold text-left cursor-pointer transition-colors"
                  >
                    <ShoppingBag className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span className="truncate">Cửa hàng & Đồ</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onCloseToolbox();
                      onOpenRewardsTab('daily');
                    }}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-xs font-semibold text-left cursor-pointer transition-colors ${
                      streakCanClaim
                        ? 'bg-amber-400/25 hover:bg-amber-400/35 border-amber-300 text-amber-100'
                        : 'bg-orange-500/18 hover:bg-orange-500/28 border-orange-400/45 text-white'
                    }`}
                  >
                    <Flame className="w-3.5 h-3.5 text-orange-300 shrink-0" />
                    <span className="truncate tabular-nums">
                      {streakCanClaim
                        ? 'Điểm danh & NV Ngày'
                        : `Hằng ngày (${dailyCompletedCount}/3 · ${collectedTreasureCount}/5)`}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onCloseToolbox();
                      onOpenRewardsTab('leaderboard');
                    }}
                    className="col-span-2 flex items-center justify-center gap-2 px-2.5 py-1.5 rounded-xl bg-sky-500/18 hover:bg-sky-500/28 border border-sky-400/40 text-xs font-semibold cursor-pointer transition-colors"
                  >
                    <Trophy className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span>Bảng Vàng ĐHHP ({repPoints} ĐRL)</span>
                  </button>

                  <button
                    type="button"
                    onClick={onRecenterCamera}
                    className="col-span-2 flex items-center justify-center gap-2 px-2.5 py-1.5 rounded-xl bg-white/8 hover:bg-white/15 border border-white/10 text-xs font-medium cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                    <span>Căn góc nhìn ra sau lưng (Phím Q)</span>
                  </button>
                </div>
              </div>

              {/* Section 2: Quick Emotes */}
              <div>
                <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                  Biểu cảm nhân vật (1 · 2 · 3)
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'wave' as const, keyNum: '1', emoji: '👋', label: 'Vẫy tay' },
                      { id: 'celebrate' as const, keyNum: '2', emoji: '🎉', label: 'Ăn mừng' },
                      { id: 'heart' as const, keyNum: '3', emoji: '❤️', label: 'Thả tim' },
                    ]
                  ).map((em) => (
                    <button
                      key={em.id}
                      type="button"
                      onClick={() => onTriggerEmote(em.id)}
                      className="flex items-center justify-center gap-1 px-2 py-1.5 rounded-xl bg-white/8 hover:bg-white/20 border border-white/10 text-xs font-medium cursor-pointer transition-colors"
                    >
                      <span>{em.emoji}</span>
                      <span className="truncate">{em.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Section 3: Hide / Show HUD Modules */}
              <div>
                <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                  Ẩn / Hiện trên màn hình
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    {
                      label: 'Radar Map (M)',
                      active: showMinimap,
                      icon: MapIcon,
                      onClick: onToggleMinimap,
                    },
                    {
                      label: 'Nhiệm vụ',
                      active: showQuestPanel,
                      icon: ClipboardList,
                      onClick: onToggleQuestPanel,
                    },
                    {
                      label: 'Nút Chat',
                      active: showChatPanel,
                      icon: MessageCircle,
                      onClick: onToggleChatPanel,
                    },
                    {
                      label: 'Thẻ thông tin',
                      active: showStatusPanel,
                      icon: Compass,
                      onClick: onToggleStatusPanel,
                    },
                    {
                      label: 'Gợi ý phím',
                      active: settings.showControls,
                      icon: Keyboard,
                      onClick: onToggleControlsHint,
                    },
                    {
                      label: 'Tự xoay cam',
                      active: settings.autoFollowCamera,
                      icon: Crosshair,
                      onClick: onToggleAutoFollow,
                    },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.label}
                        type="button"
                        onClick={item.onClick}
                        className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-medium cursor-pointer transition-colors ${
                          item.active
                            ? 'bg-emerald-500/18 border-emerald-400/50 text-emerald-200'
                            : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                          <Icon className="w-3 h-3 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </span>
                        <span className="text-[10px] font-bold shrink-0">
                          {item.active ? 'Hiện' : 'Ẩn'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Section 4: Graphics Quality & Settings */}
              <div className="pt-1 border-t border-white/10 space-y-2">
                <div className="flex items-center justify-between text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                  <span className="inline-flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-amber-400" />
                    <span>Đồ họa (giảm lag chọn Thấp)</span>
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-white/8">
                  {(
                    [
                      { key: 'low', label: 'Thấp' },
                      { key: 'high', label: 'Trung bình' },
                      { key: 'ultra', label: 'Cao' },
                    ] as const
                  ).map((opt) => {
                    const active = settings.quality === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => onSetQuality(opt.key)}
                        className={`py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                          active
                            ? 'bg-amber-400 text-slate-950'
                            : 'text-slate-300 hover:text-white hover:bg-white/10'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={onToggleSound}
                    className={`flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl border text-[11px] font-medium cursor-pointer transition-colors ${
                      settings.soundEnabled
                        ? 'bg-white/8 border-white/15 text-emerald-300'
                        : 'bg-white/5 border-white/10 text-slate-400'
                    }`}
                  >
                    {settings.soundEnabled ? (
                      <Volume2 className="w-3.5 h-3.5" />
                    ) : (
                      <VolumeX className="w-3.5 h-3.5" />
                    )}
                    <span>{settings.soundEnabled ? 'Tiếng' : 'Tắt tiếng'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onCloseToolbox();
                      onOpenSettings();
                    }}
                    className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 text-[11px] font-medium cursor-pointer transition-colors"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span>Cài đặt</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onCloseToolbox();
                      onPause();
                    }}
                    className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 text-[11px] font-medium cursor-pointer transition-colors"
                  >
                    <Pause className="w-3.5 h-3.5" />
                    <span>Esc</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {!toolboxOpen && (
            <WeatherBadgeHUD
              weather={weather}
              refreshing={weatherRefreshing}
              onChangeMode={onChangeWeatherMode}
              onRefresh={onRefreshWeather}
            />
          )}

          {/* Mobile Minimap Radar (hideable via Map toggle or X button) */}
          {showMinimap && !toolboxOpen && (
            <div className="md:hidden">
              <CampusMinimap
                playerPosRef={playerPosRef}
                playerYawRef={playerYawRef}
                visitedIds={visitedIds}
                nearbyLandmarkId={nearbyLandmark?.id ?? null}
                remotePlayers={remotePlayers}
                dailyTreasures={dailyTreasures}
                collectedTreasureIds={collectedTreasureIds}
                nearbyCheckinSpotId={nearbyCheckinSpot?.id ?? null}
                onOpenReferenceMap={onOpenReferenceMap}
                onFastTravelLandmark={onFastTravelLandmark}
                onHide={onToggleMinimap}
              />
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Center Prompt + Optional Controls + Hideable Desktop Minimap */}
      <div className="flex items-end justify-between gap-4">
        <div className="hidden md:block w-[160px]" aria-hidden="true" />

        <div
          className={`flex flex-col items-center gap-2 mx-auto ${
            showTouchControls ? 'mb-20 md:mb-0 max-w-[58vw] md:max-w-none' : ''
          }`}
        >
          {activeNpcPrompt &&
            (showTouchControls ? (
              <div className="pointer-events-none px-3 py-1 rounded-lg bg-slate-950/80 text-white border border-white/15 shadow text-[11px] font-medium truncate max-w-full">
                {activeNpcPrompt.name} · {activeNpcPrompt.locationLabel}
              </div>
            ) : (
              <button
                onClick={onInspect}
                className={`pointer-events-auto flex items-center gap-2.5 md:gap-3 px-3.5 py-2.5 md:px-5 md:py-3 rounded-xl border shadow-xl active:scale-[0.99] transition-all cursor-pointer ${
                  activeNpcPrompt.isGuard
                    ? 'bg-slate-900 text-white border-amber-400/70 hover:bg-slate-800'
                    : activeNpcPrompt.isVolunteer
                    ? 'bg-sky-950 text-white border-sky-400/60 hover:bg-sky-900'
                    : 'bg-[#faf8f4] text-slate-900 border-stone-300 hover:bg-white'
                }`}
              >
                <span
                  className={`font-mono-key inline-flex items-center justify-center w-6 h-6 md:w-7 md:h-7 rounded-md text-xs font-bold shrink-0 ${
                    activeNpcPrompt.isGuard
                      ? 'bg-amber-400 text-slate-950'
                      : activeNpcPrompt.isVolunteer
                      ? 'bg-sky-400 text-slate-950'
                      : 'bg-amber-500 text-slate-950'
                  }`}
                >
                  E
                </span>
                <div className="text-left min-w-0">
                  <div className="text-xs md:text-sm font-semibold leading-tight truncate">
                    {activeNpcPrompt.isGuard
                      ? questStep === 1
                        ? `Báo danh nhận Thẻ SV · ${activeNpcPrompt.name}`
                        : `Trò chuyện với ${activeNpcPrompt.name}`
                      : activeNpcPrompt.isVolunteer
                      ? questStep === 1
                        ? `Báo danh nhận Thẻ SV · ${activeNpcPrompt.name}`
                        : `Trò chuyện với ${activeNpcPrompt.name}`
                      : `Hỏi thăm ${activeNpcPrompt.name}`}
                  </div>
                  <div
                    className={`text-[10px] md:text-xs truncate ${
                      activeNpcPrompt.isVolunteer ? 'text-sky-200' : 'text-slate-500'
                    }`}
                  >
                    {activeNpcPrompt.majorYear} · {activeNpcPrompt.locationLabel}
                  </div>
                </div>
              </button>
            ))}

          {activeGuestbookPrompt &&
            (showTouchControls ? (
              <div className="pointer-events-none px-3 py-1 rounded-lg bg-[#0c3570]/90 text-white border border-amber-400/50 shadow text-[11px] font-medium truncate max-w-full">
                {activeGuestbookPrompt.title}
              </div>
            ) : (
              <button
                onClick={onInspect}
                className="pointer-events-auto flex items-center gap-2.5 md:gap-3 px-3.5 py-2.5 md:px-5 md:py-3 rounded-xl bg-[#0c3570] text-white border-2 border-amber-400/80 shadow-2xl hover:bg-[#124a98] active:scale-[0.99] transition-all cursor-pointer"
              >
                <span className="font-mono-key inline-flex items-center justify-center w-6 h-6 md:w-7 md:h-7 rounded-md bg-amber-400 text-slate-950 text-xs font-bold shrink-0">
                  E
                </span>
                <BookMarked className="w-4 h-4 text-amber-300 shrink-0" />
                <div className="text-left min-w-0">
                  <div className="text-xs md:text-sm font-semibold leading-tight truncate">
                    Mở {activeGuestbookPrompt.title}
                  </div>
                  <div className="text-[10px] md:text-xs text-sky-200 truncate">
                    {activeGuestbookPrompt.subtitle}
                  </div>
                </div>
              </button>
            ))}

          {nearbyCheckinSpot && !isFlying && !seatedInteractable && !ridingBikeHost && (
            <button
              type="button"
              onClick={onTakePhoto}
              className="pointer-events-auto flex items-center gap-2.5 md:gap-3 px-3.5 py-2 md:px-4 md:py-2.5 rounded-xl bg-slate-950/94 text-white border-2 border-sky-400/80 shadow-2xl hover:bg-slate-900 active:scale-[0.99] transition-all cursor-pointer"
            >
              {!showTouchControls && (
                <span className="font-mono-key inline-flex items-center justify-center w-6 h-6 md:w-7 md:h-7 rounded-md bg-sky-400 text-slate-950 text-xs font-bold shrink-0">
                  H
                </span>
              )}
              <Camera className="w-4 h-4 text-amber-300 shrink-0" />
              <div className="text-left min-w-0">
                <div className="text-xs md:text-sm font-semibold leading-tight truncate">
                  Check-in chụp Postcard · {nearbyCheckinSpot.title}
                </div>
                <div className="text-[10px] md:text-xs text-sky-200 truncate">
                  {checkinBonusClaimedToday
                    ? 'Tạo dáng & lưu ảnh kỷ niệm ĐHHP'
                    : 'Ảnh đầu ngày tại góc đẹp nhận +20 Xu, +10 ĐRL'}
                </div>
              </div>
            </button>
          )}

          {activeLandmarkPrompt &&
            (showTouchControls ? (
              <div className="pointer-events-none px-3 py-1 rounded-lg bg-slate-950/80 text-white border border-white/15 shadow text-[11px] font-medium truncate max-w-full">
                {activeLandmarkPrompt.name}
              </div>
            ) : (
              <button
                onClick={onInspect}
                className="pointer-events-auto flex items-center gap-2.5 md:gap-3 px-3.5 py-2.5 md:px-5 md:py-3 rounded-xl bg-[#faf8f4] text-slate-900 border border-stone-300 shadow-xl hover:bg-white active:scale-[0.99] transition-all cursor-pointer"
              >
                <span className="font-mono-key inline-flex items-center justify-center w-6 h-6 md:w-7 md:h-7 rounded-md bg-amber-500 text-slate-950 text-xs font-bold shrink-0">
                  E
                </span>
                <div className="text-left min-w-0">
                  <div className="text-xs md:text-sm font-semibold leading-tight truncate">
                    Xem {activeLandmarkPrompt.name}
                  </div>
                  <div className="text-[10px] md:text-xs text-slate-500 truncate">
                    {activeLandmarkPrompt.departments.slice(0, 2).join(' · ')}
                  </div>
                </div>
              </button>
            ))}

          {settings.showControls && !showTouchControls && (
            <div className="hidden md:flex rounded-xl bg-slate-950/86 text-slate-200 px-3.5 py-1.5 border border-white/10 text-[11px] flex-wrap items-center justify-center gap-x-2.5 gap-y-1 shadow-md">
              {isFlying ? (
                <>
                  <span>
                    <strong className="font-mono-key text-white">WASD</strong> Bay
                  </span>
                  <span className="text-slate-500" aria-hidden="true">·</span>
                  <span>
                    <strong className="font-mono-key text-white">Space / C</strong> Lên/Xuống
                  </span>
                  <span className="text-slate-500" aria-hidden="true">·</span>
                  <span>
                    <strong className="font-mono-key text-white">Q</strong> Căn cam
                  </span>
                  <span className="text-slate-500" aria-hidden="true">·</span>
                  <span>
                    <strong className="font-mono-key text-white">V</strong> Hạ cánh
                  </span>
                </>
              ) : (
                <>
                  <span>
                    <strong className="font-mono-key text-white">WASD</strong> Đi
                  </span>
                  <span className="text-slate-500" aria-hidden="true">·</span>
                  <span>
                    <strong className="font-mono-key text-white">Shift</strong> Chạy
                  </span>
                  <span className="text-slate-500" aria-hidden="true">·</span>
                  <span>
                    <strong className="font-mono-key text-white">Q</strong> Căn cam
                  </span>
                  <span className="text-slate-500" aria-hidden="true">·</span>
                  <span>
                    <strong className="font-mono-key text-white">E</strong> Tương tác
                  </span>
                  <span className="text-slate-500" aria-hidden="true">·</span>
                  <span>
                    <strong className="font-mono-key text-white">M</strong> Map
                  </span>
                  <span className="text-slate-500" aria-hidden="true">·</span>
                  <span>
                    <strong className="font-mono-key text-white">U</strong> Ẩn UI
                  </span>
                  {canFly && (
                    <>
                      <span className="text-slate-500" aria-hidden="true">·</span>
                      <span>
                        <strong className="font-mono-key text-sky-300">V</strong> Bay
                      </span>
                    </>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* Desktop Minimap Radar (hideable via M key, top Map button, or X button) */}
        {showMinimap ? (
          <div className="hidden md:block">
            <CampusMinimap
              playerPosRef={playerPosRef}
              playerYawRef={playerYawRef}
              visitedIds={visitedIds}
              nearbyLandmarkId={nearbyLandmark?.id ?? null}
              remotePlayers={remotePlayers}
              dailyTreasures={dailyTreasures}
              collectedTreasureIds={collectedTreasureIds}
              nearbyCheckinSpotId={nearbyCheckinSpot?.id ?? null}
              onOpenReferenceMap={onOpenReferenceMap}
              onFastTravelLandmark={onFastTravelLandmark}
              onHide={onToggleMinimap}
            />
          </div>
        ) : (
          <div className="hidden md:block w-[160px]" aria-hidden="true" />
        )}
      </div>
    </div>
  );
}
