import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  KARAOKE_SPEAKER_ID,
  KARAOKE_SPEAKER_POS,
  KARAOKE_SPEAKER_ROT_Y,
} from '../../data/stadium';
import { QualityPreset, StadiumKaraokeState } from '../../types/campus';

interface StadiumKaraokeSpeakerProps {
  quality: QualityPreset;
  karaokeState: StadiumKaraokeState;
  nearbyInteractableId: string | null;
}

const CABINET_MAT = new THREE.MeshStandardMaterial({
  color: '#181e29',
  roughness: 0.62,
  metalness: 0.25,
});

const CABINET_PANEL_MAT = new THREE.MeshStandardMaterial({
  color: '#0d121a',
  roughness: 0.55,
  metalness: 0.3,
});

const ALUMINUM_MAT = new THREE.MeshStandardMaterial({
  color: '#dbeafe',
  roughness: 0.25,
  metalness: 0.86,
});

const RUBBER_MAT = new THREE.MeshStandardMaterial({
  color: '#0b0e14',
  roughness: 0.88,
  metalness: 0.08,
});

const WOOFER_CONE_MAT = new THREE.MeshStandardMaterial({
  color: '#111827',
  roughness: 0.4,
  metalness: 0.35,
});

const MIC_GRILLE_MAT = new THREE.MeshStandardMaterial({
  color: '#f1f5f9',
  roughness: 0.22,
  metalness: 0.92,
});

const FRONT_EQ_COLORS = [
  '#1ed760',
  '#22d3ee',
  '#38bdf8',
  '#818cf8',
  '#c084fc',
  '#f472b6',
  '#fbbf24',
  '#f472b6',
  '#c084fc',
  '#818cf8',
  '#38bdf8',
  '#1ed760',
];

const SOUNDWAVE_COLORS = ['#1ed760', '#22d3ee', '#facc15', '#f472b6'];

interface FloatingBeatSeed {
  xBase: number;
  zSpeed: number;
  ySpeed: number;
  phase: number;
  color: string;
}

const FLOATING_BEAT_SEEDS: FloatingBeatSeed[] = [
  { xBase: -1.35, zSpeed: 2.6, ySpeed: 0.95, phase: 0.0, color: '#1ed760' },
  { xBase: -0.78, zSpeed: 3.1, ySpeed: 1.15, phase: 0.14, color: '#22d3ee' },
  { xBase: -0.25, zSpeed: 2.8, ySpeed: 1.05, phase: 0.28, color: '#facc15' },
  { xBase: 0.28, zSpeed: 3.3, ySpeed: 1.2, phase: 0.42, color: '#f472b6' },
  { xBase: 0.82, zSpeed: 2.9, ySpeed: 1.0, phase: 0.57, color: '#38bdf8' },
  { xBase: 1.38, zSpeed: 2.5, ySpeed: 0.9, phase: 0.71, color: '#1ed760' },
  { xBase: -0.52, zSpeed: 3.4, ySpeed: 1.3, phase: 0.85, color: '#a78bfa' },
  { xBase: 0.55, zSpeed: 3.0, ySpeed: 1.12, phase: 0.93, color: '#fde047' },
];

