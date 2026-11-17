import { MutableRefObject, useEffect, useMemo, useRef } from 'react';
import { Sky } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  GamePhase,
  QualityPreset,
  ResolvedCampusWeather,
} from '../../types/campus';

interface CampusWeatherSystemProps {
  weather: ResolvedCampusWeather;
  quality: QualityPreset;
  enableShadows: boolean;
  isSoftwareGl: boolean;
  isMobileDevice: boolean;
  isWebView: boolean;
  gamePhase: GamePhase;
  safeMode: boolean;
  insideBuilding: boolean;
  playerPosRef: MutableRefObject<THREE.Vector3>;
}

interface AtmosphereTargets {
  bg: THREE.Color;
  fog: THREE.Color;
  fogNear: number;
  fogFar: number;
  ambientColor: THREE.Color;
  ambientIntensity: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  fillColor: THREE.Color;
  fillIntensity: number;
  sunColor: THREE.Color;
  sunIntensity: number;
  sunOffset: [number, number, number];
  exposure: number;
  envIntensity: number;
  starOpacity: number;
}

const DAY_CLEAR_BG = new THREE.Color('#bfe2ff');
const DAY_CLOUDY_BG = new THREE.Color('#9db2c6');
const DAY_RAIN_BG = new THREE.Color('#7f92a6');
const DAY_STORM_BG = new THREE.Color('#66778a');

const NIGHT_CLEAR_BG = new THREE.Color('#13213c');
const NIGHT_RAIN_BG = new THREE.Color('#111b2c');

const DAY_CLEAR_FOG = new THREE.Color('#cfe8ff');
const DAY_OVERCAST_FOG = new THREE.Color('#95a7b9');
const NIGHT_CLEAR_FOG = new THREE.Color('#192845');
const NIGHT_RAIN_FOG = new THREE.Color('#152033');

const DAY_AMBIENT = new THREE.Color('#fffdf7');
const OVERCAST_AMBIENT = new THREE.Color('#dce6f2');
const NIGHT_AMBIENT = new THREE.Color('#86a2d4');

const DAY_HEMI_SKY = new THREE.Color('#e6f3ff');
const DAY_HEMI_GROUND = new THREE.Color('#c9bfa8');
const OVERCAST_HEMI_SKY = new THREE.Color('#bac9d8');
const OVERCAST_HEMI_GROUND = new THREE.Color('#7b828a');
const NIGHT_HEMI_SKY = new THREE.Color('#516da8');
const NIGHT_HEMI_GROUND = new THREE.Color('#2a3448');

const DAY_FILL = new THREE.Color('#e2f1ff');
const OVERCAST_FILL = new THREE.Color('#c0d1e3');
const NIGHT_FILL = new THREE.Color('#7da3e0');

const DAY_SUN = new THREE.Color('#fff5e0');
const OVERCAST_SUN = new THREE.Color('#d6e3f0');
const NIGHT_MOON = new THREE.Color('#cfe0ff');

