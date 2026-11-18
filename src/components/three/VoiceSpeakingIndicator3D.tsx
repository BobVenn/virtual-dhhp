import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  createSpeakingBadgeTexture,
  createSpeakingNameplateGlowTexture,
} from '../../utils/canvasSprites';

interface VoiceSpeakingIndicator3DProps {
  peerId?: string;
  speakingPeerIds?: Set<string>;
  isSpeaking?: boolean;
  showNameplateGlow?: boolean;
  showBadge?: boolean;
  groundY?: number;
  nameplateY?: number;
  badgeY?: number;
}

const sharedInnerRingGeo = new THREE.RingGeometry(0.42, 0.52, 32);
const sharedOuterPulseGeo = new THREE.RingGeometry(0.46, 0.54, 32);

export function VoiceSpeakingIndicator3D({
  peerId,
  speakingPeerIds,
  isSpeaking = false,
  showNameplateGlow = true,
  showBadge = true,
  groundY = 0.045,
  nameplateY = 2.26,
  badgeY = 2.58,
}: VoiceSpeakingIndicator3DProps) {
  const active = Boolean(isSpeaking || (peerId && speakingPeerIds?.has(peerId)));

  const innerRingRef = useRef<THREE.Mesh>(null);
  const innerRingMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const pulseRingRef = useRef<THREE.Mesh>(null);
  const pulseRingMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const glowSpriteRef = useRef<THREE.Sprite>(null);
  const glowMatRef = useRef<THREE.SpriteMaterial>(null);
  const badgeSpriteRef = useRef<THREE.Sprite>(null);
  const badgeMatRef = useRef<THREE.SpriteMaterial>(null);

  const badgeTexture = useMemo(
    () => (active && showBadge ? createSpeakingBadgeTexture() : null),
    [active, showBadge]
  );
  const nameplateGlowTexture = useMemo(
    () => (active && showNameplateGlow ? createSpeakingNameplateGlowTexture() : null),
    [active, showNameplateGlow]
  );

  useFrame((state) => {
    if (!active) return;
    const t = state.clock.elapsedTime;

    if (innerRingRef.current && innerRingMatRef.current) {
      const s = 1 + Math.sin(t * 6.0) * 0.07;
      innerRingRef.current.scale.set(s, s, 1);
      innerRingMatRef.current.opacity = 0.55 + (Math.sin(t * 6.0) * 0.5 + 0.5) * 0.35;
    }

    if (pulseRingRef.current && pulseRingMatRef.current) {
      const phase = (t * 0.95) % 1;
      const s = 1 + phase * 0.72;
      pulseRingRef.current.scale.set(s, s, 1);
      pulseRingMatRef.current.opacity = Math.max(0, (1 - phase) * 0.72);
    }

    if (glowSpriteRef.current && glowMatRef.current) {
      const gs = 1 + Math.sin(t * 5.2) * 0.08;
      glowSpriteRef.current.scale.set(2.75 * gs, 0.72 * gs, 1);
      glowMatRef.current.opacity = 0.65 + (Math.sin(t * 5.2) * 0.5 + 0.5) * 0.3;
    }

    if (badgeSpriteRef.current && badgeMatRef.current) {
      const bs = 1 + Math.sin(t * 6.4) * 0.055;
      badgeSpriteRef.current.scale.set(1.28 * bs, 0.34 * bs, 1);
      badgeSpriteRef.current.position.y = badgeY + Math.sin(t * 4.2) * 0.024;
      badgeMatRef.current.opacity = 0.92 + Math.sin(t * 6.4) * 0.08;
    }
  });

  if (!active) return null;

  return (
    <group>
      {/* Pulsing & expanding ground aura ring around the speaking player's model */}
      <mesh
        ref={innerRingRef}
        geometry={sharedInnerRingGeo}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, groundY, 0]}
      >
        <meshBasicMaterial
          ref={innerRingMatRef}
          color="#34d399"
          transparent
          opacity={0.75}
          side={THREE.DoubleSide}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <mesh
        ref={pulseRingRef}
        geometry={sharedOuterPulseGeo}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, groundY + 0.004, 0]}
      >
        <meshBasicMaterial
          ref={pulseRingMatRef}
          color="#6ee7b7"
          transparent
          opacity={0.6}
          side={THREE.DoubleSide}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Glowing halo behind 3D nameplate */}
      {nameplateGlowTexture && (
        <sprite ref={glowSpriteRef} position={[0, nameplateY, 0]} scale={[2.75, 0.72, 1]}>
          <spriteMaterial
            ref={glowMatRef}
            map={nameplateGlowTexture}
            transparent
            opacity={0.8}
            depthWrite={false}
            toneMapped={false}
            sizeAttenuation
          />
        </sprite>
      )}

      {/* Pulsing overhead speaking badge */}
      {badgeTexture && (
        <sprite ref={badgeSpriteRef} position={[0, badgeY, 0]} scale={[1.28, 0.34, 1]}>
          <spriteMaterial
            ref={badgeMatRef}
            map={badgeTexture}
            transparent
            opacity={1}
            depthWrite={false}
            toneMapped={false}
            sizeAttenuation
          />
        </sprite>
      )}
    </group>
  );
}
