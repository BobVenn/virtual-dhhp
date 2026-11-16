import { Component, ErrorInfo, MutableRefObject, ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Sky } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  AccessoryType,
  CameraInteriorHint,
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
import { BanhDaCuaStall } from './BanhDaCuaStall';
import { GuestbookHotspots } from './GuestbookHotspots';
import { RemotePlayers } from './RemotePlayers';
import { StadiumFootball } from './StadiumFootball';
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
  onInteriorLocationChange: (loc: InteriorLocationState) => void;
  onStandUp: () => void;
  onInteract: () => void;
  onToggleFly: () => void;
  playerName: string;
  multiplayerStatus: MultiplayerStatus;
  shootTriggerRef: MutableRefObject<(() => void) | null>;
  resetMatchTriggerRef: MutableRefObject<(() => void) | null>;
  onFootballHUDChange: (hud: FootballHUDState) => void;
  accessory?: AccessoryType;
  vehicle?: VehicleType;
  foodBuffUntil?: number;
  trackRaceActive?: boolean;
  trackCheckpointIdx?: number;
  onReachTrackCheckpoint?: (nextIdx: number) => void;
  onDiscoverCouple?: (coupleId: string, label: string) => void;
}

function isWebGLApiAvailable(): boolean {
  if (typeof window === 'undefined') return true;
  return Boolean(window.WebGLRenderingContext || window.WebGL2RenderingContext);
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
    scene.environmentIntensity = quality === 'ultra' ? 0.76 : 0.72;
    roomEnv.dispose();
    pmremGenerator.dispose();

    return () => {
      scene.environment = null;
      envRT.dispose();
    };
  }, [gl, scene, quality]);

  return null;
}

