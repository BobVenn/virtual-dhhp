import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { FACULTIES } from '../../data/studentProfile';
import {
  EmoteType,
  OutfitType,
  QualityPreset,
  RemotePlayerState,
} from '../../types/campus';
import {
  createChatBubbleTexture,
  createEmoteBubbleTexture,
  createNameplateTexture,
} from '../../utils/canvasSprites';
import { isMobileGpuDevice } from '../../utils/mobile';

interface RemotePlayersProps {
  players: RemotePlayerState[];
  quality: QualityPreset;
}

interface OutfitMaterials {
  torso: THREE.MeshStandardMaterial;
  sleeve: THREE.MeshStandardMaterial;
  pants: THREE.MeshStandardMaterial;
  collar: THREE.MeshStandardMaterial;
  accent: THREE.MeshStandardMaterial;
}

interface RemoteSharedResources {
  legGeo: THREE.CapsuleGeometry;
  shoeGeo: THREE.BoxGeometry;
  torsoGeo: THREE.CapsuleGeometry;
  collarGeo: THREE.CylinderGeometry;
  chestPanelGeo: THREE.BoxGeometry;
  pocketGeo: THREE.BoxGeometry;
  backpackGeo: THREE.BoxGeometry;
  armGeo: THREE.CapsuleGeometry;
  handGeo: THREE.SphereGeometry;
  neckGeo: THREE.CylinderGeometry;
  headGeo: THREE.SphereGeometry;
  eyeGeo: THREE.SphereGeometry;
  hairCapGeo: THREE.SphereGeometry;
  hairBackGeo: THREE.BoxGeometry;
  femaleHairBackGeo: THREE.BoxGeometry;
  femaleSideGeo: THREE.CapsuleGeometry;
  ponytailGeo: THREE.CapsuleGeometry;
  hairTieGeo: THREE.CylinderGeometry;
  shadowGeo: THREE.CircleGeometry;
  skinMat: THREE.MeshStandardMaterial;
  hairMat: THREE.MeshStandardMaterial;
  hairTieMat: THREE.MeshStandardMaterial;
  shoeMat: THREE.MeshStandardMaterial;
  eyeMat: THREE.MeshStandardMaterial;
  backpackMat: THREE.MeshStandardMaterial;
  shadowMat: THREE.MeshBasicMaterial;
  outfits: Record<OutfitType, OutfitMaterials>;
}