function computeAtmosphereTargets(
  weather: ResolvedCampusWeather,
  quality: QualityPreset
): AtmosphereTargets {
  const { isDay, condition, overcastFactor, rainIntensity } = weather;
  const baseEnv = quality === 'ultra' ? 0.56 : 0.48;

  if (!isDay) {
    const rainyMix = Math.min(1, rainIntensity + overcastFactor * 0.45);
    const bg = NIGHT_CLEAR_BG.clone().lerp(NIGHT_RAIN_BG, rainyMix);
    const fog = NIGHT_CLEAR_FOG.clone().lerp(NIGHT_RAIN_FOG, rainyMix);
    return {
      bg,
      fog,
      fogNear: 78 - rainyMix * 26,
      fogFar: 290 - rainyMix * 80,
      ambientColor: NIGHT_AMBIENT.clone(),
      ambientIntensity: 0.44 - rainyMix * 0.05,
      hemiSky: NIGHT_HEMI_SKY.clone(),
      hemiGround: NIGHT_HEMI_GROUND.clone(),
      hemiIntensity: 0.58 - rainyMix * 0.08,
      fillColor: NIGHT_FILL.clone(),
      fillIntensity: 0.36 - rainyMix * 0.06,
      sunColor: NIGHT_MOON.clone(),
      sunIntensity: 0.96 - rainIntensity * 0.38,
      sunOffset: [-68, 82, 54],
      exposure: 1.0 - rainyMix * 0.06,
      envIntensity: 0.34 - rainyMix * 0.06,
      starOpacity: Math.max(0, 0.85 * (1 - overcastFactor * 1.15) * (1 - rainIntensity)),
    };
  }

  const overcastMix =
    condition === 'storm'
      ? 1.0
      : condition === 'rain'
      ? 0.88
      : condition === 'drizzle'
      ? 0.74
      : overcastFactor;

  const bg = DAY_CLEAR_BG.clone();
  if (condition === 'storm') {
    bg.lerp(DAY_STORM_BG, 0.95);
  } else if (rainIntensity > 0) {
    bg.lerp(DAY_RAIN_BG, 0.65 + rainIntensity * 0.32);
  } else if (overcastMix > 0.1) {
    bg.lerp(DAY_CLOUDY_BG, overcastMix);
  }

  const fog = DAY_CLEAR_FOG.clone().lerp(DAY_OVERCAST_FOG, overcastMix);

  return {
    bg,
    fog,
    fogNear: 145 - overcastMix * 90,
    fogFar: 420 - overcastMix * 195,
    ambientColor: DAY_AMBIENT.clone().lerp(OVERCAST_AMBIENT, overcastMix),
    ambientIntensity: 0.56 - overcastMix * 0.08,
    hemiSky: DAY_HEMI_SKY.clone().lerp(OVERCAST_HEMI_SKY, overcastMix),
    hemiGround: DAY_HEMI_GROUND.clone().lerp(OVERCAST_HEMI_GROUND, overcastMix),
    hemiIntensity: 0.72 - overcastMix * 0.11,
    fillColor: DAY_FILL.clone().lerp(OVERCAST_FILL, overcastMix),
    fillIntensity: 0.48 - overcastMix * 0.08,
    sunColor: DAY_SUN.clone().lerp(OVERCAST_SUN, overcastMix),
    sunIntensity: Math.max(0.74, 2.45 - overcastMix * 1.35 - rainIntensity * 0.35),
    sunOffset: [
      92 - overcastMix * 36,
      86 - overcastMix * 8,
      56 - overcastMix * 18,
    ],
    exposure: 1.18 - overcastMix * 0.14,
    envIntensity: Math.max(0.3, baseEnv - overcastMix * 0.16),
    starOpacity: 0,
  };
}