function createKaraokeScreenCanvasTexture(
  karaokeState: StadiumKaraokeState
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 640, 256);
    grad.addColorStop(0, '#041f14');
    grad.addColorStop(0.5, '#092235');
    grad.addColorStop(1, '#1a0c2e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 640, 256);

    // Outer neon border on screen
    ctx.strokeStyle = karaokeState.isPlaying ? '#1ed760' : '#38bdf8';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 624, 240);

    // Header badge
    ctx.fillStyle = karaokeState.isPlaying ? '#1ed760' : '#facc15';
    ctx.fillRect(24, 22, 232, 40);
    ctx.fillStyle = '#04130a';
    ctx.font = '900 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      karaokeState.isPlaying ? '♪ ĐANG PHÁT LIVE' : '♪ LOA KARAOKE SVĐ',
      140,
      42
    );

    ctx.fillStyle = '#a5f3fc';
    ctx.font = '700 19px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(karaokeState.playlistTitle.slice(0, 24), 612, 42);

    // Large song title readable from the stadium pitch
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 38px system-ui, sans-serif';
    const titleText =
      karaokeState.title.length > 26
        ? `${karaokeState.title.slice(0, 25)}…`
        : karaokeState.title;
    ctx.fillText(titleText, 26, 110);

    // Artist line
    ctx.fillStyle = '#4ade80';
    ctx.font = '700 26px system-ui, sans-serif';
    const artistText =
      karaokeState.artist.length > 34
        ? `${karaokeState.artist.slice(0, 33)}…`
        : karaokeState.artist;
    ctx.fillText(artistText, 26, 156);

    // Bottom DJ banner
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(24, 188, 592, 44);
    ctx.fillStyle = '#fef08a';
    ctx.font = '800 21px system-ui, sans-serif';
    ctx.fillText(
      karaokeState.isPlaying
        ? `DJ: ${karaokeState.djName} · Chạm [E] chọn bài Hot Spotify`
        : 'Chạm [E] mở nhạc Hot Spotify cho cả sân cùng nghe!',
      38,
      211
    );
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function StadiumKaraokeSpeaker({
  quality,
  karaokeState,
  nearbyInteractableId,
}: StadiumKaraokeSpeakerProps) {
  const isNearby = nearbyInteractableId === KARAOKE_SPEAKER_ID;
  const isPlaying = karaokeState.isPlaying;
  const castShad = quality !== 'low';

  const wooferRingMainMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#1ed760',
        emissive: '#1ed760',
        emissiveIntensity: 1.1,
        roughness: 0.2,
        metalness: 0.3,
      }),
    []
  );

  const wooferRingCyanMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#22d3ee',
        emissive: '#22d3ee',
        emissiveIntensity: 0.95,
        roughness: 0.2,
        metalness: 0.3,
      }),
    []
  );

  const eqBarMats = useMemo(
    () =>
      FRONT_EQ_COLORS.map(
        (col) =>
          new THREE.MeshStandardMaterial({
            color: col,
            emissive: col,
            emissiveIntensity: 1.15,
            roughness: 0.2,
            metalness: 0.15,
          })
      ),
    []
  );

  const soundwaveMats = useMemo(
    () =>
      SOUNDWAVE_COLORS.map(
        (col) =>
          new THREE.MeshBasicMaterial({
            color: col,
            transparent: true,
            opacity: 0,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
          })
      ),
    []
  );

  const groundRippleMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#1ed760',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    []
  );

  const leftBeamMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#1ed760',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    []
  );

  const rightBeamMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#22d3ee',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    []
  );

  const noteMats = useMemo(
    () =>
      FLOATING_BEAT_SEEDS.map(
        (s) =>
          new THREE.MeshBasicMaterial({
            color: s.color,
            transparent: true,
            opacity: 0,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          })
      ),
    []
  );

  const screenTexture = useMemo(
    () => createKaraokeScreenCanvasTexture(karaokeState),
    [
      karaokeState.title,
      karaokeState.artist,
      karaokeState.playlistTitle,
      karaokeState.isPlaying,
      karaokeState.djName,
    ]
  );

  useEffect(() => {
    return () => {
      screenTexture.dispose();
    };
  }, [screenTexture]);

  useEffect(() => {
    return () => {
      wooferRingMainMat.dispose();
      wooferRingCyanMat.dispose();
      eqBarMats.forEach((m) => m.dispose());
      soundwaveMats.forEach((m) => m.dispose());
      groundRippleMat.dispose();
      leftBeamMat.dispose();
      rightBeamMat.dispose();
      noteMats.forEach((m) => m.dispose());
    };
  }, [
    wooferRingMainMat,
    wooferRingCyanMat,
    eqBarMats,
    soundwaveMats,
    groundRippleMat,
    leftBeamMat,
    rightBeamMat,
    noteMats,
  ]);

  const lowerWooferGroupRef = useRef<THREE.Group>(null);
  const upperWooferGroupRef = useRef<THREE.Group>(null);
  const leftSatWooferRef = useRef<THREE.Group>(null);
  const rightSatWooferRef = useRef<THREE.Group>(null);
  const beaconGroupRef = useRef<THREE.Group>(null);
  const roofHaloRef = useRef<THREE.Mesh>(null);
  const eqBarRefs = useRef<(THREE.Mesh | null)[]>([]);
  const soundwaveRefs = useRef<(THREE.Mesh | null)[]>([]);
  const groundRippleRef = useRef<THREE.Mesh>(null);
  const leftBeamPivotRef = useRef<THREE.Group>(null);
  const rightBeamPivotRef = useRef<THREE.Group>(null);
  const noteRefs = useRef<(THREE.Group | null)[]>([]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const beat = Math.pow(Math.abs(Math.sin(t * 7.4)), 2.2);

    if (isPlaying) {
      const pulseScale = 1 + beat * 0.08;
      if (lowerWooferGroupRef.current) {
        lowerWooferGroupRef.current.scale.set(
          pulseScale,
          pulseScale,
          1 + beat * 0.18
        );
      }
      if (upperWooferGroupRef.current) {
        const s2 = 1 + Math.abs(Math.sin(t * 10.8 + 0.7)) * 0.06;
        upperWooferGroupRef.current.scale.set(s2, s2, 1);
      }
      if (leftSatWooferRef.current) {
        const sL = 1 + Math.abs(Math.sin(t * 8.6 + 0.3)) * 0.075;
        leftSatWooferRef.current.scale.set(sL, sL, 1 + beat * 0.14);
      }
      if (rightSatWooferRef.current) {
        const sR = 1 + Math.abs(Math.sin(t * 8.6 + 1.4)) * 0.075;
        rightSatWooferRef.current.scale.set(sR, sR, 1 + beat * 0.14);
      }

      wooferRingMainMat.emissiveIntensity = 1.25 + beat * 1.65;
      wooferRingCyanMat.emissiveIntensity =
        1.05 + Math.abs(Math.cos(t * 6.8)) * 1.35;

      // 12-Bar Wide Balcony Edge Equalizer visible across the whole pitch
      for (let i = 0; i < eqBarRefs.current.length; i++) {
        const bar = eqBarRefs.current[i];
        if (!bar) continue;
        const centerBoost = 1 - Math.abs(i - 5.5) * 0.06;
        const val =
          (0.22 +
            0.88 *
              Math.abs(Math.sin(t * (5.4 + (i % 5) * 1.25) + i * 0.65))) *
          centerBoost;
        bar.scale.y = val;
        bar.position.y = 0.06 + val * 0.34;
        eqBarMats[i].emissiveIntensity = 0.95 + val * 1.3;
      }

      // 4 Outward-Booming 3D Acoustic Soundwave Rings shooting out over track & pitch (+Z local = North toward pitch)
      for (let w = 0; w < soundwaveRefs.current.length; w++) {
        const ring = soundwaveRefs.current[w];
        if (!ring) continue;
        const prog = (t * 0.62 + w * 0.25) % 1;
        // Start right at speaker face (z=0.5m) and travel 9.5m out over the track & football field!
        ring.position.z = 0.55 + prog * 9.4;
        ring.position.y = 0.72 - prog * 1.35;
        const sc = 0.45 + prog * 3.1;
        ring.scale.set(sc, sc * 0.78, 1);
        soundwaveMats[w].opacity = Math.sin(prog * Math.PI) * 0.62;
      }

      // Ground-level Bass Ripple Ring on the track/field edge below the balcony
      if (groundRippleRef.current) {
        const gp = (t * 0.75) % 1;
        const gScale = 0.6 + gp * 3.6;
        groundRippleRef.current.scale.set(gScale, gScale, 1);
        groundRippleMat.opacity = (1 - gp) * 0.48;
      }

      // Sweeping Stage Concert Light Beams out over the field
      if (leftBeamPivotRef.current) {
        leftBeamPivotRef.current.rotation.y = Math.sin(t * 1.45) * 0.42 - 0.14;
        leftBeamPivotRef.current.rotation.x =
          0.34 + Math.sin(t * 2.1) * 0.08;
      }
      if (rightBeamPivotRef.current) {
        rightBeamPivotRef.current.rotation.y =
          -Math.sin(t * 1.45 + 0.8) * 0.42 + 0.14;
        rightBeamPivotRef.current.rotation.x =
          0.34 + Math.cos(t * 2.1) * 0.08;
      }
      leftBeamMat.opacity = 0.16 + beat * 0.12;
      rightBeamMat.opacity = 0.15 + Math.abs(Math.cos(t * 6.8)) * 0.12;

      // Floating 3D Music Note / Beat Sparks drifting out & up over the stadium
      for (let n = 0; n < noteRefs.current.length; n++) {
        const grp = noteRefs.current[n];
        if (!grp) continue;
        const seed = FLOATING_BEAT_SEEDS[n];
        const np = (t * 0.34 + seed.phase) % 1;
        grp.visible = true;
        grp.position.set(
          seed.xBase + Math.sin(t * 2.2 + n) * 0.45 + (seed.xBase * np * 0.8),
          0.95 + np * 3.4 * seed.ySpeed,
          0.6 + np * 2.1 * seed.zSpeed
        );
        grp.rotation.y = t * 1.8 + n;
        grp.rotation.z = Math.sin(t * 3.2 + n) * 0.25;
        const nScale = 0.75 + Math.sin(np * Math.PI) * 0.65;
        grp.scale.setScalar(nScale);
        noteMats[n].opacity = Math.sin(np * Math.PI) * 0.88;
      }

      if (beaconGroupRef.current) {
        beaconGroupRef.current.position.y = 2.04 + Math.sin(t * 3.4) * 0.07;
        beaconGroupRef.current.rotation.y = t * 1.6;
      }
      if (roofHaloRef.current) {
        const w = (t * 0.9) % 1;
        const sc = 0.8 + w * 1.5;
        roofHaloRef.current.scale.set(sc, sc, 1);
        (roofHaloRef.current.material as THREE.MeshBasicMaterial).opacity =
          (1 - w) * 0.55;
      }
    } else {
      // Idle / Paused state: keep gentle neon presence on front lip so everyone on the pitch spots the speaker!
      if (lowerWooferGroupRef.current)
        lowerWooferGroupRef.current.scale.set(1, 1, 1);
      if (upperWooferGroupRef.current)
        upperWooferGroupRef.current.scale.set(1, 1, 1);
      if (leftSatWooferRef.current)
        leftSatWooferRef.current.scale.set(1, 1, 1);
      if (rightSatWooferRef.current)
        rightSatWooferRef.current.scale.set(1, 1, 1);

      const idlePulse = 0.55 + 0.35 * Math.sin(t * 2.4);
      wooferRingMainMat.emissiveIntensity = isNearby ? 1.3 : idlePulse;
      wooferRingCyanMat.emissiveIntensity = isNearby ? 1.15 : idlePulse * 0.9;

      for (let i = 0; i < eqBarRefs.current.length; i++) {
        const bar = eqBarRefs.current[i];
        if (!bar) continue;
        const idleWave = 0.16 + 0.12 * Math.sin(t * 2.6 + i * 0.5);
        bar.scale.y = idleWave;
        bar.position.y = 0.06 + idleWave * 0.34;
        eqBarMats[i].emissiveIntensity = isNearby ? 1.1 : 0.65;
      }

      // Gentle beacon pulse ring even when idle so pitch players notice the speaker balcony
      for (let w = 0; w < soundwaveRefs.current.length; w++) {
        const ring = soundwaveRefs.current[w];
        if (!ring) continue;
        if (w === 0) {
          const prog = (t * 0.32) % 1;
          ring.position.z = 0.5 + prog * 3.8;
          ring.position.y = 0.68 - prog * 0.45;
          const sc = 0.45 + prog * 1.35;
          ring.scale.set(sc, sc * 0.78, 1);
          soundwaveMats[w].opacity = Math.sin(prog * Math.PI) * 0.26;
        } else {
          soundwaveMats[w].opacity = 0;
        }
      }

      groundRippleMat.opacity = 0;
      leftBeamMat.opacity = 0;
      rightBeamMat.opacity = 0;

      for (let n = 0; n < noteRefs.current.length; n++) {
        const grp = noteRefs.current[n];
        if (grp) grp.visible = false;
      }

      if (beaconGroupRef.current) {
        beaconGroupRef.current.position.y = 2.0 + Math.sin(t * 2.2) * 0.04;
        beaconGroupRef.current.rotation.y = t * 0.7;
      }
      if (roofHaloRef.current) {
        roofHaloRef.current.scale.set(1, 1, 1);
        (roofHaloRef.current.material as THREE.MeshBasicMaterial).opacity =
          isNearby ? 0.52 : 0.24;
      }
    }
  });

  return (
    <group
      position={KARAOKE_SPEAKER_POS}
      rotation={[0, KARAOKE_SPEAKER_ROT_Y, 0]}
    >
      {/* Roof Terrace Highlight Ring */}
      <mesh
        ref={roofHaloRef}
        position={[0, 0.025, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        userData={{ noShadow: true }}
      >
        <ringGeometry args={[0.85, 1.05, 32]} />
        <meshBasicMaterial
          color={isNearby ? '#facc15' : '#1ed760'}
          transparent
          opacity={0.35}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* 1. Stage Platform Plinth right at the Front Lip of the Tunnel Roof */}
      <mesh
        position={[0, 0.04, 0.04]}
        material={RUBBER_MAT}
        castShadow={castShad}
        receiveShadow={castShad}
      >
        <boxGeometry args={[2.04, 0.08, 0.62]} />
      </mesh>

      {/* Front Lip Neon Edge Trim Strip (glows directly toward the football pitch!) */}
      <mesh position={[0, 0.045, 0.36]} material={wooferRingMainMat} userData={{ noShadow: true }}>
        <boxGeometry args={[2.36, 0.045, 0.04]} />
      </mesh>

      {/* 2. Center Main Acoustic Tower Cabinet (facing +Z local = North across pitch!) */}
      <mesh
        position={[0, 0.65, 0]}
        material={CABINET_MAT}
        castShadow={castShad}
        receiveShadow={castShad}
      >
        <boxGeometry args={[0.84, 1.14, 0.48]} />
      </mesh>
      <mesh position={[0, 0.64, 0.23]} material={CABINET_PANEL_MAT}>
        <boxGeometry args={[0.76, 1.04, 0.04]} />
      </mesh>
      {/* Rear accent trim so bleachers behind also see sleek LED framing instead of flat black */}
      <mesh position={[0, 0.64, -0.245]} material={wooferRingCyanMat} userData={{ noShadow: true }}>
        <boxGeometry args={[0.72, 0.04, 0.02]} />
      </mesh>

      {/* Center Lower 14" Subwoofer + Pulsing Spotify Neon Ring */}
      <group ref={lowerWooferGroupRef} position={[0, 0.38, 0.255]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={WOOFER_CONE_MAT}>
          <cylinderGeometry args={[0.23, 0.25, 0.045, 24]} />
        </mesh>
        <mesh position={[0, 0, 0.016]} material={wooferRingMainMat}>
          <torusGeometry args={[0.245, 0.022, 10, 28]} />
        </mesh>
        <mesh
          position={[0, 0, 0.026]}
          rotation={[Math.PI / 2, 0, 0]}
          material={ALUMINUM_MAT}
        >
          <cylinderGeometry args={[0.065, 0.075, 0.022, 16]} />
        </mesh>
      </group>

      {/* Center Upper 10" Mid-Woofer + Cyan Neon Ring */}
      <group ref={upperWooferGroupRef} position={[0, 0.88, 0.255]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={WOOFER_CONE_MAT}>
          <cylinderGeometry args={[0.15, 0.165, 0.038, 22]} />
        </mesh>
        <mesh position={[0, 0, 0.015]} material={wooferRingCyanMat}>
          <torusGeometry args={[0.165, 0.018, 10, 24]} />
        </mesh>
        <mesh
          position={[0, 0, 0.024]}
          rotation={[Math.PI / 2, 0, 0]}
          material={ALUMINUM_MAT}
        >
          <cylinderGeometry args={[0.042, 0.05, 0.02, 14]} />
        </mesh>
      </group>

      {/* 3. Left & Right Angled Line-Array Satellite Speakers (wide stadium coverage) */}
      <group position={[-0.72, 0.54, 0.04]} rotation={[0, 0.24, 0]}>
        <mesh material={CABINET_MAT} castShadow={castShad} receiveShadow={castShad}>
          <boxGeometry args={[0.48, 0.92, 0.4]} />
        </mesh>
        <group ref={leftSatWooferRef} position={[0, -0.12, 0.205]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={WOOFER_CONE_MAT}>
            <cylinderGeometry args={[0.15, 0.165, 0.035, 20]} />
          </mesh>
          <mesh position={[0, 0, 0.014]} material={wooferRingCyanMat}>
            <torusGeometry args={[0.162, 0.016, 10, 24]} />
          </mesh>
        </group>
        <mesh position={[0, 0.24, 0.205]} material={wooferRingMainMat}>
          <torusGeometry args={[0.095, 0.013, 8, 20]} />
        </mesh>
      </group>

      <group position={[0.72, 0.54, 0.04]} rotation={[0, -0.24, 0]}>
        <mesh material={CABINET_MAT} castShadow={castShad} receiveShadow={castShad}>
          <boxGeometry args={[0.48, 0.92, 0.4]} />
        </mesh>
        <group ref={rightSatWooferRef} position={[0, -0.12, 0.205]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={WOOFER_CONE_MAT}>
            <cylinderGeometry args={[0.15, 0.165, 0.035, 20]} />
          </mesh>
          <mesh position={[0, 0, 0.014]} material={wooferRingCyanMat}>
            <torusGeometry args={[0.162, 0.016, 10, 24]} />
          </mesh>
        </group>
        <mesh position={[0, 0.24, 0.205]} material={wooferRingMainMat}>
          <torusGeometry args={[0.095, 0.013, 8, 20]} />
        </mesh>
      </group>

      {/* 4. ELEVATED OVERHEAD DUAL-SIDED LED SONG BILLBOARD (above speaker top so visible from BOTH pitch & stands!) */}
      {[-0.52, 0.52].map((px, i) => (
        <mesh key={`sign-post-${i}`} position={[px, 1.32, 0]} material={ALUMINUM_MAT}>
          <cylinderGeometry args={[0.026, 0.026, 0.36, 10]} />
        </mesh>
      ))}
      <group position={[0, 1.62, 0.04]}>
        <mesh material={CABINET_PANEL_MAT} castShadow={castShad}>
          <boxGeometry args={[1.56, 0.56, 0.09]} />
        </mesh>
        {/* Front LED Screen facing North out across the football pitch */}
        <mesh position={[0, 0, 0.048]} userData={{ noShadow: true }}>
          <planeGeometry args={[1.48, 0.48]} />
          <meshBasicMaterial map={screenTexture} />
        </mesh>
        {/* Back LED Screen facing South toward Khán đài Nam seats */}
        <mesh
          position={[0, 0, -0.048]}
          rotation={[0, Math.PI, 0]}
          userData={{ noShadow: true }}
        >
          <planeGeometry args={[1.48, 0.48]} />
          <meshBasicMaterial map={screenTexture} />
        </mesh>
      </group>

      {/* 5. FRONT BALCONY-EDGE 12-BAR WIDE NEON SPECTRUM EQUALIZER (2.4m wide right at roof lip!) */}
      {FRONT_EQ_COLORS.map((_, idx) => {
        const xPos = (idx - (FRONT_EQ_COLORS.length - 1) / 2) * 0.2;
        return (
          <mesh
            key={`front-eq-${idx}`}
            ref={(el) => {
              eqBarRefs.current[idx] = el;
            }}
            position={[xPos, 0.24, 0.42]}
            material={eqBarMats[idx]}
            userData={{ noShadow: true }}
          >
            <boxGeometry args={[0.11, 0.68, 0.045]} />
          </mesh>
        );
      })}

      {/* 6. Wireless Microphone on Chrome Stand (beside rig on roof edge) */}
      <group position={[-1.08, 0, 0.14]}>
        <mesh position={[0, 0.025, 0]} material={RUBBER_MAT} castShadow={castShad}>
          <cylinderGeometry args={[0.15, 0.17, 0.05, 16]} />
        </mesh>
        <mesh position={[0, 0.64, 0]} material={ALUMINUM_MAT} castShadow={castShad}>
          <cylinderGeometry args={[0.018, 0.022, 1.22, 10]} />
        </mesh>
        <group position={[0, 1.26, 0.04]} rotation={[0.42, 0, 0]}>
          <mesh material={CABINET_PANEL_MAT}>
            <cylinderGeometry args={[0.02, 0.016, 0.18, 10]} />
          </mesh>
          <mesh position={[0, 0.11, 0]} material={MIC_GRILLE_MAT}>
            <sphereGeometry args={[0.034, 12, 12]} />
          </mesh>
        </group>
      </group>

      {/* 7. OUTWARD-PROJECTING 3D SOUNDWAVE RINGS (Booming out over running track & pitch!) */}
      {SOUNDWAVE_COLORS.map((_, wi) => (
        <mesh
          key={`out-wave-${wi}`}
          ref={(el) => {
            soundwaveRefs.current[wi] = el;
          }}
          position={[0, 0.72, 0.6]}
          rotation={[0.16, 0, 0]}
          material={soundwaveMats[wi]}
          userData={{ noShadow: true }}
        >
          <ringGeometry args={[0.52, 0.62, 36]} />
        </mesh>
      ))}

      {/* Ground-level Bass Ripple Halo on the track/turf directly in front of the tunnel */}
      <mesh
        ref={groundRippleRef}
        position={[0, -2.85, 3.8]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={groundRippleMat}
        userData={{ noShadow: true }}
      >
        <ringGeometry args={[0.85, 1.12, 36]} />
      </mesh>

      {/* 8. TWIN SWEEPING CONCERT STAGE SPOTLIGHT BEAMS OUT OVER THE PITCH */}
      <group ref={leftBeamPivotRef} position={[-0.78, 1.04, 0.28]}>
        <mesh
          position={[0, 0, 4.4]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={leftBeamMat}
          userData={{ noShadow: true }}
        >
          <coneGeometry args={[1.45, 8.8, 20, 1, true]} />
        </mesh>
      </group>
      <group ref={rightBeamPivotRef} position={[0.78, 1.04, 0.28]}>
        <mesh
          position={[0, 0, 4.4]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={rightBeamMat}
          userData={{ noShadow: true }}
        >
          <coneGeometry args={[1.45, 8.8, 20, 1, true]} />
        </mesh>
      </group>

      {/* 9. FLOATING 3D MUSICAL NOTES DRIFTING UP & OUT OVER THE STADIUM */}
      {FLOATING_BEAT_SEEDS.map((_, ni) => (
        <group
          key={`beat-note-${ni}`}
          ref={(el) => {
            noteRefs.current[ni] = el;
          }}
          visible={false}
        >
          {/* Note head */}
          <mesh position={[-0.06, 0, 0]} material={noteMats[ni]} userData={{ noShadow: true }}>
            <sphereGeometry args={[0.095, 10, 10]} />
          </mesh>
          {/* Note stem */}
          <mesh position={[0.015, 0.18, 0]} material={noteMats[ni]} userData={{ noShadow: true }}>
            <boxGeometry args={[0.032, 0.34, 0.032]} />
          </mesh>
          {/* Note flag */}
          <mesh
            position={[0.09, 0.31, 0]}
            rotation={[0, 0, -0.35]}
            material={noteMats[ni]}
            userData={{ noShadow: true }}
          >
            <boxGeometry args={[0.16, 0.055, 0.032]} />
          </mesh>
        </group>
      ))}

      {/* 10. Floating Stage Gem Beacon above overhead screen */}
      <group ref={beaconGroupRef} position={[0, 2.04, 0.04]}>
        <mesh userData={{ noShadow: true }}>
          <octahedronGeometry args={[0.115, 0]} />
          <meshStandardMaterial
            color={isNearby ? '#facc15' : isPlaying ? '#1ed760' : '#38bdf8'}
            emissive={isNearby ? '#eab308' : isPlaying ? '#1ed760' : '#0284c7'}
            emissiveIntensity={1.6}
            roughness={0.2}
          />
        </mesh>
      </group>
    </group>
  );
}