function createRemoteSharedResources(): RemoteSharedResources {
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.72 });
  const redMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.72 });
  const royalBlueMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.68 });
  const volunteerBlueMat = new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.74 });
  const oliveJacketMat = new THREE.MeshStandardMaterial({ color: '#4d6b3c', roughness: 0.8 });
  const olivePantsMat = new THREE.MeshStandardMaterial({ color: '#3b522e', roughness: 0.85 });
  const navyPantsMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85 });
  const sportPantsMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.84 });

  return {
    legGeo: new THREE.CapsuleGeometry(0.085, 0.44, 4, 8),
    shoeGeo: new THREE.BoxGeometry(0.14, 0.1, 0.22),
    torsoGeo: new THREE.CapsuleGeometry(0.21, 0.34, 4, 10),
    collarGeo: new THREE.CylinderGeometry(0.115, 0.138, 0.08, 10),
    chestPanelGeo: new THREE.BoxGeometry(0.24, 0.32, 0.06),
    pocketGeo: new THREE.BoxGeometry(0.1, 0.08, 0.03),
    backpackGeo: new THREE.BoxGeometry(0.28, 0.38, 0.15),
    armGeo: new THREE.CapsuleGeometry(0.065, 0.32, 4, 8),
    handGeo: new THREE.SphereGeometry(0.065, 8, 8),
    neckGeo: new THREE.CylinderGeometry(0.062, 0.072, 0.11, 8),
    headGeo: new THREE.SphereGeometry(0.175, 12, 10),
    eyeGeo: new THREE.SphereGeometry(0.02, 6, 6),
    hairCapGeo: new THREE.SphereGeometry(0.178, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
    hairBackGeo: new THREE.BoxGeometry(0.23, 0.15, 0.07),
    femaleHairBackGeo: new THREE.BoxGeometry(0.27, 0.28, 0.075),
    femaleSideGeo: new THREE.CapsuleGeometry(0.042, 0.17, 4, 8),
    ponytailGeo: new THREE.CapsuleGeometry(0.048, 0.2, 4, 8),
    hairTieGeo: new THREE.CylinderGeometry(0.046, 0.046, 0.032, 8),
    shadowGeo: new THREE.CircleGeometry(0.36, 16),
    skinMat: new THREE.MeshStandardMaterial({ color: '#ecc09e', roughness: 0.62 }),
    hairMat: new THREE.MeshStandardMaterial({ color: '#1c1612', roughness: 0.85 }),
    hairTieMat: new THREE.MeshStandardMaterial({ color: '#e11d48', roughness: 0.5 }),
    shoeMat: new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.55 }),
    eyeMat: new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.3 }),
    backpackMat: new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.85 }),
    shadowMat: new THREE.MeshBasicMaterial({
      color: '#0f172a',
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
    }),
    outfits: {
      white_shirt: {
        torso: whiteMat,
        sleeve: whiteMat,
        pants: navyPantsMat,
        collar: redMat,
        accent: redMat,
      },
      volunteer: {
        torso: volunteerBlueMat,
        sleeve: volunteerBlueMat,
        pants: navyPantsMat,
        collar: volunteerBlueMat,
        accent: redMat,
      },
      pe: {
        torso: whiteMat,
        sleeve: redMat,
        pants: sportPantsMat,
        collar: redMat,
        accent: royalBlueMat,
      },
      windbreaker: {
        torso: royalBlueMat,
        sleeve: royalBlueMat,
        pants: navyPantsMat,
        collar: royalBlueMat,
        accent: whiteMat,
      },
      military: {
        torso: oliveJacketMat,
        sleeve: oliveJacketMat,
        pants: olivePantsMat,
        collar: olivePantsMat,
        accent: redMat,
      },
    },
  };
}

interface RemotePlayerActorProps {
  player: RemotePlayerState;
  shared: RemoteSharedResources;
  castShad: boolean;
  maxCullDist: number;
}

const _camPos = new THREE.Vector3();

