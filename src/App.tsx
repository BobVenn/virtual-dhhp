import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { CampusScene } from './components/three/CampusScene';
import { COUPLE_OCCUPIED_SEAT_ID } from './components/three/CampusDatingCouples';
import {
  CampusRewardsModal,
  RewardsModalTab,
} from './components/ui/CampusRewardsModal';
import { CanteenMenuModal, StallServingMode } from './components/ui/CanteenMenuModal';
import {
  CapturedPhotoData,
  CapturedPhotoModal,
  triggerBlobDownload,
} from './components/ui/CapturedPhotoModal';
import { CommunityChat } from './components/ui/CommunityChat';
import { Event2011InviteModal } from './components/ui/Event2011InviteModal';
import { GameHUD } from './components/ui/GameHUD';
import { GuestbookModal } from './components/ui/GuestbookModal';
import { KaraokeSpeakerModal } from './components/ui/KaraokeSpeakerModal';
import { KnowledgeQuizModal } from './components/ui/KnowledgeQuizModal';
import { LandmarkModal } from './components/ui/LandmarkModal';
import { LiveVoiceModal } from './components/ui/LiveVoiceModal';
import { MobileTouchControls } from './components/ui/MobileTouchControls';
import { PauseModal } from './components/ui/PauseModal';
import { QuestCompletionModal } from './components/ui/QuestCompletionModal';
import { ReferenceMapModal } from './components/ui/ReferenceMapModal';
import { SettingsModal } from './components/ui/SettingsModal';
import { StartScreen } from './components/ui/StartScreen';
import { StudentCardModal } from './components/ui/StudentCardModal';
import { VolunteerChatModal } from './components/ui/VolunteerChatModal';
import { WebViewSmoothBanner } from './components/ui/WebViewSmoothBanner';
import {
  CAMPUS_BOUNDS,
  DEFAULT_SETTINGS,
  LANDMARKS,
  PLAYER_SPAWN,
} from './data/campusData';
import {
  createFreshDailyQuests,
  DAILY_QUEST_DEFS,
  FOOD_SPEED_BUFF_MS,
  getTodayDateKey,
  isHostEligibleForBikeRide,
  isTwoSeaterVehicle,
  normalizeDailyQuests,
  parseVndPriceToCoins,
  SHOP_ACCESSORIES,
  SHOP_BACKPACKS,
  SHOP_VEHICLES,
  STADIUM_TRACK_CHECKPOINTS,
  STARTING_COINS,
} from './data/campusShop';
import {
  canClaimDailyStreakToday,
  CHECKIN_PHOTO_BONUS_COINS,
  CHECKIN_PHOTO_BONUS_REP,
  CHECKIN_SPOT_BY_ID,
  claimDailyStreak,
  createFreshDailyCheckinPhoto,
  createFreshDailyStreak,
  createFreshDailyTreasure,
  getDailyTreasuresForDate,
  normalizeDailyCheckinPhoto,
  normalizeDailyStreak,
  normalizeDailyTreasure,
  TREASURE_ALL_BONUS_COINS,
  TREASURE_ALL_BONUS_REP,
  TREASURE_REWARD_COINS,
  TREASURE_REWARD_REP,
} from './data/dailyRetention';
import { GUESTBOOK_HOTSPOTS } from './data/guestbook';
import {
  BANH_DA_CUA_MENU_ITEMS,
  BANH_DA_CUA_SEAT_PREFIX,
  BANH_DA_CUA_VENDOR_ID,
} from './data/banhDaCuaStall';
import {
  CanteenMenuItem,
  INTERACTABLE_BY_ID,
  TV_CHANNELS,
} from './data/interactables';
import { FITNESS_STATION_BY_ID } from './data/fitnessEquipment';
import { getAdminOfficeServiceToast } from './data/adminOfficeLayout';
import { CAMPUS_NPCS, GATE_ONBOARDING_NPC_IDS } from './data/npcs';
import {
  EVENT_2011_ID,
  EVENT_2011_REWARD_COINS,
  EVENT_2011_REWARD_REP,
  EVENT_2011_REWARD_SECRET_ID,
  STARTER_EVENT_2011_ATTENDEES,
} from './data/event2011';
import {
  isPositionInStadiumKaraokeRegion,
  KARAOKE_SPEAKER_ID,
  KARAOKE_SPEAKER_POS,
} from './data/stadium';
import {
  ACHIEVEMENT_BADGES,
  clearSavedProgress,
  createDefaultProfile,
  evaluateUnlockedBadges,
  FACULTIES,
  loadSavedProgress,
  saveProgressData,
} from './data/studentProfile';
import { multiplayerClient } from './services/multiplayerService';
import {
  DEFAULT_KARAOKE_STATE,
  fetchFullTrackYoutubeIds,
  fetchSpotifyPlaylistTracks,
  formatSecondsClock,
  getBuiltInSpotifyPlaylist,
} from './services/spotifyService';
import {
  createFallbackWeatherSnapshot,
  fetchKienAnWeather,
  getKienAnLocalTime,
  loadCachedKienAnWeather,
  resolveCampusWeather,
  subscribeKienAnWeatherStream,
  WEATHER_REFRESH_INTERVAL_MS,
} from './services/weatherService';
import { maskBlockedWords, validateUserText } from './utils/moderation';
import { usePlayerVoiceChat } from './hooks/usePlayerVoiceChat';
import {
  AccessoryType,
  BackpackType,
  CampusMemory,
  CampusWeatherSnapshot,
  ChatChannel,
  ChatMessage,
  DailyCheckinPhotoProgress,
  DailyQuestId,
  DailyQuestProgress,
  DailyStreakProgress,
  DailyTreasureProgress,
  DailyTreasureSpot,
  DiningOrderState,
  EmoteType,
  EventRsvpEntry,
  FacultyId,
  FootballHUDState,
  GamePhase,
  GameSettings,
  GenderType,
  HeldItemType,
  InteriorLocationState,
  KaraokeTrackInfo,
  LandmarkData,
  LeaderboardEntry,
  MultiplayerStatus,
  OutfitType,
  PhotoFrameStyle,
  QuestStep,
  RemotePlayerState,
  SavedProgressData,
  StadiumKaraokeState,
  StudentProfile,
  TouchInputState,
  VehicleType,
  WeatherMode,
  WorldInteractable,
} from './types/campus';
import {
  AmbientZone,
  playCameraShutter,
  playInspectChime,
  playJetpackBoostSound,
  playJetpackEquipSound,
  playQuestCompleteDing,
  playSurprisePop,
  playTreasureCollectSound,
  playUiClick,
  resumeAudioOnGesture,
  updateAmbientAudio,
} from './utils/audio';
import {
  KaraokeAudioSnapshot,
  karaokeAudioEngine,
} from './utils/karaokeAudio';
import { PILLION_DISMOUNT_SIDE_OFFSET } from './utils/bikeRideRuntime';
import {
  isInAppWebView,
  shouldDefaultLowQuality,
  useShowTouchControls,
} from './utils/mobile';
import { composeCheckinPostcard } from './utils/photoPostcard';

const STORAGE_SETTINGS_KEY = 'dhhp-campus-settings-v1';
const STORAGE_MEMORIES_KEY = 'dhhp-campus-memories-v1';
const STORAGE_VISITED_KEY = 'dhhp-campus-visited-v1';

function loadStoredSettings(): GameSettings {
  const autoLow = shouldDefaultLowQuality();
  const inWebView = isInAppWebView();
  const baseDefaults: GameSettings = autoLow
    ? { ...DEFAULT_SETTINGS, quality: 'low' }
    : DEFAULT_SETTINGS;

  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (!raw) return baseDefaults;
    const parsed = JSON.parse(raw) as Omit<Partial<GameSettings>, 'quality'> & {
      quality?: string;
    };
    let quality = baseDefaults.quality;
    if (inWebView) {
      // Always start Messenger/Facebook in-app WebView sessions in Siêu Mượt mode
      quality = 'low';
    } else if (parsed.quality === 'performance' || parsed.quality === 'low') {
      quality = 'low';
    } else if (parsed.quality === 'balanced' || parsed.quality === 'high') {
      quality = 'high';
    } else if (parsed.quality === 'ultra') {
      quality = 'ultra';
    }
    const weatherMode: WeatherMode =
      parsed.weatherMode === 'sunny' ||
      parsed.weatherMode === 'rain' ||
      parsed.weatherMode === 'night'
        ? parsed.weatherMode
        : 'auto';
    return { ...baseDefaults, ...parsed, quality, weatherMode };
  } catch {
    return baseDefaults;
  }
}

