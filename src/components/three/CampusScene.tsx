import { Component, ErrorInfo, MutableRefObject, ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  AccessoryType,
  BackpackType,
  CameraInteriorHint,
  DailyTreasureSpot,
  DiningOrderState,
  EmoteType,
  FootballHUDState,
  GamePhase,
  GameSettings,
  GenderType,
  HeldItemType,
  InteriorLocationState,
  MultiplayerStatus,
  OutfitType,
  QualityPreset,
  RemotePlayerState,
  ResolvedCampusWeather,
  StadiumKaraokeState,
  TouchInputState,
  VehicleType,
  WorldInteractable,
} from '../../types/campus';
import { isInAppWebView, isMobileGpuDevice } from '../../utils/mobile';
import { configureRendererAnisotropy } from '../../utils/textures';
import { CampusBuildings } from './CampusBuildings';
import { CampusDatingCouples } from './CampusDatingCouples';
import { CampusFoliage } from './CampusFoliage';
import { CampusNpcs } from './CampusNpcs';
import { CampusTerrain } from './CampusTerrain';
import { CampusWeatherSystem } from './CampusWeatherSystem';
import { BanhDaCuaStall } from './BanhDaCuaStall';
import { EventBillboard2011 } from './EventBillboard2011';
import { HoHanhPhucComingSoon } from './HoHanhPhucComingSoon';
import { DailyRetentionProps } from './DailyRetentionProps';
import { GuestbookHotspots } from './GuestbookHotspots';
import { RemotePlayers } from './RemotePlayers';
import { StadiumFootball } from './StadiumFootball';
import { StadiumKaraokeSpeaker } from './StadiumKaraokeSpeaker';
import { StadiumTrackChallenge } from './StadiumTrackChallenge';
import { StudentCharacter } from './StudentCharacter';
import { ThirdPersonCamera } from './ThirdPersonCamera';
import { TvChannelMap, TvStateContext } from './TvStateContext';

interface CampusSceneProps {
  gamePhase: GamePhase;
  settings: GameSettings;
  outfit: OutfitType;
  gender: GenderType;
  localChatBubble: string | null;
  localEmote?: EmoteType | null;
  photoMode: boolean;
  remotePlayers: RemotePlayerState[];
  startPreviewFocus: boolean;
  isFlying: boolean;
  nearbyLandmarkId: string | null;
  nearbyNpcId: string | null;
  nearbyGuestbookId: string | null;
  nearbyInteractableId?: string | null;
  seatedInteractable: WorldInteractable | null;
  preventMoveStandUp?: boolean;
  diningOrder?: DiningOrderState | null;
  occupiedSeatIds: Set<string>;
  heldItem: HeldItemType | null;
  energyFlashAt: number;
  tvChannels: TvChannelMap;
  visitedIds: Set<string>;
  playerPosRef: MutableRefObject<THREE.Vector3>;
  playerYawRef: MutableRefObject<number>;
  cameraYawRef: MutableRefObject<number>;
  teleportTargetRef: MutableRefObject<[number, number, number] | null>;
  captureScreenshotRef: MutableRefObject<(() => string | null) | null>;
  recenterSeq?: number;
  touchInputRef: MutableRefObject<TouchInputState>;
  touchLookDeltaRef: MutableRefObject<{ dx: number; dy: number }>;
  onNearbyLandmarkChange: (id: string | null) => void;
  onNearbyNpcChange: (id: string | null) => void;
  onNearbyInteractableChange: (id: string | null) => void;
  onNearbyGuestbookChange?: (id: string | null) => void;
  onNearbyBikeHostChange?: (hostId: string | null) => void;
  onDismountBike?: () => void;
  onInteriorLocationChange: (loc: InteriorLocationState) => void;
  onStandUp: () => void;
  onInteract: () => void;
  onToggleFly: () => void;
  playerName: string;
  localSessionId?: string;
  multiplayerStatus: MultiplayerStatus;
  shootTriggerRef: MutableRefObject<(() => void) | null>;
  resetMatchTriggerRef: MutableRefObject<(() => void) | null>;
  onFootballHUDChange: (hud: FootballHUDState) => void;
  accessory?: AccessoryType;
  backpack?: BackpackType;
  vehicle?: VehicleType;
  ridingBikeHostId?: string | null;
  foodBuffUntil?: number;
  trackRaceActive?: boolean;
  trackCheckpointIdx?: number;
  onReachTrackCheckpoint?: (nextIdx: number) => void;
  onDiscoverCouple?: (coupleId: string, label: string) => void;
  dailyTreasures?: DailyTreasureSpot[];
  collectedTreasureIds?: string[];
  nearbyCheckinSpotId?: string | null;
  onCollectTreasure?: (spot: DailyTreasureSpot) => void;
  onNearbyCheckinSpotChange?: (spotId: string | null) => void;
  weather: ResolvedCampusWeather;
  insideBuilding: boolean;
  karaokeState: StadiumKaraokeState;
  speakingPeerIds?: Set<string>;
  localSpeaking?: boolean;
}

