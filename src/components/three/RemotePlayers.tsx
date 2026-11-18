import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { isBikeStyleVehicle } from '../../data/campusShop';
import { FACULTIES } from '../../data/studentProfile';
import { WORKOUT_RUNTIME } from '../../data/fitnessEquipment';
import {
  EmoteType,
  OutfitType,
  QualityPreset,
  RemotePlayerState,
} from '../../types/campus';
import {
  LiveRemotePose,
  REMOTE_LIVE_POSES,
  setPillionWorldPosition,
} from '../../utils/bikeRideRuntime';
import {
  createChatBubbleTexture,
  createEmoteBubbleTexture,
  createNameplateTexture,
  createSpeakingBadgeTexture,
} from '../../utils/canvasSprites';
import { isMobileGpuDevice } from '../../utils/mobile';
import { isCampusSphereVisible } from '../../utils/campusCulling';
import { FoodDishMesh } from './FoodDishMesh';
import {
  BackAccessoryMesh,
  GroundVehicleMesh,
  HeadAccessoryMesh,
} from './PlayerWearables';

import type { MutableRefObject } from 'react';

interface RemotePlayersProps {
  players: RemotePlayerState[];
  quality: QualityPreset;
  localPlayerPosRef?: MutableRefObject<THREE.Vector3>;
  localPlayerYawRef?: MutableRefObject<number>;
  localSessionId?: string;
  speakingPeerIds?: Set<string>;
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
  localPlayerPosRef?: MutableRefObject<THREE.Vector3>;
  localPlayerYawRef?: MutableRefObject<number>;
  localSessionId?: string;
  isSpeaking?: boolean;
}

const _camPos = new THREE.Vector3();
const _pillionPos = new THREE.Vector3();
const NEARBY_BUBBLE_MAX_DIST = 28;
const NEARBY_BUBBLE_FADE_START = 22;

