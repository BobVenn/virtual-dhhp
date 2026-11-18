import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  EVENT_2011_BOARD_POS,
  EVENT_2011_BUILDING,
  EVENT_2011_INTERACTABLE_ID,
  EVENT_2011_KIOSK_POS,
} from '../../data/event2011';
import { QualityPreset, ResolvedCampusWeather } from '../../types/campus';

interface EventBillboard2011Props {
  quality: QualityPreset;
  weather: ResolvedCampusWeather;
  nearbyInteractableId: string | null;
}

const BOARD_W = 15.6;
const BOARD_H = 6.2;
const FRAME_THICK = 0.24;
const FLOODLIGHT_XS = [-6.2, -3.1, 0, 3.1, 6.2] as const;

function createEvent2011PosterTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const bg = ctx.createLinearGradient(0, 0, 1536, 640);
    bg.addColorStop(0, '#0b223d');
    bg.addColorStop(0.54, '#13355c');
    bg.addColorStop(1, '#7f1d2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1536, 640);

    ctx.save();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.08)';
    ctx.lineWidth = 3;
    for (let x = -200; x < 1700; x += 96) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 280, 640);
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 8;
    ctx.strokeRect(20, 20, 1496, 600);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 36, 1464, 568);

    const leftGrad = ctx.createLinearGradient(58, 58, 520, 582);
    leftGrad.addColorStop(0, '#9f1239');
    leftGrad.addColorStop(1, '#be123c');
    ctx.fillStyle = leftGrad;
    ctx.beginPath();
    ctx.roundRect(58, 58, 452, 524, 24);
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fef3c7';
    ctx.font = '700 24px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('ĐẠI HỌC HẢI PHÒNG', 284, 122);

    ctx.fillStyle = '#fde047';
    ctx.font = '900 132px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('20/11', 284, 286);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 29px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('NGÀY NHÀ GIÁO VIỆT NAM', 284, 348);

    ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(118, 384);
    ctx.lineTo(450, 384);
    ctx.stroke();

    ctx.fillStyle = '#fde68a';
    ctx.font = '600 24px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('TRI ÂN NGƯỜI LÁI ĐÒ', 284, 434);
    ctx.fillStyle = '#ffe4e6';
    ctx.font = '500 22px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('VỮNG BƯỚC TƯƠNG LAI', 284, 472);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
    ctx.beginPath();
    ctx.roundRect(108, 504, 352, 50, 12);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 21px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('171 PHAN ĐĂNG LƯU · KIẾN AN', 284, 536);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#fbbf24';
    ctx.font = '700 25px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('TRÂN TRỌNG KÍNH MỜI QUÝ THẦY CÔ & SINH VIÊN THAM DỰ', 556, 114, 910);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 54px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('NGÀY HỘI TRI ÂN 20/11', 556, 186, 910);

    ctx.fillStyle = '#dbeafe';
    ctx.font = '500 27px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText(
      'Cùng hội ngộ, gửi lời chúc tri ân và tham gia chuỗi hoạt động chào mừng:',
      556,
      238,
      910
    );

    const schedule = [
      ['08:00 – 10:00', 'Lễ Kỷ niệm & Tuyên dương Nhà giáo · Hội trường Lớn A1'],
      ['10:15 – 12:00', 'Giao lưu cựu sinh viên, viết Lưu bút · Sảnh A1 & Thư viện C4'],
      ['14:30 – 17:00', 'Đêm nhạc Sinh viên & Kết nối Âm nhạc · Sân vận động ĐHHP'],
    ];
    schedule.forEach(([time, desc], i) => {
      const ry = 278 + i * 74;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.56)';
      ctx.beginPath();
      ctx.roundRect(556, ry, 910, 60, 12);
      ctx.fill();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#fde047';
      ctx.font = '800 24px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(time, 580, ry + 38);

      ctx.fillStyle = '#f8fafc';
      ctx.font = '600 25px "Plus Jakarta Sans", "Segoe UI", sans-serif';
      ctx.fillText(desc, 772, ry + 38, 676);
    });

    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.roundRect(556, 514, 910, 68, 16);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 28px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText(
      'LẠI GẦN VỈA HÈ BẤM [E] ĐỂ MỞ THIỆP MỜI CHI TIẾT & XÁC NHẬN THAM GIA',
      1011,
      558,
      870
    );
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createKioskPlaqueTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const bg = ctx.createLinearGradient(0, 0, 512, 320);
    bg.addColorStop(0, '#0f2744');
    bg.addColorStop(1, '#7f1d2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 320);

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 8;
    ctx.strokeRect(12, 12, 488, 296);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde047';
    ctx.font = '900 66px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('20 / 11', 256, 98);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 30px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('THIỆP MỜI SỰ KIỆN ĐHHP', 256, 152, 440);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '500 22px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('Hội trường Lớn A1 · Sân vận động', 256, 198, 440);

    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.roundRect(68, 230, 376, 56, 12);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.font = '900 26px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('BẤM [E] XEM & THAM GIA', 256, 267, 350);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createGroundSpillTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 256);
    // Overlapping warm radial pools along the 5 overhead lamps
    const centers = [0.14, 0.32, 0.5, 0.68, 0.86];
    for (const cxRatio of centers) {
      const cx = cxRatio * 512;
      const grad = ctx.createRadialGradient(cx, 56, 12, cx, 120, 156);
      grad.addColorStop(0, 'rgba(255, 224, 138, 0.34)');
      grad.addColorStop(0.5, 'rgba(251, 191, 36, 0.14)');
      grad.addColorStop(1, 'rgba(251, 191, 36, 0.0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 256);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Custom 5-beam parabolic spotlight wash shader projected onto the billboard face
const SPOTLIGHT_WASH_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SPOTLIGHT_WASH_FRAGMENT = /* glsl */ `
  uniform float uNightMix;
  uniform float uTime;
  varying vec2 vUv;

  float beamContribution(vec2 p, float lampX) {
    vec2 lampPos = vec2(lampX, 3.45);
    vec2 d = p - lampPos;
    float dist = length(d);
    vec2 dir = d / max(dist, 0.001);

    // Downward cone pointing along -Y with natural wide flood spread
    float cosAngle = clamp(-dir.y, 0.0, 1.0);
    float cone = pow(smoothstep(0.32, 0.98, cosAngle), 1.65);

    // Inverse-square distance falloff tempered for clean readability
    float atten = 1.0 / (1.0 + 0.11 * dist * dist);

    // Bright scalloped hot-spot near upper frame edge
    float topScallop = smoothstep(2.4, 0.0, dist) * 0.45;
    return cone * atten * 2.15 + topScallop;
  }

  void main() {
    // Map UV (0..1) to billboard local space X in [-7.8, +7.8], Y in [-3.1, +3.1]
    vec2 p = vec2((vUv.x - 0.5) * 15.6, (vUv.y - 0.5) * 6.2);

    float total = 0.0;
    total += beamContribution(p, -6.2);
    total += beamContribution(p, -3.1);
    total += beamContribution(p,  0.0);
    total += beamContribution(p,  3.1);
    total += beamContribution(p,  6.2);

    // Subtle organic lamp filament warmth shimmer
    float shimmer = 0.98 + 0.02 * sin(uTime * 2.6 + p.x * 0.35);

    // Soft edge vignette so light wash settles neatly inside frame
    float edgeMask = smoothstep(0.0, 0.05, vUv.x)
      * smoothstep(1.0, 0.95, vUv.x)
      * smoothstep(0.0, 0.06, vUv.y)
      * smoothstep(1.0, 0.96, vUv.y);

    float intensity = clamp(total, 0.0, 1.35) * shimmer * edgeMask;

    // Color temperature shifts from crisp warm ivory at beam core to amber-gold edge
    vec3 warmCore = vec3(1.0, 0.95, 0.78);
    vec3 warmAmber = vec3(0.98, 0.75, 0.24);
    vec3 glowCol = mix(warmAmber, warmCore, smoothstep(0.25, 0.95, intensity));

    // Reacts smoothly from subtle daytime sheen to dramatic night spotlight wash
    float strength = mix(0.075, 0.58, uNightMix);
    gl_FragColor = vec4(glowCol * intensity * strength, intensity * strength);
  }
`;

// Volumetric soft-edged floodlight cone shader with Fresnel edge & vertical fade
const VOLUMETRIC_BEAM_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const VOLUMETRIC_BEAM_FRAGMENT = /* glsl */ `
  uniform float uNightMix;
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    // Fresnel softening eliminates hard polygon silhouette edges
    float ndotv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
    float fresnel = pow(ndotv, 1.45);

    // vUv.y = 1.0 at apex (lamp lens), 0.0 at bottom flare
    float verticalFade = smoothstep(0.0, 0.78, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
    float pulse = 0.96 + 0.04 * sin(uTime * 2.1);

    float alpha = fresnel * verticalFade * pulse * mix(0.025, 0.34, uNightMix);
    vec3 beamColor = mix(vec3(0.98, 0.78, 0.28), vec3(1.0, 0.96, 0.82), vUv.y);

    gl_FragColor = vec4(beamColor * alpha, alpha);
  }
`;

export function EventBillboard2011({
  quality,
  weather,
  nearbyInteractableId,
}: EventBillboard2011Props) {
  const isLow = quality === 'low';
  const castShad = quality === 'ultra';
  const receiveShad = !isLow;
  const isNearby = nearbyInteractableId === EVENT_2011_INTERACTABLE_ID;

  const posterMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const groundSpillMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const beaconRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const nightMixRef = useRef(weather.isDay ? 0 : 1);

  const posterTex = useMemo(() => createEvent2011PosterTexture(), []);
  const plaqueTex = useMemo(() => createKioskPlaqueTexture(), []);
  const groundSpillTex = useMemo(() => createGroundSpillTexture(), []);

  const ledGoldMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#fbbf24',
        emissive: '#f59e0b',
        emissiveIntensity: 0.65,
        roughness: 0.22,
      }),
    []
  );

  const ledCrimsonMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#f43f5e',
        emissive: '#e11d48',
        emissiveIntensity: 0.6,
        roughness: 0.22,
      }),
    []
  );

  const floodLensMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#fef3c7',
        emissive: '#fde047',
        emissiveIntensity: 0.6,
        roughness: 0.15,
        side: THREE.DoubleSide,
      }),
    []
  );

  const spotlightWashMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SPOTLIGHT_WASH_VERTEX,
        fragmentShader: SPOTLIGHT_WASH_FRAGMENT,
        uniforms: {
          uNightMix: { value: 0 },
          uTime: { value: 0 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    []
  );

  const volumetricBeamMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VOLUMETRIC_BEAM_VERTEX,
        fragmentShader: VOLUMETRIC_BEAM_FRAGMENT,
        uniforms: {
          uNightMix: { value: 0 },
          uTime: { value: 0 },
        },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    []
  );

  useEffect(() => {
    return () => {
      posterTex.dispose();
      plaqueTex.dispose();
      groundSpillTex.dispose();
      ledGoldMat.dispose();
      ledCrimsonMat.dispose();
      floodLensMat.dispose();
      spotlightWashMat.dispose();
      volumetricBeamMat.dispose();
    };
  }, [
    floodLensMat,
    groundSpillTex,
    ledCrimsonMat,
    ledGoldMat,
    plaqueTex,
    posterTex,
    spotlightWashMat,
    volumetricBeamMat,
  ]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const clampedDt = Math.min(delta, 0.1);

    // Target illumination reacts smoothly to Night, Rain, Storm, Overcast & Clear Day
    const weatherDim = Math.min(
      0.52,
      weather.overcastFactor * 0.28 + weather.rainIntensity * 0.36
    );
    const targetNightMix = weather.isDay ? weatherDim : 1.0;
    const smoothFactor = 1 - Math.exp(-clampedDt * 2.8);
    nightMixRef.current = THREE.MathUtils.lerp(
      nightMixRef.current,
      targetNightMix,
      smoothFactor
    );
    const nightMix = nightMixRef.current;

    spotlightWashMat.uniforms.uNightMix.value = nightMix;
    spotlightWashMat.uniforms.uTime.value = t;
    volumetricBeamMat.uniforms.uNightMix.value = nightMix;
    volumetricBeamMat.uniforms.uTime.value = t;

    if (posterMatRef.current) {
      // Daylight stays crisp & natural (0.24); dusk/rain & night glow brightly (up to 0.94)
      posterMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        0.24,
        0.94,
        nightMix
      );
    }

    const ledWave = 0.5 + 0.5 * Math.sin(t * 2.2);
    ledGoldMat.emissiveIntensity =
      THREE.MathUtils.lerp(0.55, 1.35, nightMix) + ledWave * 0.32;
    ledCrimsonMat.emissiveIntensity =
      THREE.MathUtils.lerp(0.5, 1.25, nightMix) + (1 - ledWave) * 0.28;
    floodLensMat.emissiveIntensity = THREE.MathUtils.lerp(0.5, 2.35, nightMix);

    if (groundSpillMatRef.current) {
      groundSpillMatRef.current.opacity = THREE.MathUtils.lerp(
        0.05,
        0.72,
        nightMix
      );
    }

    if (beaconRef.current && isNearby) {
      beaconRef.current.position.y = 1.62 + Math.sin(t * 3.4) * 0.08;
      beaconRef.current.rotation.y = t * 1.6;
    }
    if (ringRef.current) {
      const pulse = isNearby ? 1 + Math.sin(t * 3.2) * 0.06 : 1;
      ringRef.current.scale.set(pulse, pulse, 1);
    }
  });

  return (
    <group name="event-billboard-2011-zone">
      {/* Backing Building Block across Phan Đăng Lưu opposite Cổng A (renders at all quality presets) */}
      <group position={[EVENT_2011_BUILDING.x, 0, EVENT_2011_BUILDING.z]}>
        {/* Architectural concrete plinth base */}
        <mesh position={[0, 0.2, 0]} receiveShadow={receiveShad}>
          <boxGeometry
            args={[
              EVENT_2011_BUILDING.width + 0.36,
              0.4,
              EVENT_2011_BUILDING.depth + 0.36,
            ]}
          />
          <meshStandardMaterial color="#a8a298" roughness={0.9} metalness={0.04} />
        </mesh>

        {/* Main Building Volume */}
        <mesh
          position={[0, EVENT_2011_BUILDING.height / 2, 0]}
          castShadow={castShad}
          receiveShadow={receiveShad}
        >
          <boxGeometry
            args={[
              EVENT_2011_BUILDING.width,
              EVENT_2011_BUILDING.height,
              EVENT_2011_BUILDING.depth,
            ]}
          />
          <meshStandardMaterial
            color={EVENT_2011_BUILDING.color}
            roughness={0.86}
            metalness={0.02}
          />
        </mesh>

        {/* Rooftop parapet trim */}
        <mesh position={[0, EVENT_2011_BUILDING.height + 0.16, 0]} receiveShadow={receiveShad}>
          <boxGeometry
            args={[
              EVENT_2011_BUILDING.width + 0.4,
              0.32,
              EVENT_2011_BUILDING.depth + 0.4,
            ]}
          />
          <meshStandardMaterial color="#b7afa2" roughness={0.84} />
        </mesh>
      </group>

      {/* Soft Warm Ground Spill on Lawn & Sidewalk below Billboard */}
      <mesh
        position={[EVENT_2011_BOARD_POS[0], 0.046, EVENT_2011_BOARD_POS[2] - 2.3]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[17.2, 5.4]} />
        <meshBasicMaterial
          ref={groundSpillMatRef}
          map={groundSpillTex}
          transparent
          opacity={0.05}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Giant Steel-Framed Event Billboard mounted on North Facade facing Phan Đăng Lưu (-Z) */}
      <group
        position={EVENT_2011_BOARD_POS}
        rotation={[0, Math.PI, 0]}
        name="event-billboard-2011-panel"
      >
        {/* Wall-anchoring steel brackets behind frame */}
        {[-6.5, -2.2, 2.2, 6.5].map((bx) =>
          [-2.2, 2.2].map((by) => (
            <mesh key={`bracket-${bx}-${by}`} position={[bx, by, -0.22]}>
              <boxGeometry args={[0.22, 0.26, 0.42]} />
              <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.82} />
            </mesh>
          ))
        )}

        {/* Dark Steel Frame Backing */}
        <mesh position={[0, 0, -0.06]} castShadow={castShad}>
          <boxGeometry args={[BOARD_W + FRAME_THICK * 2, BOARD_H + FRAME_THICK * 2, 0.18]} />
          <meshStandardMaterial color="#182230" roughness={0.4} metalness={0.78} />
        </mesh>

        {/* Perimeter Warm-Gold & Crimson LED Trim */}
        <mesh position={[0, BOARD_H / 2 + 0.06, 0.05]} material={ledGoldMat}>
          <boxGeometry args={[BOARD_W + 0.16, 0.08, 0.06]} />
        </mesh>
        <mesh position={[0, -BOARD_H / 2 - 0.06, 0.05]} material={ledGoldMat}>
          <boxGeometry args={[BOARD_W + 0.16, 0.08, 0.06]} />
        </mesh>
        <mesh position={[-BOARD_W / 2 - 0.06, 0, 0.05]} material={ledCrimsonMat}>
          <boxGeometry args={[0.08, BOARD_H + 0.16, 0.06]} />
        </mesh>
        <mesh position={[BOARD_W / 2 + 0.06, 0, 0.05]} material={ledCrimsonMat}>
          <boxGeometry args={[0.08, BOARD_H + 0.16, 0.06]} />
        </mesh>

        {/* Illuminated 20/11 Canvas Poster Face (Day/Night reactive emissiveMap) */}
        <mesh position={[0, 0, 0.045]}>
          <planeGeometry args={[BOARD_W, BOARD_H]} />
          <meshStandardMaterial
            ref={posterMatRef}
            map={posterTex}
            emissiveMap={posterTex}
            emissive="#fff6e0"
            emissiveIntensity={0.24}
            roughness={0.42}
            metalness={0.06}
          />
        </mesh>

        {/* Emissive 5-Lamp Spotlight Wash Shader Overlay (scalloped parabolic floodlight glow) */}
        <mesh position={[0, 0, 0.058]} material={spotlightWashMat}>
          <planeGeometry args={[BOARD_W, BOARD_H]} />
        </mesh>

        {/* 5 Overhead Steel Floodlight Arms, Reactive LED Lenses & Volumetric Beams */}
        {FLOODLIGHT_XS.map((lx) => (
          <group key={`flood-${lx}`} position={[lx, BOARD_H / 2 + 0.16, 0.02]}>
            {/* Horizontal cantilever steel arm */}
            <mesh position={[0, 0.14, 0.45]} rotation={[0.16, 0, 0]}>
              <boxGeometry args={[0.08, 0.08, 1.05]} />
              <meshStandardMaterial color="#1e293b" roughness={0.38} metalness={0.82} />
            </mesh>
            {/* Angled spotlight housing */}
            <mesh position={[0, 0.04, 0.94]} rotation={[0.52, 0, 0]}>
              <boxGeometry args={[0.46, 0.14, 0.28]} />
              <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.85} />
            </mesh>
            {/* Reactive glowing LED floodlight lens */}
            <mesh
              position={[0, -0.02, 0.91]}
              rotation={[0.52, 0, 0]}
              material={floodLensMat}
            >
              <planeGeometry args={[0.38, 0.2]} />
            </mesh>
            {/* Smooth Fresnel-faded Volumetric Light Cone (skipped on low preset) */}
            {!isLow && (
              <mesh
                position={[0, -1.85, 0.42]}
                rotation={[-0.24, 0, 0]}
                material={volumetricBeamMat}
              >
                <coneGeometry args={[1.65, 3.65, 16, 1, true]} />
              </mesh>
            )}
          </group>
        ))}
      </group>

      {/* Sidewalk Event Info & RSVP Kiosk Pedestal (at z = 129.75 facing road/Cổng A) */}
      <group position={EVENT_2011_KIOSK_POS} rotation={[0, Math.PI, 0]}>
        {/* Ground proximity ring on paved sidewalk */}
        <mesh ref={ringRef} position={[0, 0.045, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.72, 0.94, 28]} />
          <meshBasicMaterial
            color={isNearby ? '#fbbf24' : '#f59e0b'}
            transparent
            opacity={isNearby ? 0.78 : 0.34}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Pedestal Steel Base */}
        <mesh position={[0, 0.06, 0]} receiveShadow={receiveShad}>
          <cylinderGeometry args={[0.34, 0.38, 0.12, 16]} />
          <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.75} />
        </mesh>
        {/* Pedestal Twin Pillars */}
        <mesh position={[-0.26, 0.56, 0]} castShadow={castShad}>
          <cylinderGeometry args={[0.045, 0.045, 0.96, 10]} />
          <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.8} />
        </mesh>
        <mesh position={[0.26, 0.56, 0]} castShadow={castShad}>
          <cylinderGeometry args={[0.045, 0.045, 0.96, 10]} />
          <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.8} />
        </mesh>

        {/* Angled Lectern Plaque */}
        <group position={[0, 1.04, 0.04]} rotation={[-0.36, 0, 0]}>
          <mesh castShadow={castShad}>
            <boxGeometry args={[0.96, 0.62, 0.07]} />
            <meshStandardMaterial color="#0f172a" roughness={0.38} metalness={0.78} />
          </mesh>
          <mesh position={[0, 0, 0.04]}>
            <planeGeometry args={[0.88, 0.55]} />
            <meshStandardMaterial
              map={plaqueTex}
              emissiveMap={plaqueTex}
              emissive="#ffffff"
              emissiveIntensity={
                (isNearby ? 0.65 : 0.35) + (weather.isDay ? 0 : 0.32)
              }
              roughness={0.35}
            />
          </mesh>
        </group>

        {/* Interactive Diamond Indicator */}
        <mesh ref={beaconRef} position={[0, 1.62, 0]}>
          <octahedronGeometry args={[0.14, 0]} />
          <meshStandardMaterial
            color={isNearby ? '#fde047' : '#fbbf24'}
            emissive={isNearby ? '#f59e0b' : '#d97706'}
            emissiveIntensity={isNearby ? 1.5 : 0.7}
            roughness={0.2}
            metalness={0.4}
          />
        </mesh>
      </group>
    </group>
  );
}