function isWebGLApiAvailable(): boolean {
  if (typeof window === 'undefined') return true;
  return Boolean(window.WebGLRenderingContext || window.WebGL2RenderingContext);
}

function getOptimalMaxPixelRatio({
  isSoftwareGl,
  safeMode,
  isWebView,
  isMobileDevice,
  quality,
}: {
  isSoftwareGl: boolean;
  safeMode: boolean;
  isWebView: boolean;
  isMobileDevice: boolean;
  quality: QualityPreset;
}): number {
  if (isSoftwareGl || safeMode) return 1;
  const rawDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  if (isWebView) return Math.min(rawDpr, 1.5);
  if (isMobileDevice) {
    return Math.min(rawDpr, quality === 'low' ? 1.25 : quality === 'high' ? 1.65 : 1.75);
  }
  return Math.min(rawDpr, quality === 'low' ? 1.5 : 2);
}

function detectSoftwareRendererFromGl(
  glContext: WebGLRenderingContext | WebGL2RenderingContext
): boolean {
  try {
    const ext = glContext.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : glContext.RENDERER;
    const gpu = String(glContext.getParameter(param) ?? '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

interface ErrorBoundaryProps {
  resetKey: number;
  onWebGLError: () => void;
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class WebGLErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    this.props.onWebGLError();
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

function EnvironmentLightRig({ quality }: { quality: QualityPreset }) {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmremGenerator = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = quality === 'ultra' ? 0.56 : 0.48;
    roomEnv.dispose();
    pmremGenerator.dispose();

    return () => {
      scene.environment = null;
      envRT.dispose();
    };
  }, [gl, scene, quality]);

  return null;
}

function SceneShadowSynchronizer({
  enableShadows,
  quality,
  gamePhase,
}: {
  enableShadows: boolean;
  quality: QualityPreset;
  gamePhase: GamePhase;
}) {
  const { gl, scene } = useThree();

  useEffect(() => {
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.18;
    gl.shadowMap.enabled = enableShadows;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    gl.shadowMap.needsUpdate = true;

    scene.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
      if (!mat) return;

      // Remember original per-mesh shadow flags so we never bloat draw calls on small decorative parts
      if (obj.userData._wantsCastShadow === undefined) {
        obj.userData._wantsCastShadow = obj.castShadow;
      }
      if (obj.userData._wantsReceiveShadow === undefined) {
        obj.userData._wantsReceiveShadow = obj.receiveShadow;
      }

      // Skip sky dome, ShaderMaterials, contact-shadow decals, and UI ring beacons
      const isNonLitOverlay =
        mat instanceof THREE.ShaderMaterial ||
        mat.side === THREE.BackSide ||
        mat.depthWrite === false ||
        (mat.transparent && !mat.alphaTest);
      if (isNonLitOverlay || obj.geometry instanceof THREE.RingGeometry) {
        obj.castShadow = false;
        obj.receiveShadow = false;
        return;
      }

      // Large flat ground/road planes only receive shadows
      if (
        obj.geometry instanceof THREE.PlaneGeometry ||
        obj.geometry instanceof THREE.CircleGeometry
      ) {
        obj.castShadow = false;
        obj.receiveShadow = enableShadows;
        return;
      }

      if (obj.userData?.noShadow) {
        obj.castShadow = false;
        obj.receiveShadow = false;
        return;
      }

      obj.receiveShadow = enableShadows && Boolean(obj.userData._wantsReceiveShadow);
      obj.castShadow =
        enableShadows &&
        Boolean(obj.userData._wantsCastShadow) &&
        !obj.userData?.noCastShadow;
    });
  }, [gl, scene, enableShadows, quality, gamePhase]);

  return null;
}