function RemotePlayerActor({
  player,
  shared,
  castShad,
  maxCullDist,
  localPlayerPosRef,
  localPlayerYawRef,
  localSessionId,
  isSpeaking = false,
}: RemotePlayerActorProps) {
  const rootRef = useRef<THREE.Group>(null);
  const vehicleGroupRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const hipGroupRef = useRef<THREE.Group>(null);
  const upperBodyRef = useRef<THREE.Group>(null);
  const detailGroupRef = useRef<THREE.Group>(null);
  const nameplateSpriteRef = useRef<THREE.Sprite>(null);
  const nameplateMatRef = useRef<THREE.SpriteMaterial>(null);
  const chatSpriteRef = useRef<THREE.Sprite>(null);
  const chatMatRef = useRef<THREE.SpriteMaterial>(null);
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
  const livePoseRef = useRef<LiveRemotePose>({
    x: player.x,
    y: player.y,
    z: player.z,
    yaw: player.yaw,
    horizSpeed: 0,
  });

  useEffect(() => {
    REMOTE_LIVE_POSES.set(player.id, livePoseRef.current);
    return () => {
      REMOTE_LIVE_POSES.delete(player.id);
    };
  }, [player.id]);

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
    const remaining = 15000 - elapsed;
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

  const speakingTexture = useMemo(
    () => (isSpeaking ? createSpeakingBadgeTexture() : null),
    [isSpeaking]
  );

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

    const ridingHostId = player.ridingHostId;
    let renderX = st.x;
    let renderY = st.y;
    let renderZ = st.z;
    let renderYaw = st.yaw;
    const isRidingPillion = Boolean(ridingHostId && !st.isFlying);

    if (isRidingPillion && ridingHostId) {
      if (
        localSessionId &&
        ridingHostId === localSessionId &&
        localPlayerPosRef &&
        localPlayerYawRef
      ) {
        setPillionWorldPosition(
          _pillionPos,
          localPlayerPosRef.current.x,
          localPlayerPosRef.current.y,
          localPlayerPosRef.current.z,
          localPlayerYawRef.current
        );
        renderX = _pillionPos.x;
        renderY = _pillionPos.y;
        renderZ = _pillionPos.z;
        renderYaw = localPlayerYawRef.current;
      } else {
        const hostPose = REMOTE_LIVE_POSES.get(ridingHostId);
        if (hostPose) {
          setPillionWorldPosition(
            _pillionPos,
            hostPose.x,
            hostPose.y,
            hostPose.z,
            hostPose.yaw
          );
          renderX = _pillionPos.x;
          renderY = _pillionPos.y;
          renderZ = _pillionPos.z;
          renderYaw = hostPose.yaw;
        }
      }
    }

    livePoseRef.current.x = renderX;
    livePoseRef.current.y = renderY;
    livePoseRef.current.z = renderZ;
    livePoseRef.current.yaw = renderYaw;
    livePoseRef.current.horizSpeed = horizSpeed;

    if (rootRef.current) {
      rootRef.current.position.set(renderX, renderY, renderZ);
    }

    // Frustum + Occlusion + Distance LOD Culling
    _camPos.copy(state.camera.position);
    const camDist = Math.hypot(_camPos.x - renderX, _camPos.y - renderY, _camPos.z - renderZ);
    const isVisible =
      camDist <= maxCullDist &&
      isCampusSphereVisible(renderX, renderY + 1.15, renderZ, 1.4, 16);
    if (rootRef.current) {
      rootRef.current.visible = isVisible;
    }
    if (!isVisible) return;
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
        if (Math.abs(nameplateMatRef.current.opacity - opacity) > 0.02) {
          nameplateMatRef.current.opacity = opacity;
        }
      }
    }
    if (chatSpriteRef.current && chatMatRef.current) {
      const lp = localPlayerPosRef?.current;
      const nearbyDist = lp
        ? Math.hypot(lp.x - renderX, lp.z - renderZ)
        : camDist;
      if (nearbyDist > NEARBY_BUBBLE_MAX_DIST) {
        chatSpriteRef.current.visible = false;
      } else {
        chatSpriteRef.current.visible = true;
        chatMatRef.current.opacity =
          nearbyDist <= NEARBY_BUBBLE_FADE_START
            ? 1
            : Math.max(
                0,
                1 -
                  (nearbyDist - NEARBY_BUBBLE_FADE_START) /
                    (NEARBY_BUBBLE_MAX_DIST - NEARBY_BUBBLE_FADE_START)
              );
      }
    }

    if (shadowRef.current) {
      shadowRef.current.position.set(0, Math.max(0.03 - renderY, -renderY + 0.03), 0);
      shadowRef.current.visible = renderY < 14 && camDist < 55;
    }

    const emoteT = performance.now() * 0.008;
    const activity = player.activity && player.activity !== 'idle' ? player.activity : null;
    const isChairSeated = activity === 'seated' || activity === 'eating';
    const exType =
      activity && activity !== 'seated' && activity !== 'eating' ? activity : null;
    const activeRemoteRide =
      player.vehicle &&
      player.vehicle !== 'foot' &&
      !isRidingPillion &&
      !st.isFlying &&
      !isChairSeated &&
      !exType &&
      !player.heldItem
        ? player.vehicle
        : null;
    const isBikeDriver = isBikeStyleVehicle(activeRemoteRide ?? undefined);
    if (vehicleGroupRef.current) {
      vehicleGroupRef.current.visible = Boolean(activeRemoteRide);
      vehicleGroupRef.current.rotation.y = renderYaw;
    }

    const wPhase = performance.now() * (exType === 'exercise_bike' ? 0.0052 : 0.0044);

    let targetBodyY = 0;
    let targetBodyRotX = 0;
    if (st.isFlying) {
      targetBodyY = Math.sin(performance.now() * 0.004) * 0.06;
      targetBodyRotX = 0.22;
    } else if (isRidingPillion) {
      targetBodyY = 0.16;
      targetBodyRotX = 0.12;
    } else if (exType === 'air_walker') {
      targetBodyY = Math.abs(Math.sin(wPhase)) * 0.035;
      targetBodyRotX = 0.06;
    } else if (exType === 'exercise_bike') {
      targetBodyY = 0;
      targetBodyRotX = 0.24;
    } else if (exType === 'waist_twister') {
      targetBodyY = Math.sin(wPhase * 2) * 0.015;
      targetBodyRotX = 0.06;
    } else if (exType === 'chest_press') {
      targetBodyY = -0.16;
      targetBodyRotX = -0.04;
    } else if (isChairSeated) {
      targetBodyY = -0.22;
      targetBodyRotX =
        activity === 'eating'
          ? 0.1 + ((Math.sin(performance.now() * 0.0052) + 1) * 0.5) * 0.04
          : 0.04;
    } else if (isBikeDriver) {
      targetBodyY = 0.18;
      targetBodyRotX = isMoving ? 0.22 : 0.14;
    } else if (activeRemoteRide === 'scooter') {
      targetBodyY = 0.14;
      targetBodyRotX = isMoving ? 0.08 : 0.03;
    } else if (activeRemoteRide === 'skateboard') {
      targetBodyY = 0.1;
      targetBodyRotX = isMoving ? 0.08 : 0.02;
    } else if (visibleEmote === 'celebrate' && !isMoving) {
      targetBodyY = Math.abs(Math.sin(emoteT * 1.15)) * 0.24;
      targetBodyRotX = -0.05;
    } else if (isMoving) {
      st.walkPhase += dt * Math.min(14, Math.max(7, horizSpeed * 1.45));
      targetBodyY = Math.abs(Math.cos(st.walkPhase)) * 0.04;
    }

    if (bodyRef.current) {
      bodyRef.current.rotation.y = renderYaw;
      bodyRef.current.position.y = THREE.MathUtils.damp(
        bodyRef.current.position.y,
        targetBodyY,
        16,
        dt
      );
      bodyRef.current.rotation.x = THREE.MathUtils.damp(
        bodyRef.current.rotation.x,
        targetBodyRotX,
        12,
        dt
      );
    }

    if (hipGroupRef.current && upperBodyRef.current) {
      const targetHipYaw =
        exType === 'waist_twister'
          ? Math.sin(wPhase) * 0.72
          : activeRemoteRide === 'skateboard'
          ? 0.55
          : 0;
      const targetUpperYaw =
        exType === 'waist_twister'
          ? -Math.sin(wPhase) * 0.16
          : activeRemoteRide === 'skateboard'
          ? -0.35
          : 0;
      hipGroupRef.current.rotation.y = THREE.MathUtils.damp(
        hipGroupRef.current.rotation.y,
        targetHipYaw,
        16,
        dt
      );
      upperBodyRef.current.rotation.y = THREE.MathUtils.damp(
        upperBodyRef.current.rotation.y,
        targetUpperYaw,
        16,
        dt
      );
    }

    const legSwing = st.isFlying
      ? 0.28
      : activeRemoteRide === 'skateboard' || activeRemoteRide === 'scooter' || isRidingPillion
      ? 0
      : isMoving && !activity
      ? Math.sin(st.walkPhase) * 0.62
      : 0;
    const armSwing = st.isFlying
      ? -0.35
      : activeRemoteRide || isRidingPillion
      ? 0
      : isMoving && !activity
      ? Math.sin(st.walkPhase) * 0.52
      : 0;

    let targetLeftLegX = isChairSeated
      ? -Math.PI / 2
      : isRidingPillion
      ? -0.78
      : isBikeDriver
      ? -0.72 + (isMoving ? Math.sin(st.walkPhase) * 0.35 : 0)
      : st.isFlying
      ? 0.28
      : legSwing;
    let targetRightLegX = isChairSeated
      ? -Math.PI / 2
      : isRidingPillion
      ? -0.78
      : isBikeDriver
      ? -0.72 - (isMoving ? Math.sin(st.walkPhase) * 0.35 : 0)
      : st.isFlying
      ? 0.12
      : -legSwing;
    const targetLeftLegZ = isRidingPillion ? 0.22 : 0;
    const targetRightLegZ = isRidingPillion ? -0.22 : 0;
    let targetLeftLegY = 0.72;
    let targetRightLegY = 0.72;

    if (exType === 'air_walker') {
      targetLeftLegX = Math.sin(wPhase) * 0.52;
      targetRightLegX = -Math.sin(wPhase) * 0.52;
    } else if (exType === 'exercise_bike') {
      targetLeftLegX = -0.82 + Math.sin(wPhase) * 0.44;
      targetRightLegX = -0.82 + Math.sin(wPhase + Math.PI) * 0.44;
      targetLeftLegY = 0.72 + Math.cos(wPhase) * 0.07;
      targetRightLegY = 0.72 + Math.cos(wPhase + Math.PI) * 0.07;
    } else if (exType === 'waist_twister') {
      targetLeftLegX = -0.06;
      targetRightLegX = -0.06;
    } else if (exType === 'chest_press') {
      targetLeftLegX = -Math.PI / 2;
      targetRightLegX = -Math.PI / 2;
    }

    const isCarryingBowl =
      player.heldItem === 'banh_da_cua' ||
      player.heldItem === 'pho_tai' ||
      player.heldItem === 'bun_ca' ||
      player.heldItem === 'mien_tron';

    const isEatingNow = activity === 'eating';
    const eatWave = isEatingNow ? (Math.sin(performance.now() * 0.0052) + 1) * 0.5 : 0;

    let targetLeftArmX = isCarryingBowl
      ? -0.68
      : isEatingNow
      ? -0.66
      : isRidingPillion
      ? -0.72
      : isBikeDriver
      ? -0.96
      : activeRemoteRide === 'scooter'
      ? -0.92
      : isChairSeated
      ? -0.45
      : -armSwing;
    let targetRightArmX = player.heldItem
      ? -0.68
      : isEatingNow
      ? -0.82 - eatWave * 0.82
      : isRidingPillion
      ? -0.72
      : isBikeDriver
      ? -0.96
      : activeRemoteRide === 'scooter'
      ? -0.92
      : isChairSeated
      ? -0.45
      : armSwing;
    let targetLeftArmZ = isEatingNow ? 0.18 : isRidingPillion ? -0.16 : 0;
    let targetRightArmZ = isEatingNow ? -0.22 - eatWave * 0.14 : isRidingPillion ? 0.16 : 0;

    if (exType === 'air_walker') {
      targetLeftArmX = -0.82 - Math.sin(wPhase) * 0.44;
      targetRightArmX = -0.82 + Math.sin(wPhase) * 0.44;
    } else if (exType === 'exercise_bike') {
      targetLeftArmX = -0.96;
      targetRightArmX = -0.96;
    } else if (exType === 'waist_twister') {
      targetLeftArmX = -1.05;
      targetRightArmX = -1.05;
    } else if (exType === 'chest_press') {
      const push = (Math.sin(wPhase) + 1) * 0.5;
      targetLeftArmX = -0.92 - push * 0.58;
      targetRightArmX = -0.92 - push * 0.58;
    } else if (visibleEmote === 'wave') {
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

    if (leftLegRef.current && rightLegRef.current) {
      leftLegRef.current.rotation.x = THREE.MathUtils.damp(
        leftLegRef.current.rotation.x,
        targetLeftLegX,
        18,
        dt
      );
      rightLegRef.current.rotation.x = THREE.MathUtils.damp(
        rightLegRef.current.rotation.x,
        targetRightLegX,
        18,
        dt
      );
      leftLegRef.current.rotation.z = THREE.MathUtils.damp(
        leftLegRef.current.rotation.z,
        targetLeftLegZ,
        18,
        dt
      );
      rightLegRef.current.rotation.z = THREE.MathUtils.damp(
        rightLegRef.current.rotation.z,
        targetRightLegZ,
        18,
        dt
      );
      leftLegRef.current.position.y = THREE.MathUtils.damp(
        leftLegRef.current.position.y,
        targetLeftLegY,
        18,
        dt
      );
      rightLegRef.current.position.y = THREE.MathUtils.damp(
        rightLegRef.current.position.y,
        targetRightLegY,
        18,
        dt
      );
    }
    if (leftArmRef.current && rightArmRef.current) {
      leftArmRef.current.rotation.x = THREE.MathUtils.damp(
        leftArmRef.current.rotation.x,
        targetLeftArmX,
        18,
        dt
      );
      rightArmRef.current.rotation.x = THREE.MathUtils.damp(
        rightArmRef.current.rotation.x,
        targetRightArmX,
        18,
        dt
      );
      leftArmRef.current.rotation.z = THREE.MathUtils.damp(
        leftArmRef.current.rotation.z,
        targetLeftArmZ,
        14,
        dt
      );
      rightArmRef.current.rotation.z = THREE.MathUtils.damp(
        rightArmRef.current.rotation.z,
        targetRightArmZ,
        14,
        dt
      );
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
          toneMapped={false}
          sizeAttenuation
        />
      </sprite>

      {/* Live WebRTC Speaking Badge */}
      {speakingTexture && (
        <sprite position={[0, 2.58, 0]} scale={[1.28, 0.34, 1]}>
          <spriteMaterial
            map={speakingTexture}
            transparent
            depthWrite={false}
            toneMapped={false}
            sizeAttenuation
          />
        </sprite>
      )}

      {/* 3.5-second Remote Emote Bubble */}
      {emoteTexture && (
        <sprite position={[0, isSpeaking ? 2.94 : 2.68, 0]} scale={[0.72, 0.72, 1]}>
          <spriteMaterial
            map={emoteTexture}
            transparent
            depthWrite={false}
            toneMapped={false}
            sizeAttenuation
          />
        </sprite>
      )}

      {/* 6-second Nearby Floating Chat Speech Bubble (visible within ~28m, no history) */}
      {chatTexture && (
        <sprite
          ref={chatSpriteRef}
          position={[
            0,
            emoteTexture
              ? isSpeaking
                ? 3.46
                : 3.22
              : isSpeaking
              ? 3.12
              : 2.9,
            0,
          ]}
          scale={[2.7, 0.96, 1]}
        >
          <spriteMaterial
            ref={chatMatRef}
            map={chatTexture}
            transparent
            depthWrite={false}
            toneMapped={false}
            sizeAttenuation
          />
        </sprite>
      )}

      {/* Remote Ground Ride (Skateboard / Bike) */}
      <group ref={vehicleGroupRef} visible={false}>
        <GroundVehicleMesh vehicle={player.vehicle} />
      </group>

      {/* Shared Low-Poly Character Body */}
      <group ref={bodyRef}>
        <group ref={hipGroupRef}>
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
        </group>

        <group ref={upperBodyRef}>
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

          {/* Customizable Backpack / Back Prop */}
          <BackAccessoryMesh
            backpack={player.backpack}
            outfit={player.outfit}
            isFlying={player.isFlying}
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
          {(player.heldItem === 'banh_da_cua' ||
            player.heldItem === 'pho_tai' ||
            player.heldItem === 'bun_ca' ||
            player.heldItem === 'mien_tron' ||
            player.heldItem === 'tra_da') && (
            <group
              position={[player.heldItem === 'tra_da' ? 0 : -0.18, -0.42, 0.16]}
              rotation={[0.62, 0, 0]}
            >
              <FoodDishMesh dishId={player.heldItem} />
            </group>
          )}
          {player.activity === 'eating' &&
            !player.heldItem &&
            player.diningDish &&
            player.diningDish !== 'tra_da' && (
              <group position={[-0.02, -0.42, 0.15]} rotation={[Math.PI / 2 - 0.18, 0.15, 0]}>
                <mesh position={[-0.012, 0, 0]}>
                  <cylinderGeometry args={[0.005, 0.004, 0.26, 6]} />
                  <meshStandardMaterial color="#78350f" roughness={0.65} />
                </mesh>
                <mesh position={[0.012, 0, 0]} rotation={[0, 0, 0.08]}>
                  <cylinderGeometry args={[0.005, 0.004, 0.26, 6]} />
                  <meshStandardMaterial color="#78350f" roughness={0.65} />
                </mesh>
              </group>
            )}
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
        <group position={[0, 1.59, 0]}>
          <HeadAccessoryMesh accessory={player.accessory} />
        </group>
        </group>
      </group>
    </group>
  );
}

export function RemotePlayers({
  players,
  quality,
  localPlayerPosRef,
  localPlayerYawRef,
  localSessionId,
  speakingPeerIds,
}: RemotePlayersProps) {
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

  useEffect(() => {
    WORKOUT_RUNTIME.remoteActiveIds.clear();
    for (let i = 0; i < players.length; i++) {
      const rp = players[i];
      if (rp.seatId && rp.activity && rp.activity !== 'idle' && rp.activity !== 'seated') {
        WORKOUT_RUNTIME.remoteActiveIds.add(rp.seatId);
      }
    }
    return () => {
      WORKOUT_RUNTIME.remoteActiveIds.clear();
    };
  }, [players]);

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
          localPlayerPosRef={localPlayerPosRef}
          localPlayerYawRef={localPlayerYawRef}
          localSessionId={localSessionId}
          isSpeaking={Boolean(speakingPeerIds?.has(player.id))}
        />
      ))}
    </group>
  );
}