function NightStars({ opacity }: { opacity: number }) {
  const matRef = useRef<THREE.PointsMaterial>(null);

  const geometry = useMemo(() => {
    const count = 180;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      // Deterministic pseudo-random sky dome stars above horizon
      const seedA = Math.sin((i + 1) * 12.9898) * 43758.5453;
      const seedB = Math.sin((i + 1) * 78.233) * 29341.123;
      const u = seedA - Math.floor(seedA);
      const v = seedB - Math.floor(seedB);
      const theta = u * Math.PI * 2;
      const phi = 0.18 + v * (Math.PI * 0.36);
      const r = 340;
      positions[i * 3] = r * Math.cos(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) + 18;
      positions[i * 3 + 2] = r * Math.cos(phi) * Math.sin(theta);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame((_, rawDelta) => {
    if (!matRef.current) return;
    const dt = Math.min(rawDelta, 0.05);
    matRef.current.opacity = THREE.MathUtils.damp(matRef.current.opacity, opacity, 3.0, dt);
    matRef.current.visible = matRef.current.opacity > 0.02;
  });

  if (opacity <= 0.01) return null;

  return (
    <points geometry={geometry} frustumCulled={false}>
      <pointsMaterial
        ref={matRef}
        color="#e6efff"
        size={1.65}
        sizeAttenuation={false}
        transparent
        opacity={0}
        depthWrite={false}
        fog={false}
      />
    </points>
  );
}

function CampusRainParticles({
  rainIntensity,
  windSpeedKmh,
  isDay,
  insideBuilding,
  quality,
  safeMode,
  playerPosRef,
}: {
  rainIntensity: number;
  windSpeedKmh: number;
  isDay: boolean;
  insideBuilding: boolean;
  quality: QualityPreset;
  safeMode: boolean;
  playerPosRef: MutableRefObject<THREE.Vector3>;
}) {
  const maxStreaks = safeMode || quality === 'low' ? 320 : quality === 'high' ? 680 : 940;
  const lineRef = useRef<THREE.LineSegments>(null);
  const matRef = useRef<THREE.LineBasicMaterial>(null);
  const currentOpacityRef = useRef(0);

  const rainVolume = useMemo(() => {
    const width = 34;
    const height = 16;
    const depth = 34;
    const offsetsX = new Float32Array(maxStreaks);
    const heightsY = new Float32Array(maxStreaks);
    const offsetsZ = new Float32Array(maxStreaks);
    const speeds = new Float32Array(maxStreaks);
    const lengths = new Float32Array(maxStreaks);
    const positions = new Float32Array(maxStreaks * 6);

    for (let i = 0; i < maxStreaks; i++) {
      offsetsX[i] = (Math.random() - 0.5) * width;
      heightsY[i] = Math.random() * height;
      offsetsZ[i] = (Math.random() - 0.5) * depth;
      speeds[i] = 15.5 + Math.random() * 6.5;
      lengths[i] = 0.52 + Math.random() * 0.42;
    }

    const geometry = new THREE.BufferGeometry();
    const attr = new THREE.BufferAttribute(positions, 3);
    attr.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position', attr);

    return {
      width,
      height,
      depth,
      offsetsX,
      heightsY,
      offsetsZ,
      speeds,
      lengths,
      positions,
      geometry,
      attr,
    };
  }, [maxStreaks]);

  useEffect(() => {
    return () => {
      rainVolume.geometry.dispose();
    };
  }, [rainVolume]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const line = lineRef.current;
    const mat = matRef.current;
    if (!line || !mat) return;

    const targetOpacity =
      insideBuilding || rainIntensity <= 0.02
        ? 0
        : 0.34 + rainIntensity * 0.3;
    currentOpacityRef.current = THREE.MathUtils.damp(
      currentOpacityRef.current,
      targetOpacity,
      insideBuilding ? 10.0 : 4.5,
      dt
    );

    if (currentOpacityRef.current <= 0.01) {
      line.visible = false;
      return;
    }

    line.visible = true;
    mat.opacity = currentOpacityRef.current;
    mat.color.set(isDay ? '#d8ecff' : '#96b4d8');

    const activeCount = Math.max(
      120,
      Math.round(maxStreaks * (0.42 + rainIntensity * 0.58))
    );
    rainVolume.geometry.setDrawRange(0, activeCount * 2);

    const px = playerPosRef.current.x;
    const py = Math.max(0, playerPosRef.current.y);
    const pz = playerPosRef.current.z;

    const windFactor = Math.min(2.8, Math.max(0.4, windSpeedKmh * 0.08));
    const slantX = -0.18 * windFactor;
    const slantZ = 0.1 * windFactor;
    const {
      width,
      height,
      depth,
      offsetsX,
      heightsY,
      offsetsZ,
      speeds,
      lengths,
      positions,
      attr,
    } = rainVolume;
    const minY = py - 1.5;

    for (let i = 0; i < activeCount; i++) {
      let y = heightsY[i] - speeds[i] * dt;
      offsetsX[i] += slantX * dt * 3.2;
      offsetsZ[i] += slantZ * dt * 3.2;

      if (y < 0) {
        y += height;
        offsetsX[i] = (Math.random() - 0.5) * width;
        offsetsZ[i] = (Math.random() - 0.5) * depth;
      }
      heightsY[i] = y;

      const x0 = px + offsetsX[i];
      const y0 = minY + y;
      const z0 = pz + offsetsZ[i];
      const len = lengths[i] * (0.85 + rainIntensity * 0.4);

      const baseIdx = i * 6;
      positions[baseIdx] = x0;
      positions[baseIdx + 1] = y0;
      positions[baseIdx + 2] = z0;
      positions[baseIdx + 3] = x0 - slantX * len * 0.35;
      positions[baseIdx + 4] = y0 + len;
      positions[baseIdx + 5] = z0 - slantZ * len * 0.35;
    }

    attr.needsUpdate = true;
  });

  return (
    <lineSegments
      ref={lineRef}
      geometry={rainVolume.geometry}
      frustumCulled={false}
      visible={false}
    >
      <lineBasicMaterial
        ref={matRef}
        color="#d8ecff"
        transparent
        opacity={0}
        depthWrite={false}
      />
    </lineSegments>
  );
}

export function CampusWeatherSystem({
  weather,
  quality,
  enableShadows,
  isSoftwareGl,
  isMobileDevice,
  isWebView,
  gamePhase,
  safeMode,
  insideBuilding,
  playerPosRef,
}: CampusWeatherSystemProps) {
  const { gl, scene } = useThree();

  const bgColorRef = useRef<THREE.Color>(null);
  const fogRef = useRef<THREE.Fog>(null);
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const fillRef = useRef<THREE.DirectionalLight>(null);
  const sunRef = useRef<THREE.DirectionalLight>(null);
  const targetObj = useMemo(() => new THREE.Object3D(), []);
  const lastShadowStateRef = useRef({
    cx: NaN,
    cz: NaN,
    extent: 0,
    sunSignature: '',
  });
  const currentSunOffsetRef = useRef<[number, number, number]>([92, 86, 56]);

  const targets = useMemo(
    () => computeAtmosphereTargets(weather, quality),
    [weather, quality]
  );

  const shadowMapSize = isSoftwareGl
    ? 512
    : isWebView || isMobileDevice || quality === 'low'
    ? 1024
    : 2048;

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

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const smoothSpeed = 2.2;

    if (bgColorRef.current) {
      bgColorRef.current.lerp(targets.bg, Math.min(1, dt * smoothSpeed));
    }

    if (fogRef.current) {
      fogRef.current.color.lerp(targets.fog, Math.min(1, dt * smoothSpeed));
      fogRef.current.near = THREE.MathUtils.damp(
        fogRef.current.near,
        targets.fogNear,
        smoothSpeed,
        dt
      );
      fogRef.current.far = THREE.MathUtils.damp(
        fogRef.current.far,
        targets.fogFar,
        smoothSpeed,
        dt
      );
    }

    if (ambientRef.current) {
      ambientRef.current.color.lerp(
        targets.ambientColor,
        Math.min(1, dt * smoothSpeed)
      );
      ambientRef.current.intensity = THREE.MathUtils.damp(
        ambientRef.current.intensity,
        targets.ambientIntensity,
        smoothSpeed,
        dt
      );
    }

    if (hemiRef.current) {
      hemiRef.current.color.lerp(targets.hemiSky, Math.min(1, dt * smoothSpeed));
      hemiRef.current.groundColor.lerp(
        targets.hemiGround,
        Math.min(1, dt * smoothSpeed)
      );
      hemiRef.current.intensity = THREE.MathUtils.damp(
        hemiRef.current.intensity,
        targets.hemiIntensity,
        smoothSpeed,
        dt
      );
    }

    if (fillRef.current) {
      fillRef.current.color.lerp(targets.fillColor, Math.min(1, dt * smoothSpeed));
      fillRef.current.intensity = THREE.MathUtils.damp(
        fillRef.current.intensity,
        targets.fillIntensity,
        smoothSpeed,
        dt
      );
    }

    gl.toneMappingExposure = THREE.MathUtils.damp(
      gl.toneMappingExposure,
      targets.exposure,
      smoothSpeed,
      dt
    );
    scene.environmentIntensity = THREE.MathUtils.damp(
      scene.environmentIntensity,
      targets.envIntensity,
      smoothSpeed,
      dt
    );

    const sun = sunRef.current;
    if (sun) {
      sun.color.lerp(targets.sunColor, Math.min(1, dt * smoothSpeed));
      sun.intensity = THREE.MathUtils.damp(
        sun.intensity,
        targets.sunIntensity,
        smoothSpeed,
        dt
      );

      currentSunOffsetRef.current[0] = THREE.MathUtils.damp(
        currentSunOffsetRef.current[0],
        targets.sunOffset[0],
        smoothSpeed,
        dt
      );
      currentSunOffsetRef.current[1] = THREE.MathUtils.damp(
        currentSunOffsetRef.current[1],
        targets.sunOffset[1],
        smoothSpeed,
        dt
      );
      currentSunOffsetRef.current[2] = THREE.MathUtils.damp(
        currentSunOffsetRef.current[2],
        targets.sunOffset[2],
        smoothSpeed,
        dt
      );

      const isOverview = gamePhase === 'start';
      const cx = isOverview ? 0 : Math.round(playerPosRef.current.x * 0.5) * 2;
      const cz = isOverview ? 0 : Math.round(playerPosRef.current.z * 0.5) * 2;
      const extent = isOverview ? 124 : isMobileDevice || isWebView ? 48 : 64;
      const sx = Math.round(currentSunOffsetRef.current[0] * 2) / 2;
      const sy = Math.round(currentSunOffsetRef.current[1] * 2) / 2;
      const sz = Math.round(currentSunOffsetRef.current[2] * 2) / 2;
      const sunSig = `${sx},${sy},${sz}`;

      const prev = lastShadowStateRef.current;
      if (prev.cx !== cx || prev.cz !== cz || prev.sunSignature !== sunSig) {
        prev.cx = cx;
        prev.cz = cz;
        prev.sunSignature = sunSig;
        targetObj.position.set(cx, 0, cz);
        targetObj.updateMatrixWorld();
        sun.position.set(cx + sx, sy, cz + sz);
      }

      if (prev.extent !== extent) {
        prev.extent = extent;
        const cam = sun.shadow.camera;
        cam.left = -extent;
        cam.right = extent;
        cam.top = extent;
        cam.bottom = -extent;
        cam.near = 15;
        cam.far = 290;
        cam.updateProjectionMatrix();
      }
    }
  });

  const showClearSkyDome =
    !safeMode && weather.isDay && !weather.isRaining && weather.overcastFactor < 0.55;

  return (
    <>
      <color ref={bgColorRef} attach="background" args={['#bfe2ff']} />
      <fog ref={fogRef} attach="fog" args={['#cfe8ff', 145, 420]} />

      {showClearSkyDome && (
        <Sky
          distance={4500}
          sunPosition={[92, 86, 56]}
          turbidity={1.5 + weather.overcastFactor * 5.0}
          rayleigh={1.1 - weather.overcastFactor * 0.45}
          mieCoefficient={0.0016 + weather.overcastFactor * 0.004}
          mieDirectionalG={0.78}
        />
      )}

      {!safeMode && <NightStars opacity={targets.starOpacity} />}

      <ambientLight ref={ambientRef} intensity={0.56} color="#fffdf7" />
      <hemisphereLight ref={hemiRef} args={['#e6f3ff', '#c9bfa8', 0.72]} />
      <directionalLight
        ref={fillRef}
        position={[-76, 52, -58]}
        intensity={0.48}
        color="#e2f1ff"
      />
      <directionalLight
        ref={sunRef}
        position={[92, 86, 56]}
        intensity={2.45}
        color="#fff5e0"
        castShadow={enableShadows}
        shadow-mapSize={[shadowMapSize, shadowMapSize]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-radius={1.1}
      />

      <CampusRainParticles
        rainIntensity={weather.rainIntensity}
        windSpeedKmh={weather.windSpeedKmh}
        isDay={weather.isDay}
        insideBuilding={insideBuilding}
        quality={quality}
        safeMode={safeMode}
        playerPosRef={playerPosRef}
      />
    </>
  );
}
