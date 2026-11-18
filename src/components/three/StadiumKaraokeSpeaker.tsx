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
  roughness: 0.68,
  metalness: 0.2,
});

const CABINET_PANEL_MAT = new THREE.MeshStandardMaterial({
  color: '#0f141c',
  roughness: 0.6,
  metalness: 0.28,
});

const ALUMINUM_MAT = new THREE.MeshStandardMaterial({
  color: '#cbd5e1',
  roughness: 0.28,
  metalness: 0.85,
});

const RUBBER_MAT = new THREE.MeshStandardMaterial({
  color: '#0b0e14',
  roughness: 0.9,
  metalness: 0.06,
});

const WOOFER_CONE_MAT = new THREE.MeshStandardMaterial({
  color: '#111827',
  roughness: 0.44,
  metalness: 0.32,
});

const MIC_GRILLE_MAT = new THREE.MeshStandardMaterial({
  color: '#e2e8f0',
  roughness: 0.24,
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
  canvas.height = 224;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 512, 224);
    grad.addColorStop(0, '#071712');
    grad.addColorStop(0.55, '#0b1e2d');
    grad.addColorStop(1, '#120d26');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 224);

    ctx.strokeStyle = karaokeState.isPlaying ? '#1ed760' : '#38bdf8';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 500, 212);

    ctx.fillStyle = karaokeState.isPlaying ? '#1ed760' : '#f59e0b';
    ctx.fillRect(20, 18, 190, 34);
    ctx.fillStyle = '#06110b';
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      karaokeState.isPlaying ? 'ĐANG PHÁT' : 'LOA KARAOKE',
      115,
      35
    );

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(karaokeState.playlistTitle.slice(0, 22), 490, 35);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 31px system-ui, sans-serif';
    const titleText =
      karaokeState.title.length > 25
        ? `${karaokeState.title.slice(0, 24)}…`
        : karaokeState.title;
    ctx.fillText(titleText, 20, 96);

    ctx.fillStyle = '#67e8f9';
    ctx.font = '600 22px system-ui, sans-serif';
    const artistText =
      karaokeState.artist.length > 32
        ? `${karaokeState.artist.slice(0, 31)}…`
        : karaokeState.artist;
    ctx.fillText(artistText, 20, 138);

    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(20, 166, 472, 40);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText(
      karaokeState.isPlaying
        ? `DJ: ${karaokeState.djName} · Lại gần bấm [E] đổi bài`
        : 'Lại gần bấm [E] để bắt loa phát nhạc!',
      32,
      186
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
  const eqBarRefs = useRef<(THREE.Mesh | null)[]>([]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (isPlaying) {
      const beat = Math.pow(Math.abs(Math.sin(t * 7.2)), 2.4);
      const pulseScale = 1 + beat * 0.055;
      if (lowerWooferGroupRef.current) {
        lowerWooferGroupRef.current.scale.set(
          pulseScale,
          pulseScale,
          1 + beat * 0.14
        );
      }
      if (upperWooferGroupRef.current) {
        const s2 = 1 + Math.abs(Math.sin(t * 10.6 + 0.8)) * 0.04;
        upperWooferGroupRef.current.scale.set(s2, s2, 1);
      }
      wooferRingMainMat.emissiveIntensity = 0.95 + beat * 1.15;
      wooferRingTopMat.emissiveIntensity =
        0.8 + Math.abs(Math.cos(t * 6.4)) * 0.95;

      for (let i = 0; i < eqBarRefs.current.length; i++) {
        const bar = eqBarRefs.current[i];
        if (!bar) continue;
        const val =
          0.25 + 0.75 * Math.abs(Math.sin(t * (5.2 + i * 1.15) + i * 0.9));
        bar.scale.y = val;
        bar.position.y = 0.68 + val * 0.16;
      }

      if (beaconGroupRef.current) {
        beaconGroupRef.current.position.y = 1.66 + Math.sin(t * 3.0) * 0.04;
        beaconGroupRef.current.rotation.y = t * 1.2;
      }
    } else {
      if (lowerWooferGroupRef.current)
        lowerWooferGroupRef.current.scale.set(1, 1, 1);
      if (upperWooferGroupRef.current)
        upperWooferGroupRef.current.scale.set(1, 1, 1);
      wooferRingMainMat.emissiveIntensity = isNearby ? 0.95 : 0.35;
      wooferRingTopMat.emissiveIntensity = isNearby ? 0.85 : 0.3;
      for (let i = 0; i < eqBarRefs.current.length; i++) {
        const bar = eqBarRefs.current[i];
        if (!bar) continue;
        bar.scale.y = 0.2;
        bar.position.y = 0.68 + 0.2 * 0.16;
      }
      if (beaconGroupRef.current) {
        beaconGroupRef.current.position.y = 1.64 + Math.sin(t * 2.0) * 0.025;
        beaconGroupRef.current.rotation.y = t * 0.5;
      }
    }
  });

  return (
    <group
      position={KARAOKE_SPEAKER_POS}
      rotation={[0, KARAOKE_SPEAKER_ROT_Y, 0]}
    >
      {/* Subtle proximity ring only when standing right next to the speaker */}
      {isNearby && (
        <mesh
          position={[0, 0.025, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          userData={{ noShadow: true }}
        >
          <ringGeometry args={[0.56, 0.68, 28]} />
          <meshBasicMaterial
            color="#facc15"
            transparent
            opacity={0.45}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {/* 1. Rubber Base Plinth */}
      <mesh
        position={[0, 0.04, 0]}
        material={RUBBER_MAT}
        castShadow={castShad}
        receiveShadow={castShad}
      >
        <boxGeometry args={[0.84, 0.08, 0.52]} />
      </mesh>

      {/* 2. Compact Portable Loa Kéo Cabinet */}
      <mesh
        position={[0, 0.62, 0]}
        material={CABINET_MAT}
        castShadow={castShad}
        receiveShadow={castShad}
      >
        <boxGeometry args={[0.78, 1.08, 0.46]} />
      </mesh>

      {/* Front recessed baffle */}
      <mesh position={[0, 0.62, 0.22]} material={CABINET_PANEL_MAT}>
        <boxGeometry args={[0.7, 0.98, 0.04]} />
      </mesh>

      {/* Top pull handle */}
      <mesh
        position={[-0.26, 1.19, -0.1]}
        material={ALUMINUM_MAT}
        castShadow={castShad}
      >
        <boxGeometry args={[0.2, 0.04, 0.1]} />
      </mesh>

      {/* 3. Lower 12" Subwoofer on front panel */}
      <group ref={lowerWooferGroupRef} position={[-0.05, 0.36, 0.245]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={WOOFER_CONE_MAT}>
          <cylinderGeometry args={[0.2, 0.22, 0.04, 24]} />
        </mesh>
        <mesh position={[0, 0, 0.015]} material={wooferRingMainMat}>
          <torusGeometry args={[0.215, 0.018, 10, 28]} />
        </mesh>
        <mesh
          position={[0, 0, 0.025]}
          rotation={[Math.PI / 2, 0, 0]}
          material={ALUMINUM_MAT}
        >
          <cylinderGeometry args={[0.055, 0.065, 0.02, 16]} />
        </mesh>
      </group>

      {/* 4. Upper 8" Mid-Woofer on front panel */}
      <group ref={upperWooferGroupRef} position={[-0.14, 0.78, 0.245]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={WOOFER_CONE_MAT}>
          <cylinderGeometry args={[0.125, 0.14, 0.035, 20]} />
        </mesh>
        <mesh position={[0, 0, 0.014]} material={wooferRingTopMat}>
          <torusGeometry args={[0.14, 0.014, 10, 24]} />
        </mesh>
        <mesh
          position={[0, 0, 0.022]}
          rotation={[Math.PI / 2, 0, 0]}
          material={ALUMINUM_MAT}
        >
          <cylinderGeometry args={[0.035, 0.042, 0.018, 14]} />
        </mesh>
      </group>

      {/* 5. Small 6-Bar LED Equalizer embedded neatly on speaker front panel */}
      {EQ_BAR_COLORS.map((_, idx) => (
        <mesh
          key={`eq-bar-${idx}`}
          ref={(el) => {
            eqBarRefs.current[idx] = el;
          }}
          position={[0.09 + idx * 0.042, 0.7, 0.245]}
          material={eqBarMats[idx]}
          userData={{ noShadow: true }}
        >
          <boxGeometry args={[0.026, 0.32, 0.02]} />
        </mesh>
      ))}

      {/* 6. Compact Dual-Sided LCD Song Display mounted cleanly on top of speaker */}
      <group position={[0, 1.35, 0]}>
        <mesh material={CABINET_PANEL_MAT} castShadow={castShad}>
          <boxGeometry args={[0.8, 0.34, 0.07]} />
        </mesh>
        <mesh position={[0, 0, 0.038]} userData={{ noShadow: true }}>
          <planeGeometry args={[0.74, 0.29]} />
          <meshBasicMaterial map={screenTexture} />
        </mesh>
        <mesh
          position={[0, 0, -0.038]}
          rotation={[0, Math.PI, 0]}
          userData={{ noShadow: true }}
        >
          <planeGeometry args={[0.74, 0.29]} />
          <meshBasicMaterial map={screenTexture} />
        </mesh>
      </group>

      {/* 7. Side Microphone Stand & Wireless Mic */}
      <group position={[-0.54, 0, 0.04]}>
        <mesh
          position={[0, 0.025, 0]}
          material={RUBBER_MAT}
          castShadow={castShad}
        >
          <cylinderGeometry args={[0.14, 0.16, 0.05, 16]} />
        </mesh>
        <mesh
          position={[0, 0.62, 0]}
          material={ALUMINUM_MAT}
          castShadow={castShad}
        >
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

      {/* 8. Small interactable indicator gem above speaker */}
      <group ref={beaconGroupRef} position={[0, 1.65, 0]}>
        <mesh userData={{ noShadow: true }}>
          <octahedronGeometry args={[0.08, 0]} />
          <meshStandardMaterial
            color={isNearby ? '#facc15' : isPlaying ? '#1ed760' : '#38bdf8'}
            emissive={isNearby ? '#eab308' : isPlaying ? '#1ed760' : '#0284c7'}
            emissiveIntensity={1.2}
            roughness={0.2}
          />
        </mesh>
      </group>
    </group>
  );
}
