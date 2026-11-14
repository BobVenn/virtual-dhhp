import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { CampusScene } from './components/three/CampusScene';
import { CanteenMenuModal } from './components/ui/CanteenMenuModal';
import { GameHUD } from './components/ui/GameHUD';
import { KnowledgeQuizModal } from './components/ui/KnowledgeQuizModal';
import { LandmarkModal } from './components/ui/LandmarkModal';
import { MobileTouchControls } from './components/ui/MobileTouchControls';
import { PauseModal } from './components/ui/PauseModal';
import { QuestCompletionModal } from './components/ui/QuestCompletionModal';
import { ReferenceMapModal } from './components/ui/ReferenceMapModal';
import { SettingsModal } from './components/ui/SettingsModal';
import { StartScreen } from './components/ui/StartScreen';
import { VolunteerChatModal } from './components/ui/VolunteerChatModal';
import {
  DEFAULT_SETTINGS,
  LANDMARKS,
  PLAYER_SPAWN,
} from './data/campusData';
import {
  CanteenMenuItem,
  INTERACTABLE_BY_ID,
  TV_CHANNELS,
} from './data/interactables';
import { FITNESS_STATION_BY_ID } from './data/fitnessEquipment';
import { CAMPUS_NPCS, GATE_ONBOARDING_NPC_IDS } from './data/npcs';
import {
  CampusMemory,
  GamePhase,
  GameSettings,
  HeldItemType,
  InteriorLocationState,
  LandmarkData,
  QuestStep,
  TouchInputState,
  WorldInteractable,
} from './types/campus';
import {
  playCameraShutter,
  playInspectChime,
  playQuestCompleteDing,
  playUiClick,
} from './utils/audio';
import { useShowTouchControls } from './utils/mobile';

const STORAGE_SETTINGS_KEY = 'dhhp-campus-settings-v1';
const STORAGE_MEMORIES_KEY = 'dhhp-campus-memories-v1';
const STORAGE_VISITED_KEY = 'dhhp-campus-visited-v1';

function loadStoredSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Omit<Partial<GameSettings>, 'quality'> & {
      quality?: string;
    };
    let quality = DEFAULT_SETTINGS.quality;
    if (parsed.quality === 'performance' || parsed.quality === 'low') {
      quality = 'low';
    } else if (parsed.quality === 'balanced' || parsed.quality === 'high') {
      quality = 'high';
    } else if (parsed.quality === 'ultra') {
      quality = 'ultra';
    }
    return { ...DEFAULT_SETTINGS, ...parsed, quality };
  } catch {
    return DEFAULT_SETTINGS;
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
  const [nearbyInteractableId, setNearbyInteractableId] = useState<string | null>(null);
  const [seatedInteractable, setSeatedInteractable] =
    useState<WorldInteractable | null>(null);
  const [activeCanteenInteractable, setActiveCanteenInteractable] =
    useState<WorldInteractable | null>(null);
  const [activeQuizInteractable, setActiveQuizInteractable] =
    useState<WorldInteractable | null>(null);
  const [tvChannels, setTvChannels] = useState<Record<string, number>>({});
  const [energy, setEnergy] = useState<number>(72);
  const [energyFlashAt, setEnergyFlashAt] = useState<number>(0);
  const [heldItem, setHeldItem] = useState<HeldItemType | null>(null);
  const [hudNotice, setHudNotice] = useState<{
    id: number;
    text: string;
    tone: 'tv' | 'energy' | 'info';
  } | null>(null);
  const [visitedIds, setVisitedIds] = useState<Set<string>>(loadStoredVisited);
  const [userMemories, setUserMemories] =
    useState<Record<string, CampusMemory[]>>(loadStoredMemories);

  // Onboarding Quest Chain State (1..4 active, 5 completed)
  const [questStep, setQuestStep] = useState<QuestStep>(1);
  const [hasStudentCard, setHasStudentCard] = useState(false);
  const [justReceivedCard, setJustReceivedCard] = useState(false);
  const [questElapsedSeconds, setQuestElapsedSeconds] = useState(0);

  // Photo Check-in Mode State
  const [photoMode, setPhotoMode] = useState(false);
  const [photoFlash, setPhotoFlash] = useState(false);

  const playerPosRef = useRef(
    new THREE.Vector3(PLAYER_SPAWN[0], PLAYER_SPAWN[1], PLAYER_SPAWN[2])
  );
  const playerYawRef = useRef(Math.PI);
  const cameraYawRef = useRef(0);
  const teleportTargetRef = useRef<[number, number, number] | null>(null);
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

  const showTouchControls = useShowTouchControls(settings.touchControlsMode);

  const nearbyLandmark = useMemo(
    () => LANDMARKS.find((l) => l.id === nearbyLandmarkId) ?? null,
    [nearbyLandmarkId]
  );

  const nearbyNpc = useMemo(
    () => CAMPUS_NPCS.find((n) => n.id === nearbyNpcId) ?? null,
    [nearbyNpcId]
  );

  const nearbyInteractable = useMemo(
    () =>
      nearbyInteractableId
        ? INTERACTABLE_BY_ID.get(nearbyInteractableId) ?? null
        : null,
    [nearbyInteractableId]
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

  useEffect(() => {
    if (!seatedInteractable || gamePhase !== 'playing') return;
    const rate = seatedInteractable.kind === 'fitness_equipment' ? 4 : 3;
    const interval = window.setInterval(() => {
      setEnergy((prev) => Math.min(100, prev + rate));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [gamePhase, seatedInteractable]);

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

  const handleTakePhoto = useCallback(() => {
    if (photoMode || gamePhase !== 'playing') return;
    playUiClick(settings.soundEnabled);
    setPhotoMode(true);
    setPhotoFlash(false);

    if (photoCaptureTimerRef.current !== null) {
      window.clearTimeout(photoCaptureTimerRef.current);
    }
    if (photoRestoreTimerRef.current !== null) {
      window.clearTimeout(photoRestoreTimerRef.current);
    }

    // Hide all HUD buttons & minimap for 2 seconds, then capture & download crisp PNG
    photoCaptureTimerRef.current = window.setTimeout(() => {
      playCameraShutter(settings.soundEnabled);
      setPhotoFlash(true);

      const dataUrl = captureScreenshotRef.current?.();
      if (dataUrl) {
        const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = `hpuni-checkin-${stamp}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }

      photoCaptureTimerRef.current = null;
    }, 1850);

    photoRestoreTimerRef.current = window.setTimeout(() => {
      setPhotoFlash(false);
      setPhotoMode(false);
      showNotice('Đã lưu ảnh Check-in Đại học Hải Phòng!', 'info');
      photoRestoreTimerRef.current = null;
    }, 2050);
  }, [gamePhase, photoMode, settings.soundEnabled, showNotice]);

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
    setSeatedInteractable(null);
  }, []);

  const handleRewardEnergy = useCallback(
    (amount: number, message: string) => {
      setEnergy((prev) => Math.min(100, Math.max(10, prev + amount)));
      setEnergyFlashAt(Date.now());
      showNotice(message, 'energy');
      playInspectChime(settings.soundEnabled, true);
    },
    [settings.soundEnabled, showNotice]
  );

  const handleBuyCanteenItem = useCallback(
    (item: CanteenMenuItem) => {
      setEnergy((prev) => Math.min(100, prev + item.energyRestore));
      setEnergyFlashAt(Date.now());
      setHeldItem(item.id);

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
        showNotice(
          `Đã mua ${item.name} (+${item.energyRestore} Năng lượng) · Hoàn thành Nhiệm vụ 2!`,
          'energy'
        );
      } else {
        playInspectChime(settings.soundEnabled, true);
        showNotice(
          `Đã mua ${item.name} · +${item.energyRestore} Năng lượng`,
          'energy'
        );
      }

      setActiveCanteenInteractable(null);
      setGamePhase('playing');
    },
    [questStep, settings.soundEnabled, showNotice]
  );

  const handleLibraryChallengeComplete = useCallback(() => {
    if (questStep === 3) {
      setQuestStep(4);
      playQuestCompleteDing(settings.soundEnabled);
      showNotice(
        'Hoàn thành Nhiệm vụ 3 · Hãy tới Phòng học mẫu Nhà A1!',
        'info'
      );
    }
  }, [questStep, settings.soundEnabled, showNotice]);

  const handleRestartQuests = useCallback(() => {
    playUiClick(settings.soundEnabled);
    setQuestStep(1);
    setHasStudentCard(false);
    setJustReceivedCard(false);
    setQuestElapsedSeconds(0);
    questStartMsRef.current = Date.now();
    setSeatedInteractable(null);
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
    if (settingsOpen || refMapOpen || photoMode) return;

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

    if (gamePhase === 'playing' && seatedInteractable) {
      playUiClick(settings.soundEnabled);
      setSeatedInteractable(null);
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
          const currentChannel = tvChannels[tvId] ?? 1;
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
          setSeatedInteractable(nearbyInteractable);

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
          showNotice(
            `Đang ngồi tại ${nearbyInteractable.title} · Nghỉ ngơi hồi năng lượng`,
            'info'
          );
          return;
        }
        if (nearbyInteractable.kind === 'fitness_equipment') {
          const station = FITNESS_STATION_BY_ID.get(nearbyInteractable.id);
          playInspectChime(settings.soundEnabled, true);
          setEnergyFlashAt(Date.now());
          setSeatedInteractable(nearbyInteractable);
          showNotice(
            station?.benefitText ??
              `Đang tập ${nearbyInteractable.title} · Rèn luyện sức khỏe & hồi năng lượng`,
            'energy'
          );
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
      if (nearbyLandmarkId) {
        const isNew = !visitedIds.has(nearbyLandmarkId);
        playInspectChime(settings.soundEnabled, isNew);
        markVisited(nearbyLandmarkId);
        setInspectingId(nearbyLandmarkId);
        setGamePhase('inspecting');
      }
    }
  }, [
    gamePhase,
    isFlying,
    markVisited,
    nearbyInteractable,
    nearbyLandmarkId,
    nearbyNpcId,
    photoMode,
    questStep,
    refMapOpen,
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

  const handleStart = useCallback(() => {
    playUiClick(settings.soundEnabled);
    if (questStartMsRef.current === null) {
      questStartMsRef.current = Date.now();
    }
    setGamePhase('playing');
  }, [settings.soundEnabled]);

  const handlePause = useCallback(() => {
    playUiClick(settings.soundEnabled);
    setGamePhase('paused');
  }, [settings.soundEnabled]);

  const handleResume = useCallback(() => {
    playUiClick(settings.soundEnabled);
    setGamePhase('playing');
  }, [settings.soundEnabled]);

  const handleToggleFly = useCallback(() => {
    playUiClick(settings.soundEnabled);
    setSeatedInteractable(null);
    setIsFlying((prev) => {
      const next = !prev;
      if (next) {
        setInspectingId(null);
        setChattingNpcId(null);
        setActiveCanteenInteractable(null);
        setActiveQuizInteractable(null);
      }
      return next;
    });
  }, [settings.soundEnabled]);

  const handleReturnToGate = useCallback(() => {
    playUiClick(settings.soundEnabled);
    setIsFlying(false);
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
    setIsFlying(false);
    setSeatedInteractable(null);
    teleportTargetRef.current = [...PLAYER_SPAWN];
    cameraYawRef.current = 0;
    setInspectingId(null);
    setChattingNpcId(null);
    setActiveCanteenInteractable(null);
    setActiveQuizInteractable(null);
    setSettingsOpen(false);
    setRefMapOpen(false);
    setGamePhase('start');
  }, [settings.soundEnabled]);

  const handleTeleportToLandmark = useCallback(
    (landmark: LandmarkData) => {
      playUiClick(settings.soundEnabled);
      setSeatedInteractable(null);
      teleportTargetRef.current = [...landmark.spawnFocusPosition];
      setChattingNpcId(null);
      setActiveCanteenInteractable(null);
      setActiveQuizInteractable(null);
      setGamePhase('playing');
    },
    [settings.soundEnabled]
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
        }
        return;
      }

      if (e.code === 'Escape') {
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
        if (gamePhase === 'inspecting') {
          setInspectingId(null);
          setGamePhase('playing');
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
        if (settingsOpen || refMapOpen) return;
        if (gamePhase === 'playing') setGamePhase('paused');
        else if (gamePhase === 'paused') setGamePhase('playing');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gamePhase, refMapOpen, settingsOpen]);

  // Lock page scrolling & rubber-banding while actively playing on mobile touch browsers
  useEffect(() => {
    if (gamePhase !== 'playing' || settingsOpen || refMapOpen) return;
    const preventPageScroll = (e: TouchEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-allow-scroll="true"]')) return;
      e.preventDefault();
    };
    document.addEventListener('touchmove', preventPageScroll, { passive: false });
    return () => {
      document.removeEventListener('touchmove', preventPageScroll);
    };
  }, [gamePhase, refMapOpen, settingsOpen]);

  const isActiveGameplay = gamePhase === 'playing' && !settingsOpen && !refMapOpen;
  const hasInteractTarget = Boolean(
    nearbyInteractable || nearbyNpcId || nearbyLandmarkId
  );
  const interactHintLabel = nearbyInteractable
    ? nearbyInteractable.promptLabel
    : nearbyNpc
    ? 'Nói chuyện'
    : nearbyLandmark
    ? 'Thông tin'
    : null;

  return (
    <main
      className={`relative w-full h-full overflow-hidden select-none ${
        isActiveGameplay ? 'touch-game-lock' : ''
      }`}
    >
      <CampusScene
        gamePhase={gamePhase}
        settings={settings}
        isFlying={isFlying}
        nearbyLandmarkId={nearbyLandmarkId}
        nearbyNpcId={nearbyNpcId}
        seatedInteractable={seatedInteractable}
        heldItem={heldItem}
        energyFlashAt={energyFlashAt}
        tvChannels={tvChannels}
        visitedIds={visitedIds}
        playerPosRef={playerPosRef}
        playerYawRef={playerYawRef}
        cameraYawRef={cameraYawRef}
        teleportTargetRef={teleportTargetRef}
        captureScreenshotRef={captureScreenshotRef}
        touchInputRef={touchInputRef}
        touchLookDeltaRef={touchLookDeltaRef}
        onNearbyLandmarkChange={setNearbyLandmarkId}
        onNearbyNpcChange={setNearbyNpcId}
        onNearbyInteractableChange={setNearbyInteractableId}
        onInteriorLocationChange={setInteriorLocation}
        onStandUp={handleStandUp}
        onInteract={handleInteract}
        onToggleFly={handleToggleFly}
      />

      {gamePhase === 'start' && (
        <StartScreen
          onStart={handleStart}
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
          showTouchControls={showTouchControls}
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
          nearbyInteractable={nearbyInteractable}
          seatedInteractable={seatedInteractable}
          interiorLocation={interiorLocation}
          visitedIds={visitedIds}
          playerPosRef={playerPosRef}
          playerYawRef={playerYawRef}
          onInspect={handleInteract}
          onStandUp={handleStandUp}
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
          onSetQuality={(quality) => {
            playUiClick(settings.soundEnabled);
            updateSettings({ ...settings, quality });
          }}
          onToggleSound={handleToggleSound}
          onTakePhoto={handleTakePhoto}
        />
      )}

      {isActiveGameplay && (
        <MobileTouchControls
          visible={showTouchControls && !photoMode}
          isFlying={isFlying}
          isSeated={Boolean(seatedInteractable)}
          hasInteractTarget={hasInteractTarget}
          interactHintLabel={interactHintLabel}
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
          onClose={() => {
            playUiClick(settings.soundEnabled);
            setChattingNpcId(null);
            setJustReceivedCard(false);
            setGamePhase('playing');
          }}
        />
      )}

      {gamePhase === 'canteen_menu' && activeCanteenInteractable && (
        <CanteenMenuModal
          buildingTitle={activeCanteenInteractable.title}
          energy={energy}
          questStep={questStep}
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

      {refMapOpen && (
        <ReferenceMapModal
          onClose={() => {
            playUiClick(settings.soundEnabled);
            setRefMapOpen(false);
          }}
        />
      )}
    </main>
  );
}