function RemotePlayerActor({
  player,
  shared,
  castShad,
  maxCullDist,
}: RemotePlayerActorProps) {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const detailGroupRef = useRef<THREE.Group>(null);
  const nameplateSpriteRef = useRef<THREE.Sprite>(null);
  const nameplateMatRef = useRef<THREE.SpriteMaterial>(null);
  const shadowRef = useRef<THREE.Mesh>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);

  const interpRef = useRef({
    x: player.x,
    y: player.y,
    z: player.z,
    yaw: player.yaw,
    targetX: player.x,
    targetY: player.y,
    targetZ: player.z,
    targetYaw: player.yaw,
    isFlying: player.isFlying,
    walkPhase: 0,
  });

  useEffect(() => {
    const st = interpRef.current;
    // Snap cleanly if player teleported across campus (> 25m jump)
    const jumpDist = Math.hypot(player.x - st.x, player.z - st.z);
    if (jumpDist > 25) {
      st.x = player.x;
      st.y = player.y;
      st.z = player.z;
      st.yaw = player.yaw;
    }
    st.targetX = player.x;
    st.targetY = player.y;
    st.targetZ = player.z;
    st.targetYaw = player.yaw;
    st.isFlying = player.isFlying;
  }, [player.isFlying, player.x, player.y, player.yaw, player.z]);

  const faculty = useMemo(
    () => FACULTIES.find((f) => f.id === player.facultyId) ?? FACULTIES[0],
    [player.facultyId]
  );

  const nameplateTag = player.classGroup?.trim() || faculty.shortName;

  const nameplateTexture = useMemo(
    () =>
      createNameplateTexture({
        facultyShort: nameplateTag,
        playerName: player.name,
        accentColor: faculty.accentColor,
      }),
    [faculty.accentColor, nameplateTag, player.name]
  );

  useEffect(() => {
    return () => {
      nameplateTexture.dispose();
    };
  }, [nameplateTexture]);

  const [visibleChatText, setVisibleChatText] = useState<string | null>(null);
  const [visibleEmote, setVisibleEmote] = useState<EmoteType | null>(null);

  useEffect(() => {
    if (!player.chatMessage || !player.chatAt) {
      setVisibleChatText(null);
      return;
    }
    const elapsed = Date.now() - player.chatAt;
    const remaining = 6000 - elapsed;
    if (remaining <= 0) {
      setVisibleChatText(null);
      return;
    }
    setVisibleChatText(player.chatMessage);
    const timer = window.setTimeout(() => {
      setVisibleChatText(null);
    }, remaining);
    return () => window.clearTimeout(timer);
  }, [player.chatAt, player.chatMessage]);

  useEffect(() => {
    if (!player.emote || !player.emoteAt) {
      setVisibleEmote(null);
      return;
    }
    const elapsed = Date.now() - player.emoteAt;
    const remaining = 3500 - elapsed;
    if (remaining <= 0) {
      setVisibleEmote(null);
      return;
    }
    setVisibleEmote(player.emote);
    const timer = window.setTimeout(() => {
      setVisibleEmote(null);
    }, remaining);
    return () => window.clearTimeout(timer);
  }, [player.emote, player.emoteAt]);

  const chatTexture = useMemo(() => {
    if (!visibleChatText) return null;
    return createChatBubbleTexture(visibleChatText);
  }, [visibleChatText]);

  useEffect(() => {
    return () => {
      chatTexture?.dispose();
    };
  }, [chatTexture]);

  const emoteTexture = useMemo(() => {
    if (!visibleEmote) return null;
    return createEmoteBubbleTexture(visibleEmote);
  }, [visibleEmote]);

  useEffect(() => {
    return () => {
      emoteTexture?.dispose();
    };
  }, [emoteTexture]);

  const outfitMats = shared.outfits[player.outfit] ?? shared.outfits.windbreaker;

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const st = interpRef.current;

    const prevX = st.x;
    const prevZ = st.z;

    const posAlpha = 1 - Math.exp(-12 * dt);
    st.x += (st.targetX - st.x) * posAlpha;
    st.y += (st.targetY - st.y) * posAlpha;
    st.z += (st.targetZ - st.z) * posAlpha;

    let yawDiff = st.targetYaw - st.yaw;
    while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
    while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
    st.yaw += yawDiff * (1 - Math.exp(-14 * dt));

    const horizSpeed = dt > 0 ? Math.hypot(st.x - prevX, st.z - prevZ) / dt : 0;
    const isMoving = horizSpeed > 0.35 && !st.isFlying;

    if (rootRef.current) {
      rootRef.current.position.set(st.x, st.y, st.z);
    }

    // Distance LOD & Nameplate Fade
    _camPos.copy(state.camera.position);
    const camDist = Math.hypot(_camPos.x - st.x, _camPos.y - st.y, _camPos.z - st.z);
    if (rootRef.current) {
      rootRef.current.visible = camDist <= maxCullDist;
    }
    if (detailGroupRef.current) {
      detailGroupRef.current.visible = camDist <= 48;
    }
    if (nameplateSpriteRef.current && nameplateMatRef.current) {
      if (camDist > 52) {
        nameplateSpriteRef.current.visible = false;
      } else {
        nameplateSpriteRef.current.visible = true;
        const opacity =
          camDist <= 30 ? 1 : Math.max(0, 1 - (camDist - 30) / (52 - 30));
        nameplateMatRef.current.opacity = opacity;
      }
    }

    if (shadowRef.current) {
      shadowRef.current.position.set(0, Math.max(0.03 - st.y, -st.y + 0.03), 0);
      shadowRef.current.visible = st.y < 14 && camDist < 55;
    }

    const emoteT = performance.now() * 0.008;

    if (bodyRef.current) {
      bodyRef.current.rotation.y = st.yaw;
      if (st.isFlying) {
        bodyRef.current.rotation.x = 0.22;
        bodyRef.current.position.y = Math.sin(performance.now() * 0.004) * 0.06;
      } else if (visibleEmote === 'celebrate' && !isMoving) {
        bodyRef.current.rotation.x = -0.05;
        bodyRef.current.position.y = Math.abs(Math.sin(emoteT * 1.15)) * 0.24;
      } else {
        bodyRef.current.rotation.x = 0;
        if (isMoving) {
          st.walkPhase += dt * Math.min(14, Math.max(7, horizSpeed * 1.45));
          bodyRef.current.position.y = Math.abs(Math.cos(st.walkPhase)) * 0.04;
        } else {
          bodyRef.current.position.y = 0;
        }
      }
    }

    const legSwing = st.isFlying
      ? 0.28
      : isMoving
      ? Math.sin(st.walkPhase) * 0.62
      : 0;
    const armSwing = st.isFlying
      ? -0.35
      : isMoving
      ? Math.sin(st.walkPhase) * 0.52
      : 0;

    let targetLeftArmX = -armSwing;
    let targetRightArmX = armSwing;
    let targetLeftArmZ = 0;
    let targetRightArmZ = 0;

    if (visibleEmote === 'wave') {
      targetRightArmX = -2.45 + Math.sin(emoteT * 1.45) * 0.42;
      targetRightArmZ = 0.42 + Math.sin(emoteT * 1.45) * 0.22;
    } else if (visibleEmote === 'celebrate') {
      targetLeftArmX = -2.55 + Math.sin(emoteT * 1.35) * 0.25;
      targetRightArmX = -2.55 - Math.sin(emoteT * 1.35) * 0.25;
      targetLeftArmZ = -0.25;
      targetRightArmZ = 0.25;
    } else if (visibleEmote === 'heart') {
      targetLeftArmX = -1.95 + Math.sin(emoteT * 0.9) * 0.12;
      targetRightArmX = -1.95 + Math.sin(emoteT * 0.9) * 0.12;
      targetLeftArmZ = 0.35;
      targetRightArmZ = -0.35;
    }

    if (leftLegRef.current) {
      leftLegRef.current.rotation.x += (legSwing - leftLegRef.current.rotation.x) * 0.35;
    }
    if (rightLegRef.current) {
      rightLegRef.current.rotation.x += (-legSwing - rightLegRef.current.rotation.x) * 0.35;
    }
    if (leftArmRef.current) {
      leftArmRef.current.rotation.x += (targetLeftArmX - leftArmRef.current.rotation.x) * 0.35;
      leftArmRef.current.rotation.z += (targetLeftArmZ - leftArmRef.current.rotation.z) * 0.3;
    }
    if (rightArmRef.current) {
      rightArmRef.current.rotation.x += (targetRightArmX - rightArmRef.current.rotation.x) * 0.35;
      rightArmRef.current.rotation.z += (targetRightArmZ - rightArmRef.current.rotation.z) * 0.3;
    }
  });

  return (
    <group ref={rootRef} position={[player.x, player.y, player.z]}>
      <mesh
        ref={shadowRef}
        geometry={shared.shadowGeo}
        material={shared.shadowMat}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.03, 0]}
      />

      {/* Sharp [Class/Faculty] Name Sprite (fades with distance) */}
      <sprite ref={nameplateSpriteRef} position={[0, 2.26, 0]} scale={[2.35, 0.44, 1]}>
        <spriteMaterial
          ref={nameplateMatRef}
          map={nameplateTexture}
          transparent
          depthWrite={false}
          sizeAttenuation
        />
      </sprite>

      {/* 3.5-second Remote Emote Bubble */}
      {emoteTexture && (
        <sprite position={[0, 2.68, 0]} scale={[0.72, 0.72, 1]}>
          <spriteMaterial
            map={emoteTexture}
            transparent
            depthWrite={false}
            sizeAttenuation
          />
        </sprite>
      )}

      {/* 6-second Floating Chat Speech Bubble */}
      {chatTexture && (
        <sprite position={[0, emoteTexture ? 3.22 : 2.9, 0]} scale={[2.7, 0.96, 1]}>
          <spriteMaterial
            map={chatTexture}
            transparent
            depthWrite={false}
            sizeAttenuation
          />
        </sprite>
      )}

      {/* Shared Low-Poly Character Body */}
      <group ref={bodyRef}>
        <group ref={leftLegRef} position={[-0.1, 0.72, 0]}>
          <mesh
            geometry={shared.legGeo}
            material={outfitMats.pants}
            position={[0, -0.31, 0]}
            castShadow={castShad}
          />
          <mesh
            geometry={shared.shoeGeo}
            material={shared.shoeMat}
            position={[0, -0.63, 0.04]}
            castShadow={castShad}
          />
        </group>

        <group ref={rightLegRef} position={[0.1, 0.72, 0]}>
          <mesh
            geometry={shared.legGeo}
            material={outfitMats.pants}
            position={[0, -0.31, 0]}
            castShadow={castShad}
          />
          <mesh
            geometry={shared.shoeGeo}
            material={shared.shoeMat}
            position={[0, -0.63, 0.04]}
            castShadow={castShad}
          />
        </group>

        {/* Torso */}
        <mesh
          geometry={shared.torsoGeo}
          material={outfitMats.torso}
          position={[0, 1.07, 0]}
          castShadow={castShad}
        />

        {/* Collar */}
        <mesh
          geometry={shared.collarGeo}
          material={outfitMats.collar}
          position={[0, 1.36, 0]}
        />

        {/* Far-culled small details (>48m hidden) */}
        <group ref={detailGroupRef}>
          {/* Windbreaker center white panel / pocket & collar badges */}
          {player.outfit === 'windbreaker' && (
            <mesh
              geometry={shared.chestPanelGeo}
              material={outfitMats.accent}
              position={[0, 1.08, 0.165]}
            />
          )}
          {player.outfit === 'white_shirt' && (
            <mesh
              geometry={shared.pocketGeo}
              material={outfitMats.accent}
              position={[0.09, 1.15, 0.18]}
            />
          )}
          {player.outfit === 'volunteer' && (
            <mesh
              geometry={shared.pocketGeo}
              material={outfitMats.accent}
              position={[0.1, 1.16, 0.18]}
            />
          )}
          {player.outfit === 'military' && (
            <>
              <mesh
                geometry={shared.pocketGeo}
                material={outfitMats.collar}
                position={[-0.09, 1.13, 0.18]}
              />
              <mesh
                geometry={shared.pocketGeo}
                material={outfitMats.collar}
                position={[0.09, 1.13, 0.18]}
              />
            </>
          )}

          {/* Backpack */}
          <mesh
            geometry={shared.backpackGeo}
            material={shared.backpackMat}
            position={[0, 1.08, -0.19]}
            castShadow={castShad}
          />
        </group>

        {/* Arms */}
        <group ref={leftArmRef} position={[-0.27, 1.27, 0]}>
          <mesh
            geometry={shared.armGeo}
            material={outfitMats.sleeve}
            position={[0, -0.19, 0]}
            castShadow={castShad}
          />
          <mesh
            geometry={shared.handGeo}
            material={shared.skinMat}
            position={[0, -0.4, 0]}
          />
        </group>

        <group ref={rightArmRef} position={[0.27, 1.27, 0]}>
          <mesh
            geometry={shared.armGeo}
            material={outfitMats.sleeve}
            position={[0, -0.19, 0]}
            castShadow={castShad}
          />
          <mesh
            geometry={shared.handGeo}
            material={shared.skinMat}
            position={[0, -0.4, 0]}
          />
        </group>

        {/* Neck & Head */}
        <mesh
          geometry={shared.neckGeo}
          material={shared.skinMat}
          position={[0, 1.42, 0]}
        />
        <mesh
          geometry={shared.headGeo}
          material={shared.skinMat}
          position={[0, 1.59, 0]}
          castShadow={castShad}
        />
        <mesh
          geometry={shared.eyeGeo}
          material={shared.eyeMat}
          position={[-0.06, 1.6, 0.155]}
        />
        <mesh
          geometry={shared.eyeGeo}
          material={shared.eyeMat}
          position={[0.06, 1.6, 0.155]}
        />
        <mesh
          geometry={shared.hairCapGeo}
          material={shared.hairMat}
          position={[0, 1.61, -0.01]}
        />
        {player.gender === 'female' ? (
          <>
            <mesh
              geometry={shared.femaleSideGeo}
              material={shared.hairMat}
              position={[-0.145, 1.54, 0.03]}
            />
            <mesh
              geometry={shared.femaleSideGeo}
              material={shared.hairMat}
              position={[0.145, 1.54, 0.03]}
            />
            <mesh
              geometry={shared.femaleHairBackGeo}
              material={shared.hairMat}
              position={[0, 1.51, -0.14]}
            />
            <mesh
              geometry={shared.hairTieGeo}
              material={shared.hairTieMat}
              position={[0, 1.62, -0.19]}
              rotation={[Math.PI / 2 - 0.35, 0, 0]}
            />
            <mesh
              geometry={shared.ponytailGeo}
              material={shared.hairMat}
              position={[0, 1.49, -0.24]}
              rotation={[0.35, 0, 0]}
            />
          </>
        ) : (
          <mesh
            geometry={shared.hairBackGeo}
            material={shared.hairMat}
            position={[0, 1.55, -0.15]}
          />
        )}
      </group>
    </group>
  );
}

