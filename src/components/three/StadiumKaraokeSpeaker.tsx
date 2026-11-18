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
  color: '#1b2029',
  roughness: 0.72,
  metalness: 0.18,
});

const CABINET_PANEL_MAT = new THREE.MeshStandardMaterial({
  color: '#10141b',
  roughness: 0.65,
  metalness: 0.25,
});

const ALUMINUM_MAT = new THREE.MeshStandardMaterial({
  color: '#cbd5e1',
  roughness: 0.28,
  metalness: 0.84,
});

const RUBBER_MAT = new THREE.MeshStandardMaterial({
  color: '#0b0e14',
  roughness: 0.9,
  metalness: 0.05,
});

const WOOFER_CONE_MAT = new THREE.MeshStandardMaterial({
  color: '#111827',
  roughness: 0.45,
  metalness: 0.32,
});

const MIC_GRILLE_MAT = new THREE.MeshStandardMaterial({
  color: '#e2e8f0',
  roughness: 0.25,
  metalness: 0.9,
});

const EQ_BAR_COLORS = [
  '#1ed760',
  '#22d3ee',
  '#38bdf8',
  '#a78bfa',
  '#f472b6',
  '#fbbf24',
];

function createKaraokeScreenCanvasTexture(
  karaokeState: StadiumKaraokeState
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 512, 256);
    grad.addColorStop(0, '#071712');
    grad.addColorStop(0.55, '#0b1e2d');
    grad.addColorStop(1, '#120d26');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Header badge
    ctx.fillStyle = karaokeState.isPlaying ? '#1ed760' : '#f59e0b';
    ctx.fillRect(24, 20, 198, 38);
    ctx.fillStyle = '#06110b';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      karaokeState.isPlaying ? 'SPOTIFY LIVE' : 'LOA KARAOKE',
      123,
      39
    );

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(karaokeState.playlistTitle.slice(0, 22), 488, 39);

    // Song title
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px system-ui, sans-serif';
    const titleText =
      karaokeState.title.length > 25
        ? `${karaokeState.title.slice(0, 24)}…`
        : karaokeState.title;
    ctx.fillText(titleText, 24, 108);

    // Artist
    ctx.fillStyle = '#67e8f9';
    ctx.font = '600 24px system-ui, sans-serif';
    const artistText =
      karaokeState.artist.length > 32
        ? `${karaokeState.artist.slice(0, 31)}…`
        : karaokeState.artist;
    ctx.fillText(artistText, 24, 154);

    // Bottom prompt
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(24, 190, 464, 44);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(
      karaokeState.isPlaying
        ? `DJ: ${karaokeState.djName} · Bấm [E] đổi bài`
        : 'Chạm [E] để bật nhạc Hot trên Spotify!',
      38,
      213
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
        emissiveIntensity: 0.75,
        roughness: 0.25,
        metalness: 0.35,
      }),
    []
  );

  const wooferRingTopMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#22d3ee',
        emissive: '#22d3ee',
        emissiveIntensity: 0.65,
        roughness: 0.25,
        metalness: 0.35,
      }),
    []
  );

  const eqBarMats = useMemo(
    () =>
      EQ_BAR_COLORS.map(
        (col) =>
          new THREE.MeshStandardMaterial({
            color: col,
            emissive: col,
            emissiveIntensity: 0.9,
            roughness: 0.2,
            metalness: 0.2,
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
      wooferRingTopMat.dispose();
      eqBarMats.forEach((m) => m.dispose());
    };
  }, [wooferRingMainMat, wooferRingTopMat, eqBarMats]);

  const lowerWooferGroupRef = useRef<THREE.Group>(null);
  const upperWooferGroupRef = useRef<THREE.Group>(null);
  const beaconGroupRef = useRef<THREE.Group>(null);
  const waveRingRef = useRef<THREE.Mesh>(null);
  const eqBarRefs = useRef<(THREE.Mesh | null)[]>([]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (isPlaying) {
      const beat = Math.pow(Math.abs(Math.sin(t * 7.2)), 2.4);
      const pulseScale = 1 + beat * 0.055;
      if (lowerWooferGroupRef.current) {
        lowerWooferGroupRef.current.scale.set(pulseScale, pulseScale, 1 + beat * 0.14);
      }
      if (upperWooferGroupRef.current) {
        const s2 = 1 + Math.abs(Math.sin(t * 10.6 + 0.8)) * 0.04;
        upperWooferGroupRef.current.scale.set(s2, s2, 1);
      }
      wooferRingMainMat.emissiveIntensity = 1.0 + beat * 1.4;
      wooferRingTopMat.emissiveIntensity = 0.85 + Math.abs(Math.cos(t * 6.4)) * 1.1;

      for (let i = 0; i < eqBarRefs.current.length; i++) {
        const bar = eqBarRefs.current[i];
        if (!bar) continue;
        const val = 0.28 + 0.72 * Math.abs(Math.sin(t * (5.2 + i * 1.15) + i * 0.9));
        bar.scale.y = val;
        bar.position.y = 0.62 + val * 0.16;
      }

      if (beaconGroupRef.current) {
        beaconGroupRef.current.position.y = 1.46 + Math.sin(t * 3.1) * 0.06;
        beaconGroupRef.current.rotation.y = t * 1.3;
      }
      if (waveRingRef.current) {
        const w = (t * 0.85) % 1;
        const sc = 0.7 + w * 1.45;
        waveRingRef.current.scale.set(sc, sc, 1);
        const mat = waveRingRef.current.material as THREE.MeshBasicMaterial;
        mat.opacity = (1 - w) * 0.55;
      }
    } else {
      if (lowerWooferGroupRef.current) lowerWooferGroupRef.current.scale.set(1, 1, 1);
      if (upperWooferGroupRef.current) upperWooferGroupRef.current.scale.set(1, 1, 1);
      wooferRingMainMat.emissiveIntensity = isNearby ? 0.95 : 0.38;
      wooferRingTopMat.emissiveIntensity = isNearby ? 0.85 : 0.32;
      for (let i = 0; i < eqBarRefs.current.length; i++) {
        const bar = eqBarRefs.current[i];
        if (!bar) continue;
        bar.scale.y = 0.22;
        bar.position.y = 0.62 + 0.22 * 0.16;
      }
      if (beaconGroupRef.current) {
        beaconGroupRef.current.position.y = 1.44 + Math.sin(t * 2.1) * 0.03;
        beaconGroupRef.current.rotation.y = t * 0.5;
      }
      if (waveRingRef.current) {
        waveRingRef.current.scale.set(1, 1, 1);
        (waveRingRef.current.material as THREE.MeshBasicMaterial).opacity = isNearby
          ? 0.48
          : 0.18;
      }
    }
  });

  return (
    <group
      position={KARAOKE_SPEAKER_POS}
      rotation={[0, KARAOKE_SPEAKER_ROT_Y, 0]}
    >
      {/* Ground Highlight / Soundwave Ring on the tunnel roof */}
      <mesh
        ref={waveRingRef}
        position={[0, 0.025, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        userData={{ noShadow: true }}
      >
        <ringGeometry args={[0.58, 0.72, 28]} />
        <meshBasicMaterial
          color={isNearby ? '#facc15' : '#1ed760'}
          transparent
          opacity={0.35}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* 1. Rubber Base Plinth & Corner Feet (grounded at y = 0) */}
      <mesh
        position={[0, 0.04, 0]}
        material={RUBBER_MAT}
        castShadow={castShad}
        receiveShadow={castShad}
      >
        <boxGeometry args={[0.84, 0.08, 0.54]} />
      </mesh>

      {/* 2. Main Acoustic Speaker Tower Cabinet */}
      <mesh
        position={[0, 0.65, 0]}
        material={CABINET_MAT}
        castShadow={castShad}
        receiveShadow={castShad}
      >
        <boxGeometry args={[0.78, 1.14, 0.48]} />
      </mesh>

      {/* Front recessed baffle */}
      <mesh position={[0, 0.64, 0.23]} material={CABINET_PANEL_MAT}>
        <boxGeometry args={[0.7, 1.04, 0.04]} />
      </mesh>

      {/* Top brushed-aluminum carrying handle & control console */}
      <mesh position={[0, 1.24, 0]} material={ALUMINUM_MAT} castShadow={castShad}>
        <boxGeometry args={[0.42, 0.05, 0.14]} />
      </mesh>
      <mesh position={[-0.28, 1.23, 0.14]} material={ALUMINUM_MAT}>
        <boxGeometry args={[0.18, 0.03, 0.12]} />
      </mesh>

      {/* 3. Lower 12" Subwoofer + Spotify Neon Ring */}
      <group ref={lowerWooferGroupRef} position={[-0.06, 0.36, 0.255]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={WOOFER_CONE_MAT}>
          <cylinderGeometry args={[0.2, 0.22, 0.04, 24]} />
        </mesh>
        <mesh position={[0, 0, 0.015]} material={wooferRingMainMat}>
          <torusGeometry args={[0.215, 0.018, 10, 28]} />
        </mesh>
        <mesh position={[0, 0, 0.025]} rotation={[Math.PI / 2, 0, 0]} material={ALUMINUM_MAT}>
          <cylinderGeometry args={[0.055, 0.065, 0.02, 16]} />
        </mesh>
      </group>

      {/* 4. Upper 8" Mid-Woofer + Cyan Ring */}
      <group ref={upperWooferGroupRef} position={[-0.14, 0.77, 0.255]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={WOOFER_CONE_MAT}>
          <cylinderGeometry args={[0.125, 0.14, 0.035, 20]} />
        </mesh>
        <mesh position={[0, 0, 0.014]} material={wooferRingTopMat}>
          <torusGeometry args={[0.14, 0.014, 10, 24]} />
        </mesh>
        <mesh position={[0, 0, 0.022]} rotation={[Math.PI / 2, 0, 0]} material={ALUMINUM_MAT}>
          <cylinderGeometry args={[0.035, 0.042, 0.018, 14]} />
        </mesh>
      </group>

      {/* 5. Vertical 6-Bar Animated LED Equalizer Column (right of mid-woofer) */}
      {EQ_BAR_COLORS.map((_, idx) => (
        <mesh
          key={`eq-bar-${idx}`}
          ref={(el) => {
            eqBarRefs.current[idx] = el;
          }}
          position={[0.09 + idx * 0.042, 0.65, 0.255]}
          material={eqBarMats[idx]}
          userData={{ noShadow: true }}
        >
          <boxGeometry args={[0.026, 0.34, 0.02]} />
        </mesh>
      ))}

      {/* 6. Dual-Sided Glowing Karaoke Song Screen Board Mounted on Top */}
      <group position={[0, 1.07, 0.02]}>
        <mesh material={CABINET_PANEL_MAT} castShadow={castShad}>
          <boxGeometry args={[0.74, 0.34, 0.08]} />
        </mesh>
        <mesh position={[0, 0, 0.045]} userData={{ noShadow: true }}>
          <planeGeometry args={[0.68, 0.3]} />
          <meshBasicMaterial map={screenTexture} />
        </mesh>
        <mesh
          position={[0, 0, -0.045]}
          rotation={[0, Math.PI, 0]}
          userData={{ noShadow: true }}
        >
          <planeGeometry args={[0.68, 0.3]} />
          <meshBasicMaterial map={screenTexture} />
        </mesh>
      </group>

      {/* 7. Side Microphone Stand & Wireless Mic */}
      <group position={[0.54, 0, 0.05]}>
        <mesh position={[0, 0.025, 0]} material={RUBBER_MAT} castShadow={castShad}>
          <cylinderGeometry args={[0.14, 0.16, 0.05, 16]} />
        </mesh>
        <mesh position={[0, 0.62, 0]} material={ALUMINUM_MAT} castShadow={castShad}>
          <cylinderGeometry args={[0.018, 0.022, 1.18, 10]} />
        </mesh>
        <group position={[0, 1.22, 0.04]} rotation={[0.45, 0, 0]}>
          <mesh material={CABINET_PANEL_MAT}>
            <cylinderGeometry args={[0.02, 0.016, 0.18, 10]} />
          </mesh>
          <mesh position={[0, 0.11, 0]} material={MIC_GRILLE_MAT}>
            <sphereGeometry args={[0.032, 12, 12]} />
          </mesh>
        </group>
      </group>

      {/* 8. Floating Stage Note / Interaction Beacon above speaker */}
      <group ref={beaconGroupRef} position={[0, 1.46, 0]}>
        <mesh userData={{ noShadow: true }}>
          <octahedronGeometry args={[0.095, 0]} />
          <meshStandardMaterial
            color={isNearby ? '#facc15' : isPlaying ? '#1ed760' : '#38bdf8'}
            emissive={isNearby ? '#eab308' : isPlaying ? '#1ed760' : '#0284c7'}
            emissiveIntensity={1.4}
            roughness={0.2}
          />
        </mesh>
      </group>
    </group>
  );
}