function AdaptivePixelRatio({
  quality,
  isSoftwareGl,
  isMobileDevice,
  isWebView,
}: {
  quality: QualityPreset;
  isSoftwareGl: boolean;
  isMobileDevice: boolean;
  isWebView: boolean;
}) {
  const { gl, camera } = useThree();
  const accumRef = useRef({ frames: 0, time: 0, lowStreak: 0, highStreak: 0 });
  const scaleRef = useRef(1.0);

  const maxDpr = useMemo(
    () =>
      getOptimalMaxPixelRatio({
        isSoftwareGl,
        safeMode: false,
        isWebView,
        isMobileDevice,
        quality,
      }),
    [isMobileDevice, isSoftwareGl, isWebView, quality]
  );

  useEffect(() => {
    scaleRef.current = 1.0;
    accumRef.current.lowStreak = 0;
    accumRef.current.highStreak = 0;
    gl.setPixelRatio(maxDpr);

    const handleResize = () => {
      const clamped = getOptimalMaxPixelRatio({
        isSoftwareGl,
        safeMode: false,
        isWebView,
        isMobileDevice,
        quality,
      });
      const floorDpr = isWebView ? 1.0 : isMobileDevice ? 1.05 : 1.1;
      gl.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(clamped, Math.max(floorDpr, clamped * scaleRef.current))
      );
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [gl, isMobileDevice, isSoftwareGl, isWebView, maxDpr, quality]);

  useEffect(() => {
    const persp = camera as THREE.PerspectiveCamera;
    const targetFar = isWebView
      ? 280
      : isMobileDevice
      ? 340
      : quality === 'low'
      ? 400
      : quality === 'high'
      ? 520
      : 620;
    if (persp.far !== targetFar) {
      persp.far = targetFar;
      persp.updateProjectionMatrix();
    }
  }, [camera, isMobileDevice, isWebView, quality]);

  useFrame((_, rawDelta) => {
    if (isSoftwareGl) return;
    const acc = accumRef.current;
    acc.frames += 1;
    acc.time += rawDelta;

    if (acc.frames >= 45) {
      const avgFps = acc.frames / Math.max(0.001, acc.time);
      acc.frames = 0;
      acc.time = 0;
      const floorDpr = isWebView ? 1.0 : isMobileDevice ? 1.05 : 1.1;

      if (avgFps < 27) {
        acc.lowStreak += 1;
        acc.highStreak = 0;
        if (acc.lowStreak >= 2 && scaleRef.current > 0.72) {
          scaleRef.current = Math.max(0.72, scaleRef.current - 0.12);
          acc.lowStreak = 0;
          gl.setPixelRatio(Math.min(maxDpr, Math.max(floorDpr, maxDpr * scaleRef.current)));
        }
      } else if (avgFps > 52) {
        acc.highStreak += 1;
        acc.lowStreak = 0;
        if (acc.highStreak >= 3 && scaleRef.current < 1.0) {
          scaleRef.current = Math.min(1.0, scaleRef.current + 0.08);
          acc.highStreak = 0;
          gl.setPixelRatio(Math.min(maxDpr, Math.max(floorDpr, maxDpr * scaleRef.current)));
        }
      } else {
        acc.lowStreak = 0;
        acc.highStreak = 0;
      }
    }
  });

  return null;
}

function ScreenshotHelper({
  captureRef,
}: {
  captureRef: MutableRefObject<(() => string | null) | null>;
}) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    captureRef.current = () => {
      gl.render(scene, camera);
      return gl.domElement.toDataURL('image/png');
    };
    return () => {
      captureRef.current = null;
    };
  }, [captureRef, gl, scene, camera]);
  return null;
}