export function RemotePlayers({ players, quality }: RemotePlayersProps) {
  const shared = useMemo(() => createRemoteSharedResources(), []);
  const isMobile = useMemo(() => isMobileGpuDevice(), []);
  const castShad = quality !== 'low' && !isMobile;
  const maxCullDist = isMobile ? 115 : 150;

  useEffect(() => {
    return () => {
      shared.legGeo.dispose();
      shared.shoeGeo.dispose();
      shared.torsoGeo.dispose();
      shared.collarGeo.dispose();
      shared.chestPanelGeo.dispose();
      shared.pocketGeo.dispose();
      shared.backpackGeo.dispose();
      shared.armGeo.dispose();
      shared.handGeo.dispose();
      shared.neckGeo.dispose();
      shared.headGeo.dispose();
      shared.eyeGeo.dispose();
      shared.hairCapGeo.dispose();
      shared.hairBackGeo.dispose();
      shared.femaleHairBackGeo.dispose();
      shared.femaleSideGeo.dispose();
      shared.ponytailGeo.dispose();
      shared.hairTieGeo.dispose();
      shared.shadowGeo.dispose();
      shared.skinMat.dispose();
      shared.hairMat.dispose();
      shared.hairTieMat.dispose();
      shared.shoeMat.dispose();
      shared.eyeMat.dispose();
      shared.backpackMat.dispose();
      shared.shadowMat.dispose();
      const disposed = new Set<THREE.Material>();
      Object.values(shared.outfits).forEach((o) => {
        [o.torso, o.sleeve, o.pants, o.collar, o.accent].forEach((m) => {
          if (!disposed.has(m)) {
            disposed.add(m);
            m.dispose();
          }
        });
      });
    };
  }, [shared]);

  if (players.length === 0) return null;

  return (
    <group>
      {players.map((player) => (
        <RemotePlayerActor
          key={player.id}
          player={player}
          shared={shared}
          castShad={castShad}
          maxCullDist={maxCullDist}
        />
      ))}
    </group>
  );
}