function loadStoredMemories(): Record<string, CampusMemory[]> {
  try {
    const raw = localStorage.getItem(STORAGE_MEMORIES_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function loadStoredVisited(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_VISITED_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr) : new Set();
  } catch {
    return new Set();
  }
}

export default function App() {
  const [savedProgress, setSavedProgress] = useState<SavedProgressData | null>(
    () => loadSavedProgress()
  );
  const [profile, setProfile] = useState<StudentProfile>(() =>
    savedProgress?.profile ?? createDefaultProfile({ name: 'Tân sinh viên' })
  );
  const [isCreatingCard, setIsCreatingCard] = useState<boolean>(
    () => !savedProgress
  );
  const [previewOutfit, setPreviewOutfit] = useState<OutfitType>(
    () => savedProgress?.profile.outfit ?? 'windbreaker'
  );
  const [previewGender, setPreviewGender] = useState<GenderType>(
    () => savedProgress?.profile.gender ?? 'male'
  );
  const [profileOpen, setProfileOpen] = useState(false);

  const [gamePhase, setGamePhase] = useState<GamePhase>('start');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [refMapOpen, setRefMapOpen] = useState(false);
  const [settings, setSettings] = useState<GameSettings>(loadStoredSettings);
  const [isFlying, setIsFlying] = useState(false);
  const [nearbyLandmarkId, setNearbyLandmarkId] = useState<string | null>(null);
  const [nearbyNpcId, setNearbyNpcId] = useState<string | null>(null);
  const [interiorLocation, setInteriorLocation] =
    useState<InteriorLocationState>({
      buildingId: null,
      buildingCode: null,
      buildingName: null,
      floors: 1,
      floor: 1,
      roomName: null,
      nearExit: false,
    });
  const [inspectingId, setInspectingId] = useState<string | null>(null);
  const [chattingNpcId, setChattingNpcId] = useState<string | null>(null);
  const [voiceGuideNpcId, setVoiceGuideNpcId] = useState<string | null>(null);
  const [nearbyInteractableId, setNearbyInteractableId] = useState<string | null>(null);
  const [seatedInteractable, setSeatedInteractable] =
    useState<WorldInteractable | null>(null);
  const [activeCanteenInteractable, setActiveCanteenInteractable] =
    useState<WorldInteractable | null>(null);
  const [activeQuizInteractable, setActiveQuizInteractable] =
    useState<WorldInteractable | null>(null);
  const [tvChannels, setTvChannels] = useState<Record<string, number>>({});
  const [energy, setEnergy] = useState<number>(() => savedProgress?.energy ?? 72);
  const [energyFlashAt, setEnergyFlashAt] = useState<number>(0);
  const [heldItem, setHeldItem] = useState<HeldItemType | null>(null);
  const [diningOrder, setDiningOrder] = useState<DiningOrderState | null>(null);
  const [diningWaitSeconds, setDiningWaitSeconds] = useState<number>(0);
  const [hudNotice, setHudNotice] = useState<{
    id: number;
    text: string;
    tone: 'tv' | 'energy' | 'info';
  } | null>(null);
  const [liveWeather, setLiveWeather] = useState<CampusWeatherSnapshot>(
    () => loadCachedKienAnWeather() ?? createFallbackWeatherSnapshot()
  );
  const [weatherRefreshing, setWeatherRefreshing] = useState(false);
  const [kienAnClockLabel, setKienAnClockLabel] = useState(
    () => getKienAnLocalTime().label
  );
  const [visitedIds, setVisitedIds] = useState<Set<string>>(() =>
    savedProgress ? new Set(savedProgress.visitedIds) : loadStoredVisited()
  );
  const [userMemories, setUserMemories] =
    useState<Record<string, CampusMemory[]>>(loadStoredMemories);

  // Onboarding Quest Chain State (1..4 active, 5 completed)
  const [questStep, setQuestStep] = useState<QuestStep>(
    () => savedProgress?.questStep ?? 1
  );
  const [hasStudentCard, setHasStudentCard] = useState<boolean>(
    () => savedProgress?.hasStudentCard ?? false
  );
  const [justReceivedCard, setJustReceivedCard] = useState(false);
  const [questElapsedSeconds, setQuestElapsedSeconds] = useState(0);

  // Student activity & achievements
  const [purchasedItems, setPurchasedItems] = useState<HeldItemType[]>(
    () => savedProgress?.purchasedItems ?? []
  );
  const [totalPurchases, setTotalPurchases] = useState<number>(
    () => savedProgress?.totalPurchases ?? 0
  );
  const [workoutsCompleted, setWorkoutsCompleted] = useState<number>(
    () => savedProgress?.workoutsCompleted ?? 0
  );
  const [quizSolved, setQuizSolved] = useState<boolean>(
    () => savedProgress?.quizSolved ?? false
  );
  const [unlockedBadges, setUnlockedBadges] = useState<string[]>(
    () => savedProgress?.unlockedBadges ?? []
  );

  // Student Life Economy, Wearables, Daily Quests, Speed Buff, Track Race & Leaderboard
  const [coins, setCoins] = useState<number>(
    () => savedProgress?.coins ?? STARTING_COINS
  );
  const [repPoints, setRepPoints] = useState<number>(
    () => savedProgress?.repPoints ?? 0
  );
  const [goalsScored, setGoalsScored] = useState<number>(
    () => savedProgress?.goalsScored ?? 0
  );
  const [bestLapSec, setBestLapSec] = useState<number | null>(
    () => savedProgress?.bestLapSec ?? null
  );
  const [ownedAccessories, setOwnedAccessories] = useState<AccessoryType[]>(
    () => savedProgress?.ownedAccessories ?? ['none']
  );
  const [ownedBackpacks, setOwnedBackpacks] = useState<BackpackType[]>(
    () => savedProgress?.ownedBackpacks ?? ['classic', 'none']
  );
  const [ownedVehicles, setOwnedVehicles] = useState<VehicleType[]>(
    () => savedProgress?.ownedVehicles ?? ['foot']
  );
  const [nearbyBikeHostId, setNearbyBikeHostId] = useState<string | null>(null);
  const [ridingBikeHostId, setRidingBikeHostId] = useState<string | null>(null);
  const [dailyQuests, setDailyQuests] = useState<DailyQuestProgress>(() =>
    normalizeDailyQuests(savedProgress?.dailyQuests)
  );
  const [dailyStreak, setDailyStreak] = useState<DailyStreakProgress>(() =>
    normalizeDailyStreak(savedProgress?.dailyStreak)
  );
  const [dailyTreasure, setDailyTreasure] = useState<DailyTreasureProgress>(() =>
    normalizeDailyTreasure(savedProgress?.dailyTreasure)
  );
  const [dailyCheckinPhoto, setDailyCheckinPhoto] =
    useState<DailyCheckinPhotoProgress>(() =>
      normalizeDailyCheckinPhoto(savedProgress?.dailyCheckinPhoto)
    );
  const [nearbyCheckinSpotId, setNearbyCheckinSpotId] = useState<string | null>(
    null
  );
  const [photoFrame, setPhotoFrame] = useState<PhotoFrameStyle>('postcard_dhhp');
  const [discoveredSecrets, setDiscoveredSecrets] = useState<string[]>(
    () => savedProgress?.discoveredSecrets ?? []
  );
  const [webViewBannerDismissed, setWebViewBannerDismissed] = useState(false);
  const inAppWebView = useMemo(() => isInAppWebView(), []);
  const [foodBuffUntil, setFoodBuffUntil] = useState<number>(0);
  const [foodBuffSeconds, setFoodBuffSeconds] = useState<number>(0);
  const [leaderboardEntries, setLeaderboardEntries] = useState<LeaderboardEntry[]>(
    []
  );
  const [rewardsModalTab, setRewardsModalTab] = useState<RewardsModalTab | null>(
    null
  );
  const [trackRace, setTrackRace] = useState<{
    active: boolean;
    checkpointIdx: number;
    startedAt: number;
    elapsedSec: number;
  }>({
    active: false,
    checkpointIdx: 0,
    startedAt: 0,
    elapsedSec: 0,
  });

  // Photo Check-in Mode State
  const [photoMode, setPhotoMode] = useState(false);
  const [photoFlash, setPhotoFlash] = useState(false);
  const [capturedPhoto, setCapturedPhoto] = useState<CapturedPhotoData | null>(
    null
  );

  // Clean HUD / Kho Tiện Ích Visibility State
  const [hudHidden, setHudHidden] = useState(false);
  const [toolboxOpen, setToolboxOpen] = useState(false);
  const [showMinimap, setShowMinimap] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [showQuestPanel, setShowQuestPanel] = useState(true);
  const [showChatPanel, setShowChatPanel] = useState(true);
  const [showStatusPanel, setShowStatusPanel] = useState(true);
  const [recenterSeq, setRecenterSeq] = useState(0);

  // Guestbook, Emotes & Real-time Multiplayer Chat State
  const [nearbyGuestbookId, setNearbyGuestbookId] = useState<string | null>(null);
  const [activeGuestbookId, setActiveGuestbookId] = useState<string | null>(null);
  const [event2011Attendees, setEvent2011Attendees] = useState<EventRsvpEntry[]>(
    STARTER_EVENT_2011_ATTENDEES
  );
  const [localEmote, setLocalEmote] = useState<EmoteType | null>(null);
  const [chatFocusTrigger, setChatFocusTrigger] = useState(0);

  const [multiplayerStatus, setMultiplayerStatus] =
    useState<MultiplayerStatus>('offline');
  const [remotePlayers, setRemotePlayers] = useState<RemotePlayerState[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [localChatBubble, setLocalChatBubble] = useState<string | null>(null);
  const [footballHUD, setFootballHUD] = useState<FootballHUDState>({
    inStadium: false,
    nearBall: false,
    scoreRed: 0,
    scoreBlue: 0,
    lastTouchName: '',
    goalBanner: null,
  });
  const shootBallTriggerRef = useRef<(() => void) | null>(null);
  const resetMatchTriggerRef = useRef<(() => void) | null>(null);

  const [karaokeModalOpen, setKaraokeModalOpen] = useState(false);
  const [karaokeState, setKaraokeState] = useState<StadiumKaraokeState>(
    DEFAULT_KARAOKE_STATE
  );
  const [karaokePlaylistTracks, setKaraokePlaylistTracks] = useState<
    KaraokeTrackInfo[]
  >([]);
  const [karaokeAudioSnap, setKaraokeAudioSnap] =
    useState<KaraokeAudioSnapshot>(() => karaokeAudioEngine.getSnapshot());
  const [karaokeLocalMuted, setKaraokeLocalMuted] = useState(false);
  const [karaokeLocalVolume, setKaraokeLocalVolume] = useState(0.78);
  const [karaokeResolvingFull, setKaraokeResolvingFull] = useState(false);
  const karaokeResolveSeqRef = useRef(0);
  const karaokeTracksCacheRef = useRef<Map<string, KaraokeTrackInfo[]>>(new Map());
  const karaokeStateRef = useRef<StadiumKaraokeState>(karaokeState);
  karaokeStateRef.current = karaokeState;
  const hasHydratedRemoteKaraokeRef = useRef(false);
  const staleAdvanceGuardRef = useRef('');

  const playerPosRef = useRef(
    new THREE.Vector3(
      savedProgress?.playerPos?.[0] ?? PLAYER_SPAWN[0],
      savedProgress?.playerPos?.[1] ?? PLAYER_SPAWN[1],
      savedProgress?.playerPos?.[2] ?? PLAYER_SPAWN[2]
    )
  );
  const playerYawRef = useRef(Math.PI);
  const cameraYawRef = useRef(0);
  const teleportTargetRef = useRef<[number, number, number] | null>(null);
  const hasActiveSaveRef = useRef<boolean>(Boolean(savedProgress));
  const prevBadgesRef = useRef<Set<string>>(
    new Set(savedProgress?.unlockedBadges ?? [])
  );
  const sessionIdRef = useRef<string>(
    `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
  );
  const occupiedSeatIds = useMemo(() => {
    const set = new Set<string>([COUPLE_OCCUPIED_SEAT_ID]);
    for (let i = 0; i < remotePlayers.length; i++) {
      const sid = remotePlayers[i].seatId;
      if (sid) set.add(sid);
    }
    return set;
  }, [remotePlayers]);

  const localSeatId = seatedInteractable?.id ?? '';
  const localActivity: NonNullable<RemotePlayerState['activity']> = seatedInteractable
    ? seatedInteractable.kind === 'fitness_equipment'
      ? seatedInteractable.exerciseType ?? 'seated'
      : seatedInteractable.id.startsWith(BANH_DA_CUA_SEAT_PREFIX) &&
        diningOrder?.status === 'eating'
      ? 'eating'
      : 'seated'
    : 'idle';
  const localDiningDish: HeldItemType | null =
    seatedInteractable?.id.startsWith(BANH_DA_CUA_SEAT_PREFIX) &&
    diningOrder?.status === 'eating'
      ? diningOrder.dishId
      : null;

  const latestSyncMetaRef = useRef({
    name: profile.name,
    classGroup: profile.classGroup,
    gender: profile.gender,
    facultyId: profile.facultyId,
    outfit: profile.outfit,
    accessory: profile.accessory ?? 'none',
    backpack: profile.backpack ?? 'classic',
    vehicle: profile.vehicle ?? 'foot',
    ridingHostId: ridingBikeHostId ?? '',
    isFlying,
    seatId: localSeatId,
    activity: localActivity,
    heldItem,
    diningDish: localDiningDish,
  });
  latestSyncMetaRef.current = {
    name: profile.name,
    classGroup: profile.classGroup,
    gender: profile.gender,
    facultyId: profile.facultyId,
    outfit: profile.outfit,
    accessory: profile.accessory ?? 'none',
    backpack: profile.backpack ?? 'classic',
    vehicle: profile.vehicle ?? 'foot',
    ridingHostId: ridingBikeHostId ?? '',
    isFlying,
    seatId: localSeatId,
    activity: localActivity,
    heldItem,
    diningDish: localDiningDish,
  };
  const dailyQuestsRef = useRef(dailyQuests);
  dailyQuestsRef.current = dailyQuests;
  const dailyStreakRef = useRef(dailyStreak);
  dailyStreakRef.current = dailyStreak;
  const dailyTreasureRef = useRef(dailyTreasure);
  dailyTreasureRef.current = dailyTreasure;
  const dailyCheckinPhotoRef = useRef(dailyCheckinPhoto);
  dailyCheckinPhotoRef.current = dailyCheckinPhoto;
  const dailyTreasures = useMemo(
    () => getDailyTreasuresForDate(dailyTreasure.dateKey),
    [dailyTreasure.dateKey]
  );
  const nearbyCheckinSpot = useMemo(
    () =>
      nearbyCheckinSpotId
        ? CHECKIN_SPOT_BY_ID.get(nearbyCheckinSpotId) ?? null
        : null,
    [nearbyCheckinSpotId]
  );
  const discoveredSecretsRef = useRef(discoveredSecrets);
  discoveredSecretsRef.current = discoveredSecrets;
  const trackRaceRef = useRef(trackRace);
  trackRaceRef.current = trackRace;
  const awardedGoalIdsRef = useRef<Set<string>>(new Set());
  const lastAttendanceAwardRef = useRef<number>(0);
  const lastQuizAwardRef = useRef<number>(0);
  const lastWorkoutAwardRef = useRef<number>(0);
  const lastChatSentAtRef = useRef<number>(0);
  const localBubbleTimerRef = useRef<number | null>(null);
  const localEmoteTimerRef = useRef<number | null>(null);
  const captureScreenshotRef = useRef<(() => string | null) | null>(null);
  const touchInputRef = useRef<TouchInputState>({
    moveX: 0,
    moveY: 0,
    sprint: false,
    jump: false,
    flyUp: false,
    flyDown: false,
  });
  const touchLookDeltaRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const heldItemTimerRef = useRef<number | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const photoCaptureTimerRef = useRef<number | null>(null);
  const photoRestoreTimerRef = useRef<number | null>(null);
  const questStartMsRef = useRef<number | null>(null);
  const claimedOfficeBuildingsRef = useRef<Set<string>>(new Set());
  const officePrintStepRef = useRef<number>(0);

  const showTouchControls = useShowTouchControls(settings.touchControlsMode);

  const resolvedWeather = useMemo(
    () =>
      resolveCampusWeather(
        liveWeather,
        settings.weatherMode ?? 'auto',
        kienAnClockLabel
      ),
    [liveWeather, settings.weatherMode, kienAnClockLabel]
  );

  // Sync real-time weather for 175 Phan Đăng Lưu, Kiến An, Hải Phòng (2-min server broadcast + SSE)
  useEffect(() => {
    let cancelled = false;
    const syncWeather = async (force = false) => {
      try {
        const next = await fetchKienAnWeather(force);
        if (!cancelled) {
          setLiveWeather(next);
          setKienAnClockLabel(getKienAnLocalTime().label);
        }
      } catch {
        // Fallback already handled inside fetchKienAnWeather
      }
    };

    const unsubscribeStream = subscribeKienAnWeatherStream((snapshot) => {
      if (!cancelled) {
        setLiveWeather(snapshot);
        setKienAnClockLabel(getKienAnLocalTime().label);
      }
    });

    syncWeather(false);

    const weatherInterval = window.setInterval(() => {
      syncWeather(false);
    }, WEATHER_REFRESH_INTERVAL_MS);

    const clockInterval = window.setInterval(() => {
      setKienAnClockLabel(getKienAnLocalTime().label);
    }, 30_000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        setKienAnClockLabel(getKienAnLocalTime().label);
        void syncWeather(false);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      unsubscribeStream();
      document.removeEventListener('visibilitychange', handleVisibility);
      window.clearInterval(weatherInterval);
      window.clearInterval(clockInterval);
    };
  }, []);

  const isInWorldSession = gamePhase !== 'start' && !isCreatingCard;
  const playerVoice = usePlayerVoiceChat({
    enabled: isInWorldSession,
    multiplayerStatus,
    sessionId: sessionIdRef.current,
    playerName: profile.name,
    classGroup: profile.classGroup ?? '',
    playerPosRef,
    remotePlayers,
  });
  const ambientZone: AmbientZone = footballHUD.inStadium
    ? 'stadium'
    : interiorLocation.buildingId !== null
    ? 'indoor'
    : 'outdoor';

  // Ambient campus Lo-fi + breeze + bird + real-time rain soundscape
  useEffect(() => {
    updateAmbientAudio(
      settings.soundEnabled,
      gamePhase === 'playing' && !isCreatingCard,
      ambientZone,
      {
        rainIntensity: resolvedWeather.rainIntensity,
        isNight: !resolvedWeather.isDay,
      }
    );
  }, [
    ambientZone,
    gamePhase,
    isCreatingCard,
    resolvedWeather.isDay,
    resolvedWeather.rainIntensity,
    settings.soundEnabled,
  ]);

  // Unlock Web Audio & Stadium Speaker smoothly on user tap / touch / keydown
  useEffect(() => {
    if (!settings.soundEnabled) return;
    const unlock = () => {
      resumeAudioOnGesture(true);
      karaokeAudioEngine.unlockIfNeededOnGesture();
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('touchstart', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [settings.soundEnabled]);

  useEffect(() => {
    return () => {
      updateAmbientAudio(false, false, 'outdoor');
      if (localBubbleTimerRef.current !== null) {
        window.clearTimeout(localBubbleTimerRef.current);
      }
      if (localEmoteTimerRef.current !== null) {
        window.clearTimeout(localEmoteTimerRef.current);
      }
      multiplayerClient.disconnect();
    };
  }, []);

  // Connect / Disconnect Firebase Realtime Database multiplayer session
  useEffect(() => {
    if (!isInWorldSession) {
      multiplayerClient.disconnect();
      setMultiplayerStatus('offline');
      setRemotePlayers([]);
      return;
    }

    const pos = playerPosRef.current;
    const meta = latestSyncMetaRef.current;
    void multiplayerClient.connect(
      sessionIdRef.current,
      {
        name: meta.name,
        classGroup: meta.classGroup,
        gender: meta.gender,
        facultyId: meta.facultyId,
        outfit: meta.outfit,
        accessory: meta.accessory,
        backpack: meta.backpack,
        vehicle: meta.vehicle,
        ridingHostId: meta.ridingHostId,
        x: pos.x,
        y: pos.y,
        z: pos.z,
        yaw: playerYawRef.current,
        isFlying: meta.isFlying,
        seatId: meta.seatId,
        activity: meta.activity,
        heldItem: meta.heldItem,
        diningDish: meta.diningDish,
      },
      {
        onStatusChange: setMultiplayerStatus,
        onRemotePlayersChange: setRemotePlayers,
        onChatMessagesChange: (msgs) => {
          setChatMessages((prev) => {
            if (msgs.length === 0) {
              const locals = prev.filter((m) => m.isLocalOnly);
              return locals.length > 0 ? locals.slice(-35) : [];
            }
            return msgs;
          });
        },
      }
    );

    const syncInterval = window.setInterval(() => {
      const p = playerPosRef.current;
      const m = latestSyncMetaRef.current;
      multiplayerClient.syncLocalPlayer({
        name: m.name,
        classGroup: m.classGroup,
        gender: m.gender,
        facultyId: m.facultyId,
        outfit: m.outfit,
        accessory: m.accessory,
        backpack: m.backpack,
        vehicle: m.vehicle,
        ridingHostId: m.ridingHostId,
        x: p.x,
        y: p.y,
        z: p.z,
        yaw: playerYawRef.current,
        isFlying: m.isFlying,
        seatId: m.seatId,
        activity: m.activity,
        heldItem: m.heldItem,
        diningDish: m.diningDish,
      });
    }, 100);

    return () => {
      window.clearInterval(syncInterval);
      multiplayerClient.disconnect();
    };
  }, [isInWorldSession]);

  // Immediate sync when outfit, accessory, backpack, vehicle, ridingHostId, gender, name, classGroup, faculty, seat/workout, food, or flight state changes
  useEffect(() => {
    if (!isInWorldSession) return;
    const p = playerPosRef.current;
    multiplayerClient.syncLocalPlayer({
      name: profile.name,
      classGroup: profile.classGroup,
      gender: profile.gender,
      facultyId: profile.facultyId,
      outfit: profile.outfit,
      accessory: profile.accessory ?? 'none',
      backpack: profile.backpack ?? 'classic',
      vehicle: profile.vehicle ?? 'foot',
      ridingHostId: ridingBikeHostId ?? '',
      x: p.x,
      y: p.y,
      z: p.z,
      yaw: playerYawRef.current,
      isFlying,
      seatId: localSeatId,
      activity: localActivity,
      heldItem,
      diningDish: localDiningDish,
    });
  }, [
    heldItem,
    isFlying,
    isInWorldSession,
    localActivity,
    localDiningDish,
    localSeatId,
    profile.accessory,
    profile.backpack,
    profile.classGroup,
    profile.facultyId,
    profile.gender,
    profile.name,
    profile.outfit,
    profile.vehicle,
    ridingBikeHostId,
  ]);

  // Subscribe & publish Live Server Leaderboard
  useEffect(() => {
    if (!isInWorldSession) return;
    return multiplayerClient.subscribeLeaderboard(setLeaderboardEntries);
  }, [isInWorldSession, multiplayerStatus]);

  // Subscribe to 20/11 Event Billboard RSVP attendees
  useEffect(() => {
    if (!isInWorldSession) return;
    return multiplayerClient.subscribeEventRsvp(
      EVENT_2011_ID,
      setEvent2011Attendees
    );
  }, [isInWorldSession, multiplayerStatus]);

  useEffect(() => {
    if (!isInWorldSession || isCreatingCard) return;
    const timer = window.setTimeout(() => {
      void multiplayerClient.publishLeaderboardEntry({
        studentId: profile.studentId,
        name: profile.name,
        classGroup: profile.classGroup,
        facultyId: profile.facultyId,
        repPoints,
        goalsScored,
        bestLapSec,
      });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [
    bestLapSec,
    goalsScored,
    isCreatingCard,
    isInWorldSession,
    multiplayerStatus,
    profile.classGroup,
    profile.facultyId,
    profile.name,
    profile.studentId,
    repPoints,
  ]);

  const nearbyLandmark = useMemo(
    () => LANDMARKS.find((l) => l.id === nearbyLandmarkId) ?? null,
    [nearbyLandmarkId]
  );

  const nearbyNpc = useMemo(
    () => CAMPUS_NPCS.find((n) => n.id === nearbyNpcId) ?? null,
    [nearbyNpcId]
  );

  const nearbyGuestbook = useMemo(
    () => GUESTBOOK_HOTSPOTS.find((g) => g.id === nearbyGuestbookId) ?? null,
    [nearbyGuestbookId]
  );

  const activeGuestbook = useMemo(
    () => GUESTBOOK_HOTSPOTS.find((g) => g.id === activeGuestbookId) ?? null,
    [activeGuestbookId]
  );

  const nearbyInteractable = useMemo(
    () =>
      nearbyInteractableId
        ? INTERACTABLE_BY_ID.get(nearbyInteractableId) ?? null
        : null,
    [nearbyInteractableId]
  );

  const nearbyBikeHost = useMemo(() => {
    if (!nearbyBikeHostId) return null;
    const candidate = remotePlayers.find((p) => p.id === nearbyBikeHostId);
    if (!candidate) return null;
    return isHostEligibleForBikeRide(candidate, remotePlayers) ? candidate : null;
  }, [nearbyBikeHostId, remotePlayers]);

  const ridingBikeHost = useMemo(
    () =>
      ridingBikeHostId
        ? remotePlayers.find((p) => p.id === ridingBikeHostId) ?? null
        : null,
    [remotePlayers, ridingBikeHostId]
  );

  const inspectingLandmark = useMemo(
    () => LANDMARKS.find((l) => l.id === inspectingId) ?? null,
    [inspectingId]
  );

  const chattingNpc = useMemo(
    () => CAMPUS_NPCS.find((n) => n.id === chattingNpcId) ?? null,
    [chattingNpcId]
  );

  const showNotice = useCallback(
    (text: string, tone: 'tv' | 'energy' | 'info' = 'info') => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
      setHudNotice({ id: Date.now(), text, tone });
      noticeTimerRef.current = window.setTimeout(() => {
        setHudNotice(null);
        noticeTimerRef.current = null;
      }, 4200);
    },
    []
  );

  // Subscribe & sync Stadium Karaoke Speaker across multiplayer + 3D spatial audio
  useEffect(() => {
    karaokeAudioEngine.setServerClock(() => multiplayerClient.getServerNow());
    const unsubAudio = karaokeAudioEngine.subscribe(setKaraokeAudioSnap);
    return () => {
      unsubAudio();
      karaokeAudioEngine.setServerClock(null);
      karaokeAudioEngine.stopAndClear();
    };
  }, []);

  useEffect(() => {
    if (!isInWorldSession) {
      hasHydratedRemoteKaraokeRef.current = false;
      karaokeAudioEngine.stopAndClear();
      return;
    }
    return multiplayerClient.subscribeStadiumKaraoke((incoming) => {
      if (!incoming) return;
      const prev = karaokeStateRef.current;

      // Guard against stale out-of-order updates once hydrated
      if (hasHydratedRemoteKaraokeRef.current) {
        const prevSeq = prev.seq ?? 0;
        const nextSeq = incoming.seq ?? 0;
        if (
          nextSeq > 0 &&
          prevSeq > 0 &&
          nextSeq < prevSeq &&
          incoming.updatedAt < prev.updatedAt
        ) {
          return;
        }
      }

      const wasHydrated = hasHydratedRemoteKaraokeRef.current;
      hasHydratedRemoteKaraokeRef.current = true;
      karaokeStateRef.current = incoming;
      setKaraokeState(incoming);

      // Instant regional feedback for players currently inside the Stadium acoustic region
      const pos = playerPosRef.current;
      const localInRegion = isPositionInStadiumKaraokeRegion(pos.x, pos.z);
      const isRemoteMutation =
        wasHydrated &&
        Boolean(incoming.djId) &&
        incoming.djId !== sessionIdRef.current &&
        incoming.updatedAt !== prev.updatedAt;

      if (localInRegion && isRemoteMutation) {
        if (incoming.trackId !== prev.trackId) {
          showNotice(
            `🎧 ${incoming.djName} vừa đổi bài Loa SVĐ: ${incoming.title} - ${incoming.artist}`,
            'info'
          );
        } else if (incoming.isPlaying !== prev.isPlaying) {
          showNotice(
            incoming.isPlaying
              ? `▶ ${incoming.djName} vừa tiếp tục phát Loa SVĐ`
              : `⏸ ${incoming.djName} vừa tạm dừng Loa SVĐ (${formatSecondsClock(
                  incoming.pausedPositionSec ?? 0
                )})`,
            'info'
          );
        } else if (
          incoming.lastAction === 'seek' &&
          Math.abs(incoming.startedAt - prev.startedAt) > 1500
        ) {
          const seekTargetSec = Math.max(
            0,
            (multiplayerClient.getServerNow() - incoming.startedAt) / 1000
          );
          showNotice(
            `⏩ ${incoming.djName} vừa tua Loa SVĐ đến ${formatSecondsClock(
              seekTargetSec
            )}`,
            'info'
          );
        }
      }
    });
  }, [isInWorldSession, multiplayerStatus, showNotice]);

  useEffect(() => {
    const shouldPlay =
      isInWorldSession &&
      karaokeState.isPlaying &&
      karaokeState.playbackMode === 'speaker';
    karaokeAudioEngine.syncPlayback({
      trackKey: `${karaokeState.trackId}:${karaokeState.audioVariant ?? 'vocal'}`,
      youtubeIds: karaokeState.youtubeIds ?? [],
      previewUrl: karaokeState.previewUrl,
      durationMs: karaokeState.durationMs || 200_000,
      startedAt: karaokeState.startedAt || 0,
      pausedPositionSec: karaokeState.pausedPositionSec ?? 0,
      shouldPlay,
    });
  }, [
    isInWorldSession,
    karaokeState.audioVariant,
    karaokeState.durationMs,
    karaokeState.isPlaying,
    karaokeState.pausedPositionSec,
    karaokeState.playbackMode,
    karaokeState.previewUrl,
    karaokeState.startedAt,
    karaokeState.trackId,
    karaokeState.youtubeIds,
  ]);

  // Auto-resolve full-length YouTube IDs if incoming state has empty youtubeIds
  useEffect(() => {
    if (
      !isInWorldSession ||
      !karaokeState.isPlaying ||
      karaokeState.playbackMode !== 'speaker'
    ) {
      return;
    }
    if (karaokeState.youtubeIds && karaokeState.youtubeIds.length > 0) {
      return;
    }
    let cancelled = false;
    setKaraokeResolvingFull(true);
    fetchFullTrackYoutubeIds({
      trackId: karaokeState.trackId,
      title: karaokeState.title,
      artist: karaokeState.artist,
      durationMs: karaokeState.durationMs || 200_000,
      variant: 'vocal',
    })
      .then((res) => {
        if (cancelled || res.youtubeIds.length === 0) return;
        const prev = karaokeStateRef.current;
        if (prev.trackId !== karaokeState.trackId) return;
        if (prev.youtubeIds && prev.youtubeIds.length > 0) return;

        const updated: StadiumKaraokeState = {
          ...prev,
          youtubeIds: res.youtubeIds,
          durationMs:
            res.durationSec > 40 ? res.durationSec * 1000 : prev.durationMs,
          seq: (prev.seq ?? 0) + 1,
          updatedAt: multiplayerClient.getServerNow(),
        };
        karaokeStateRef.current = updated;
        setKaraokeState(updated);

        const djStillOnline =
          Boolean(prev.djId) &&
          (prev.djId === sessionIdRef.current ||
            remotePlayers.some((p) => p.id === prev.djId));
        if (prev.djId === sessionIdRef.current || !djStillOnline) {
          multiplayerClient.publishStadiumKaraoke(updated);
        }
      })
      .finally(() => {
        if (!cancelled) setKaraokeResolvingFull(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    isInWorldSession,
    karaokeState.artist,
    karaokeState.audioVariant,
    karaokeState.durationMs,
    karaokeState.isPlaying,
    karaokeState.playbackMode,
    karaokeState.title,
    karaokeState.trackId,
    karaokeState.youtubeIds,
    remotePlayers,
  ]);

  useEffect(() => {
    if (!isInWorldSession) return;
    const tick = () => {
      const p = playerPosRef.current;
      karaokeAudioEngine.updateSpatialPosition(
        p.x,
        p.y,
        p.z,
        settings.soundEnabled
      );
      // Close speaker control modal automatically if player walks away from the physical speaker
      const spkDist = Math.hypot(
        p.x - KARAOKE_SPEAKER_POS[0],
        p.y - KARAOKE_SPEAKER_POS[1],
        p.z - KARAOKE_SPEAKER_POS[2]
      );
      if (spkDist > 4.2) {
        setKaraokeModalOpen((open) => (open ? false : open));
      }
    };
    tick();
    const id = window.setInterval(tick, 140);
    return () => window.clearInterval(id);
  }, [isInWorldSession, settings.soundEnabled]);

  const regionalKaraokeListenerCount = useMemo(() => {
    let count = footballHUD.inStadium ? 1 : 0;
    for (let i = 0; i < remotePlayers.length; i++) {
      const rp = remotePlayers[i];
      if (isPositionInStadiumKaraokeRegion(rp.x, rp.z)) {
        count += 1;
      }
    }
    return count;
  }, [footballHUD.inStadium, remotePlayers]);

  const handleTracksLoaded = useCallback(
    (playlistId: string, _title: string, tracks: KaraokeTrackInfo[]) => {
      karaokeTracksCacheRef.current.set(playlistId, tracks);
      setKaraokePlaylistTracks(tracks);
    },
    []
  );

  const publishKaraokeState = useCallback((next: StadiumKaraokeState) => {
    hasHydratedRemoteKaraokeRef.current = true;
    karaokeStateRef.current = next;
    setKaraokeState(next);
    multiplayerClient.publishStadiumKaraoke(next);
  }, []);

  const activateFullKaraokeTrack = useCallback(
    async (
      track: KaraokeTrackInfo,
      playlistId: string,
      playlistTitle: string,
      variant: 'vocal' | 'karaoke',
      announce = true
    ) => {
      karaokeAudioEngine.primeGesture();
      const reqId = ++karaokeResolveSeqRef.current;
      const prewarmedIds =
        variant === 'vocal' && track.youtubeIds && track.youtubeIds.length > 0
          ? track.youtubeIds
          : [];

      const nowServer = multiplayerClient.getServerNow();
      const nextSeq = (karaokeStateRef.current.seq ?? 0) + 1;
      const initialState: StadiumKaraokeState = {
        playlistId,
        playlistTitle,
        trackId: track.trackId,
        uri: track.uri,
        title: track.title,
        artist: track.artist,
        durationMs: track.durationMs || 200_000,
        youtubeIds: prewarmedIds,
        audioVariant: variant,
        previewUrl: track.previewUrl,
        spotifyUrl: track.spotifyUrl,
        coverUrl: track.coverUrl,
        isPlaying: true,
        startedAt: nowServer,
        pausedPositionSec: 0,
        seq: nextSeq,
        lastAction: variant !== (karaokeStateRef.current.audioVariant ?? 'vocal') &&
          track.trackId === karaokeStateRef.current.trackId
          ? 'variant'
          : 'track',
        djName: profile.name,
        djId: sessionIdRef.current,
        updatedAt: nowServer,
        playbackMode: 'speaker',
        embedUri: track.uri,
      };
      publishKaraokeState(initialState);

      if (announce) {
        showNotice(
          `🎵 Phát trọn bài trên Loa SVĐ: ${track.title} - ${track.artist}`,
          'info'
        );
      }

      if (prewarmedIds.length > 0) {
        setKaraokeResolvingFull(false);
        return;
      }

      setKaraokeResolvingFull(true);
      try {
        const resolved = await fetchFullTrackYoutubeIds({
          trackId: track.trackId,
          title: track.title,
          artist: track.artist,
          durationMs: track.durationMs || 200_000,
          variant,
        });
        if (reqId !== karaokeResolveSeqRef.current) return;
        if (resolved.youtubeIds.length > 0) {
          if (variant === 'vocal') {
            track.youtubeIds = resolved.youtubeIds;
          }
          const resolvedServerNow = multiplayerClient.getServerNow();
          const cur = karaokeStateRef.current;
          const finalState: StadiumKaraokeState = {
            ...cur,
            trackId: track.trackId,
            youtubeIds: resolved.youtubeIds,
            durationMs:
              resolved.durationSec > 40
                ? resolved.durationSec * 1000
                : track.durationMs || 200_000,
            audioVariant: variant,
            isPlaying: true,
            startedAt: resolvedServerNow,
            pausedPositionSec: 0,
            seq: (cur.seq ?? nextSeq) + 1,
            lastAction: initialState.lastAction,
            updatedAt: resolvedServerNow,
          };
          publishKaraokeState(finalState);
        }
      } finally {
        if (reqId === karaokeResolveSeqRef.current) {
          setKaraokeResolvingFull(false);
        }
      }
    },
    [profile.name, publishKaraokeState, showNotice]
  );

  const handleSelectKaraokeTrack = useCallback(
    (track: KaraokeTrackInfo, playlistId: string, playlistTitle: string) => {
      void activateFullKaraokeTrack(
        track,
        playlistId,
        playlistTitle,
        'vocal',
        true
      );
    },
    [activateFullKaraokeTrack]
  );

  const stepKaraokeTrack = useCallback(
    async (delta: 1 | -1, reason: 'manual' | 'auto' = 'manual') => {
      const cur = karaokeStateRef.current;
      let list = karaokeTracksCacheRef.current.get(cur.playlistId);
      if (!list || list.length === 0) {
        try {
          const loaded = await fetchSpotifyPlaylistTracks(cur.playlistId);
          list = loaded.tracks;
        } catch {
          list = getBuiltInSpotifyPlaylist(cur.playlistId).tracks;
        }
        if (!list || list.length === 0) {
          list = getBuiltInSpotifyPlaylist(cur.playlistId).tracks;
        }
        if (list.length > 0) {
          karaokeTracksCacheRef.current.set(cur.playlistId, list);
          setKaraokePlaylistTracks(list);
        }
      }
      if (!list || list.length === 0) return;
      const idx = list.findIndex((t) => t.trackId === cur.trackId);
      const nextIdx =
        idx < 0 ? 0 : (idx + delta + list.length) % list.length;
      const picked = list[nextIdx];
      await activateFullKaraokeTrack(
        picked,
        cur.playlistId,
        cur.playlistTitle,
        'vocal',
        false
      );
      if (
        reason === 'auto' &&
        isPositionInStadiumKaraokeRegion(
          playerPosRef.current.x,
          playerPosRef.current.z
        )
      ) {
        showNotice(
          `⏭ Hết bài · Tự động chuyển bài: ${picked.title} - ${picked.artist}`,
          'info'
        );
      }
    },
    [activateFullKaraokeTrack, showNotice]
  );

  const isLocalStadiumKaraokeLeader = useCallback(
    (cur: StadiumKaraokeState): boolean => {
      const localPos = playerPosRef.current;
      const localInStadium = isPositionInStadiumKaraokeRegion(
        localPos.x,
        localPos.z
      );
      const remoteInStadiumIds = remotePlayers
        .filter((p) => isPositionInStadiumKaraokeRegion(p.x, p.z))
        .map((p) => p.id);

      if (!localInStadium) {
        return remoteInStadiumIds.length === 0 && cur.djId === sessionIdRef.current;
      }

      if (cur.djId === sessionIdRef.current) return true;
      if (cur.djId && remoteInStadiumIds.includes(cur.djId)) {
        return false;
      }

      const regionalIds = [sessionIdRef.current, ...remoteInStadiumIds].sort();
      return regionalIds[0] === sessionIdRef.current;
    },
    [remotePlayers]
  );

  useEffect(() => {
    karaokeAudioEngine.setOnEnded(() => {
      const cur = karaokeStateRef.current;
      if (!cur.isPlaying || cur.playbackMode !== 'speaker') return;
      if (isLocalStadiumKaraokeLeader(cur)) {
        const key = `${cur.trackId}:${cur.startedAt}`;
        if (staleAdvanceGuardRef.current === key) return;
        staleAdvanceGuardRef.current = key;
        void stepKaraokeTrack(1, 'auto');
      }
    });
    return () => {
      karaokeAudioEngine.setOnEnded(null);
    };
  }, [isLocalStadiumKaraokeLeader, stepKaraokeTrack]);

  // Auto-advance seamlessly on authoritative song end (also handles muted/backgrounded tabs or re-entry after track finished)
  useEffect(() => {
    if (!isInWorldSession) return;
    const checkStaleSong = () => {
      const cur = karaokeStateRef.current;
      if (!cur.isPlaying || cur.playbackMode !== 'speaker' || cur.startedAt <= 0) {
        return;
      }
      const snap = karaokeAudioEngine.getSnapshot();
      const metaDurMs = Math.max(60_000, cur.durationMs || 200_000);
      const effectiveDurMs = snap.isPlayingAudio
        ? Math.max(metaDurMs, Math.round((snap.durationSec || 0) * 1000))
        : metaDurMs;
      const elapsedMs = multiplayerClient.getServerNow() - cur.startedAt;
      const staleKey = `${cur.trackId}:${cur.startedAt}`;
      if (
        elapsedMs >= effectiveDurMs + 1500 &&
        staleAdvanceGuardRef.current !== staleKey &&
        isLocalStadiumKaraokeLeader(cur)
      ) {
        staleAdvanceGuardRef.current = staleKey;
        void stepKaraokeTrack(1, 'auto');
      }
    };
    checkStaleSong();
    const timerId = window.setInterval(checkStaleSong, 1500);
    return () => window.clearInterval(timerId);
  }, [
    isInWorldSession,
    isLocalStadiumKaraokeLeader,
    stepKaraokeTrack,
  ]);

  const handleToggleKaraokePlay = useCallback(async () => {
    karaokeAudioEngine.primeGesture();
    const cur = karaokeStateRef.current;
    if (!cur.isPlaying && (!cur.youtubeIds || cur.youtubeIds.length === 0)) {
      await activateFullKaraokeTrack(
        {
          trackId: cur.trackId,
          uri: cur.uri,
          title: cur.title,
          artist: cur.artist,
          durationMs: cur.durationMs,
          previewUrl: cur.previewUrl,
          spotifyUrl: cur.spotifyUrl,
          coverUrl: cur.coverUrl,
        },
        cur.playlistId,
        cur.playlistTitle,
        'vocal',
        false
      );
      return;
    }
    const serverNow = multiplayerClient.getServerNow();
    const nextPlaying = !cur.isPlaying;
    const snapSec = karaokeAudioEngine.getSnapshot().currentTimeSec;
    const maxDurSec = Math.max(30, (cur.durationMs || 200_000) / 1000);
    const liveElapsedSec =
      cur.startedAt > 0
        ? Math.max(0, Math.min(maxDurSec, (serverNow - cur.startedAt) / 1000))
        : 0;
    const effectivePositionSec = nextPlaying
      ? Math.max(0, Math.min(maxDurSec - 1, cur.pausedPositionSec ?? snapSec ?? 0))
      : Math.max(0, Math.min(maxDurSec - 0.5, snapSec > 0.2 ? snapSec : liveElapsedSec));
    const resumedStartedAt = nextPlaying
      ? Math.round(serverNow - effectivePositionSec * 1000)
      : cur.startedAt;

    publishKaraokeState({
      ...cur,
      isPlaying: nextPlaying,
      startedAt: resumedStartedAt,
      pausedPositionSec: Number(effectivePositionSec.toFixed(2)),
      seq: (cur.seq ?? 0) + 1,
      lastAction: nextPlaying ? 'play' : 'pause',
      djName: profile.name,
      djId: sessionIdRef.current,
      updatedAt: serverNow,
      playbackMode: 'speaker',
    });
  }, [activateFullKaraokeTrack, profile.name, publishKaraokeState]);

  useEffect(() => {
    return () => {
      if (heldItemTimerRef.current !== null) {
        window.clearTimeout(heldItemTimerRef.current);
      }
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
      if (photoCaptureTimerRef.current !== null) {
        window.clearTimeout(photoCaptureTimerRef.current);
      }
      if (photoRestoreTimerRef.current !== null) {
        window.clearTimeout(photoRestoreTimerRef.current);
      }
    };
  }, []);

  const grantReward = useCallback(
    ({
      coins: addCoins,
      rep,
      notice,
      dailyKey,
    }: {
      coins: number;
      rep: number;
      notice?: string;
      dailyKey?: DailyQuestId;
    }) => {
      let bonusCoins = 0;
      let bonusRep = 0;
      let completedQuestTitle: string | null = null;

      if (dailyKey) {
        const current = normalizeDailyQuests(dailyQuestsRef.current);
        const alreadyDone =
          dailyKey === 'daily_eat'
            ? current.eatDone
            : dailyKey === 'daily_study'
            ? current.studyDone
            : current.sportDone;
        if (!alreadyDone) {
          const def = DAILY_QUEST_DEFS.find((d) => d.id === dailyKey);
          if (def) {
            bonusCoins = def.rewardCoins;
            bonusRep = def.rewardRep;
            completedQuestTitle = def.title;
          }
          const updated: DailyQuestProgress = {
            ...current,
            dateKey: getTodayDateKey(),
            eatDone: current.eatDone || dailyKey === 'daily_eat',
            studyDone: current.studyDone || dailyKey === 'daily_study',
            sportDone: current.sportDone || dailyKey === 'daily_sport',
          };
          dailyQuestsRef.current = updated;
          setDailyQuests(updated);
        }
      }

      const totalCoins = addCoins + bonusCoins;
      const totalRep = rep + bonusRep;
      if (totalCoins !== 0) {
        setCoins((c) => Math.max(0, c + totalCoins));
      }
      if (totalRep > 0) {
        setRepPoints((r) => r + totalRep);
      }

      if (completedQuestTitle) {
        playQuestCompleteDing(settings.soundEnabled);
        showNotice(
          `Xong NV Ngày "${completedQuestTitle}"! +${totalCoins} Xu, +${totalRep} ĐRL`,
          'energy'
        );
      } else if (notice) {
        showNotice(notice, 'energy');
      }
    },
    [settings.soundEnabled, showNotice]
  );

  const handleDiscoverCouple = useCallback(
    (coupleId: string, label: string) => {
      if (gamePhase !== 'playing') return;
      playSurprisePop(settings.soundEnabled);
      if (discoveredSecretsRef.current.includes(coupleId)) {
        return;
      }
      const next = [...discoveredSecretsRef.current, coupleId];
      discoveredSecretsRef.current = next;
      setDiscoveredSecrets(next);
      grantReward({
        coins: 25,
        rep: 2,
        notice: `Khám phá bí mật: ${label}! +25 Xu, +2 ĐRL`,
      });
    },
    [gamePhase, grantReward, settings.soundEnabled]
  );

  const handleClaimDailyStreak = useCallback(() => {
    const todayKey = getTodayDateKey();
    const res = claimDailyStreak(dailyStreakRef.current, todayKey);
    if (!res.claimed) {
      playUiClick(settings.soundEnabled);
      showNotice('Bạn đã điểm danh nhận quà hôm nay rồi!', 'info');
      return;
    }
    dailyStreakRef.current = res.nextStreak;
    setDailyStreak(res.nextStreak);
    playQuestCompleteDing(settings.soundEnabled, res.nextStreak.currentStreak >= 7);
    grantReward({
      coins: res.reward.coins,
      rep: res.reward.rep,
      notice: `Điểm danh Ngày ${res.reward.day}/7 thành công! +${res.reward.coins} Xu, +${res.reward.rep} ĐRL`,
    });
  }, [grantReward, settings.soundEnabled, showNotice]);

  const handleCollectTreasure = useCallback(
    (spot: DailyTreasureSpot) => {
      if (gamePhase !== 'playing') return;
      const todayKey = getTodayDateKey();
      const current = normalizeDailyTreasure(dailyTreasureRef.current, todayKey);
      if (current.collectedIds.includes(spot.id)) return;

      const todaysList = getDailyTreasuresForDate(todayKey);
      const nextCollected = [...current.collectedIds, spot.id];
      const nextProgress: DailyTreasureProgress = {
        dateKey: todayKey,
        collectedIds: nextCollected,
      };
      dailyTreasureRef.current = nextProgress;
      setDailyTreasure(nextProgress);

      const foundCount = todaysList.filter((t) =>
        nextCollected.includes(t.id)
      ).length;
      const allFound = foundCount >= todaysList.length;

      playTreasureCollectSound(settings.soundEnabled, allFound);
      grantReward({
        coins: TREASURE_REWARD_COINS + (allFound ? TREASURE_ALL_BONUS_COINS : 0),
        rep: TREASURE_REWARD_REP + (allFound ? TREASURE_ALL_BONUS_REP : 0),
        notice: allFound
          ? `Tìm đủ ${todaysList.length}/${todaysList.length} Kho báu hôm nay! +${
              TREASURE_REWARD_COINS + TREASURE_ALL_BONUS_COINS
            } Xu, +${TREASURE_REWARD_REP + TREASURE_ALL_BONUS_REP} ĐRL`
          : `Nhặt ${spot.label} (${foundCount}/${todaysList.length})! +${TREASURE_REWARD_COINS} Xu, +${TREASURE_REWARD_REP} ĐRL`,
      });
    },
    [gamePhase, grantReward, settings.soundEnabled]
  );

  useEffect(() => {
    if (foodBuffUntil <= Date.now()) {
      setFoodBuffSeconds(0);
      return;
    }
    const tick = () => {
      const rem = Math.max(0, Math.ceil((foodBuffUntil - Date.now()) / 1000));
      setFoodBuffSeconds(rem);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [foodBuffUntil]);

  useEffect(() => {
    if (!trackRace.active) return;
    const id = window.setInterval(() => {
      setTrackRace((prev) =>
        prev.active
          ? {
              ...prev,
              elapsedSec: Math.max(0, (Date.now() - prev.startedAt) / 1000),
            }
          : prev
      );
    }, 100);
    return () => window.clearInterval(id);
  }, [trackRace.active]);

  // Award Coins + DRL when local player scores a goal in SVĐ
  useEffect(() => {
    const banner = footballHUD.goalBanner;
    if (!banner) return;
    if (banner.scorerId !== sessionIdRef.current) return;
    if (awardedGoalIdsRef.current.has(banner.id)) return;
    awardedGoalIdsRef.current.add(banner.id);
    setGoalsScored((g) => g + 1);
    playQuestCompleteDing(settings.soundEnabled);
    grantReward({
      coins: 25,
      rep: 10,
      notice: '⚽ Ghi bàn tuyệt đẹp tại SVĐ! +25 Xu, +10 ĐRL',
      dailyKey: 'daily_sport',
    });
  }, [footballHUD.goalBanner, grantReward, settings.soundEnabled]);

  useEffect(() => {
    if (!seatedInteractable || gamePhase !== 'playing') return;
    const rate = seatedInteractable.kind === 'fitness_equipment' ? 4 : 3;
    const interval = window.setInterval(() => {
      setEnergy((prev) => Math.min(100, prev + rate));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [gamePhase, seatedInteractable]);

  // 10s Lecture Hall / Library Seat Attendance Reward
  useEffect(() => {
    if (!seatedInteractable || gamePhase !== 'playing') return;
    const isAcademicSeat =
      seatedInteractable.kind === 'seat' &&
      !seatedInteractable.id.startsWith(BANH_DA_CUA_SEAT_PREFIX) &&
      !seatedInteractable.id.startsWith('campus-bench-') &&
      !seatedInteractable.id.startsWith('c2-pergola-seat-') &&
      !seatedInteractable.id.startsWith('svd-seat-');
    if (!isAcademicSeat) return;

    const timer = window.setTimeout(() => {
      const now = Date.now();
      if (now - lastAttendanceAwardRef.current < 90_000) return;
      lastAttendanceAwardRef.current = now;
      playInspectChime(settings.soundEnabled, true);
      setEnergyFlashAt(now);
      grantReward({
        coins: 20,
        rep: 10,
        notice: `Điểm danh ${seatedInteractable.title} thành công! +20 Xu, +10 ĐRL`,
        dailyKey: 'daily_study',
      });
    }, 10_000);

    return () => window.clearTimeout(timer);
  }, [gamePhase, grantReward, seatedInteractable, settings.soundEnabled]);

  // Evaluate achievement badges automatically as student explores & plays
  useEffect(() => {
    const nextBadges = evaluateUnlockedBadges({
      existing: unlockedBadges,
      hasStudentCard,
      questStep,
      visitedCount: visitedIds.size,
      purchasedCount: totalPurchases,
      workoutsCompleted,
      quizSolved,
    });

    const newlyUnlocked = nextBadges.filter(
      (id) => !prevBadgesRef.current.has(id)
    );
    if (newlyUnlocked.length > 0 || nextBadges.length !== unlockedBadges.length) {
      prevBadgesRef.current = new Set(nextBadges);
      setUnlockedBadges(nextBadges);

      if (newlyUnlocked.length > 0 && gamePhase !== 'start') {
        const badgeInfo = ACHIEVEMENT_BADGES.find(
          (b) => b.id === newlyUnlocked[0]
        );
        if (badgeInfo) {
          playQuestCompleteDing(settings.soundEnabled);
          showNotice(`Mở khóa huy hiệu: ${badgeInfo.title}!`, 'energy');
        }
      }
    }
  }, [
    gamePhase,
    hasStudentCard,
    questStep,
    quizSolved,
    settings.soundEnabled,
    showNotice,
    totalPurchases,
    unlockedBadges,
    visitedIds.size,
    workoutsCompleted,
  ]);

  // Auto-save profile, progress, inventory, and badges to localStorage
  const buildSaveSnapshot = useCallback((): SavedProgressData => {
    const p = playerPosRef.current;
    return {
      profile,
      questStep,
      hasStudentCard,
      visitedIds: Array.from(visitedIds),
      purchasedItems,
      totalPurchases,
      workoutsCompleted,
      quizSolved,
      unlockedBadges,
      energy: Math.round(energy),
      coins,
      repPoints,
      goalsScored,
      bestLapSec,
      ownedAccessories,
      ownedBackpacks,
      ownedVehicles,
      dailyQuests,
      dailyStreak,
      dailyTreasure,
      dailyCheckinPhoto,
      discoveredSecrets,
      playerPos: [
        Number(p.x.toFixed(2)),
        Number(p.y.toFixed(2)),
        Number(p.z.toFixed(2)),
      ],
      updatedAt: Date.now(),
    };
  }, [
    bestLapSec,
    coins,
    dailyCheckinPhoto,
    dailyQuests,
    dailyStreak,
    dailyTreasure,
    discoveredSecrets,
    energy,
    goalsScored,
    hasStudentCard,
    ownedAccessories,
    ownedBackpacks,
    ownedVehicles,
    profile,
    purchasedItems,
    questStep,
    quizSolved,
    repPoints,
    totalPurchases,
    unlockedBadges,
    visitedIds,
    workoutsCompleted,
  ]);

  useEffect(() => {
    if (!hasActiveSaveRef.current || isCreatingCard) return;
    const snapshot = buildSaveSnapshot();
    saveProgressData(snapshot);
  }, [buildSaveSnapshot, isCreatingCard]);

  // Periodic position auto-save while exploring campus + before page unload
  useEffect(() => {
    if (!hasActiveSaveRef.current || isCreatingCard) return;
    const flushSave = () => {
      if (!hasActiveSaveRef.current || isCreatingCard) return;
      saveProgressData(buildSaveSnapshot());
    };
    const interval = window.setInterval(flushSave, 2000);
    window.addEventListener('beforeunload', flushSave);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('beforeunload', flushSave);
    };
  }, [buildSaveSnapshot, isCreatingCard]);

  const updateSettings = useCallback((next: GameSettings) => {
    setSettings(next);
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const handleToggleSound = useCallback(() => {
    const nextSound = !settings.soundEnabled;
    if (nextSound) {
      playUiClick(true);
    }
    updateSettings({ ...settings, soundEnabled: nextSound });
  }, [settings, updateSettings]);

  const handleTogglePhotoMode = useCallback(() => {
    if (gamePhase !== 'playing') return;
    playUiClick(settings.soundEnabled);
    setPhotoMode((prev) => {
      const next = !prev;
      if (!next) setPhotoFlash(false);
      return next;
    });
  }, [gamePhase, settings.soundEnabled]);

  const handleCapturePhotoNow = useCallback(async () => {
    if (gamePhase !== 'playing') return;
    playCameraShutter(settings.soundEnabled);
    setPhotoFlash(true);

    if (photoRestoreTimerRef.current !== null) {
      window.clearTimeout(photoRestoreTimerRef.current);
    }
    photoRestoreTimerRef.current = window.setTimeout(() => {
      setPhotoFlash(false);
      photoRestoreTimerRef.current = null;
    }, 220);

    const rawDataUrl = captureScreenshotRef.current?.();
    if (!rawDataUrl) return;

    const facultyLabel =
      FACULTIES.find((f) => f.id === profile.facultyId)?.shortName ?? 'ĐHHP';
    const finalDataUrl = await composeCheckinPostcard({
      dataUrl: rawDataUrl,
      frameStyle: photoFrame,
      studentName: profile.name,
      classGroup: profile.classGroup,
      facultyName: `Khoa ${facultyLabel}`,
      spotTitle: nearbyCheckinSpot?.title ?? nearbyLandmark?.name ?? null,
    });

    const todayKey = getTodayDateKey();
    const checkinNow = normalizeDailyCheckinPhoto(
      dailyCheckinPhotoRef.current,
      todayKey
    );
    if (nearbyCheckinSpot && !checkinNow.rewardedToday) {
      const nextCheckin: DailyCheckinPhotoProgress = {
        dateKey: todayKey,
        rewardedSpotIds: Array.from(
          new Set([...checkinNow.rewardedSpotIds, nearbyCheckinSpot.id])
        ),
        rewardedToday: true,
      };
      dailyCheckinPhotoRef.current = nextCheckin;
      setDailyCheckinPhoto(nextCheckin);
      playInspectChime(settings.soundEnabled, true);
      grantReward({
        coins: CHECKIN_PHOTO_BONUS_COINS,
        rep: CHECKIN_PHOTO_BONUS_REP,
        notice: `Check-in ${nearbyCheckinSpot.title} lần đầu hôm nay! +${CHECKIN_PHOTO_BONUS_COINS} Xu, +${CHECKIN_PHOTO_BONUS_REP} ĐRL`,
      });
    }

    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const filename = `hpuni-checkin-${stamp}.png`;

    if (showTouchControls || inAppWebView || photoFrame !== 'none') {
      // Open preview & one-click Save / Share sheet for framed Postcards and mobile WebViews
      setCapturedPhoto({ dataUrl: finalDataUrl, filename });
    } else {
      const downloaded = triggerBlobDownload(finalDataUrl, filename);
      if (downloaded) {
        showNotice('Đã chụp & tải ảnh PNG lưu niệm về máy!', 'info');
      } else {
        setCapturedPhoto({ dataUrl: finalDataUrl, filename });
      }
    }
  }, [
    gamePhase,
    grantReward,
    inAppWebView,
    nearbyCheckinSpot,
    nearbyLandmark?.name,
    photoFrame,
    profile.classGroup,
    profile.facultyId,
    profile.name,
    settings.soundEnabled,
    showNotice,
    showTouchControls,
  ]);

  const handleTriggerEmote = useCallback(
    (emote: EmoteType) => {
      if (gamePhase !== 'playing') return;
      playUiClick(settings.soundEnabled);
      setLocalEmote(emote);
      if (localEmoteTimerRef.current !== null) {
        window.clearTimeout(localEmoteTimerRef.current);
      }
      localEmoteTimerRef.current = window.setTimeout(() => {
        setLocalEmote(null);
        localEmoteTimerRef.current = null;
      }, 3500);
      void multiplayerClient.triggerEmote(emote);
    },
    [gamePhase, settings.soundEnabled]
  );

  const markVisited = useCallback((landmarkId: string) => {
    setVisitedIds((prev) => {
      if (prev.has(landmarkId)) return prev;
      const next = new Set(prev);
      next.add(landmarkId);
      try {
        localStorage.setItem(
          STORAGE_VISITED_KEY,
          JSON.stringify(Array.from(next))
        );
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, []);

  const handleStandUp = useCallback(() => {
    if (
      seatedInteractable?.id.startsWith(BANH_DA_CUA_SEAT_PREFIX) &&
      diningOrder &&
      (diningOrder.status === 'eating' || diningOrder.status === 'waiting_15s')
    ) {
      const wasEating = diningOrder.status === 'eating';
      setDiningOrder(null);
      setDiningWaitSeconds(0);
      setSeatedInteractable(null);
      showNotice(
        wasEating
          ? 'Đã ăn xong · Cảm ơn quý khách đã ghé Quán Bánh Đa Cua!'
          : 'Đã rời vị trí bàn ăn.',
        'info'
      );
      return;
    }
    setSeatedInteractable(null);
  }, [diningOrder, seatedInteractable, showNotice]);

  const handleOpenSeatOrderMenu = useCallback(() => {
    if (!seatedInteractable?.id.startsWith(BANH_DA_CUA_SEAT_PREFIX)) return;
    playUiClick(settings.soundEnabled);
    setActiveCanteenInteractable(
      INTERACTABLE_BY_ID.get(BANH_DA_CUA_VENDOR_ID) ?? seatedInteractable
    );
    setGamePhase('canteen_menu');
  }, [seatedInteractable, settings.soundEnabled]);

  useEffect(() => {
    if (!diningOrder || diningOrder.status !== 'waiting_15s') {
      setDiningWaitSeconds(0);
      return;
    }

    const tick = () => {
      const remainingMs = diningOrder.readyAt - Date.now();
      const secs = Math.max(0, Math.ceil(remainingMs / 1000));
      setDiningWaitSeconds(secs);

      if (
        remainingMs <= 0 &&
        seatedInteractable &&
        seatedInteractable.id.startsWith(BANH_DA_CUA_SEAT_PREFIX)
      ) {
        const dishInfo = BANH_DA_CUA_MENU_ITEMS.find(
          (i) => i.id === diningOrder.dishId
        );
        if (dishInfo) {
          setEnergy((prev) => Math.min(100, prev + dishInfo.energyRestore));
          setEnergyFlashAt(Date.now());
          setPurchasedItems((prev) =>
            prev.includes(dishInfo.id) ? prev : [...prev, dishInfo.id]
          );
          setTotalPurchases((prev) => prev + 1);
          setFoodBuffUntil(Date.now() + FOOD_SPEED_BUFF_MS);
          playInspectChime(settings.soundEnabled, true);
          grantReward({
            coins: 0,
            rep: 2,
            notice: `Cô bán hàng đã bưng ${dishInfo.name} ra bàn (+${dishInfo.energyRestore} NL, +18% tốc độ 2 phút)! Khi dùng xong ấn "Ăn xong".`,
            dailyKey: 'daily_eat',
          });
        }
        setDiningOrder({
          dishId: diningOrder.dishId,
          status: 'eating',
          readyAt: Date.now(),
          seatId: seatedInteractable.id,
        });
      }
    };

    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [diningOrder, grantReward, seatedInteractable, settings.soundEnabled]);

  const handleRewardEnergy = useCallback(
    (amount: number, message: string) => {
      setEnergy((prev) => Math.min(100, Math.max(10, prev + amount)));
      setEnergyFlashAt(Date.now());
      playInspectChime(settings.soundEnabled, true);

      const now = Date.now();
      if (now - lastQuizAwardRef.current >= 15_000) {
        lastQuizAwardRef.current = now;
        grantReward({
          coins: 15,
          rep: 5,
          notice: `${message} · +15 Xu, +5 ĐRL`,
          dailyKey: 'daily_study',
        });
      } else {
        showNotice(message, 'energy');
      }
    },
    [grantReward, settings.soundEnabled, showNotice]
  );

  const handleBuyCanteenItem = useCallback(
    (item: CanteenMenuItem, servingMode?: StallServingMode) => {
      const coinCost = parseVndPriceToCoins(item.price);
      const paidCost = coins >= coinCost ? coinCost : 0;
      if (paidCost > 0) {
        setCoins((c) => Math.max(0, c - paidCost));
      }

      const isBanhDaCuaOrder =
        activeCanteenInteractable?.id === BANH_DA_CUA_VENDOR_ID ||
        Boolean(seatedInteractable?.id.startsWith(BANH_DA_CUA_SEAT_PREFIX));

      if (isBanhDaCuaOrder) {
        if (heldItemTimerRef.current !== null) {
          window.clearTimeout(heldItemTimerRef.current);
          heldItemTimerRef.current = null;
        }

        if (servingMode === 'wait_15s') {
          setHeldItem(null);
          const alreadySeated = seatedInteractable?.id.startsWith(BANH_DA_CUA_SEAT_PREFIX)
            ? seatedInteractable.id
            : undefined;
          setDiningOrder({
            dishId: item.id,
            status: 'waiting_15s',
            readyAt: Date.now() + 15_000,
            seatId: alreadySeated,
          });
          setDiningWaitSeconds(15);
          playUiClick(settings.soundEnabled);
          showNotice(
            alreadySeated
              ? `Đã gọi ${item.name}${paidCost > 0 ? ` (-${paidCost} Xu)` : ' (Suất hỗ trợ SV)'}! Cô sẽ mang ra bàn sau 15 giây.`
              : `Đã gọi ${item.name}${paidCost > 0 ? ` (-${paidCost} Xu)` : ' (Suất hỗ trợ SV)'}! Hãy chọn 1 ghế trống trên vỉa hè, cô sẽ mang ra sau 15 giây.`,
            'info'
          );
        } else {
          setHeldItem(item.id);
          setDiningOrder({
            dishId: item.id,
            status: 'carrying',
            readyAt: Date.now(),
          });
          heldItemTimerRef.current = window.setTimeout(() => {
            setHeldItem(null);
            setDiningOrder((prev) => (prev?.status === 'carrying' ? null : prev));
            heldItemTimerRef.current = null;
          }, 180_000);
          playInspectChime(settings.soundEnabled, true);
          showNotice(
            `Cô đã múc xong ${item.name}${paidCost > 0 ? ` (-${paidCost} Xu)` : ''}! Hãy bưng ra bàn vỉa hè và bấm [E] để ngồi ăn.`,
            'energy'
          );
        }

        setActiveCanteenInteractable(null);
        setGamePhase('playing');
        return;
      }

      setDiningOrder(null);
      setEnergy((prev) => Math.min(100, prev + item.energyRestore));
      setEnergyFlashAt(Date.now());
      setFoodBuffUntil(Date.now() + FOOD_SPEED_BUFF_MS);
      setHeldItem(item.id);
      setPurchasedItems((prev) =>
        prev.includes(item.id) ? prev : [...prev, item.id]
      );
      setTotalPurchases((prev) => prev + 1);

      if (heldItemTimerRef.current !== null) {
        window.clearTimeout(heldItemTimerRef.current);
      }
      heldItemTimerRef.current = window.setTimeout(() => {
        setHeldItem(null);
        heldItemTimerRef.current = null;
      }, 7500);

      const completedQuest2 =
        questStep === 2 && (item.id === 'banh_mi' || item.id === 'tra_cuc');

      if (completedQuest2) {
        setQuestStep(3);
        playQuestCompleteDing(settings.soundEnabled);
        grantReward({
          coins: 0,
          rep: 5,
          notice: `Đã dùng ${item.name} (+${item.energyRestore} NL, +18% tốc độ 2p) · Hoàn thành Nhiệm vụ 2!`,
          dailyKey: 'daily_eat',
        });
      } else {
        playInspectChime(settings.soundEnabled, true);
        grantReward({
          coins: 0,
          rep: 2,
          notice: `Đã dùng ${item.name}${paidCost > 0 ? ` (-${paidCost} Xu)` : ' (Suất hỗ trợ)'} · +${item.energyRestore} NL & +18% tốc độ 2 phút!`,
          dailyKey: 'daily_eat',
        });
      }

      setActiveCanteenInteractable(null);
      setGamePhase('playing');
    },
    [
      activeCanteenInteractable,
      coins,
      grantReward,
      questStep,
      seatedInteractable,
      settings.soundEnabled,
      showNotice,
    ]
  );

  const handleLibraryChallengeComplete = useCallback(() => {
    setQuizSolved(true);
    if (questStep === 3) {
      setQuestStep(4);
      playQuestCompleteDing(settings.soundEnabled);
      grantReward({
        coins: 25,
        rep: 10,
        notice: 'Hoàn thành Nhiệm vụ 3 (+25 Xu, +10 ĐRL) · Hãy tới Phòng học mẫu Nhà A1!',
        dailyKey: 'daily_study',
      });
    } else {
      grantReward({
        coins: 15,
        rep: 5,
        dailyKey: 'daily_study',
      });
    }
  }, [grantReward, questStep, settings.soundEnabled]);

  const handleReachTrackCheckpoint = useCallback(
    (nextIdx: number) => {
      if (!trackRaceRef.current.active) return;
      if (nextIdx >= STADIUM_TRACK_CHECKPOINTS.length) {
        const lapSec = Number(
          ((Date.now() - trackRaceRef.current.startedAt) / 1000).toFixed(2)
        );
        setTrackRace({
          active: false,
          checkpointIdx: 0,
          startedAt: 0,
          elapsedSec: 0,
        });
        const isRecord = bestLapSec === null || lapSec < bestLapSec;
        if (isRecord) {
          setBestLapSec(lapSec);
        }
        playQuestCompleteDing(settings.soundEnabled, true);
        grantReward({
          coins: 35,
          rep: 15,
          notice: `🏁 Hoàn thành 1 vòng Piste trong ${lapSec.toFixed(1)}s${
            isRecord ? ' (Kỷ lục mới!)' : ''
          }! +35 Xu, +15 ĐRL`,
          dailyKey: 'daily_sport',
        });
        return;
      }

      playUiClick(settings.soundEnabled);
      const nextCp = STADIUM_TRACK_CHECKPOINTS[nextIdx];
      setTrackRace((prev) => ({ ...prev, checkpointIdx: nextIdx }));
      if (nextCp) {
        showNotice(
          `Chốt ${nextIdx}/${STADIUM_TRACK_CHECKPOINTS.length} · Hướng tới: ${nextCp.label}`,
          'info'
        );
      }
    },
    [bestLapSec, grantReward, settings.soundEnabled, showNotice]
  );

  const handleBuyOrEquipAccessory = useCallback(
    (id: AccessoryType) => {
      const def = SHOP_ACCESSORIES.find((a) => a.id === id);
      if (!def) return;
      const owned = def.price === 0 || ownedAccessories.includes(id);
      if (!owned) {
        if (coins < def.price) {
          showNotice(`Cần thêm ${def.price - coins} Xu để mua ${def.name}.`, 'info');
          return;
        }
        setCoins((c) => Math.max(0, c - def.price));
        setOwnedAccessories((prev) => (prev.includes(id) ? prev : [...prev, id]));
        setProfile((prev) => ({ ...prev, accessory: id }));
        playQuestCompleteDing(settings.soundEnabled);
        showNotice(`Đã mua & đeo ${def.name}!`, 'energy');
        return;
      }
      playUiClick(settings.soundEnabled);
      setProfile((prev) => ({ ...prev, accessory: id }));
      showNotice(
        id === 'none' ? 'Đã tháo phụ kiện đội đầu.' : `Đang đeo ${def.name}!`,
        'info'
      );
    },
    [coins, ownedAccessories, settings.soundEnabled, showNotice]
  );

  const handleBuyOrEquipBackpack = useCallback(
    (id: BackpackType) => {
      const def = SHOP_BACKPACKS.find((b) => b.id === id);
      if (!def) return;
      const owned = def.price === 0 || ownedBackpacks.includes(id);
      if (!owned) {
        if (coins < def.price) {
          showNotice(`Cần thêm ${def.price - coins} Xu để mua ${def.name}.`, 'info');
          return;
        }
        setCoins((c) => Math.max(0, c - def.price));
        setOwnedBackpacks((prev) => (prev.includes(id) ? prev : [...prev, id]));
        setProfile((prev) => ({ ...prev, backpack: id }));
        playQuestCompleteDing(settings.soundEnabled);
        if (id === 'jetpack') {
          playJetpackEquipSound(settings.soundEnabled);
        }
        showNotice(`Đã mua & đeo ${def.name}!`, 'energy');
        return;
      }
      if (id === 'jetpack') {
        playJetpackEquipSound(settings.soundEnabled);
      } else {
        playUiClick(settings.soundEnabled);
      }
      setProfile((prev) => ({ ...prev, backpack: id }));
      if (isFlying && id !== 'jetpack') {
        setIsFlying(false);
        showNotice(
          `Đã hạ cánh và chuyển sang ${id === 'none' ? 'không đeo balo' : def.name}.`,
          'info'
        );
        return;
      }
      showNotice(
        id === 'none' ? 'Đã tháo balo.' : `Đang đeo ${def.name}!`,
        'info'
      );
    },
    [coins, isFlying, ownedBackpacks, settings.soundEnabled, showNotice]
  );

  const handleBuyOrEquipVehicle = useCallback(
    (id: VehicleType) => {
      const def = SHOP_VEHICLES.find((v) => v.id === id);
      if (!def) return;
      const owned = def.price === 0 || ownedVehicles.includes(id);
      if (!owned) {
        if (coins < def.price) {
          showNotice(`Cần thêm ${def.price - coins} Xu để mua ${def.name}.`, 'info');
          return;
        }
        setCoins((c) => Math.max(0, c - def.price));
        setOwnedVehicles((prev) => (prev.includes(id) ? prev : [...prev, id]));
        setProfile((prev) => ({ ...prev, vehicle: id }));
        playQuestCompleteDing(settings.soundEnabled);
        showNotice(`Đã mua & sử dụng ${def.name}!`, 'energy');
        return;
      }
      playUiClick(settings.soundEnabled);
      setProfile((prev) => ({ ...prev, vehicle: id }));
      showNotice(`Đang dùng ${def.name}.`, 'info');
    },
    [coins, ownedVehicles, settings.soundEnabled, showNotice]
  );

  const handleDismountBike = useCallback(
    (noticeText?: string) => {
      setRidingBikeHostId((prev) => {
        if (!prev) return null;
        const yaw = playerYawRef.current;
        playerPosRef.current.x = THREE.MathUtils.clamp(
          playerPosRef.current.x + Math.cos(yaw) * PILLION_DISMOUNT_SIDE_OFFSET,
          CAMPUS_BOUNDS.minX + 1,
          CAMPUS_BOUNDS.maxX - 1
        );
        playerPosRef.current.z = THREE.MathUtils.clamp(
          playerPosRef.current.z - Math.sin(yaw) * PILLION_DISMOUNT_SIDE_OFFSET,
          CAMPUS_BOUNDS.minZ + 1,
          CAMPUS_BOUNDS.maxZ - 1
        );
        playerPosRef.current.y = 0;
        return null;
      });
      if (noticeText) {
        showNotice(noticeText, 'info');
      }
    },
    [showNotice]
  );

  const handleBoardBike = useCallback(() => {
    if (
      gamePhase !== 'playing' ||
      isFlying ||
      seatedInteractable ||
      ridingBikeHostId ||
      !nearbyBikeHost
    ) {
      return;
    }
    if (interiorLocation.buildingId !== null || playerPosRef.current.y >= 0.35) {
      return;
    }
    playUiClick(settings.soundEnabled);
    setRidingBikeHostId(nearbyBikeHost.id);
    showNotice(
      `Đang ngồi sau xe của ${nearbyBikeHost.name} · Bấm [E] hoặc [Space] để xuống xe.`,
      'info'
    );
  }, [
    gamePhase,
    interiorLocation.buildingId,
    isFlying,
    nearbyBikeHost,
    ridingBikeHostId,
    seatedInteractable,
    settings.soundEnabled,
    showNotice,
  ]);

  useEffect(() => {
    if (!ridingBikeHostId) return;
    const host = remotePlayers.find((p) => p.id === ridingBikeHostId);
    if (
      !host ||
      !isTwoSeaterVehicle(host.vehicle) ||
      host.isFlying ||
      host.y >= 0.35 ||
      (host.activity && host.activity !== 'idle') ||
      host.heldItem ||
      host.ridingHostId
    ) {
      handleDismountBike('Người lái đã xuống xe hoặc rời đi — bạn đã xuống khỏi yên sau.');
      return;
    }
    const rival = remotePlayers.find(
      (r) =>
        r.id !== sessionIdRef.current &&
        r.ridingHostId === ridingBikeHostId &&
        r.id < sessionIdRef.current
    );
    if (rival) {
      handleDismountBike('Yên sau xe vừa có bạn khác ngồi trước rồi!');
    }
  }, [handleDismountBike, remotePlayers, ridingBikeHostId]);

  useEffect(() => {
    if (seatedInteractable && ridingBikeHostId) {
      setRidingBikeHostId(null);
    }
  }, [ridingBikeHostId, seatedInteractable]);

  const handleRestartQuests = useCallback(() => {
    playUiClick(settings.soundEnabled);
    setQuestStep(1);
    setHasStudentCard(false);
    setJustReceivedCard(false);
    setQuestElapsedSeconds(0);
    questStartMsRef.current = Date.now();
    setRidingBikeHostId(null);
    setSeatedInteractable(null);
    setDiningOrder(null);
    setDiningWaitSeconds(0);
    setHeldItem(null);
    setIsFlying(false);
    setInspectingId(null);
    setChattingNpcId(null);
    setActiveCanteenInteractable(null);
    setActiveQuizInteractable(null);
    teleportTargetRef.current = [...PLAYER_SPAWN];
    cameraYawRef.current = 0;
    setGamePhase('playing');
    showNotice('Bắt đầu lại hành trình Tân sinh viên tại Cổng 171 Phan Đăng Lưu!', 'info');
  }, [settings.soundEnabled, showNotice]);

  const handleInteract = useCallback(() => {
    if (
      settingsOpen ||
      refMapOpen ||
      profileOpen ||
      rewardsModalTab ||
      karaokeModalOpen ||
      photoMode
    ) {
      return;
    }

    if (gamePhase === 'guestbook') {
      playUiClick(settings.soundEnabled);
      setActiveGuestbookId(null);
      setGamePhase('playing');
      return;
    }

    if (gamePhase === 'event_invite') {
      playUiClick(settings.soundEnabled);
      setGamePhase('playing');
      return;
    }

    if (gamePhase === 'canteen_menu') {
      playUiClick(settings.soundEnabled);
      setActiveCanteenInteractable(null);
      setGamePhase('playing');
      return;
    }

    if (gamePhase === 'quiz') {
      playUiClick(settings.soundEnabled);
      setActiveQuizInteractable(null);
      setGamePhase('playing');
      return;
    }

    if (gamePhase === 'chatting') {
      playUiClick(settings.soundEnabled);
      setChattingNpcId(null);
      setJustReceivedCard(false);
      setGamePhase('playing');
      return;
    }

    if (gamePhase === 'inspecting') {
      playUiClick(settings.soundEnabled);
      setInspectingId(null);
      setGamePhase('playing');
      return;
    }

    if (gamePhase === 'playing' && ridingBikeHostId) {
      playUiClick(settings.soundEnabled);
      handleDismountBike('Đã xuống khỏi yên sau xe đạp.');
      return;
    }

    if (gamePhase === 'playing' && seatedInteractable) {
      playUiClick(settings.soundEnabled);
      handleStandUp();
      return;
    }

    if (gamePhase === 'playing' && !isFlying) {
      if (nearbyInteractable) {
        if (nearbyInteractable.kind === 'canteen_vendor') {
          playUiClick(settings.soundEnabled);
          setActiveCanteenInteractable(nearbyInteractable);
          setGamePhase('canteen_menu');
          return;
        }
        if (nearbyInteractable.kind === 'tv' && nearbyInteractable.tvId) {
          const tvId = nearbyInteractable.tvId;
          const isC8C9 =
            nearbyInteractable.buildingId === 'bld-c8' ||
            nearbyInteractable.buildingId === 'bld-c9' ||
            nearbyInteractable.buildingId === 'bld-b9';
          const defaultCh =
            !isC8C9 && /-f\d+-r\d+-tv$/.test(nearbyInteractable.id) ? 0 : 1;
          const currentChannel = tvChannels[tvId] ?? defaultCh;
          const nextChannel = currentChannel >= 3 ? 0 : currentChannel + 1;
          setTvChannels((prev) => ({ ...prev, [tvId]: nextChannel }));
          const info = TV_CHANNELS[nextChannel];
          playUiClick(settings.soundEnabled);
          showNotice(
            `${nearbyInteractable.title}: ${info.toastText}`,
            'tv'
          );
          return;
        }
        if (nearbyInteractable.kind === 'seat') {
          if (occupiedSeatIds.has(nearbyInteractable.id)) {
            playUiClick(settings.soundEnabled);
            showNotice(
              'Vị trí này đang có người khác ngồi! Hãy chọn ghế trống bên cạnh.',
              'info'
            );
            return;
          }
          setSeatedInteractable(nearbyInteractable);

          if (nearbyInteractable.id.startsWith(BANH_DA_CUA_SEAT_PREFIX)) {
            if (diningOrder?.status === 'carrying') {
              const dishInfo = BANH_DA_CUA_MENU_ITEMS.find(
                (i) => i.id === diningOrder.dishId
              );
              if (heldItemTimerRef.current !== null) {
                window.clearTimeout(heldItemTimerRef.current);
                heldItemTimerRef.current = null;
              }
              setHeldItem(null);
              setDiningOrder({
                dishId: diningOrder.dishId,
                status: 'eating',
                readyAt: Date.now(),
                seatId: nearbyInteractable.id,
              });
              if (dishInfo) {
                setEnergy((prev) => Math.min(100, prev + dishInfo.energyRestore));
                setEnergyFlashAt(Date.now());
                setPurchasedItems((prev) =>
                  prev.includes(dishInfo.id) ? prev : [...prev, dishInfo.id]
                );
                setTotalPurchases((prev) => prev + 1);
              }
              setFoodBuffUntil(Date.now() + FOOD_SPEED_BUFF_MS);
              playInspectChime(settings.soundEnabled, true);
              grantReward({
                coins: 0,
                rep: 2,
                notice: dishInfo
                  ? `Đã đặt bát ${dishInfo.name} lên bàn (+${dishInfo.energyRestore} NL, +18% tốc độ 2p)! Khi dùng xong ấn "Ăn xong".`
                  : 'Đã ngồi vào bàn ăn! Khi dùng xong hãy ấn "Ăn xong".',
                dailyKey: 'daily_eat',
              });
              return;
            }

            if (diningOrder?.status === 'waiting_15s') {
              const dishInfo = BANH_DA_CUA_MENU_ITEMS.find(
                (i) => i.id === diningOrder.dishId
              );
              if (Date.now() >= diningOrder.readyAt) {
                setDiningOrder({
                  dishId: diningOrder.dishId,
                  status: 'eating',
                  readyAt: Date.now(),
                  seatId: nearbyInteractable.id,
                });
                if (dishInfo) {
                  setEnergy((prev) => Math.min(100, prev + dishInfo.energyRestore));
                  setEnergyFlashAt(Date.now());
                  setPurchasedItems((prev) =>
                    prev.includes(dishInfo.id) ? prev : [...prev, dishInfo.id]
                  );
                  setTotalPurchases((prev) => prev + 1);
                }
                setFoodBuffUntil(Date.now() + FOOD_SPEED_BUFF_MS);
                playInspectChime(settings.soundEnabled, true);
                grantReward({
                  coins: 0,
                  rep: 2,
                  notice: dishInfo
                    ? `Cô đã mang ${dishInfo.name} ra bàn (+${dishInfo.energyRestore} NL, +18% tốc độ 2p)! Chúc ngon miệng!`
                    : 'Cô đã mang món ra bàn! Chúc ngon miệng!',
                  dailyKey: 'daily_eat',
                });
                return;
              } else {
                setDiningOrder({
                  ...diningOrder,
                  seatId: nearbyInteractable.id,
                });
                playUiClick(settings.soundEnabled);
                showNotice(
                  dishInfo
                    ? `Đang ngồi chờ cô mang ${dishInfo.name} ra...`
                    : 'Đang ngồi chờ cô mang món ra...',
                  'info'
                );
              }
              return;
            }

            playUiClick(settings.soundEnabled);
            showNotice(
              'Đang ngồi bàn vỉa hè Quán Bánh Đa Cua · Bạn có thể bấm "Gọi món (15s)" ngay tại chỗ!',
              'info'
            );
            return;
          }

          // Quest 4: Sit in an empty chair inside Model Classroom A1
          if (questStep === 4 && nearbyInteractable.id.startsWith('bld-a1-seat-')) {
            const started = questStartMsRef.current ?? Date.now();
            const elapsed = Math.max(1, Math.round((Date.now() - started) / 1000));
            setQuestElapsedSeconds(elapsed);
            setQuestStep(5);
            playQuestCompleteDing(settings.soundEnabled, true);
            setGamePhase('quest_complete');
            return;
          }

          playUiClick(settings.soundEnabled);
          if (nearbyInteractable.id.includes('-admin-seat-')) {
            showNotice(
              `Đang ngồi làm thủ tục tại ${nearbyInteractable.title} · Qua Máy in góc phòng bấm [E] để in & nhận giấy tờ!`,
              'info'
            );
          } else {
            showNotice(
              `Đang ngồi tại ${nearbyInteractable.title} · Nghỉ ngơi hồi năng lượng`,
              'info'
            );
          }
          return;
        }
        if (nearbyInteractable.kind === 'office_service') {
          const bldKey = nearbyInteractable.buildingId ?? 'bld-a2';
          const docName = getAdminOfficeServiceToast(
            bldKey,
            officePrintStepRef.current++
          );
          const isFirstClaimInBuilding = !claimedOfficeBuildingsRef.current.has(bldKey);
          playInspectChime(settings.soundEnabled, isFirstClaimInBuilding);
          if (isFirstClaimInBuilding) {
            claimedOfficeBuildingsRef.current.add(bldKey);
            grantReward({
              coins: 10,
              rep: 2,
              notice: `🖨️ Đã in & đóng dấu: ${docName} (+10 Xu, +2 ĐRL)!`,
            });
          } else {
            showNotice(`🖨️ Đã in bản sao: ${docName}!`, 'info');
          }
          return;
        }
        if (nearbyInteractable.kind === 'fitness_equipment') {
          if (occupiedSeatIds.has(nearbyInteractable.id)) {
            playUiClick(settings.soundEnabled);
            showNotice(
              'Chỗ tập này đang có người khác sử dụng! Hãy chọn máy hoặc vị trí trống bên cạnh.',
              'info'
            );
            return;
          }
          const station = FITNESS_STATION_BY_ID.get(nearbyInteractable.id);
          playInspectChime(settings.soundEnabled, true);
          setEnergyFlashAt(Date.now());
          setSeatedInteractable(nearbyInteractable);
          setWorkoutsCompleted((prev) => prev + 1);
          const now = Date.now();
          if (now - lastWorkoutAwardRef.current >= 60_000) {
            lastWorkoutAwardRef.current = now;
            grantReward({
              coins: 15,
              rep: 5,
              notice: `${station?.benefitText ?? `Đang tập ${nearbyInteractable.title}`} · +15 Xu, +5 ĐRL`,
              dailyKey: 'daily_sport',
            });
          } else {
            showNotice(
              station?.benefitText ??
                `Đang tập ${nearbyInteractable.title} · Rèn luyện sức khỏe & hồi năng lượng`,
              'energy'
            );
          }
          return;
        }
        if (nearbyInteractable.kind === 'track_start') {
          playQuestCompleteDing(settings.soundEnabled);
          setSeatedInteractable(null);
          setTrackRace({
            active: true,
            checkpointIdx: 0,
            startedAt: Date.now(),
            elapsedSec: 0,
          });
          showNotice(
            '🏁 Bắt đầu đua 1 vòng đường Piste SVĐ! Chạy qua 4 chốt xanh theo chiều ngược kim đồng hồ.',
            'info'
          );
          return;
        }
        if (nearbyInteractable.kind === 'karaoke_speaker') {
          playUiClick(settings.soundEnabled);
          setKaraokeModalOpen(true);
          return;
        }
        if (nearbyInteractable.kind === 'event_billboard') {
          playInspectChime(settings.soundEnabled, true);
          setGamePhase('event_invite');
          return;
        }
        if (
          nearbyInteractable.kind === 'bookshelf' ||
          nearbyInteractable.kind === 'librarian' ||
          nearbyInteractable.kind === 'chalkboard'
        ) {
          playUiClick(settings.soundEnabled);
          setActiveQuizInteractable(nearbyInteractable);
          setGamePhase('quiz');
          return;
        }
      }

      if (
        nearbyBikeHost &&
        !seatedInteractable &&
        interiorLocation.buildingId === null &&
        playerPosRef.current.y < 0.35
      ) {
        handleBoardBike();
        return;
      }

      if (nearbyNpcId) {
        if (questStep === 1 && GATE_ONBOARDING_NPC_IDS.has(nearbyNpcId)) {
          setHasStudentCard(true);
          setQuestStep(2);
          setJustReceivedCard(true);
          playQuestCompleteDing(settings.soundEnabled);
          showNotice(
            'Đã nhận Thẻ Sinh Viên HPUni · Hoàn thành Nhiệm vụ 1!',
            'energy'
          );
        } else {
          setJustReceivedCard(false);
          playUiClick(settings.soundEnabled);
        }
        setChattingNpcId(nearbyNpcId);
        setGamePhase('chatting');
        return;
      }

      if (nearbyGuestbookId) {
        playInspectChime(settings.soundEnabled, true);
        setActiveGuestbookId(nearbyGuestbookId);
        setGamePhase('guestbook');
        return;
      }

      if (nearbyLandmarkId) {
        const isNew = !visitedIds.has(nearbyLandmarkId);
        playInspectChime(settings.soundEnabled, isNew);
        markVisited(nearbyLandmarkId);
        setInspectingId(nearbyLandmarkId);
        setGamePhase('inspecting');
      }
    }
  }, [
    diningOrder,
    gamePhase,
    grantReward,
    handleBoardBike,
    handleDismountBike,
    handleStandUp,
    interiorLocation.buildingId,
    isFlying,
    markVisited,
    nearbyBikeHost,
    nearbyGuestbookId,
    nearbyInteractable,
    nearbyLandmarkId,
    nearbyNpcId,
    occupiedSeatIds,
    photoMode,
    karaokeModalOpen,
    profileOpen,
    questStep,
    refMapOpen,
    rewardsModalTab,
    ridingBikeHostId,
    seatedInteractable,
    settings.soundEnabled,
    settingsOpen,
    showNotice,
    tvChannels,
    visitedIds,
  ]);

  const handleAddMemory = useCallback(
    (landmarkId: string, memory: Omit<CampusMemory, 'id'>) => {
      const newEntry: CampusMemory = {
        ...memory,
        id: `user-${Date.now()}`,
        isUserAdded: true,
      };
      setUserMemories((prev) => {
        const next = {
          ...prev,
          [landmarkId]: [newEntry, ...(prev[landmarkId] ?? [])],
        };
        try {
          localStorage.setItem(STORAGE_MEMORIES_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
      playInspectChime(settings.soundEnabled, false);
    },
    [settings.soundEnabled]
  );

  const handleCreateStudentCard = useCallback(
    ({
      name,
      classGroup,
      gender,
      facultyId,
      outfit,
    }: {
      name: string;
      classGroup?: string;
      gender: GenderType;
      facultyId: FacultyId;
      outfit: OutfitType;
    }) => {
      playQuestCompleteDing(settings.soundEnabled);
      const safeName = maskBlockedWords(name, 28) || 'Tân sinh viên';
      const safeClass = classGroup
        ? maskBlockedWords(classGroup, 24) || undefined
        : undefined;
      const nextProfile = createDefaultProfile({
        name: safeName,
        classGroup: safeClass,
        gender,
        facultyId,
        outfit,
      });
      prevBadgesRef.current = new Set();
      hasActiveSaveRef.current = true;

      setProfile(nextProfile);
      setPreviewOutfit(outfit);
      setPreviewGender(gender);
      setQuestStep(1);
      setHasStudentCard(false);
      setJustReceivedCard(false);
      setQuestElapsedSeconds(0);
      setVisitedIds(new Set());
      setPurchasedItems([]);
      setTotalPurchases(0);
      setWorkoutsCompleted(0);
      setQuizSolved(false);
      setUnlockedBadges([]);
      setEnergy(72);
      setCoins(STARTING_COINS);
      setRepPoints(0);
      setGoalsScored(0);
      setBestLapSec(null);
      setOwnedAccessories(['none']);
      setOwnedBackpacks(['classic', 'none']);
      setOwnedVehicles(['foot']);
      setNearbyBikeHostId(null);
      setRidingBikeHostId(null);
      const freshDaily = createFreshDailyQuests();
      const freshStreak = createFreshDailyStreak();
      const freshTreasure = createFreshDailyTreasure();
      const freshCheckin = createFreshDailyCheckinPhoto();
      setDailyQuests(freshDaily);
      setDailyStreak(freshStreak);
      dailyStreakRef.current = freshStreak;
      setDailyTreasure(freshTreasure);
      dailyTreasureRef.current = freshTreasure;
      setDailyCheckinPhoto(freshCheckin);
      dailyCheckinPhotoRef.current = freshCheckin;
      setDiscoveredSecrets([]);
      discoveredSecretsRef.current = [];
      setFoodBuffUntil(0);
      setHeldItem(null);
      setSeatedInteractable(null);
      setIsFlying(false);

      const freshSave: SavedProgressData = {
        profile: nextProfile,
        questStep: 1,
        hasStudentCard: false,
        visitedIds: [],
        purchasedItems: [],
        totalPurchases: 0,
        workoutsCompleted: 0,
        quizSolved: false,
        unlockedBadges: [],
        energy: 72,
        coins: STARTING_COINS,
        repPoints: 0,
        goalsScored: 0,
        bestLapSec: null,
        ownedAccessories: ['none'],
        ownedBackpacks: ['classic', 'none'],
        ownedVehicles: ['foot'],
        dailyQuests: freshDaily,
        dailyStreak: freshStreak,
        dailyTreasure: freshTreasure,
        dailyCheckinPhoto: freshCheckin,
        discoveredSecrets: [],
        playerPos: [...PLAYER_SPAWN],
        updatedAt: Date.now(),
      };
      saveProgressData(freshSave);
      setSavedProgress(freshSave);
      setIsCreatingCard(false);

      teleportTargetRef.current = [...PLAYER_SPAWN];
      cameraYawRef.current = 0;
      questStartMsRef.current = Date.now();
      setGamePhase('playing');
      showNotice(
        `Chào mừng tân sinh viên ${nextProfile.name} đến Đại học Hải Phòng! (+${STARTING_COINS} Xu khởi đầu)`,
        'energy'
      );
    },
    [settings.soundEnabled, showNotice]
  );

  const handleContinueSaved = useCallback(() => {
    playUiClick(settings.soundEnabled);
    if (savedProgress) {
      hasActiveSaveRef.current = true;
      prevBadgesRef.current = new Set(savedProgress.unlockedBadges);
      setProfile(savedProgress.profile);
      setPreviewOutfit(savedProgress.profile.outfit);
      setPreviewGender(savedProgress.profile.gender);
      setQuestStep(savedProgress.questStep);
      setHasStudentCard(savedProgress.hasStudentCard);
      setVisitedIds(new Set(savedProgress.visitedIds));
      setPurchasedItems(savedProgress.purchasedItems);
      setTotalPurchases(savedProgress.totalPurchases);
      setWorkoutsCompleted(savedProgress.workoutsCompleted);
      setQuizSolved(savedProgress.quizSolved);
      setUnlockedBadges(savedProgress.unlockedBadges);
      setEnergy(savedProgress.energy);
      setCoins(savedProgress.coins ?? STARTING_COINS);
      setRepPoints(savedProgress.repPoints ?? 0);
      setGoalsScored(savedProgress.goalsScored ?? 0);
      setBestLapSec(savedProgress.bestLapSec ?? null);
      setOwnedAccessories(savedProgress.ownedAccessories ?? ['none']);
      setOwnedBackpacks(savedProgress.ownedBackpacks ?? ['classic', 'none']);
      setOwnedVehicles(savedProgress.ownedVehicles ?? ['foot']);
      setNearbyBikeHostId(null);
      setRidingBikeHostId(null);
      setDailyQuests(normalizeDailyQuests(savedProgress.dailyQuests));
      const normStreak = normalizeDailyStreak(savedProgress.dailyStreak);
      setDailyStreak(normStreak);
      dailyStreakRef.current = normStreak;
      const normTreasure = normalizeDailyTreasure(savedProgress.dailyTreasure);
      setDailyTreasure(normTreasure);
      dailyTreasureRef.current = normTreasure;
      const normCheckin = normalizeDailyCheckinPhoto(savedProgress.dailyCheckinPhoto);
      setDailyCheckinPhoto(normCheckin);
      dailyCheckinPhotoRef.current = normCheckin;
      const savedSecrets = savedProgress.discoveredSecrets ?? [];
      setDiscoveredSecrets(savedSecrets);
      discoveredSecretsRef.current = savedSecrets;
      teleportTargetRef.current = savedProgress.playerPos
        ? [...savedProgress.playerPos]
        : [...PLAYER_SPAWN];
    }
    setIsCreatingCard(false);
    if (questStartMsRef.current === null) {
      questStartMsRef.current = Date.now();
    }
    setGamePhase('playing');
  }, [savedProgress, settings.soundEnabled]);

  const handleResetSavedProgress = useCallback(() => {
    playUiClick(settings.soundEnabled);
    clearSavedProgress();
    hasActiveSaveRef.current = false;
    prevBadgesRef.current = new Set();
    setSavedProgress(null);
    setProfile(createDefaultProfile({ name: 'Tân sinh viên' }));
    setPreviewOutfit('windbreaker');
    setPreviewGender('male');
    setQuestStep(1);
    setHasStudentCard(false);
    setJustReceivedCard(false);
    setVisitedIds(new Set());
    setPurchasedItems([]);
    setTotalPurchases(0);
    setWorkoutsCompleted(0);
    setQuizSolved(false);
    setUnlockedBadges([]);
    setEnergy(72);
    setCoins(STARTING_COINS);
    setRepPoints(0);
    setGoalsScored(0);
    setBestLapSec(null);
    setOwnedAccessories(['none']);
    setOwnedBackpacks(['classic', 'none']);
    setOwnedVehicles(['foot']);
    setNearbyBikeHostId(null);
    setRidingBikeHostId(null);
    setDailyQuests(createFreshDailyQuests());
    const freshStreak = createFreshDailyStreak();
    setDailyStreak(freshStreak);
    dailyStreakRef.current = freshStreak;
    const freshTreasure = createFreshDailyTreasure();
    setDailyTreasure(freshTreasure);
    dailyTreasureRef.current = freshTreasure;
    const freshCheckin = createFreshDailyCheckinPhoto();
    setDailyCheckinPhoto(freshCheckin);
    dailyCheckinPhotoRef.current = freshCheckin;
    setDiscoveredSecrets([]);
    discoveredSecretsRef.current = [];
    setFoodBuffUntil(0);
    setTrackRace({ active: false, checkpointIdx: 0, startedAt: 0, elapsedSec: 0 });
    setRewardsModalTab(null);
    setHeldItem(null);
    setSeatedInteractable(null);
    setIsFlying(false);
    setProfileOpen(false);
    setInspectingId(null);
    setChattingNpcId(null);
    setActiveCanteenInteractable(null);
    setActiveQuizInteractable(null);
    teleportTargetRef.current = [...PLAYER_SPAWN];
    cameraYawRef.current = 0;
    setIsCreatingCard(true);
    setGamePhase('start');
  }, [settings.soundEnabled]);

  const handleChangeOutfit = useCallback(
    (nextOutfit: OutfitType) => {
      playUiClick(settings.soundEnabled);
      setProfile((prev) => ({ ...prev, outfit: nextOutfit }));
      setPreviewOutfit(nextOutfit);
    },
    [settings.soundEnabled]
  );

  const handleUpdateProfileInfo = useCallback(
    (
      name: string,
      classGroup: string,
      facultyId: FacultyId,
      gender: GenderType
    ) => {
      playUiClick(settings.soundEnabled);
      const safeName = maskBlockedWords(name, 28) || 'Tân sinh viên';
      const safeClass = classGroup
        ? maskBlockedWords(classGroup, 24) || undefined
        : undefined;
      setProfile((prev) => ({
        ...prev,
        name: safeName,
        classGroup: safeClass,
        facultyId,
        gender,
      }));
      setPreviewGender(gender);
      showNotice('Đã cập nhật thông tin Thẻ Sinh Viên!', 'info');
    },
    [settings.soundEnabled, showNotice]
  );

  const handleSendCommunityChat = useCallback(
    (rawText: string, channel: ChatChannel = 'nearby'): { ok: boolean; reason?: string } => {
      const chatCheck = validateUserText(rawText, {
        maxLen: 100,
        fieldLabel: 'Tin nhắn',
      });
      if (!chatCheck.ok) {
        return {
          ok: false,
          reason: chatCheck.reason,
        };
      }
      const text = chatCheck.cleaned;

      const now = Date.now();
      if (now - lastChatSentAtRef.current < 1000) {
        return {
          ok: false,
          reason: 'Chống spam: vui lòng chờ 1 giây trước khi gửi tiếp.',
        };
      }
      lastChatSentAtRef.current = now;
      playUiClick(settings.soundEnabled);

      if (channel === 'nearby') {
        // Ephemeral overhead bubble (15s, visible to nearby players only, never saved to history)
        setLocalChatBubble(text);
        if (localBubbleTimerRef.current !== null) {
          window.clearTimeout(localBubbleTimerRef.current);
        }
        localBubbleTimerRef.current = window.setTimeout(() => {
          setLocalChatBubble(null);
          localBubbleTimerRef.current = null;
        }, 15000);

        if (multiplayerStatus === 'online') {
          void multiplayerClient.sendNearbyChatMessage(text);
        }
        return { ok: true };
      }

      if (multiplayerStatus === 'online') {
        void multiplayerClient.sendChatMessage({
          text,
          senderName: profile.name,
          senderClass: profile.classGroup,
          facultyId: profile.facultyId,
        });
      } else {
        setChatMessages((prev) =>
          [
            ...prev,
            {
              id: `local-${now}`,
              senderId: sessionIdRef.current,
              senderName: profile.name,
              senderClass: profile.classGroup,
              facultyId: profile.facultyId,
              text,
              createdAt: now,
              isLocalOnly: true,
            },
          ].slice(-35)
        );
      }

      return { ok: true };
    },
    [
      multiplayerStatus,
      profile.classGroup,
      profile.facultyId,
      profile.name,
      settings.soundEnabled,
    ]
  );

  const handlePause = useCallback(() => {
    playUiClick(settings.soundEnabled);
    setGamePhase('paused');
  }, [settings.soundEnabled]);

  const handleResume = useCallback(() => {
    playUiClick(settings.soundEnabled);
    setGamePhase('playing');
  }, [settings.soundEnabled]);

  const canFly = profile.backpack === 'jetpack';

  useEffect(() => {
    if (!canFly && isFlying) {
      setIsFlying(false);
    }
  }, [canFly, isFlying]);

  const handleToggleFly = useCallback(() => {
    if (!isFlying && !canFly) {
      playUiClick(settings.soundEnabled);
      showNotice(
        'Cần mua và đeo Balo Tên lửa Khoa học (250 Xu) trong Cửa hàng để bay tự do!',
        'info'
      );
      return;
    }
    playJetpackBoostSound(settings.soundEnabled, !isFlying);
    setRidingBikeHostId(null);
    setSeatedInteractable(null);
    setIsFlying((prev) => {
      if (!prev && !canFly) return false;
      const next = !prev;
      if (next) {
        setInspectingId(null);
        setChattingNpcId(null);
        setActiveCanteenInteractable(null);
        setActiveQuizInteractable(null);
      }
      return next;
    });
  }, [canFly, isFlying, settings.soundEnabled, showNotice]);

  const handleReturnToGate = useCallback(() => {
    playUiClick(settings.soundEnabled);
    setIsFlying(false);
    setRidingBikeHostId(null);
    setSeatedInteractable(null);
    setNearbyLandmarkId(null);
    setNearbyNpcId(null);
    setNearbyInteractableId(null);
    teleportTargetRef.current = [...PLAYER_SPAWN];
    cameraYawRef.current = 0;
    setInspectingId(null);
    setChattingNpcId(null);
    setActiveCanteenInteractable(null);
    setActiveQuizInteractable(null);
    setGamePhase('playing');
  }, [settings.soundEnabled]);

  const handleReturnToTitle = useCallback(() => {
    playUiClick(settings.soundEnabled);
    if (hasActiveSaveRef.current) {
      const snap = buildSaveSnapshot();
      saveProgressData(snap);
      setSavedProgress(snap);
    }
    setIsFlying(false);
    setRidingBikeHostId(null);
    setSeatedInteractable(null);
    teleportTargetRef.current = [...PLAYER_SPAWN];
    cameraYawRef.current = 0;
    setInspectingId(null);
    setChattingNpcId(null);
    setActiveCanteenInteractable(null);
    setActiveQuizInteractable(null);
    setProfileOpen(false);
    setSettingsOpen(false);
    setRefMapOpen(false);
    setIsCreatingCard(false);
    setPreviewOutfit(profile.outfit);
    setPreviewGender(profile.gender);
    setGamePhase('start');
  }, [buildSaveSnapshot, profile.gender, profile.outfit, settings.soundEnabled]);

  const handleTeleportToLandmark = useCallback(
    (landmark: LandmarkData) => {
      playUiClick(settings.soundEnabled);
      setIsFlying(false);
      setRidingBikeHostId(null);
      setSeatedInteractable(null);
      setDiningOrder((prev) => (prev?.status === 'eating' ? null : prev));
      teleportTargetRef.current = [...landmark.spawnFocusPosition];
      setInspectingId(null);
      setChattingNpcId(null);
      setActiveCanteenInteractable(null);
      setActiveQuizInteractable(null);
      setActiveGuestbookId(null);
      setGamePhase('playing');
      showNotice(`Đã dịch chuyển nhanh tới ${landmark.name}`, 'info');
    },
    [settings.soundEnabled, showNotice]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        if (e.code === 'Escape' && gamePhase === 'inspecting') {
          setInspectingId(null);
          setGamePhase('playing');
        } else if (e.code === 'Escape' && gamePhase === 'chatting') {
          setChattingNpcId(null);
          setJustReceivedCard(false);
          setGamePhase('playing');
        } else if (e.code === 'Escape' && gamePhase === 'voice_chat') {
          setVoiceGuideNpcId(null);
          setGamePhase('playing');
        } else if (e.code === 'Escape' && gamePhase === 'guestbook') {
          setActiveGuestbookId(null);
          setGamePhase('playing');
        }
        return;
      }

      if (e.code === 'Escape') {
        if (photoMode) {
          setPhotoFlash(false);
          setPhotoMode(false);
          return;
        }
        if (karaokeModalOpen) {
          setKaraokeModalOpen(false);
          return;
        }
        if (rewardsModalTab) {
          setRewardsModalTab(null);
          return;
        }
        if (profileOpen) {
          setProfileOpen(false);
          return;
        }
        if (refMapOpen) {
          setRefMapOpen(false);
          return;
        }
        if (settingsOpen) {
          setSettingsOpen(false);
          return;
        }
        if (gamePhase === 'quest_complete') {
          setGamePhase('playing');
          return;
        }
        if (gamePhase === 'guestbook') {
          setActiveGuestbookId(null);
          setGamePhase('playing');
          return;
        }
        if (gamePhase === 'event_invite') {
          setGamePhase('playing');
          return;
        }
        if (gamePhase === 'canteen_menu') {
          setActiveCanteenInteractable(null);
          setGamePhase('playing');
          return;
        }
        if (gamePhase === 'quiz') {
          setActiveQuizInteractable(null);
          setGamePhase('playing');
          return;
        }
        if (gamePhase === 'chatting') {
          setChattingNpcId(null);
          setJustReceivedCard(false);
          setGamePhase('playing');
          return;
        }
        if (gamePhase === 'voice_chat') {
          setVoiceGuideNpcId(null);
          setGamePhase('playing');
          return;
        }
        if (gamePhase === 'inspecting') {
          setInspectingId(null);
          setGamePhase('playing');
          return;
        }
        if (toolboxOpen) {
          setToolboxOpen(false);
          return;
        }
        if (gamePhase === 'playing') {
          setGamePhase('paused');
          return;
        }
        if (gamePhase === 'paused') {
          setGamePhase('playing');
        }
      } else if (e.code === 'KeyP' && !e.repeat) {
        if (
          settingsOpen ||
          refMapOpen ||
          profileOpen ||
          rewardsModalTab ||
          karaokeModalOpen ||
          photoMode
        ) {
          return;
        }
        if (gamePhase === 'playing') {
          setToolboxOpen(false);
          setGamePhase('paused');
        } else if (gamePhase === 'paused') setGamePhase('playing');
      } else if (
        gamePhase === 'playing' &&
        !settingsOpen &&
        !refMapOpen &&
        !profileOpen &&
        !rewardsModalTab &&
        !karaokeModalOpen
      ) {
        if (e.code === 'KeyH' && !e.repeat) {
          setToolboxOpen(false);
          handleTogglePhotoMode();
        } else if (!photoMode && e.code === 'KeyM' && !e.repeat) {
          playUiClick(settings.soundEnabled);
          setHudHidden(false);
          setShowMinimap((v) => !v);
        } else if (!photoMode && e.code === 'KeyU' && !e.repeat) {
          playUiClick(settings.soundEnabled);
          setToolboxOpen(false);
          setHudHidden((v) => !v);
        } else if (!photoMode && (e.code === 'Enter' || e.code === 'NumpadEnter') && !e.repeat) {
          e.preventDefault();
          setHudHidden(false);
          setShowChatPanel(true);
          setChatFocusTrigger((c) => c + 1);
        } else if (!photoMode && e.code === 'Digit1' && !e.repeat) {
          handleTriggerEmote('wave');
        } else if (!photoMode && e.code === 'Digit2' && !e.repeat) {
          handleTriggerEmote('celebrate');
        } else if (!photoMode && e.code === 'Digit3' && !e.repeat) {
          handleTriggerEmote('heart');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    gamePhase,
    handleTogglePhotoMode,
    handleTriggerEmote,
    karaokeModalOpen,
    photoMode,
    profileOpen,
    refMapOpen,
    rewardsModalTab,
    settings.soundEnabled,
    settingsOpen,
    toolboxOpen,
  ]);

  // Lock page scrolling & rubber-banding while actively playing on mobile touch browsers
  useEffect(() => {
    if (
      gamePhase !== 'playing' ||
      settingsOpen ||
      refMapOpen ||
      profileOpen ||
      rewardsModalTab ||
      karaokeModalOpen
    ) {
      return;
    }
    const preventPageScroll = (e: TouchEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-allow-scroll="true"]')) return;
      e.preventDefault();
    };
    document.addEventListener('touchmove', preventPageScroll, { passive: false });
    return () => {
      document.removeEventListener('touchmove', preventPageScroll);
    };
  }, [
    gamePhase,
    karaokeModalOpen,
    profileOpen,
    refMapOpen,
    rewardsModalTab,
    settingsOpen,
  ]);

  const isActiveGameplay =
    gamePhase === 'playing' &&
    !settingsOpen &&
    !refMapOpen &&
    !profileOpen &&
    !rewardsModalTab &&
    !karaokeModalOpen;
  const dailyCompletedCount =
    (dailyQuests.eatDone ? 1 : 0) +
    (dailyQuests.studyDone ? 1 : 0) +
    (dailyQuests.sportDone ? 1 : 0);
  const activeOutfit = gamePhase === 'start' ? previewOutfit : profile.outfit;
  const activeGender = gamePhase === 'start' ? previewGender : profile.gender;
  const startPreviewFocus =
    gamePhase === 'start' &&
    (isCreatingCard || !savedProgress) &&
    !settingsOpen &&
    !refMapOpen;
  const hasInteractTarget = Boolean(
    nearbyInteractable ||
      nearbyBikeHost ||
      nearbyNpcId ||
      nearbyGuestbookId ||
      nearbyLandmarkId
  );
  const interactHintLabel = nearbyInteractable
    ? (nearbyInteractable.kind === 'seat' ||
        nearbyInteractable.kind === 'fitness_equipment') &&
      occupiedSeatIds.has(nearbyInteractable.id)
      ? 'Đang có người dùng'
      : nearbyInteractable.promptLabel
    : nearbyBikeHost
    ? 'Ngồi sau'
    : nearbyNpc
    ? 'Nói chuyện'
    : nearbyGuestbook
    ? 'Lưu bút'
    : nearbyLandmark
    ? 'Thông tin'
    : null;

  const effectiveNearbyInteractable = useMemo(() => {
    if (!nearbyInteractable) return null;
    if (
      (nearbyInteractable.kind === 'seat' ||
        nearbyInteractable.kind === 'fitness_equipment') &&
      occupiedSeatIds.has(nearbyInteractable.id)
    ) {
      return {
        ...nearbyInteractable,
        promptLabel: 'Đang có người dùng',
      };
    }
    return nearbyInteractable;
  }, [nearbyInteractable, occupiedSeatIds]);

  return (
    <main
      className={`relative w-full h-full overflow-hidden select-none ${
        isActiveGameplay ? 'touch-game-lock' : ''
      } ${
        inAppWebView || showTouchControls || settings.quality === 'low'
          ? 'no-canvas-blur'
          : ''
      }`}
    >
      {inAppWebView && !webViewBannerDismissed && !photoMode && (
        <WebViewSmoothBanner onDismiss={() => setWebViewBannerDismissed(true)} />
      )}

      <CampusScene
        gamePhase={gamePhase}
        settings={settings}
        outfit={activeOutfit}
        gender={activeGender}
        localChatBubble={localChatBubble}
        localEmote={localEmote}
        photoMode={photoMode}
        remotePlayers={remotePlayers}
        startPreviewFocus={startPreviewFocus}
        isFlying={isFlying}
        nearbyLandmarkId={nearbyLandmarkId}
        nearbyNpcId={nearbyNpcId}
        nearbyGuestbookId={nearbyGuestbookId}
        nearbyInteractableId={nearbyInteractableId}
        seatedInteractable={seatedInteractable}
        preventMoveStandUp={Boolean(
          seatedInteractable?.id.startsWith(BANH_DA_CUA_SEAT_PREFIX) &&
            diningOrder &&
            (diningOrder.status === 'eating' || diningOrder.status === 'waiting_15s')
        )}
        diningOrder={diningOrder}
        occupiedSeatIds={occupiedSeatIds}
        heldItem={heldItem}
        energyFlashAt={energyFlashAt}
        tvChannels={tvChannels}
        visitedIds={visitedIds}
        playerPosRef={playerPosRef}
        playerYawRef={playerYawRef}
        cameraYawRef={cameraYawRef}
        teleportTargetRef={teleportTargetRef}
        captureScreenshotRef={captureScreenshotRef}
        recenterSeq={recenterSeq}
        touchInputRef={touchInputRef}
        touchLookDeltaRef={touchLookDeltaRef}
        onNearbyLandmarkChange={setNearbyLandmarkId}
        onNearbyNpcChange={setNearbyNpcId}
        onNearbyInteractableChange={setNearbyInteractableId}
        onNearbyGuestbookChange={setNearbyGuestbookId}
        onNearbyBikeHostChange={setNearbyBikeHostId}
        onDismountBike={() => {
          playUiClick(settings.soundEnabled);
          handleDismountBike('Đã xuống khỏi yên sau xe đạp.');
        }}
        onInteriorLocationChange={setInteriorLocation}
        onStandUp={handleStandUp}
        onInteract={handleInteract}
        onToggleFly={handleToggleFly}
        playerName={profile.name}
        localSessionId={sessionIdRef.current}
        multiplayerStatus={multiplayerStatus}
        shootTriggerRef={shootBallTriggerRef}
        resetMatchTriggerRef={resetMatchTriggerRef}
        onFootballHUDChange={setFootballHUD}
        accessory={gamePhase === 'start' ? 'none' : profile.accessory ?? 'none'}
        backpack={gamePhase === 'start' ? 'classic' : profile.backpack ?? 'classic'}
        vehicle={gamePhase === 'start' ? 'foot' : profile.vehicle ?? 'foot'}
        ridingBikeHostId={ridingBikeHostId}
        foodBuffUntil={foodBuffUntil}
        trackRaceActive={trackRace.active}
        trackCheckpointIdx={trackRace.checkpointIdx}
        onReachTrackCheckpoint={handleReachTrackCheckpoint}
        onDiscoverCouple={handleDiscoverCouple}
        dailyTreasures={dailyTreasures}
        collectedTreasureIds={dailyTreasure.collectedIds}
        nearbyCheckinSpotId={nearbyCheckinSpotId}
        onCollectTreasure={handleCollectTreasure}
        onNearbyCheckinSpotChange={setNearbyCheckinSpotId}
        weather={resolvedWeather}
        insideBuilding={interiorLocation.buildingId !== null}
        karaokeState={karaokeState}
        speakingPeerIds={playerVoice.speakingPeerIds}
      />

      {gamePhase === 'start' && (
        <StartScreen
          savedProgress={savedProgress}
          previewOutfit={previewOutfit}
          previewGender={previewGender}
          isCreatingCard={isCreatingCard}
          onPreviewOutfitChange={setPreviewOutfit}
          onPreviewGenderChange={setPreviewGender}
          onSetCreatingCard={setIsCreatingCard}
          onCreateStudentCard={handleCreateStudentCard}
          onContinueSaved={handleContinueSaved}
          onResetSavedProgress={handleResetSavedProgress}
          onOpenSettings={() => {
            playUiClick(settings.soundEnabled);
            setSettingsOpen(true);
          }}
          onOpenReferenceMap={() => {
            playUiClick(settings.soundEnabled);
            setRefMapOpen(true);
          }}
        />
      )}

      {gamePhase === 'playing' && (
        <GameHUD
          settings={settings}
          studentProfile={profile}
          unlockedBadgesCount={unlockedBadges.length}
          multiplayerStatus={multiplayerStatus}
          onlineCount={1 + remotePlayers.length}
          remotePlayers={remotePlayers}
          showTouchControls={showTouchControls}
          canFly={canFly}
          isFlying={isFlying}
          energy={energy}
          heldItem={heldItem}
          questStep={questStep}
          hasStudentCard={hasStudentCard}
          photoMode={photoMode}
          photoFlash={photoFlash}
          hudNotice={hudNotice}
          nearbyLandmark={nearbyLandmark}
          nearbyNpc={nearbyNpc}
          nearbyGuestbook={nearbyGuestbook}
          nearbyInteractable={effectiveNearbyInteractable}
          nearbyBikeHost={nearbyBikeHost}
          ridingBikeHost={ridingBikeHost}
          seatedInteractable={seatedInteractable}
          diningOrder={diningOrder}
          diningWaitSeconds={diningWaitSeconds}
          interiorLocation={interiorLocation}
          visitedIds={visitedIds}
          playerPosRef={playerPosRef}
          playerYawRef={playerYawRef}
          hudHidden={hudHidden}
          toolboxOpen={toolboxOpen}
          showMinimap={showMinimap}
          showQuestPanel={showQuestPanel}
          showChatPanel={showChatPanel}
          showStatusPanel={showStatusPanel}
          onInspect={handleInteract}
          onBoardBike={handleBoardBike}
          onDismountBike={() => {
            playUiClick(settings.soundEnabled);
            handleDismountBike('Đã xuống khỏi yên sau xe đạp.');
          }}
          onStandUp={handleStandUp}
          onOpenSeatOrderMenu={handleOpenSeatOrderMenu}
          onFinishEating={handleStandUp}
          onToggleFly={handleToggleFly}
          onReturnToGate={handleReturnToGate}
          onPause={handlePause}
          onOpenSettings={() => {
            playUiClick(settings.soundEnabled);
            setSettingsOpen(true);
          }}
          onOpenReferenceMap={() => {
            playUiClick(settings.soundEnabled);
            setRefMapOpen(true);
          }}
          onOpenProfile={() => {
            playUiClick(settings.soundEnabled);
            setProfileOpen(true);
          }}
          onSetQuality={(quality) => {
            playUiClick(settings.soundEnabled);
            updateSettings({ ...settings, quality });
          }}
          onToggleSound={handleToggleSound}
          onTakePhoto={handleTogglePhotoMode}
          onCapturePhotoNow={handleCapturePhotoNow}
          onExitPhotoMode={() => {
            playUiClick(settings.soundEnabled);
            setPhotoFlash(false);
            setPhotoMode(false);
          }}
          onTriggerEmote={handleTriggerEmote}
          onFastTravelLandmark={handleTeleportToLandmark}
          onToggleHudHidden={() => {
            playUiClick(settings.soundEnabled);
            setToolboxOpen(false);
            setHudHidden((v) => !v);
          }}
          onToggleToolbox={() => {
            playUiClick(settings.soundEnabled);
            setToolboxOpen((v) => !v);
          }}
          onCloseToolbox={() => setToolboxOpen(false)}
          onToggleMinimap={() => {
            playUiClick(settings.soundEnabled);
            setShowMinimap((v) => !v);
          }}
          onToggleQuestPanel={() => {
            playUiClick(settings.soundEnabled);
            setShowQuestPanel((v) => !v);
          }}
          onToggleChatPanel={() => {
            playUiClick(settings.soundEnabled);
            setShowChatPanel((v) => !v);
          }}
          onToggleStatusPanel={() => {
            playUiClick(settings.soundEnabled);
            setShowStatusPanel((v) => !v);
          }}
          onToggleControlsHint={() => {
            playUiClick(settings.soundEnabled);
            updateSettings({ ...settings, showControls: !settings.showControls });
          }}
          onToggleAutoFollow={() => {
            playUiClick(settings.soundEnabled);
            updateSettings({
              ...settings,
              autoFollowCamera: !settings.autoFollowCamera,
            });
          }}
          onRecenterCamera={() => {
            playUiClick(settings.soundEnabled);
            setRecenterSeq((n) => n + 1);
          }}
          footballHUD={footballHUD}
          onShootBall={() => shootBallTriggerRef.current?.()}
          onResetFootballMatch={() => {
            playUiClick(settings.soundEnabled);
            resetMatchTriggerRef.current?.();
          }}
          coins={coins}
          repPoints={repPoints}
          dailyCompletedCount={dailyCompletedCount}
          streakCanClaim={canClaimDailyStreakToday(dailyStreak)}
          currentStreak={dailyStreak.currentStreak}
          dailyTreasures={dailyTreasures}
          collectedTreasureIds={dailyTreasure.collectedIds}
          nearbyCheckinSpot={nearbyCheckinSpot}
          photoFrame={photoFrame}
          checkinBonusClaimedToday={dailyCheckinPhoto.rewardedToday}
          onSelectPhotoFrame={(frame) => {
            playUiClick(settings.soundEnabled);
            setPhotoFrame(frame);
          }}
          foodBuffSeconds={foodBuffSeconds}
          trackRaceHUD={{
            active: trackRace.active,
            checkpointIdx: trackRace.checkpointIdx,
            elapsedSec: trackRace.elapsedSec,
            bestLapSec,
          }}
          onOpenRewardsTab={(tab) => {
            playUiClick(settings.soundEnabled);
            setRewardsModalTab(tab);
          }}
          onCancelTrackRace={() => {
            playUiClick(settings.soundEnabled);
            setTrackRace({
              active: false,
              checkpointIdx: 0,
              startedAt: 0,
              elapsedSec: 0,
            });
            showNotice('Đã hủy lượt chạy đường Piste.', 'info');
          }}
          weather={resolvedWeather}
          weatherRefreshing={weatherRefreshing}
          onChangeWeatherMode={(mode: WeatherMode) => {
            playUiClick(settings.soundEnabled);
            updateSettings({ ...settings, weatherMode: mode });
          }}
          onOpenVoiceChat={() => {
            playUiClick(settings.soundEnabled);
            setToolboxOpen(false);
            const fallbackVol =
              CAMPUS_NPCS.find((n) => n.id === nearbyNpcId) ??
              CAMPUS_NPCS.find((n) => n.isVolunteer && !n.isGuard) ??
              null;
            setVoiceGuideNpcId(fallbackVol?.id ?? null);
            setGamePhase('voice_chat');
          }}
          onRefreshWeather={() => {
            playUiClick(settings.soundEnabled);
            setWeatherRefreshing(true);
            fetchKienAnWeather(true)
              .then((next) => {
                setLiveWeather(next);
                setKienAnClockLabel(getKienAnLocalTime().label);
              })
              .finally(() => {
                setWeatherRefreshing(false);
              });
          }}
          karaokeState={karaokeState}
          karaokeAudioSnap={karaokeAudioSnap}
          karaokeLocalMuted={karaokeLocalMuted}
          onOpenKaraokeModal={() => {
            playUiClick(settings.soundEnabled);
            setKaraokeModalOpen(true);
          }}
          onToggleKaraokeMute={() => {
            playUiClick(settings.soundEnabled);
            setKaraokeLocalMuted((prev) => {
              const next = !prev;
              karaokeAudioEngine.setLocalMuted(next);
              return next;
            });
          }}
          onUnlockKaraokeAudio={() => {
            void karaokeAudioEngine.unlockWithGesture();
          }}
          voiceStatus={playerVoice.status}
          voiceMicEnabled={playerVoice.micEnabled}
          voiceIsMuted={playerVoice.isMuted}
          voiceIsDeafened={playerVoice.isDeafened}
          voiceGainBoost={playerVoice.voiceGainBoost}
          voiceClearVocalMode={playerVoice.clearVocalMode}
          voiceNoiseSuppression={playerVoice.noiseSuppressionEnabled}
          voiceAudioNormalization={playerVoice.audioNormalizationEnabled}
          voicePushToTalkMode={playerVoice.pushToTalkMode}
          voicePttHolding={playerVoice.pttHolding}
          voiceLocalSpeaking={playerVoice.localSpeaking}
          voicePeers={playerVoice.peers}
          voiceMutedPeerIds={playerVoice.mutedPeerIds}
          voiceErrorMessage={playerVoice.errorMessage}
          voiceAudioUnlockNeeded={playerVoice.audioUnlockNeeded}
          onUnlockVoiceAudio={() => {
            playUiClick(settings.soundEnabled);
            playerVoice.unlockAudioPlayback();
          }}
          onJoinVoice={(withMic) => {
            playUiClick(settings.soundEnabled);
            void playerVoice.joinVoice({ withMic });
          }}
          onLeaveVoice={() => {
            playUiClick(settings.soundEnabled);
            playerVoice.leaveVoice();
          }}
          onToggleVoiceMic={() => {
            playUiClick(settings.soundEnabled);
            playerVoice.toggleMic();
          }}
          onToggleVoiceDeafen={() => {
            playUiClick(settings.soundEnabled);
            playerVoice.toggleDeafen();
          }}
          onSetVoiceGainBoost={(boost) => {
            playUiClick(settings.soundEnabled);
            playerVoice.setVoiceGainBoost(boost);
          }}
          onSetVoiceClearVocalMode={(clear) => {
            playUiClick(settings.soundEnabled);
            playerVoice.setClearVocalMode(clear);
          }}
          onSetVoiceNoiseSuppression={(nextEnabled) => {
            playUiClick(settings.soundEnabled);
            playerVoice.setNoiseSuppressionEnabled(nextEnabled);
          }}
          onSetVoiceAudioNormalization={(nextEnabled) => {
            playUiClick(settings.soundEnabled);
            playerVoice.setAudioNormalizationEnabled(nextEnabled);
          }}
          onSetVoicePushToTalkMode={(ptt) => {
            playUiClick(settings.soundEnabled);
            playerVoice.setPushToTalkMode(ptt);
          }}
          onSetVoicePushToTalkPressed={(pressed) => {
            playerVoice.setPushToTalkPressed(pressed);
          }}
          onToggleMuteVoicePeer={(peerId) => {
            playUiClick(settings.soundEnabled);
            playerVoice.toggleMutePeer(peerId);
          }}
        />
      )}

      {isActiveGameplay && (
        <CommunityChat
          messages={chatMessages}
          status={multiplayerStatus}
          showTouchControls={showTouchControls}
          photoMode={photoMode}
          hidden={hudHidden || !showChatPanel}
          localSessionId={sessionIdRef.current}
          focusTrigger={chatFocusTrigger}
          activeNearbyBubble={localChatBubble}
          onSendMessage={handleSendCommunityChat}
        />
      )}

      {isActiveGameplay && (
        <MobileTouchControls
          visible={showTouchControls && !photoMode}
          canFly={canFly}
          isFlying={isFlying}
          isSeated={Boolean(seatedInteractable)}
          isRidingBike={Boolean(ridingBikeHost)}
          isEating={Boolean(
            seatedInteractable?.id.startsWith(BANH_DA_CUA_SEAT_PREFIX) &&
              diningOrder?.status === 'eating'
          )}
          hasInteractTarget={hasInteractTarget}
          interactHintLabel={interactHintLabel}
          nearBall={footballHUD.nearBall}
          onShootBall={() => shootBallTriggerRef.current?.()}
          touchInputRef={touchInputRef}
          touchLookDeltaRef={touchLookDeltaRef}
          onInteract={handleInteract}
          onToggleFly={handleToggleFly}
        />
      )}

      {gamePhase === 'inspecting' && inspectingLandmark && (
        <LandmarkModal
          landmark={inspectingLandmark}
          userMemories={userMemories[inspectingLandmark.id] ?? []}
          onAddMemory={handleAddMemory}
          onClose={() => {
            playUiClick(settings.soundEnabled);
            setInspectingId(null);
            setGamePhase('playing');
          }}
        />
      )}

      {gamePhase === 'chatting' && chattingNpc && (
        <VolunteerChatModal
          npc={chattingNpc}
          questStep={questStep}
          justReceivedCard={justReceivedCard}
          playerContext={{
            x: playerPosRef.current.x,
            z: playerPosRef.current.z,
            nearbyLandmarkName: nearbyLandmark?.name ?? null,
            interiorBuildingName: interiorLocation.buildingName,
            interiorFloor: interiorLocation.buildingId ? interiorLocation.floor : null,
          }}
          onSwitchToVolunteer={() => {
            playUiClick(settings.soundEnabled);
            const fallbackVol = CAMPUS_NPCS.find((n) => n.isVolunteer && !n.isGuard);
            if (fallbackVol) {
              setChattingNpcId(fallbackVol.id);
            }
          }}
          onOpenVoiceChat={() => {
            playUiClick(settings.soundEnabled);
            setVoiceGuideNpcId(chattingNpc.id);
            setChattingNpcId(null);
            setJustReceivedCard(false);
            setGamePhase('voice_chat');
          }}
          onClose={() => {
            playUiClick(settings.soundEnabled);
            setChattingNpcId(null);
            setJustReceivedCard(false);
            setGamePhase('playing');
          }}
        />
      )}

      {gamePhase === 'voice_chat' && (
        <LiveVoiceModal
          guideNpc={
            voiceGuideNpcId
              ? CAMPUS_NPCS.find((n) => n.id === voiceGuideNpcId) ?? null
              : null
          }
          playerContext={{
            x: playerPosRef.current.x,
            z: playerPosRef.current.z,
            nearbyLandmarkName: nearbyLandmark?.name ?? null,
            interiorBuildingName: interiorLocation.buildingName,
            interiorFloor: interiorLocation.buildingId
              ? interiorLocation.floor
              : null,
          }}
          onClose={() => {
            playUiClick(settings.soundEnabled);
            setVoiceGuideNpcId(null);
            setGamePhase('playing');
          }}
        />
      )}

      {gamePhase === 'canteen_menu' && activeCanteenInteractable && (
        <CanteenMenuModal
          interactableId={activeCanteenInteractable.id}
          buildingTitle={activeCanteenInteractable.title}
          energy={energy}
          questStep={questStep}
          isSeatedAtSidewalk={Boolean(
            seatedInteractable?.id.startsWith(BANH_DA_CUA_SEAT_PREFIX)
          )}
          onBuyItem={handleBuyCanteenItem}
          onClose={() => {
            playUiClick(settings.soundEnabled);
            setActiveCanteenInteractable(null);
            setGamePhase('playing');
          }}
        />
      )}

      {gamePhase === 'quiz' && activeQuizInteractable && (
        <KnowledgeQuizModal
          sourceTitle={activeQuizInteractable.title}
          sourceKind={
            activeQuizInteractable.kind === 'bookshelf'
              ? 'bookshelf'
              : activeQuizInteractable.kind === 'librarian'
              ? 'librarian'
              : 'chalkboard'
          }
          initialIndex={activeQuizInteractable.quizIndex ?? 0}
          challengeMode={
            questStep === 3 && activeQuizInteractable.buildingId === 'bld-c4'
          }
          soundEnabled={settings.soundEnabled}
          onRewardEnergy={handleRewardEnergy}
          onChallengeComplete={handleLibraryChallengeComplete}
          onClose={() => {
            playUiClick(settings.soundEnabled);
            setActiveQuizInteractable(null);
            setGamePhase('playing');
          }}
        />
      )}

      {gamePhase === 'guestbook' && activeGuestbook && (
        <GuestbookModal
          hotspot={activeGuestbook}
          defaultAuthor={profile.name}
          defaultClass={
            profile.classGroup ||
            (FACULTIES.find((f) => f.id === profile.facultyId)?.shortName ?? 'ĐHHP')
          }
          multiplayerStatus={multiplayerStatus}
          onSubmitted={() => {
            playInspectChime(settings.soundEnabled, true);
            showNotice(`Đã ghi lưu bút tại ${activeGuestbook.title}!`, 'info');
          }}
          onClose={() => {
            playUiClick(settings.soundEnabled);
            setActiveGuestbookId(null);
            setGamePhase('playing');
          }}
        />
      )}

      {gamePhase === 'event_invite' && (
        <Event2011InviteModal
          attendees={event2011Attendees}
          localSessionId={sessionIdRef.current}
          multiplayerStatus={multiplayerStatus}
          rewardClaimed={discoveredSecrets.includes(EVENT_2011_REWARD_SECRET_ID)}
          onToggleJoin={async (joining) => {
            const ok = await multiplayerClient.setEventRsvp(
              EVENT_2011_ID,
              joining,
              {
                name: profile.name,
                facultyId: profile.facultyId,
                classGroup: profile.classGroup,
              }
            );
            // Optimistically sync local UI list when offline or immediately before RTDB roundtrip
            setEvent2011Attendees((prev) => {
              const filtered = prev.filter(
                (entry) => entry.sessionId !== sessionIdRef.current
              );
              if (!joining) return filtered;
              return [
                {
                  id: sessionIdRef.current,
                  sessionId: sessionIdRef.current,
                  name: profile.name,
                  facultyId: profile.facultyId,
                  classGroup: profile.classGroup,
                  joinedAt: Date.now(),
                },
                ...filtered,
              ];
            });
            if (joining) {
              if (!discoveredSecretsRef.current.includes(EVENT_2011_REWARD_SECRET_ID)) {
                const nextSecrets = [
                  ...discoveredSecretsRef.current,
                  EVENT_2011_REWARD_SECRET_ID,
                ];
                discoveredSecretsRef.current = nextSecrets;
                setDiscoveredSecrets(nextSecrets);
                playQuestCompleteDing(settings.soundEnabled);
                grantReward({
                  coins: EVENT_2011_REWARD_COINS,
                  rep: EVENT_2011_REWARD_REP,
                  notice: `Đã xác nhận tham gia Sự kiện 20/11 · +${EVENT_2011_REWARD_COINS} Xu, +${EVENT_2011_REWARD_REP} ĐRL!`,
                });
              } else {
                playInspectChime(settings.soundEnabled, true);
                showNotice(
                  ok
                    ? 'Đã xác nhận tham gia Lễ Kỷ niệm 20/11!'
                    : 'Đã lưu xác nhận tham gia trên thiết bị của bạn.',
                  'energy'
                );
              }
            } else {
              playUiClick(settings.soundEnabled);
              showNotice('Đã hủy đăng ký tham gia Sự kiện 20/11.', 'info');
            }
          }}
          onGoToAuditorium={() => {
            const a1Landmark = LANDMARKS.find((l) => l.id === 'a1');
            if (a1Landmark) {
              handleTeleportToLandmark(a1Landmark);
            } else {
              setGamePhase('playing');
            }
          }}
          onClose={() => {
            playUiClick(settings.soundEnabled);
            setGamePhase('playing');
          }}
        />
      )}

      {gamePhase === 'quest_complete' && (
        <QuestCompletionModal
          elapsedSeconds={questElapsedSeconds}
          onRestart={handleRestartQuests}
          onContinue={() => {
            playUiClick(settings.soundEnabled);
            setGamePhase('playing');
          }}
        />
      )}

      {gamePhase === 'paused' && (
        <PauseModal
          visitedIds={visitedIds}
          onResume={handleResume}
          onOpenSettings={() => {
            playUiClick(settings.soundEnabled);
            setSettingsOpen(true);
          }}
          onTeleportToLandmark={handleTeleportToLandmark}
          onReturnToGate={handleReturnToGate}
          onReturnToTitle={handleReturnToTitle}
        />
      )}

      {profileOpen && gamePhase === 'playing' && (
        <StudentCardModal
          profile={profile}
          questStep={questStep}
          hasStudentCard={hasStudentCard}
          visitedIds={visitedIds}
          purchasedItems={purchasedItems}
          totalPurchases={totalPurchases}
          workoutsCompleted={workoutsCompleted}
          unlockedBadges={unlockedBadges}
          onChangeOutfit={handleChangeOutfit}
          onUpdateProfileInfo={handleUpdateProfileInfo}
          onResetAll={handleResetSavedProgress}
          onClose={() => {
            playUiClick(settings.soundEnabled);
            setProfileOpen(false);
          }}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          onUpdate={updateSettings}
          onClose={() => {
            playUiClick(settings.soundEnabled);
            setSettingsOpen(false);
          }}
        />
      )}

      {rewardsModalTab && gamePhase === 'playing' && (
        <CampusRewardsModal
          initialTab={rewardsModalTab}
          coins={coins}
          repPoints={repPoints}
          goalsScored={goalsScored}
          bestLapSec={bestLapSec}
          localStudentId={profile.studentId}
          localStudentName={profile.name}
          equippedAccessory={profile.accessory ?? 'none'}
          equippedBackpack={profile.backpack ?? 'classic'}
          equippedVehicle={profile.vehicle ?? 'foot'}
          ownedAccessories={ownedAccessories}
          ownedBackpacks={ownedBackpacks}
          ownedVehicles={ownedVehicles}
          dailyQuests={dailyQuests}
          dailyStreak={dailyStreak}
          dailyTreasures={dailyTreasures}
          dailyTreasureProgress={dailyTreasure}
          dailyCheckinPhoto={dailyCheckinPhoto}
          leaderboardEntries={leaderboardEntries}
          onClaimDailyStreak={handleClaimDailyStreak}
          onBuyOrEquipAccessory={handleBuyOrEquipAccessory}
          onBuyOrEquipBackpack={handleBuyOrEquipBackpack}
          onBuyOrEquipVehicle={handleBuyOrEquipVehicle}
          onClose={() => {
            playUiClick(settings.soundEnabled);
            setRewardsModalTab(null);
          }}
        />
      )}

      {refMapOpen && (
        <ReferenceMapModal
          isInGame={gamePhase !== 'start'}
          playerPosRef={playerPosRef}
          playerYawRef={playerYawRef}
          visitedIds={visitedIds}
          remotePlayers={remotePlayers}
          dailyTreasures={dailyTreasures}
          collectedTreasureIds={dailyTreasure.collectedIds}
          onFastTravelLandmark={handleTeleportToLandmark}
          onClose={() => {
            playUiClick(settings.soundEnabled);
            setRefMapOpen(false);
          }}
        />
      )}

      {capturedPhoto && (
        <CapturedPhotoModal
          photo={capturedPhoto}
          isInAppBrowser={inAppWebView}
          onClose={() => {
            playUiClick(settings.soundEnabled);
            setCapturedPhoto(null);
          }}
        />
      )}

      <KaraokeSpeakerModal
        open={karaokeModalOpen && gamePhase === 'playing'}
        karaokeState={karaokeState}
        audioSnap={karaokeAudioSnap}
        resolvingFullTrack={karaokeResolvingFull}
        localMuted={karaokeLocalMuted}
        localVolume={karaokeLocalVolume}
        regionalListenerCount={regionalKaraokeListenerCount}
        playlistTracks={karaokePlaylistTracks}
        onTracksLoaded={handleTracksLoaded}
        onSelectTrack={handleSelectKaraokeTrack}
        onSeek={(sec) => {
          const clampedSec = Math.max(0, sec);
          karaokeAudioEngine.seekTo(clampedSec);
          const cur = karaokeStateRef.current;
          const serverNow = multiplayerClient.getServerNow();
          publishKaraokeState({
            ...cur,
            isPlaying: true,
            startedAt: Math.round(serverNow - clampedSec * 1000),
            pausedPositionSec: Number(clampedSec.toFixed(2)),
            seq: (cur.seq ?? 0) + 1,
            lastAction: 'seek',
            djName: profile.name,
            djId: sessionIdRef.current,
            updatedAt: serverNow,
          });
        }}
        onTogglePlay={() => {
          void handleToggleKaraokePlay();
        }}
        onNextTrack={() => {
          void stepKaraokeTrack(1);
        }}
        onPrevTrack={() => {
          void stepKaraokeTrack(-1);
        }}
        onVolumeChange={(vol) => {
          setKaraokeLocalVolume(vol);
          if (vol > 0 && karaokeLocalMuted) {
            setKaraokeLocalMuted(false);
            karaokeAudioEngine.setLocalMuted(false);
          }
          karaokeAudioEngine.setUserVolume(vol);
        }}
        onToggleLocalMute={() => {
          setKaraokeLocalMuted((prev) => {
            const next = !prev;
            karaokeAudioEngine.setLocalMuted(next);
            return next;
          });
        }}
        onUnlockAudio={() => {
          void karaokeAudioEngine.unlockWithGesture();
        }}
        onClose={() => {
          playUiClick(settings.soundEnabled);
          setKaraokeModalOpen(false);
        }}
      />

      {/* Persistent hidden full-song audio mount (kept 2x2 off-sight so YouTube IFrame API streams uninterrupted) */}
      <div className="fixed bottom-0 right-0 w-[2px] h-[2px] opacity-[0.01] pointer-events-none overflow-hidden -z-10">
        <div
          id="dhhp-karaoke-yt-stage"
          ref={(el) => karaokeAudioEngine.attachStageElement(el)}
          className="w-full aspect-video bg-black"
        />
      </div>
    </main>
  );
}