export function CampusScene({
  gamePhase,
  settings,
  outfit,
  gender,
  localChatBubble,
  localEmote,
  photoMode,
  remotePlayers,
  startPreviewFocus,
  isFlying,
  nearbyLandmarkId,
  nearbyNpcId,
  nearbyGuestbookId,
  nearbyInteractableId = null,
  seatedInteractable,
  preventMoveStandUp = false,
  diningOrder = null,
  occupiedSeatIds,
  heldItem,
  energyFlashAt,
  tvChannels,
  visitedIds,
  playerPosRef,
  playerYawRef,
  cameraYawRef,
  teleportTargetRef,
  captureScreenshotRef,
  recenterSeq = 0,
  touchInputRef,
  touchLookDeltaRef,
  onNearbyLandmarkChange,
  onNearbyNpcChange,
  onNearbyInteractableChange,
  onNearbyGuestbookChange,
  onNearbyBikeHostChange,
  onDismountBike,
  onInteriorLocationChange,
  onStandUp,
  onInteract,
  onToggleFly,
  playerName,
  localSessionId,
  multiplayerStatus,
  shootTriggerRef,
  resetMatchTriggerRef,
  onFootballHUDChange,
  accessory = 'none',
  backpack = 'classic',
  vehicle = 'foot',
  ridingBikeHostId = null,
  foodBuffUntil = 0,
  trackRaceActive = false,
  trackCheckpointIdx = 0,
  onReachTrackCheckpoint,
  onDiscoverCouple,
  dailyTreasures = [],
  collectedTreasureIds = [],
  nearbyCheckinSpotId = null,
  onCollectTreasure,
  onNearbyCheckinSpotChange,
  weather,
  insideBuilding,
  karaokeState,
  speakingPeerIds,
  localSpeaking = false,
}: CampusSceneProps) {
  const isSprintingRef = useMemo(() => ({ current: false }), []);
  const moveIntentRef = useRef({ moving: false, isBackwardOnly: false });
  const cameraInteriorHintRef = useRef<CameraInteriorHint>({
    insideBuilding: false,
    ceilingY: null,
    inClosedRoom: false,
  });
  const [webglSupported] = useState<boolean>(() => isWebGLApiAvailable());
  const [isSoftwareGl, setIsSoftwareGl] = useState(false);
  const [restoringContext, setRestoringContext] = useState(false);
  const [fatalContextFailure, setFatalContextFailure] = useState(false);
  const [safeMode, setSafeMode] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const autoHealCountRef = useRef(0);
  const restoreWatchdogRef = useRef<number | null>(null);
  const canvasCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      if (restoreWatchdogRef.current !== null) {
        window.clearTimeout(restoreWatchdogRef.current);
      }
      canvasCleanupRef.current?.();
    };
  }, []);

  const isMobileDevice = useMemo(() => isMobileGpuDevice(), []);
  const isWebView = useMemo(() => isInAppWebView(), []);
  const effectiveQuality: QualityPreset = safeMode ? 'low' : settings.quality;
  const enableShadows = !isSoftwareGl && !safeMode;
  const maxDpr = getOptimalMaxPixelRatio({
    isSoftwareGl,
    safeMode,
    isWebView,
    isMobileDevice,
    quality: effectiveQuality,
  });
  const dpr: [number, number] = isSoftwareGl || safeMode ? [1, 1] : [1, maxDpr];
  const useLightSky = safeMode;

  const handleRetryWebGL = (useSafeMode: boolean) => {
    if (restoreWatchdogRef.current !== null) {
      window.clearTimeout(restoreWatchdogRef.current);
      restoreWatchdogRef.current = null;
    }
    autoHealCountRef.current = 0;
    setSafeMode(useSafeMode);
    setRestoringContext(false);
    setFatalContextFailure(false);
    setRetryCount((c) => c + 1);
  };

  const handleBoundaryWebGLError = () => {
    if (autoHealCountRef.current < 2) {
      autoHealCountRef.current += 1;
      setSafeMode(true);
      setRestoringContext(false);
      setRetryCount((c) => c + 1);
      return;
    }
    setFatalContextFailure(true);
  };

  if (fatalContextFailure || !webglSupported) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-[#d7e6f2] text-slate-900 p-8 text-center">
        <h2 className="font-display text-2xl font-semibold mb-2">
          Không thể khởi tạo khung hình 3D WebGL
        </h2>
        <p className="text-sm text-slate-700 max-w-md mb-5 leading-relaxed">
          Trình duyệt vừa tạm khóa hoặc giải phóng ngữ cảnh WebGL do quá tải bộ nhớ đồ họa.
          Bạn có thể thử khôi phục ở chế độ nhẹ hoặc tải lại trang.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => handleRetryWebGL(true)}
            className="px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Khôi phục 3D (Chế độ nhẹ)
          </button>
          <button
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 rounded-lg bg-white text-slate-900 border border-slate-300 text-sm font-medium hover:bg-slate-50 transition-colors cursor-pointer"
          >
            Tải lại trang
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full relative">
      {restoringContext && (
        <div className="pointer-events-none absolute inset-x-0 top-16 z-30 flex justify-center px-4">
          <div className="px-4 py-2 rounded-xl bg-slate-950/95 text-sky-100 border border-sky-400/50 shadow-lg text-xs font-medium">
            Đang tự động khôi phục khung hình 3D...
          </div>
        </div>
      )}
      <WebGLErrorBoundary
        resetKey={retryCount}
        onWebGLError={handleBoundaryWebGLError}
      >
        <Canvas
          key={`campus-canvas-${retryCount}-${safeMode ? 'safe' : 'std'}`}
          shadows={enableShadows ? 'soft' : false}
          dpr={dpr}
          camera={{
            fov: 50,
            near: 0.12,
            far: isWebView ? 280 : isMobileDevice ? 340 : 620,
            position: [0, 48, 128],
          }}
          gl={{
            antialias: !isSoftwareGl && !safeMode,
            powerPreference: 'high-performance',
            failIfMajorPerformanceCaveat: false,
            stencil: false,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.18,
          }}
          onCreated={({ gl }) => {
            canvasCleanupRef.current?.();
            const glCtx = gl.getContext();
            const detectedSw = detectSoftwareRendererFromGl(glCtx);
            if (detectedSw) {
              setIsSoftwareGl(true);
            }
            gl.setPixelRatio(
              getOptimalMaxPixelRatio({
                isSoftwareGl: detectedSw,
                safeMode,
                isWebView,
                isMobileDevice,
                quality: effectiveQuality,
              })
            );
            gl.outputColorSpace = THREE.SRGBColorSpace;
            gl.toneMapping = THREE.ACESFilmicToneMapping;
            gl.toneMappingExposure = 1.18;
            gl.shadowMap.enabled = enableShadows && !detectedSw;
            gl.shadowMap.type = THREE.PCFSoftShadowMap;
            configureRendererAnisotropy(gl.capabilities.getMaxAnisotropy());

            const canvas = gl.domElement;
            const onContextLost = (e: Event) => {
              e.preventDefault();
              // Keep <Canvas> mounted so browser can fire webglcontextrestored in-place!
              setRestoringContext(true);
              if (restoreWatchdogRef.current !== null) {
                window.clearTimeout(restoreWatchdogRef.current);
              }
              restoreWatchdogRef.current = window.setTimeout(() => {
                restoreWatchdogRef.current = null;
                if (autoHealCountRef.current < 3) {
                  autoHealCountRef.current += 1;
                  setSafeMode(true);
                  setRestoringContext(false);
                  setRetryCount((c) => c + 1);
                } else {
                  setRestoringContext(false);
                  setFatalContextFailure(true);
                }
              }, 2200);
            };

            const onContextRestored = () => {
              if (restoreWatchdogRef.current !== null) {
                window.clearTimeout(restoreWatchdogRef.current);
                restoreWatchdogRef.current = null;
              }
              autoHealCountRef.current = 0;
              setRestoringContext(false);
              setFatalContextFailure(false);
            };

            canvas.addEventListener('webglcontextlost', onContextLost, false);
            canvas.addEventListener('webglcontextrestored', onContextRestored, false);
            canvasCleanupRef.current = () => {
              canvas.removeEventListener('webglcontextlost', onContextLost, false);
              canvas.removeEventListener('webglcontextrestored', onContextRestored, false);
            };
          }}
        >
          <EnvironmentLightRig quality={effectiveQuality} />
          <AdaptivePixelRatio
            quality={effectiveQuality}
            isSoftwareGl={isSoftwareGl}
            isMobileDevice={isMobileDevice}
            isWebView={isWebView}
          />
          <SceneShadowSynchronizer
            enableShadows={enableShadows}
            quality={effectiveQuality}
            gamePhase={gamePhase}
          />

          <CampusWeatherSystem
            weather={weather}
            quality={effectiveQuality}
            enableShadows={enableShadows}
            isSoftwareGl={isSoftwareGl}
            isMobileDevice={isMobileDevice}
            isWebView={isWebView}
            gamePhase={gamePhase}
            safeMode={useLightSky}
            insideBuilding={insideBuilding}
            playerPosRef={playerPosRef}
          />

          <StudentCharacter
            gamePhase={gamePhase}
            settings={settings}
            outfit={outfit}
            gender={gender}
            localChatBubble={localChatBubble}
            localEmote={localEmote}
            localSpeaking={localSpeaking}
            startPreviewFocus={startPreviewFocus}
            isFlying={isFlying}
            seatedInteractable={seatedInteractable}
            preventMoveStandUp={preventMoveStandUp}
            occupiedSeatIds={occupiedSeatIds}
            heldItem={heldItem}
            diningDish={diningOrder?.status === 'eating' ? diningOrder.dishId : null}
            accessory={accessory}
            backpack={backpack}
            vehicle={vehicle}
            remotePlayers={remotePlayers}
            ridingBikeHostId={ridingBikeHostId}
            foodBuffUntil={foodBuffUntil}
            energyFlashAt={energyFlashAt}
            playerPosRef={playerPosRef}
            playerYawRef={playerYawRef}
            cameraYawRef={cameraYawRef}
            isSprintingRef={isSprintingRef}
            moveIntentRef={moveIntentRef}
            cameraInteriorHintRef={cameraInteriorHintRef}
            teleportTargetRef={teleportTargetRef}
            touchInputRef={touchInputRef}
            onNearbyLandmarkChange={onNearbyLandmarkChange}
            onNearbyNpcChange={onNearbyNpcChange}
            onNearbyInteractableChange={onNearbyInteractableChange}
            onNearbyGuestbookChange={onNearbyGuestbookChange}
            onNearbyBikeHostChange={onNearbyBikeHostChange}
            onDismountBike={onDismountBike}
            onInteriorLocationChange={onInteriorLocationChange}
            onStandUp={onStandUp}
            onInteract={onInteract}
            onToggleFly={onToggleFly}
          />
          <ThirdPersonCamera
            gamePhase={gamePhase}
            settings={settings}
            startPreviewFocus={startPreviewFocus}
            isFlying={isFlying}
            photoMode={photoMode}
            cameraInteriorHintRef={cameraInteriorHintRef}
            playerPosRef={playerPosRef}
            playerYawRef={playerYawRef}
            cameraYawRef={cameraYawRef}
            isSprintingRef={isSprintingRef}
            moveIntentRef={moveIntentRef}
            recenterSeq={recenterSeq}
            touchLookDeltaRef={touchLookDeltaRef}
          />
          <CampusTerrain quality={effectiveQuality} />
          <BanhDaCuaStall
            quality={effectiveQuality}
            remotePlayers={remotePlayers}
            seatedInteractable={seatedInteractable}
            diningOrder={diningOrder}
            nearbyInteractableId={nearbyInteractableId}
          />
          <HoHanhPhucComingSoon quality={effectiveQuality} />
          <EventBillboard2011
            quality={effectiveQuality}
            weather={weather}
            nearbyInteractableId={nearbyInteractableId ?? null}
          />
          <CampusFoliage quality={effectiveQuality} />
          <TvStateContext.Provider value={tvChannels}>
            <CampusBuildings
              gamePhase={gamePhase}
              quality={effectiveQuality}
              playerPosRef={playerPosRef}
              nearbyLandmarkId={nearbyLandmarkId}
              visitedIds={visitedIds}
            />
          </TvStateContext.Provider>
          <CampusNpcs
            quality={effectiveQuality}
            isFlying={isFlying}
            playerPosRef={playerPosRef}
            nearbyNpcId={nearbyNpcId}
          />
          <CampusDatingCouples
            quality={effectiveQuality}
            playerPosRef={playerPosRef}
            onDiscoverCouple={onDiscoverCouple}
          />
          <GuestbookHotspots nearbyHotspotId={nearbyGuestbookId} />
          <DailyRetentionProps
            treasures={dailyTreasures}
            collectedTreasureIds={collectedTreasureIds}
            nearbyCheckinSpotId={nearbyCheckinSpotId}
            isFlying={isFlying}
            playerPosRef={playerPosRef}
            onCollectTreasure={onCollectTreasure ?? (() => {})}
            onNearbyCheckinSpotChange={onNearbyCheckinSpotChange}
          />
          <StadiumFootball
            gamePhase={gamePhase}
            settings={settings}
            quality={effectiveQuality}
            playerName={playerName}
            multiplayerStatus={multiplayerStatus}
            isFlying={isFlying}
            isSeated={Boolean(seatedInteractable)}
            playerPosRef={playerPosRef}
            playerYawRef={playerYawRef}
            isSprintingRef={isSprintingRef}
            shootTriggerRef={shootTriggerRef}
            resetMatchTriggerRef={resetMatchTriggerRef}
            onFootballHUDChange={onFootballHUDChange}
          />
          <StadiumTrackChallenge
            playerPosRef={playerPosRef}
            active={trackRaceActive}
            checkpointIdx={trackCheckpointIdx}
            onReachCheckpoint={onReachTrackCheckpoint ?? (() => {})}
          />
          <StadiumKaraokeSpeaker
            quality={effectiveQuality}
            karaokeState={karaokeState}
            nearbyInteractableId={nearbyInteractableId ?? null}
          />
          <RemotePlayers
            players={remotePlayers}
            quality={effectiveQuality}
            localPlayerPosRef={playerPosRef}
            localPlayerYawRef={playerYawRef}
            localSessionId={localSessionId}
            speakingPeerIds={speakingPeerIds}
          />
          <ScreenshotHelper captureRef={captureScreenshotRef} />
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
}