function SunLightRig({
  quality,
  enableShadows,
  isSoftwareGl,
  gamePhase,
  playerPosRef,
}: {
  quality: QualityPreset;
  enableShadows: boolean;
  isSoftwareGl: boolean;
  gamePhase: GamePhase;
  playerPosRef: MutableRefObject<THREE.Vector3>;
}) {
  const sunRef = useRef<THREE.DirectionalLight>(null);
  const targetObj = useMemo(() => new THREE.Object3D(), []);
  const { scene } = useThree();

  const shadowMapSize =
    quality === 'ultra' && !isSoftwareGl ? 1536 : 1024;

  useEffect(() => {
    scene.add(targetObj);
    if (sunRef.current) {
      sunRef.current.target = targetObj;
    }
    return () => {
      scene.remove(targetObj);
    };
  }, [scene, targetObj]);

  useEffect(() => {
    const sun = sunRef.current;
    if (!sun) return;
    sun.shadow.mapSize.set(shadowMapSize, shadowMapSize);
    if (sun.shadow.map) {
      sun.shadow.map.dispose();
      sun.shadow.map = null;
    }
    sun.shadow.needsUpdate = true;
  }, [shadowMapSize, enableShadows]);

  useFrame(() => {
    const sun = sunRef.current;
    if (!sun) return;

    const isOverview = gamePhase === 'start';
    const cx = isOverview ? 0 : Math.round(playerPosRef.current.x);
    const cz = isOverview ? 0 : Math.round(playerPosRef.current.z);

    targetObj.position.set(cx, 0, cz);
    targetObj.updateMatrixWorld();
    sun.position.set(cx + 100, 150, cz + 80);

    const cam = sun.shadow.camera;
    const extent = isOverview ? 165 : quality === 'ultra' ? 130 : 105;
    if (cam.right !== extent) {
      cam.left = -extent;
      cam.right = extent;
      cam.top = extent;
      cam.bottom = -extent;
      cam.near = 10;
      cam.far = 420;
      cam.updateProjectionMatrix();
    }
  });

  return (
    <directionalLight
      ref={sunRef}
      position={[100, 150, 80]}
      intensity={2.05}
      color="#fffaf0"
      castShadow={enableShadows}
      shadow-mapSize={[shadowMapSize, shadowMapSize]}
      shadow-bias={-0.0005}
      shadow-normalBias={0.03}
      shadow-radius={2.2}
    />
  );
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
    gl.toneMappingExposure = 1.2;
    gl.shadowMap.enabled = enableShadows;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    gl.shadowMap.needsUpdate = true;

    scene.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
      if (!mat) return;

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

      obj.receiveShadow = enableShadows;
      obj.castShadow = enableShadows && !obj.userData?.noCastShadow;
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
  const accumRef = useRef({ frames: 0, time: 0 });
  const scaleRef = useRef(1.0);

  const maxDpr = useMemo(() => {
    if (isSoftwareGl) return 1;
    const rawDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    if (isWebView) {
      return quality === 'low'
        ? Math.min(rawDpr, 1.1)
        : Math.min(rawDpr, 1.25);
    }
    if (isMobileDevice) {
      return quality === 'low'
        ? Math.min(rawDpr, 1.2)
        : Math.min(rawDpr, 1.45);
    }
    if (quality === 'low') return Math.min(rawDpr, 1.25);
    if (quality === 'high') return Math.min(rawDpr, 1.5);
    return Math.min(rawDpr, 1.65);
  }, [isMobileDevice, isSoftwareGl, isWebView, quality]);

  useEffect(() => {
    scaleRef.current = 1.0;
    gl.setPixelRatio(maxDpr);
  }, [gl, maxDpr]);

  useEffect(() => {
    const persp = camera as THREE.PerspectiveCamera;
    const targetFar = isWebView
      ? 290
      : isMobileDevice
      ? 350
      : quality === 'low'
      ? 410
      : quality === 'high'
      ? 530
      : 630;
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

    if (acc.frames >= 30) {
      const avgFps = acc.frames / Math.max(0.001, acc.time);
      acc.frames = 0;
      acc.time = 0;
      const floorDpr = isWebView ? 0.8 : isMobileDevice ? 0.95 : 1.0;

      if (avgFps < 34 && scaleRef.current > 0.72) {
        scaleRef.current = Math.max(0.72, scaleRef.current - 0.12);
        gl.setPixelRatio(Math.max(floorDpr, maxDpr * scaleRef.current));
      } else if (avgFps > 54 && scaleRef.current < 1.0) {
        scaleRef.current = Math.min(1.0, scaleRef.current + 0.06);
        gl.setPixelRatio(Math.max(floorDpr, maxDpr * scaleRef.current));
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
  onInteriorLocationChange,
  onStandUp,
  onInteract,
  onToggleFly,
  playerName,
  multiplayerStatus,
  shootTriggerRef,
  resetMatchTriggerRef,
  onFootballHUDChange,
  accessory = 'none',
  vehicle = 'foot',
  foodBuffUntil = 0,
  trackRaceActive = false,
  trackCheckpointIdx = 0,
  onReachTrackCheckpoint,
  onDiscoverCouple,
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
  const enableShadows =
    !isMobileDevice &&
    !isWebView &&
    !isSoftwareGl &&
    !safeMode &&
    effectiveQuality !== 'low';
  const rawDeviceDpr =
    typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  const dpr: [number, number] = isWebView
    ? effectiveQuality === 'low'
      ? [0.8, Math.min(rawDeviceDpr, 1.1)]
      : [0.9, Math.min(rawDeviceDpr, 1.25)]
    : isSoftwareGl || safeMode
    ? [1, 1]
    : isMobileDevice
    ? effectiveQuality === 'low'
      ? [0.95, Math.min(rawDeviceDpr, 1.2)]
      : [1, Math.min(rawDeviceDpr, 1.45)]
    : effectiveQuality === 'low'
    ? [1, Math.min(rawDeviceDpr, 1.25)]
    : effectiveQuality === 'high'
    ? [1, Math.min(rawDeviceDpr, 1.5)]
    : [1, Math.min(rawDeviceDpr, 1.65)];
  const fogRange: [number, number] = isWebView
    ? [165, 280]
    : isMobileDevice
    ? [195, 340]
    : effectiveQuality === 'low'
    ? [220, 400]
    : effectiveQuality === 'high'
    ? [260, 520]
    : [300, 620];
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
          <div className="px-4 py-2 rounded-xl bg-slate-950/85 text-sky-100 border border-sky-400/50 shadow-lg text-xs font-medium backdrop-blur-sm">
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
            far: isWebView ? 290 : isMobileDevice ? 350 : 630,
            position: [0, 48, 128],
          }}
          gl={{
            // Skip 4x MSAA backbuffer on high-DPI Retina/scaled displays or low/safe mode to save ~160MB VRAM
            antialias:
              !isSoftwareGl &&
              !safeMode &&
              !isWebView &&
              effectiveQuality !== 'low' &&
              rawDeviceDpr < 1.75,
            powerPreference: 'default',
            failIfMajorPerformanceCaveat: false,
            stencil: false,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.2,
          }}
          onCreated={({ gl }) => {
            canvasCleanupRef.current?.();
            const glCtx = gl.getContext();
            const detectedSw = detectSoftwareRendererFromGl(glCtx);
            if (detectedSw) {
              setIsSoftwareGl(true);
            }
            if (isWebView) {
              gl.setPixelRatio(
                Math.min(window.devicePixelRatio || 1, effectiveQuality === 'low' ? 1.1 : 1.25)
              );
            } else if (isMobileDevice) {
              gl.setPixelRatio(
                Math.min(window.devicePixelRatio || 1, effectiveQuality === 'low' ? 1.2 : 1.45)
              );
            }
            gl.outputColorSpace = THREE.SRGBColorSpace;
            gl.toneMapping = THREE.ACESFilmicToneMapping;
            gl.toneMappingExposure = 1.2;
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
        <color attach="background" args={['#daf0ff']} />
        <fog attach="fog" args={['#e2f2ff', fogRange[0], fogRange[1]]} />

        {!useLightSky && (
          <Sky
            distance={4500}
            sunPosition={[100, 150, 80]}
            turbidity={3.4}
            rayleigh={1.0}
            mieCoefficient={0.0038}
            mieDirectionalG={0.8}
          />
        )}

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

          {/* Bright Natural Daylight Hemisphere + Soft Indoor Fill + Sun/Rim */}
          <ambientLight intensity={0.28} color="#fffef8" />
          <hemisphereLight args={['#dff2ff', '#b5aa99', 1.28]} />
          <SunLightRig
            quality={effectiveQuality}
            enableShadows={enableShadows}
            isSoftwareGl={isSoftwareGl}
            gamePhase={gamePhase}
            playerPosRef={playerPosRef}
          />
          <directionalLight
            position={[-80, 55, -60]}
            intensity={0.52}
            color="#dff0ff"
          />

          <CampusTerrain quality={effectiveQuality} />
          <BanhDaCuaStall
            quality={effectiveQuality}
            remotePlayers={remotePlayers}
            seatedInteractable={seatedInteractable}
            diningOrder={diningOrder}
            nearbyInteractableId={nearbyInteractableId}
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
          <RemotePlayers
            players={remotePlayers}
            quality={effectiveQuality}
            localPlayerPosRef={playerPosRef}
          />
          <StudentCharacter
            gamePhase={gamePhase}
            settings={settings}
            outfit={outfit}
            gender={gender}
            localChatBubble={localChatBubble}
            localEmote={localEmote}
            startPreviewFocus={startPreviewFocus}
            isFlying={isFlying}
            seatedInteractable={seatedInteractable}
            preventMoveStandUp={preventMoveStandUp}
            occupiedSeatIds={occupiedSeatIds}
            heldItem={heldItem}
            diningDish={diningOrder?.status === 'eating' ? diningOrder.dishId : null}
            accessory={accessory}
            vehicle={vehicle}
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
          <ScreenshotHelper captureRef={captureScreenshotRef} />
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
}
