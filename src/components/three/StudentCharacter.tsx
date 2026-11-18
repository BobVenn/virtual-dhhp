import { MutableRefObject, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  CAMPUS_BOUNDS,
  CAMPUS_COLLIDERS,
  LANDMARKS,
  PLAYER_RADIUS,
  PLAYER_SPAWN,
} from '../../data/campusData';
import { CAMPUS_INTERACTABLES } from '../../data/interactables';
import { WORKOUT_RUNTIME } from '../../data/fitnessEquipment';
import {
  resolveWorldBuildingMovement,
  resolveWorldFlyMovement,
} from '../../data/inWorldBuildings';
import { GUESTBOOK_HOTSPOTS } from '../../data/guestbook';
import { NPC_RUNTIME_POSITIONS } from '../../data/npcs';
import {
  AccessoryType,
  BackpackType,
  CameraInteriorHint,
  EmoteType,
  GamePhase,
  GameSettings,
  GenderType,
  HeldItemType,
  InteriorLocationState,
  OutfitType,
  RemotePlayerState,
  TouchInputState,
  VehicleType,
  WorldInteractable,
} from '../../types/campus';
import {
  FOOD_SPEED_MULTIPLIER,
  isBikeStyleVehicle,
  isHostEligibleForBikeRide,
  SHOP_VEHICLES,
} from '../../data/campusShop';
import { playFootstep } from '../../utils/audio';
import { REMOTE_LIVE_POSES, setPillionWorldPosition } from '../../utils/bikeRideRuntime';
import {
  createChatBubbleTexture,
  createEmoteBubbleTexture,
} from '../../utils/canvasSprites';
import { FoodDishMesh } from './FoodDishMesh';
import { BackAccessoryMesh, GroundVehicleMesh, HeadAccessoryMesh } from './PlayerWearables';
import { VoiceSpeakingIndicator3D } from './VoiceSpeakingIndicator3D';
import { getContactShadowTexture } from '../../utils/textures';

interface StudentCharacterProps {
  gamePhase: GamePhase;
  settings: GameSettings;
  outfit: OutfitType;
  gender: GenderType;
  localChatBubble?: string | null;
  localEmote?: EmoteType | null;
  localSpeaking?: boolean;
  startPreviewFocus: boolean;
  isFlying: boolean;
  seatedInteractable: WorldInteractable | null;
  preventMoveStandUp?: boolean;
  occupiedSeatIds: Set<string>;
  heldItem: HeldItemType | null;
  diningDish?: HeldItemType | null;
  accessory?: AccessoryType;
  backpack?: BackpackType;
  vehicle?: VehicleType;
  remotePlayers?: RemotePlayerState[];
  ridingBikeHostId?: string | null;
  foodBuffUntil?: number;
  energyFlashAt: number;
  playerPosRef: MutableRefObject<THREE.Vector3>;
  playerYawRef: MutableRefObject<number>;
  cameraYawRef: MutableRefObject<number>;
  isSprintingRef: MutableRefObject<boolean>;
  moveIntentRef: MutableRefObject<{ moving: boolean; isBackwardOnly: boolean }>;
  cameraInteriorHintRef: MutableRefObject<CameraInteriorHint>;
  teleportTargetRef: MutableRefObject<[number, number, number] | null>;
  touchInputRef: MutableRefObject<TouchInputState>;
  onNearbyLandmarkChange: (landmarkId: string | null) => void;
  onNearbyNpcChange: (npcId: string | null) => void;
  onNearbyInteractableChange: (interactableId: string | null) => void;
  onNearbyGuestbookChange?: (hotspotId: string | null) => void;
  onNearbyBikeHostChange?: (hostId: string | null) => void;
  onDismountBike?: () => void;
  onInteriorLocationChange: (loc: InteriorLocationState) => void;
  onStandUp: () => void;
  onInteract: () => void;
  onToggleFly: () => void;
}

const WALK_SPEED = 6.2;
const RUN_SPEED = 10.8;
const FLY_SPEED = 18.5;
const FLY_FAST_SPEED = 34.0;
const FLY_VERT_SPEED = 12.5;
const FLY_VERT_FAST_SPEED = 20.0;
const JUMP_VELOCITY = 7.6;
const GRAVITY = 20.0;

const EMPTY_LOCATION: InteriorLocationState = {
  buildingId: null,
  buildingCode: null,
  buildingName: null,
  floors: 1,
  floor: 1,
  roomName: null,
  nearExit: false,
};

export function StudentCharacter({
  gamePhase,
  settings,
  outfit,
  gender,
  localChatBubble,
  localEmote,
  localSpeaking = false,
  startPreviewFocus,
  isFlying,
  seatedInteractable,
  preventMoveStandUp = false,
  occupiedSeatIds,
  heldItem,
  diningDish = null,
  accessory = 'none',
  backpack = 'classic',
  vehicle = 'foot',
  remotePlayers = [],
  ridingBikeHostId = null,
  foodBuffUntil = 0,
  energyFlashAt,
  playerPosRef,
  playerYawRef,
  cameraYawRef,
  isSprintingRef,
  moveIntentRef,
  cameraInteriorHintRef,
  teleportTargetRef,
  touchInputRef,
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
}: StudentCharacterProps) {
  const rootRef = useRef<THREE.Group>(null);
  const shadowMeshRef = useRef<THREE.Mesh>(null);
  const auraRingRef = useRef<THREE.Mesh>(null);
  const vehicleGroupRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const hipGroupRef = useRef<THREE.Group>(null);
  const upperBodyRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);

  const keysRef = useRef({
    forward: false,
    backward: false,
    left: false,
    right: false,
    shift: false,
    jump: false,
    down: false,
  });

  const walkCycleRef = useRef(0);
  const stepSoundTimerRef = useRef(0);
  const facingYawRef = useRef(Math.PI);
  const vyRef = useRef(0);
  const isGroundedRef = useRef(true);
  const lastNearbyIdRef = useRef<string | null>(null);
  const lastNearbyNpcIdRef = useRef<string | null>(null);
  const lastNearbyInteractableIdRef = useRef<string | null>(null);
  const lastNearbyGuestbookIdRef = useRef<string | null>(null);
  const lastNearbyBikeHostIdRef = useRef<string | null>(null);
  const ridingBikeHostRef = useRef<string | null>(ridingBikeHostId);
  ridingBikeHostRef.current = ridingBikeHostId;
  const onDismountBikeRef = useRef(onDismountBike);
  onDismountBikeRef.current = onDismountBike;
  const preSeatPosRef = useRef<THREE.Vector3 | null>(null);
  const wasSeatedRef = useRef(false);
  const wasFlyingRef = useRef(false);
  const workoutPhaseRef = useRef(0);
  const activeStairRef = useRef<{ buildingId: string | null; flight: number }>({
    buildingId: null,
    flight: 0,
  });
  const lastInteriorLocRef = useRef<InteriorLocationState>(EMPTY_LOCATION);
  const interactCooldownRef = useRef(0);
  const supportYRef = useRef(0);
  const avatarHiddenRef = useRef(false);
  const { camera: threeCamera } = useThree();

  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const castShad = true;

  const localChatTexture = useMemo(() => {
    if (!localChatBubble) return null;
    return createChatBubbleTexture(localChatBubble);
  }, [localChatBubble]);

  useEffect(() => {
    return () => {
      localChatTexture?.dispose();
    };
  }, [localChatTexture]);

  const localEmoteTexture = useMemo(() => {
    if (!localEmote) return null;
    return createEmoteBubbleTexture(localEmote);
  }, [localEmote]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      const code = e.code;
      if (code === 'KeyW' || code === 'ArrowUp') keysRef.current.forward = true;
      if (code === 'KeyS' || code === 'ArrowDown') keysRef.current.backward = true;
      if (code === 'KeyA' || code === 'ArrowLeft') keysRef.current.left = true;
      if (code === 'KeyD' || code === 'ArrowRight') keysRef.current.right = true;
      if (code === 'ShiftLeft' || code === 'ShiftRight') keysRef.current.shift = true;
      if (code === 'KeyC' || code === 'ControlLeft' || code === 'ControlRight') {
        keysRef.current.down = true;
      }

      if (code === 'Space') {
        e.preventDefault();
        keysRef.current.jump = true;
        if (ridingBikeHostRef.current && !e.repeat && gamePhase === 'playing') {
          onDismountBikeRef.current?.();
          return;
        }
        if (!isFlying && !e.repeat && gamePhase === 'playing' && isGroundedRef.current) {
          vyRef.current = JUMP_VELOCITY;
          isGroundedRef.current = false;
          playFootstep(settings.soundEnabled, true);
        }
      }

      if (code === 'KeyV' && !e.repeat && gamePhase === 'playing') {
        onToggleFly();
      }

      if (code === 'KeyE' && !e.repeat && interactCooldownRef.current <= 0) {
        if (
          gamePhase === 'playing' ||
          gamePhase === 'inspecting' ||
          gamePhase === 'chatting' ||
          gamePhase === 'canteen_menu' ||
          gamePhase === 'quiz' ||
          gamePhase === 'guestbook'
        ) {
          interactCooldownRef.current = 0.2;
          onInteract();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === 'KeyW' || code === 'ArrowUp') keysRef.current.forward = false;
      if (code === 'KeyS' || code === 'ArrowDown') keysRef.current.backward = false;
      if (code === 'KeyA' || code === 'ArrowLeft') keysRef.current.left = false;
      if (code === 'KeyD' || code === 'ArrowRight') keysRef.current.right = false;
      if (code === 'ShiftLeft' || code === 'ShiftRight') keysRef.current.shift = false;
      if (code === 'Space') keysRef.current.jump = false;
      if (code === 'KeyC' || code === 'ControlLeft' || code === 'ControlRight') {
        keysRef.current.down = false;
      }
    };

    const clearKeys = () => {
      keysRef.current = {
        forward: false,
        backward: false,
        left: false,
        right: false,
        shift: false,
        jump: false,
        down: false,
      };
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearKeys);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearKeys);
    };
  }, [gamePhase, isFlying, onInteract, onToggleFly, settings.soundEnabled]);

  useEffect(() => {
    if (isFlying && !wasFlyingRef.current) {
      wasFlyingRef.current = true;
      wasSeatedRef.current = false;
      preSeatPosRef.current = null;
      WORKOUT_RUNTIME.activeId = null;
      WORKOUT_RUNTIME.phase = 0;
      workoutPhaseRef.current = 0;
      const prevY = playerPosRef.current.y;
      const ceil = cameraInteriorHintRef.current.ceilingY;
      activeStairRef.current = { buildingId: null, flight: 0 };
      cameraInteriorHintRef.current = {
        insideBuilding: false,
        ceilingY: null,
        inClosedRoom: false,
      };
      if (lastInteriorLocRef.current.buildingId !== null) {
        lastInteriorLocRef.current = EMPTY_LOCATION;
        onInteriorLocationChange(EMPTY_LOCATION);
      }
      if (seatedInteractable) {
        onStandUp();
      }
      vyRef.current = 0;
      isGroundedRef.current = false;
      const liftY = Math.max(prevY + 0.45, 1.8);
      playerPosRef.current.y = Math.min(
        66,
        ceil !== null ? Math.min(liftY, Math.max(prevY, ceil - 1.45)) : liftY
      );
    } else if (!isFlying) {
      wasFlyingRef.current = false;
    }
  }, [
    cameraInteriorHintRef,
    isFlying,
    onInteriorLocationChange,
    onStandUp,
    playerPosRef,
    seatedInteractable,
  ]);

  useEffect(() => {
    if (seatedInteractable && !wasSeatedRef.current) {
      preSeatPosRef.current = playerPosRef.current.clone();
      wasSeatedRef.current = true;
      const isFitness = seatedInteractable.kind === 'fitness_equipment';
      workoutPhaseRef.current = 0;
      if (isFitness) {
        WORKOUT_RUNTIME.activeId = seatedInteractable.id;
        WORKOUT_RUNTIME.phase = 0;
      } else {
        WORKOUT_RUNTIME.activeId = null;
        WORKOUT_RUNTIME.phase = 0;
      }
      if (seatedInteractable.seatPos) {
        playerPosRef.current.set(
          seatedInteractable.seatPos[0],
          isFitness
            ? seatedInteractable.seatPos[1]
            : Math.max(0, seatedInteractable.seatPos[1] - 0.43),
          seatedInteractable.seatPos[2]
        );
      }
      if (typeof seatedInteractable.seatYaw === 'number') {
        facingYawRef.current = seatedInteractable.seatYaw;
      }
    } else if (!seatedInteractable && wasSeatedRef.current) {
      wasSeatedRef.current = false;
      WORKOUT_RUNTIME.activeId = null;
      WORKOUT_RUNTIME.phase = 0;
      workoutPhaseRef.current = 0;
      if (preSeatPosRef.current && !isFlying && !teleportTargetRef.current) {
        playerPosRef.current.copy(preSeatPosRef.current);
      }
      preSeatPosRef.current = null;
      vyRef.current = 0;
      isGroundedRef.current = !isFlying;
    }
  }, [isFlying, playerPosRef, seatedInteractable, teleportTargetRef]);

  useEffect(() => {
    return () => {
      WORKOUT_RUNTIME.activeId = null;
      WORKOUT_RUNTIME.phase = 0;
    };
  }, []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.14);
    if (interactCooldownRef.current > 0) {
      interactCooldownRef.current -= dt;
    }

    if (teleportTargetRef.current) {
      const [tx, ty, tz] = teleportTargetRef.current;
      playerPosRef.current.set(tx, ty, tz);
      wasSeatedRef.current = false;
      preSeatPosRef.current = null;
      WORKOUT_RUNTIME.activeId = null;
      WORKOUT_RUNTIME.phase = 0;
      workoutPhaseRef.current = 0;
      vyRef.current = 0;
      isGroundedRef.current = !isFlying;
      supportYRef.current = ty;
      activeStairRef.current = { buildingId: null, flight: 0 };
      cameraInteriorHintRef.current = {
        insideBuilding: false,
        ceilingY: null,
        inClosedRoom: false,
      };
      if (lastInteriorLocRef.current.buildingId !== null) {
        lastInteriorLocRef.current = EMPTY_LOCATION;
        onInteriorLocationChange(EMPTY_LOCATION);
      }
      teleportTargetRef.current = null;
      if (rootRef.current) {
        rootRef.current.position.copy(playerPosRef.current);
      }
    }

    let moveX = 0;
    let moveZ = 0;
    let moving = false;
    let sprinting = false;

    if (gamePhase === 'start' && startPreviewFocus) {
      playerPosRef.current.set(PLAYER_SPAWN[0], PLAYER_SPAWN[1], PLAYER_SPAWN[2]);
      facingYawRef.current = Math.PI + Math.sin(performance.now() * 0.0014) * 0.18;
    }

    if (gamePhase === 'playing') {
      const k = keysRef.current;
      const ti = touchInputRef.current;
      const kbZ = (k.backward ? 1 : 0) - (k.forward ? 1 : 0);
      const kbX = (k.right ? 1 : 0) - (k.left ? 1 : 0);
      const hasKbMove = kbX !== 0 || kbZ !== 0;
      const inputX = hasKbMove ? kbX : ti.moveX;
      const inputZ = hasKbMove ? kbZ : ti.moveY;
      const rawMag = Math.hypot(inputX, inputZ);
      const analogScale = hasKbMove ? 1 : Math.min(1, rawMag);
      const wantJump = k.jump || ti.jump;
      const wantFlyUp = k.jump || ti.flyUp;
      const wantFlyDown = k.down || ti.flyDown;
      const wantSprint = hasKbMove ? k.shift : k.shift || ti.sprint;

      if (seatedInteractable) {
        if (
          !preventMoveStandUp &&
          (hasKbMove ||
            Math.abs(ti.moveX) > 0.25 ||
            Math.abs(ti.moveY) > 0.25 ||
            wantJump)
        ) {
          WORKOUT_RUNTIME.activeId = null;
          onStandUp();
        } else {
          const isFitness = seatedInteractable.kind === 'fitness_equipment';
          if (isFitness) {
            const speed =
              seatedInteractable.exerciseType === 'exercise_bike' ? 5.2 : 4.4;
            workoutPhaseRef.current += dt * speed;
            WORKOUT_RUNTIME.activeId = seatedInteractable.id;
            WORKOUT_RUNTIME.phase = workoutPhaseRef.current;
          } else {
            WORKOUT_RUNTIME.activeId = null;
          }
          if (seatedInteractable.seatPos) {
            playerPosRef.current.set(
              seatedInteractable.seatPos[0],
              isFitness
                ? seatedInteractable.seatPos[1]
                : Math.max(0, seatedInteractable.seatPos[1] - 0.43),
              seatedInteractable.seatPos[2]
            );
            if (typeof seatedInteractable.seatYaw === 'number') {
              facingYawRef.current = seatedInteractable.seatYaw;
            }
            vyRef.current = 0;
            isGroundedRef.current = true;
          }
        }
      } else if (ridingBikeHostId) {
        if (wantJump && interactCooldownRef.current <= 0) {
          interactCooldownRef.current = 0.25;
          onDismountBike?.();
        }
        const livePose = REMOTE_LIVE_POSES.get(ridingBikeHostId);
        const fallbackHost = remotePlayers.find((p) => p.id === ridingBikeHostId);
        const hostX = livePose?.x ?? fallbackHost?.x;
        const hostY = livePose?.y ?? fallbackHost?.y;
        const hostZ = livePose?.z ?? fallbackHost?.z;
        const hostYaw = livePose?.yaw ?? fallbackHost?.yaw;
        if (
          typeof hostX === 'number' &&
          typeof hostY === 'number' &&
          typeof hostZ === 'number' &&
          typeof hostYaw === 'number'
        ) {
          setPillionWorldPosition(playerPosRef.current, hostX, hostY, hostZ, hostYaw);
          facingYawRef.current = hostYaw;
        }
        supportYRef.current = hostY ?? 0;
        vyRef.current = 0;
        isGroundedRef.current = true;
        cameraInteriorHintRef.current = {
          insideBuilding: false,
          ceilingY: null,
          inClosedRoom: false,
        };
        if (lastInteriorLocRef.current.buildingId !== null) {
          lastInteriorLocRef.current = EMPTY_LOCATION;
          onInteriorLocationChange(EMPTY_LOCATION);
        }
      } else if (isFlying) {
        sprinting = wantSprint;
        moving = rawMag > 0.05;

        let flySpeed = 0;
        if (moving) {
          const nx = inputX / rawMag;
          const nz = inputZ / rawMag;

          const yaw = cameraYawRef.current;
          const sinY = Math.sin(yaw);
          const cosY = Math.cos(yaw);
          moveX = nx * cosY + nz * sinY;
          moveZ = -nx * sinY + nz * cosY;

          flySpeed = (sprinting ? FLY_FAST_SPEED : FLY_SPEED) * analogScale;

          const targetFacing = Math.atan2(moveX, moveZ);
          let diff = targetFacing - facingYawRef.current;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          facingYawRef.current += diff * (1 - Math.exp(-14 * dt));
        }

        const vertInput = (wantFlyUp ? 1 : 0) - (wantFlyDown ? 1 : 0);
        const vertSpeed = sprinting ? FLY_VERT_FAST_SPEED : FLY_VERT_SPEED;
        const subSteps = dt > 0.04 ? Math.min(4, Math.ceil(dt / 0.035)) : 1;
        const stepDt = dt / subSteps;

        let flyRes = {
          x: playerPosRef.current.x,
          y: playerPosRef.current.y,
          z: playerPosRef.current.z,
          supportY: supportYRef.current,
          grounded: isGroundedRef.current,
        };

        for (let s = 0; s < subSteps; s++) {
          const nextX = flyRes.x + moveX * flySpeed * stepDt;
          const nextZ = flyRes.z + moveZ * flySpeed * stepDt;
          const nextY = THREE.MathUtils.clamp(
            flyRes.y + vertInput * vertSpeed * stepDt,
            0,
            68
          );

          flyRes = resolveWorldFlyMovement(
            flyRes.x,
            flyRes.y,
            flyRes.z,
            nextX,
            nextY,
            nextZ,
            PLAYER_RADIUS,
            CAMPUS_COLLIDERS,
            CAMPUS_BOUNDS
          );
        }

        playerPosRef.current.set(flyRes.x, flyRes.y, flyRes.z);
        supportYRef.current = flyRes.supportY;
        vyRef.current = 0;
        isGroundedRef.current = flyRes.grounded;
        cameraInteriorHintRef.current = {
          insideBuilding: false,
          ceilingY: null,
          inClosedRoom: false,
        };
        if (lastInteriorLocRef.current.buildingId !== null) {
          lastInteriorLocRef.current = EMPTY_LOCATION;
          onInteriorLocationChange(EMPTY_LOCATION);
        }
      } else {
        // Allow holding Space or touch Jump to hop cleanly upon landing
        if (wantJump && isGroundedRef.current) {
          vyRef.current = JUMP_VELOCITY;
          isGroundedRef.current = false;
          playFootstep(settings.soundEnabled, true);
        }

        let speed = 0;
        if (rawMag > 0.05) {
          moving = true;
          sprinting = wantSprint;
          const nx = inputX / rawMag;
          const nz = inputZ / rawMag;

          const yaw = cameraYawRef.current;
          const sinY = Math.sin(yaw);
          const cosY = Math.cos(yaw);
          moveX = nx * cosY + nz * sinY;
          moveZ = -nx * sinY + nz * cosY;

          const insideRoom = cameraInteriorHintRef.current.inClosedRoom;
          const canRideNow =
            Boolean(vehicle && vehicle !== 'foot') &&
            !cameraInteriorHintRef.current.insideBuilding &&
            playerPosRef.current.y < 0.25 &&
            !heldItem;
          const rideMult = canRideNow
            ? SHOP_VEHICLES.find((v) => v.id === vehicle)?.multiplier ?? 1
            : 1;
          const buffMult =
            foodBuffUntil > Date.now() ? FOOD_SPEED_MULTIPLIER : 1;
          const baseSpeed = insideRoom
            ? sprinting
              ? 7.4
              : 4.9
            : sprinting
            ? RUN_SPEED
            : WALK_SPEED;
          speed = baseSpeed * rideMult * buffMult * analogScale;

          const targetFacing = Math.atan2(moveX, moveZ);
          let diff = targetFacing - facingYawRef.current;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          facingYawRef.current += diff * (1 - Math.exp(-14 * dt));
        }

        const subSteps = dt > 0.04 ? Math.min(4, Math.ceil(dt / 0.035)) : 1;
        const stepDt = dt / subSteps;

        let curX = playerPosRef.current.x;
        let curY = playerPosRef.current.y;
        let curZ = playerPosRef.current.z;
        let stepGrounded = isGroundedRef.current;
        let lastRes: ReturnType<typeof resolveWorldBuildingMovement> | null = null;

        for (let s = 0; s < subSteps; s++) {
          const wasGroundedBefore = stepGrounded;
          const targetX = curX + moveX * speed * stepDt;
          const targetZ = curZ + moveZ * speed * stepDt;

          // Gravity & vertical integration every sub-step (even when stationary mid-air)
          vyRef.current -= GRAVITY * stepDt;
          const nextY = curY + vyRef.current * stepDt;

          const res = resolveWorldBuildingMovement(
            curX,
            curY,
            curZ,
            targetX,
            nextY,
            targetZ,
            PLAYER_RADIUS,
            activeStairRef,
            CAMPUS_COLLIDERS,
            CAMPUS_BOUNDS
          );

          // Smooth downhill slope hugging on pitched roofs, ramps & stairs
          let finalY = res.y;
          let finalGrounded = res.grounded;
          if (
            wasGroundedBefore &&
            vyRef.current <= 0 &&
            !finalGrounded &&
            finalY > res.surfaceY &&
            curY - res.surfaceY <= 0.28
          ) {
            finalY = res.surfaceY;
            finalGrounded = true;
          }

          curX = res.x;
          curY = finalY;
          curZ = res.z;
          stepGrounded = finalGrounded;
          lastRes = res;

          if (finalGrounded) {
            if (!isGroundedRef.current && vyRef.current < -3.5) {
              playFootstep(settings.soundEnabled, true);
            }
            vyRef.current = 0;
            isGroundedRef.current = true;
          } else {
            isGroundedRef.current = false;
          }
        }

        if (lastRes) {
          playerPosRef.current.set(curX, curY, curZ);
          supportYRef.current = lastRes.surfaceY;

          cameraInteriorHintRef.current = {
            insideBuilding: lastRes.insideBuilding,
            ceilingY: lastRes.ceilingY,
            inClosedRoom: lastRes.inClosedRoom,
          };

          const prevLoc = lastInteriorLocRef.current;
          if (
            prevLoc.buildingId !== lastRes.location.buildingId ||
            prevLoc.floor !== lastRes.location.floor ||
            prevLoc.roomName !== lastRes.location.roomName ||
            prevLoc.nearExit !== lastRes.location.nearExit
          ) {
            lastInteriorLocRef.current = lastRes.location;
            onInteriorLocationChange(lastRes.location);
          }
        }
      }
    }

    if (gamePhase !== 'playing') {
      moveIntentRef.current.moving = false;
      moveIntentRef.current.isBackwardOnly = false;
    } else {
      const k = keysRef.current;
      const ti = touchInputRef.current;
      const kbZ = (k.backward ? 1 : 0) - (k.forward ? 1 : 0);
      const kbX = (k.right ? 1 : 0) - (k.left ? 1 : 0);
      const hasKbMove = kbX !== 0 || kbZ !== 0;
      moveIntentRef.current.moving = moving && !seatedInteractable;
      moveIntentRef.current.isBackwardOnly = hasKbMove
        ? kbZ > 0 && kbX === 0
        : ti.moveY > 0.65 && Math.abs(ti.moveX) < 0.35;
    }

    playerYawRef.current = facingYawRef.current;
    isSprintingRef.current = moving && sprinting;

    if (rootRef.current) {
      rootRef.current.position.copy(playerPosRef.current);
    }

    if (shadowMeshRef.current) {
      const alt = Math.max(0, playerPosRef.current.y - supportYRef.current);
      shadowMeshRef.current.position.y = -alt + 0.025;
      const mat = shadowMeshRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0.12, 0.78 - alt * 0.055);
      const scale = 1 + Math.min(0.8, alt * 0.04);
      shadowMeshRef.current.scale.set(scale, scale, 1);
    }

    const airborne = !isGroundedRef.current;

    if (moving && !airborne && !isFlying) {
      const rate = sprinting ? 14 : 9;
      walkCycleRef.current += dt * rate;
      stepSoundTimerRef.current += dt * rate;
      if (stepSoundTimerRef.current >= Math.PI) {
        stepSoundTimerRef.current -= Math.PI;
        playFootstep(settings.soundEnabled, sprinting);
      }
    } else if (!moving || isFlying) {
      walkCycleRef.current = 0;
      stepSoundTimerRef.current = 0;
    }

    const isExercise = seatedInteractable?.kind === 'fitness_equipment';
    const exType = isExercise ? seatedInteractable?.exerciseType : undefined;
    const isChairSeated = Boolean(seatedInteractable) && !isExercise;
    const isRidingPassenger = Boolean(ridingBikeHostId);
    const activeGroundRide: VehicleType | null =
      !isRidingPassenger &&
      vehicle &&
      vehicle !== 'foot' &&
      !isFlying &&
      !seatedInteractable &&
      !cameraInteriorHintRef.current.insideBuilding &&
      playerPosRef.current.y < 0.35 &&
      !heldItem
        ? vehicle
        : null;
    const isDriverOnBike = isBikeStyleVehicle(activeGroundRide ?? undefined);
    const isOnScooter = activeGroundRide === 'scooter';

    const camHeadDist = Math.hypot(
      threeCamera.position.x - playerPosRef.current.x,
      threeCamera.position.y - (playerPosRef.current.y + 1.48),
      threeCamera.position.z - playerPosRef.current.z
    );
    if (gamePhase === 'playing' && !startPreviewFocus) {
      if (!avatarHiddenRef.current && camHeadDist < 0.78) {
        avatarHiddenRef.current = true;
      } else if (avatarHiddenRef.current && camHeadDist > 0.86) {
        avatarHiddenRef.current = false;
      }
    } else {
      avatarHiddenRef.current = false;
    }

    if (vehicleGroupRef.current) {
      vehicleGroupRef.current.visible = Boolean(activeGroundRide) && !avatarHiddenRef.current;
      vehicleGroupRef.current.rotation.y = facingYawRef.current;
    }

    if (bodyRef.current) {
      bodyRef.current.visible = !avatarHiddenRef.current;
    }

    const wPhase = workoutPhaseRef.current;

    const swing =
      isChairSeated ||
      isExercise ||
      isRidingPassenger ||
      activeGroundRide === 'skateboard' ||
      isOnScooter
        ? 0
        : isDriverOnBike
        ? moving
          ? Math.sin(walkCycleRef.current) * 0.35
          : 0
        : isFlying
        ? moving
          ? 0.18
          : 0.06
        : airborne
        ? 0.42
        : moving
        ? Math.sin(walkCycleRef.current) * (sprinting ? 0.78 : 0.52)
        : 0;

    const emoteT = performance.now() * 0.008;

    let targetBodyY = 0;
    let targetBodyRotX = 0;
    if (exType === 'air_walker') {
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
      targetBodyRotX = diningDish
        ? 0.1 + ((Math.sin(performance.now() * 0.0052) + 1) * 0.5) * 0.04
        : 0.04;
    } else if (isRidingPassenger) {
      targetBodyY = 0.16;
      targetBodyRotX = 0.12;
    } else if (isDriverOnBike) {
      targetBodyY = 0.18;
      targetBodyRotX = moving ? 0.22 : 0.14;
    } else if (isOnScooter) {
      targetBodyY = 0.14;
      targetBodyRotX = moving ? 0.08 : 0.03;
    } else if (activeGroundRide === 'skateboard') {
      targetBodyY = 0.1;
      targetBodyRotX = moving ? (sprinting ? 0.14 : 0.08) : 0.02;
    } else if (isFlying) {
      targetBodyY = Math.sin(performance.now() * 0.004) * 0.06;
      targetBodyRotX = moving ? (sprinting ? 0.34 : 0.18) : 0.04;
    } else if (airborne) {
      targetBodyY = 0.04;
      targetBodyRotX = -0.06;
    } else if (localEmote === 'celebrate' && !moving) {
      targetBodyY = Math.abs(Math.sin(emoteT * 1.15)) * 0.24;
      targetBodyRotX = -0.05;
    } else if (moving) {
      targetBodyY = Math.abs(Math.cos(walkCycleRef.current)) * (sprinting ? 0.08 : 0.045);
      targetBodyRotX = sprinting ? 0.12 : 0.05;
    }

    if (bodyRef.current) {
      bodyRef.current.rotation.y = facingYawRef.current;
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
          : activeGroundRide === 'skateboard'
          ? 0.55
          : 0;
      const targetUpperYaw =
        exType === 'waist_twister'
          ? -Math.sin(wPhase) * 0.16
          : activeGroundRide === 'skateboard'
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

    let targetLeftLegX = isChairSeated
      ? -Math.PI / 2
      : isRidingPassenger
      ? -0.78
      : isDriverOnBike
      ? -0.72 + swing
      : isOnScooter
      ? -0.06
      : isFlying
      ? 0.28
      : swing;
    let targetRightLegX = isChairSeated
      ? -Math.PI / 2
      : isRidingPassenger
      ? -0.78
      : isDriverOnBike
      ? -0.72 - swing
      : isOnScooter
      ? -0.06
      : isFlying
      ? 0.12
      : -swing;
    const targetLeftLegZ = isRidingPassenger ? 0.22 : 0;
    const targetRightLegZ = isRidingPassenger ? -0.22 : 0;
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
        16,
        dt
      );
      rightLegRef.current.rotation.z = THREE.MathUtils.damp(
        rightLegRef.current.rotation.z,
        targetRightLegZ,
        16,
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

    const isCarryingBowl =
      heldItem === 'banh_da_cua' ||
      heldItem === 'pho_tai' ||
      heldItem === 'bun_ca' ||
      heldItem === 'mien_tron';

    const isEatingNow = isChairSeated && Boolean(diningDish);
    const eatWave = isEatingNow ? (Math.sin(performance.now() * 0.0052) + 1) * 0.5 : 0;

    let targetLeftArmX = isCarryingBowl
      ? -0.68
      : isEatingNow
      ? -0.66
      : isRidingPassenger
      ? -0.72
      : isDriverOnBike || isOnScooter
      ? -0.96
      : isChairSeated
      ? -0.45
      : isFlying
      ? 0.45
      : airborne
      ? -0.65
      : -swing * 0.85;
    let targetRightArmX = heldItem
      ? -0.68
      : isEatingNow
      ? -0.82 - eatWave * 0.82
      : isRidingPassenger
      ? -0.72
      : isDriverOnBike || isOnScooter
      ? -0.96
      : isChairSeated
      ? -0.45
      : isFlying
      ? 0.45
      : airborne
      ? -0.65
      : swing * 0.85;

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
    } else if (localEmote === 'wave' && !heldItem) {
      targetRightArmX = -2.45 + Math.sin(emoteT * 1.45) * 0.42;
    } else if (localEmote === 'celebrate') {
      targetLeftArmX = -2.55 + Math.sin(emoteT * 1.35) * 0.25;
      if (!heldItem) {
        targetRightArmX = -2.55 - Math.sin(emoteT * 1.35) * 0.25;
      }
    } else if (localEmote === 'heart') {
      targetLeftArmX = -1.95 + Math.sin(emoteT * 0.9) * 0.12;
      if (!heldItem) {
        targetRightArmX = -1.95 + Math.sin(emoteT * 0.9) * 0.12;
      }
    }

    const targetRightArmZ =
      localEmote === 'wave'
        ? 0.42 + Math.sin(emoteT * 1.45) * 0.22
        : localEmote === 'celebrate'
        ? 0.25
        : localEmote === 'heart'
        ? -0.35
        : isEatingNow
        ? -0.22 - eatWave * 0.14
        : isRidingPassenger
        ? -0.16
        : 0;
    const targetLeftArmZ =
      localEmote === 'celebrate'
        ? -0.25
        : localEmote === 'heart'
        ? 0.35
        : isEatingNow
        ? 0.18
        : isRidingPassenger
        ? 0.16
        : 0;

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

    // Energy restoration green glow ring animation
    if (auraRingRef.current) {
      const elapsed = energyFlashAt > 0 ? (Date.now() - energyFlashAt) / 1000 : 99;
      if (elapsed >= 0 && elapsed < 2.2) {
        const progress = elapsed / 2.2;
        auraRingRef.current.visible = true;
        auraRingRef.current.position.y = 0.2 + progress * 1.45;
        const s = 1 + Math.sin(progress * Math.PI) * 0.32;
        auraRingRef.current.scale.set(s, s, 1);
        const auraMat = auraRingRef.current.material as THREE.MeshBasicMaterial;
        auraMat.opacity = (1 - progress) * 0.85;
      } else {
        auraRingRef.current.visible = false;
      }
    }

    let closestId: string | null = null;
    let closestNpcId: string | null = null;
    let closestInteractableId: string | null = null;
    let closestGuestbookId: string | null = null;
    let closestBikeHostId: string | null = null;
    const px = playerPosRef.current.x;
    const py = playerPosRef.current.y;
    const pz = playerPosRef.current.z;

    if (
      !isFlying &&
      !seatedInteractable &&
      !isRidingPassenger &&
      !cameraInteriorHintRef.current.insideBuilding &&
      py < 0.35
    ) {
      let bestBikeDistSq = 2.9 * 2.9;
      for (let i = 0; i < remotePlayers.length; i++) {
        const rp = remotePlayers[i];
        if (!isHostEligibleForBikeRide(rp, remotePlayers)) continue;
        const livePose = REMOTE_LIVE_POSES.get(rp.id);
        const rx = livePose?.x ?? rp.x;
        const ry = livePose?.y ?? rp.y;
        const rz = livePose?.z ?? rp.z;
        if (Math.abs(ry - py) > 0.6) continue;
        const dx = rx - px;
        const dz = rz - pz;
        const dSq = dx * dx + dz * dz;
        if (dSq <= bestBikeDistSq) {
          bestBikeDistSq = dSq;
          closestBikeHostId = rp.id;
        }
      }
    }

    // Only show [E] interaction prompts when the player has landed (not in flight mode)
    if (!isFlying) {
      let closestDistSq = Infinity;
      for (let i = 0; i < LANDMARKS.length; i++) {
        const lm = LANDMARKS[i];
        if (Math.abs(py - lm.interactPosition[1]) > 2.4) continue;
        const dx = px - lm.interactPosition[0];
        const dz = pz - lm.interactPosition[2];
        const dSq = dx * dx + dz * dz;
        if (dSq <= lm.interactRadius * lm.interactRadius && dSq < closestDistSq) {
          closestDistSq = dSq;
          closestId = lm.id;
        }
      }

      if (py < 2.2) {
        const npcInteractRadiusSq = 3.25 * 3.25;
        let closestNpcDistSq = Infinity;
        for (let i = 0; i < NPC_RUNTIME_POSITIONS.length; i++) {
          const npcPos = NPC_RUNTIME_POSITIONS[i];
          const dx = px - npcPos.x;
          const dz = pz - npcPos.z;
          const dSq = dx * dx + dz * dz;
          if (dSq <= npcInteractRadiusSq && dSq < closestNpcDistSq) {
            closestNpcDistSq = dSq;
            closestNpcId = npcPos.id;
          }
        }

        let closestGbDistSq = Infinity;
        for (let i = 0; i < GUESTBOOK_HOTSPOTS.length; i++) {
          const spot = GUESTBOOK_HOTSPOTS[i];
          const dx = px - spot.position[0];
          const dz = pz - spot.position[2];
          const dSq = dx * dx + dz * dz;
          if (dSq <= spot.radius * spot.radius && dSq < closestGbDistSq) {
            closestGbDistSq = dSq;
            closestGuestbookId = spot.id;
          }
        }
      }
    }

    // 2.5m Interior Object Interaction (Canteen Counter, TVs, Empty Seats, Bookshelves, Chalkboards)
    if (!isFlying && !seatedInteractable) {
      const lookX = -Math.sin(cameraYawRef.current);
      const lookZ = -Math.cos(cameraYawRef.current);
      let bestFreeScore = Infinity;
      let bestFreeId: string | null = null;
      let bestAnyScore = Infinity;
      let bestAnyId: string | null = null;

      for (let i = 0; i < CAMPUS_INTERACTABLES.length; i++) {
        const item = CAMPUS_INTERACTABLES[i];
        const dy = Math.abs(py - item.y);
        const isKaraoke = item.kind === 'karaoke_speaker';
        const isBillboard = item.kind === 'event_billboard';
        if (dy > (isKaraoke ? 1.15 : isBillboard ? 2.2 : 1.7)) continue;
        const limitXZ = isBillboard ? 4.8 : isKaraoke ? 2.85 : 2.8;
        const dx = item.x - px;
        if (dx > limitXZ || dx < -limitXZ) continue;
        const dz = item.z - pz;
        if (dz > limitXZ || dz < -limitXZ) continue;
        if (item.buildingId?.startsWith('svd-') && !isKaraoke && dy > 0.72) continue;
        const dist = Math.hypot(dx, dz);
        const maxDist = isBillboard
          ? 4.6
          : isKaraoke
          ? 2.65
          : item.kind === 'fitness_equipment' || item.kind === 'librarian'
          ? 2.65
          : 2.35;
        if (dist > maxDist) continue;

        const inv = dist > 0.001 ? 1 / dist : 0;
        const dot = (dx * lookX + dz * lookZ) * inv;
        const score = dist + dy * 1.6 - dot * 0.45 - (isKaraoke ? 0.55 : 0);
        const isOccupied =
          (item.kind === 'seat' || item.kind === 'fitness_equipment') &&
          occupiedSeatIds.has(item.id);
        if (!isOccupied && score < bestFreeScore) {
          bestFreeScore = score;
          bestFreeId = item.id;
        }
        if (score < bestAnyScore) {
          bestAnyScore = score;
          bestAnyId = item.id;
        }
      }
      closestInteractableId = bestFreeId ?? bestAnyId;
    }

    if (closestId !== lastNearbyIdRef.current) {
      lastNearbyIdRef.current = closestId;
      onNearbyLandmarkChange(closestId);
    }
    if (closestNpcId !== lastNearbyNpcIdRef.current) {
      lastNearbyNpcIdRef.current = closestNpcId;
      onNearbyNpcChange(closestNpcId);
    }
    if (closestInteractableId !== lastNearbyInteractableIdRef.current) {
      lastNearbyInteractableIdRef.current = closestInteractableId;
      onNearbyInteractableChange(closestInteractableId);
    }
    if (closestGuestbookId !== lastNearbyGuestbookIdRef.current) {
      lastNearbyGuestbookIdRef.current = closestGuestbookId;
      onNearbyGuestbookChange?.(closestGuestbookId);
    }
    if (closestBikeHostId !== lastNearbyBikeHostIdRef.current) {
      lastNearbyBikeHostIdRef.current = closestBikeHostId;
      onNearbyBikeHostChange?.(closestBikeHostId);
    }
  });

  return (
    <group ref={rootRef} position={PLAYER_SPAWN}>
      {/* Ground Contact AO Blob (stays anchored on y = 0.025 when flying) */}
      <mesh ref={shadowMeshRef} position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.4, 1.4]} />
        <meshBasicMaterial
          map={shadowTex}
          transparent
          depthWrite={false}
          opacity={0.78}
        />
      </mesh>

      {/* Energy Restoration Glowing Ring Effect */}
      <mesh ref={auraRingRef} visible={false} position={[0, 0.3, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.42, 0.62, 24]} />
        <meshBasicMaterial color="#10b981" transparent opacity={0.8} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>

      {/* Local Player Floating Emote */}
      {localEmoteTexture && (
        <sprite position={[0, 2.25, 0]} scale={[0.76, 0.76, 1]}>
          <spriteMaterial
            map={localEmoteTexture}
            transparent
            depthWrite={false}
            toneMapped={false}
            sizeAttenuation
          />
        </sprite>
      )}

      {/* Local Player 6-second Speech Bubble */}
      {localChatTexture && (
        <sprite position={[0, localEmoteTexture ? 2.85 : 2.55, 0]} scale={[2.7, 0.96, 1]}>
          <spriteMaterial
            map={localChatTexture}
            transparent
            depthWrite={false}
            toneMapped={false}
            sizeAttenuation
          />
        </sprite>
      )}

      {/* Local Player Pulsing Voice Speaking Aura & Badge */}
      <VoiceSpeakingIndicator3D
        isSpeaking={localSpeaking}
        showNameplateGlow={false}
        badgeY={localChatTexture ? 3.16 : localEmoteTexture ? 2.74 : 2.34}
      />

      {/* Ground Ride (Skateboard / Bike) — visibility toggled in useFrame with 0 React re-renders */}
      <group ref={vehicleGroupRef} visible={false}>
        <GroundVehicleMesh vehicle={vehicle} />
      </group>

      <group ref={bodyRef} rotation={[0, Math.PI, 0]}>
        <group ref={hipGroupRef}>
          {/* Sculpted Left Leg */}
          <group ref={leftLegRef} position={[-0.13, 0.72, 0]}>
            <mesh position={[0, -0.32, 0]} castShadow={castShad}>
              <capsuleGeometry args={[0.09, 0.44, 6, 12]} />
              <meshStandardMaterial
                color={
                  outfit === 'pe'
                    ? '#0f172a'
                    : outfit === 'military'
                    ? '#3b522e'
                    : '#1e293b'
                }
                roughness={0.84}
              />
            </mesh>
            {outfit === 'pe' && (
              <mesh position={[-0.088, -0.3, 0]}>
                <boxGeometry args={[0.015, 0.42, 0.03]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.6} />
              </mesh>
            )}
            <mesh position={[0, -0.65, 0.04]} castShadow={castShad}>
              <capsuleGeometry args={[0.075, 0.12, 4, 10]} />
              <meshStandardMaterial
                color={outfit === 'military' ? '#1e293b' : '#f1f5f9'}
                roughness={0.55}
              />
            </mesh>
          </group>

          {/* Sculpted Right Leg */}
          <group ref={rightLegRef} position={[0.13, 0.72, 0]}>
            <mesh position={[0, -0.32, 0]} castShadow={castShad}>
              <capsuleGeometry args={[0.09, 0.44, 6, 12]} />
              <meshStandardMaterial
                color={
                  outfit === 'pe'
                    ? '#0f172a'
                    : outfit === 'military'
                    ? '#3b522e'
                    : '#1e293b'
                }
                roughness={0.84}
              />
            </mesh>
            {outfit === 'pe' && (
              <mesh position={[0.088, -0.3, 0]}>
                <boxGeometry args={[0.015, 0.42, 0.03]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.6} />
              </mesh>
            )}
            <mesh position={[0, -0.65, 0.04]} castShadow={castShad}>
              <capsuleGeometry args={[0.075, 0.12, 4, 10]} />
              <meshStandardMaterial
                color={outfit === 'military' ? '#1e293b' : '#f1f5f9'}
                roughness={0.55}
              />
            </mesh>
          </group>
        </group>

        <group ref={upperBodyRef}>
          {/* Main Shirt / Jacket Torso */}
          <mesh position={[0, 1.06, 0]} scale={[1.18, 1.0, 0.72]} castShadow={castShad}>
            <capsuleGeometry args={[0.21, 0.34, 8, 14]} />
            <meshStandardMaterial
              color={
                outfit === 'white_shirt' || outfit === 'pe'
                  ? '#f8fafc'
                  : outfit === 'volunteer'
                  ? '#0284c7'
                  : outfit === 'military'
                  ? '#4d6b3c'
                  : '#1d4ed8'
              }
              roughness={0.74}
            />
          </mesh>

          {/* Outfit-Specific ĐHHP Panels & Badges */}
          {outfit === 'windbreaker' && (
            <>
              {/* White center chest panel (real ĐHHP windbreaker) */}
              <mesh position={[0, 1.02, 0.04]}>
                <boxGeometry args={[0.26, 0.42, 0.24]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.72} />
              </mesh>
              {/* Red lower side accent panels */}
              <mesh position={[-0.19, 0.94, 0]}>
                <boxGeometry args={[0.12, 0.3, 0.23]} />
                <meshStandardMaterial color="#dc2626" roughness={0.75} />
              </mesh>
              <mesh position={[0.19, 0.94, 0]}>
                <boxGeometry args={[0.12, 0.3, 0.23]} />
                <meshStandardMaterial color="#dc2626" roughness={0.75} />
              </mesh>
              {/* Center front zipper line */}
              <mesh position={[0, 1.04, 0.162]}>
                <boxGeometry args={[0.016, 0.44, 0.012]} />
                <meshStandardMaterial color="#1e293b" roughness={0.5} />
              </mesh>
            </>
          )}

          {outfit === 'pe' && (
            <>
              {/* Red upper shoulder yoke */}
              <mesh position={[0, 1.24, 0]}>
                <boxGeometry args={[0.46, 0.14, 0.27]} />
                <meshStandardMaterial color="#dc2626" roughness={0.74} />
              </mesh>
              {/* Cobalt blue vertical side panels */}
              <mesh position={[-0.205, 0.98, 0]}>
                <boxGeometry args={[0.085, 0.38, 0.22]} />
                <meshStandardMaterial color="#1d4ed8" roughness={0.74} />
              </mesh>
              <mesh position={[0.205, 0.98, 0]}>
                <boxGeometry args={[0.085, 0.38, 0.22]} />
                <meshStandardMaterial color="#1d4ed8" roughness={0.74} />
              </mesh>
            </>
          )}

          {outfit === 'white_shirt' && (
            <>
              {/* Red polo placket stripe */}
              <mesh position={[0.06, 1.05, 0.155]}>
                <boxGeometry args={[0.032, 0.44, 0.014]} />
                <meshStandardMaterial color="#dc2626" roughness={0.72} />
              </mesh>
              <mesh position={[0, 1.22, 0.156]}>
                <boxGeometry args={[0.036, 0.18, 0.014]} />
                <meshStandardMaterial color="#dc2626" roughness={0.72} />
              </mesh>
            </>
          )}

          {outfit === 'volunteer' && (
            <>
              {/* Volunteer chest pocket flaps + Đoàn Youth crest */}
              <mesh position={[-0.1, 1.11, 0.152]}>
                <boxGeometry args={[0.085, 0.09, 0.014]} />
                <meshStandardMaterial color="#0369a1" roughness={0.76} />
              </mesh>
              <mesh position={[0.1, 1.11, 0.152]}>
                <boxGeometry args={[0.085, 0.09, 0.014]} />
                <meshStandardMaterial color="#0369a1" roughness={0.76} />
              </mesh>
              <mesh position={[0.1, 1.19, 0.156]}>
                <boxGeometry args={[0.052, 0.052, 0.014]} />
                <meshStandardMaterial color="#dc2626" roughness={0.6} />
              </mesh>
              <mesh position={[0.1, 1.19, 0.164]}>
                <boxGeometry args={[0.024, 0.024, 0.008]} />
                <meshStandardMaterial color="#facc15" roughness={0.5} />
              </mesh>
            </>
          )}

          {outfit === 'military' && (
            <>
              {/* Military GDQP chest pockets, belt & red collar tabs */}
              <mesh position={[-0.1, 1.11, 0.152]}>
                <boxGeometry args={[0.088, 0.095, 0.015]} />
                <meshStandardMaterial color="#3b522e" roughness={0.82} />
              </mesh>
              <mesh position={[0.1, 1.11, 0.152]}>
                <boxGeometry args={[0.088, 0.095, 0.015]} />
                <meshStandardMaterial color="#3b522e" roughness={0.82} />
              </mesh>
              <mesh position={[-0.08, 1.32, 0.125]}>
                <boxGeometry args={[0.044, 0.03, 0.012]} />
                <meshStandardMaterial color="#dc2626" roughness={0.55} />
              </mesh>
              <mesh position={[0.08, 1.32, 0.125]}>
                <boxGeometry args={[0.044, 0.03, 0.012]} />
                <meshStandardMaterial color="#dc2626" roughness={0.55} />
              </mesh>
              <mesh position={[0, 0.85, 0]}>
                <boxGeometry args={[0.45, 0.055, 0.29]} />
                <meshStandardMaterial color="#3f2e21" roughness={0.7} />
              </mesh>
              <mesh position={[0, 0.85, 0.15]}>
                <boxGeometry args={[0.06, 0.048, 0.014]} />
                <meshStandardMaterial color="#facc15" roughness={0.45} metalness={0.4} />
              </mesh>
            </>
          )}

          {/* Left-Chest HPUni Crest (for Windbreaker, PE, White Polo) */}
          {outfit !== 'volunteer' && outfit !== 'military' && (
            <group position={[0.1, 1.16, 0.158]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.036, 0.036, 0.01, 12]} />
                <meshStandardMaterial color="#0284c7" roughness={0.5} />
              </mesh>
              <mesh position={[0, 0, 0.005]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.02, 0.02, 0.006, 10]} />
                <meshStandardMaterial color="#f59e0b" roughness={0.45} />
              </mesh>
            </group>
          )}

          {/* Collar */}
          <mesh position={[0, 1.38, 0.02]} castShadow={castShad}>
            <cylinderGeometry args={[0.12, 0.14, 0.09, 14]} />
            <meshStandardMaterial
              color={
                outfit === 'pe' || outfit === 'white_shirt'
                  ? '#dc2626'
                  : outfit === 'windbreaker'
                  ? '#1d4ed8'
                  : outfit === 'military'
                  ? '#3b522e'
                  : '#f8fafc'
              }
              roughness={0.7}
            />
          </mesh>

          {/* 3D Equipped Backpack / Back Accessory */}
          <BackAccessoryMesh
            backpack={backpack}
            outfit={outfit}
            isFlying={isFlying}
            castShadow={castShad}
          />

          {/* Sculpted Left Arm */}
          <group ref={leftArmRef} position={[-0.3, 1.3, 0]}>
            <mesh position={[0, -0.22, 0]} castShadow={castShad}>
              <capsuleGeometry args={[0.068, 0.32, 6, 10]} />
              <meshStandardMaterial
                color={
                  outfit === 'white_shirt'
                    ? '#f8fafc'
                    : outfit === 'pe'
                    ? '#dc2626'
                    : outfit === 'volunteer'
                    ? '#0284c7'
                    : outfit === 'military'
                    ? '#4d6b3c'
                    : '#1d4ed8'
                }
                roughness={0.76}
              />
            </mesh>
            {(outfit === 'white_shirt' || outfit === 'windbreaker') && (
              <mesh position={[0, -0.36, 0]}>
                <cylinderGeometry args={[0.07, 0.07, 0.04, 10]} />
                <meshStandardMaterial color="#dc2626" roughness={0.72} />
              </mesh>
            )}
            <mesh position={[0, -0.45, 0]} castShadow={castShad}>
              <sphereGeometry args={[0.068, 10, 10]} />
              <meshStandardMaterial color="#ecc09e" roughness={0.62} />
            </mesh>
          </group>

          {/* Sculpted Right Arm (+ Held Canteen Food/Drink Item) */}
          <group ref={rightArmRef} position={[0.3, 1.3, 0]}>
            <mesh position={[0, -0.22, 0]} castShadow={castShad}>
              <capsuleGeometry args={[0.068, 0.32, 6, 10]} />
              <meshStandardMaterial
                color={
                  outfit === 'white_shirt'
                    ? '#f8fafc'
                    : outfit === 'pe'
                    ? '#dc2626'
                    : outfit === 'volunteer'
                    ? '#0284c7'
                    : outfit === 'military'
                    ? '#4d6b3c'
                    : '#1d4ed8'
                }
                roughness={0.76}
              />
            </mesh>
            {(outfit === 'white_shirt' || outfit === 'windbreaker') && (
              <mesh position={[0, -0.36, 0]}>
                <cylinderGeometry args={[0.07, 0.07, 0.04, 10]} />
                <meshStandardMaterial color="#dc2626" roughness={0.72} />
              </mesh>
            )}
            <mesh position={[0, -0.45, 0]} castShadow={castShad}>
              <sphereGeometry args={[0.068, 10, 10]} />
              <meshStandardMaterial color="#ecc09e" roughness={0.62} />
            </mesh>

          {heldItem === 'banh_mi' && (
            <group position={[0, -0.47, 0.14]} rotation={[Math.PI / 2, 0.25, 0]}>
              <mesh castShadow={castShad}>
                <capsuleGeometry args={[0.048, 0.22, 4, 8]} />
                <meshStandardMaterial color="#d97706" roughness={0.72} />
              </mesh>
              <mesh position={[0, 0, -0.02]}>
                <boxGeometry args={[0.06, 0.18, 0.025]} />
                <meshStandardMaterial color="#fef3c7" roughness={0.8} />
              </mesh>
            </group>
          )}

          {heldItem === 'tra_cuc' && (
            <group position={[0, -0.46, 0.11]} rotation={[0.45, 0, 0]}>
              <mesh>
                <cylinderGeometry args={[0.055, 0.042, 0.14, 10]} />
                <meshStandardMaterial color="#f59e0b" roughness={0.28} />
              </mesh>
              <mesh position={[0, 0.075, 0]}>
                <cylinderGeometry args={[0.058, 0.058, 0.02, 10]} />
                <meshStandardMaterial color="#fef3c7" roughness={0.4} />
              </mesh>
              <mesh position={[0.015, 0.11, 0]}>
                <cylinderGeometry args={[0.006, 0.006, 0.08, 6]} />
                <meshStandardMaterial color="#ef4444" roughness={0.4} />
              </mesh>
            </group>
          )}

          {heldItem === 'nuoc_mia' && (
            <group position={[0, -0.46, 0.11]} rotation={[0.45, 0, 0]}>
              <mesh>
                <cylinderGeometry args={[0.056, 0.04, 0.16, 10]} />
                <meshStandardMaterial color="#22c55e" roughness={0.28} />
              </mesh>
              <mesh position={[0, 0.082, 0]}>
                <cylinderGeometry args={[0.058, 0.058, 0.02, 10]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.4} />
              </mesh>
              <mesh position={[0.015, 0.12, 0]}>
                <cylinderGeometry args={[0.006, 0.006, 0.08, 6]} />
                <meshStandardMaterial color="#0284c7" roughness={0.4} />
              </mesh>
            </group>
          )}

          {heldItem === 'com_suat' && (
            <group position={[-0.08, -0.44, 0.16]} rotation={[0.35, 0, 0]}>
              <mesh>
                <boxGeometry args={[0.26, 0.025, 0.18]} />
                <meshStandardMaterial color="#e2e8f0" roughness={0.35} metalness={0.5} />
              </mesh>
              <mesh position={[-0.06, 0.025, 0]}>
                <boxGeometry args={[0.09, 0.03, 0.09]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.85} />
              </mesh>
              <mesh position={[0.06, 0.025, -0.03]}>
                <boxGeometry args={[0.08, 0.025, 0.06]} />
                <meshStandardMaterial color="#9a3412" roughness={0.75} />
              </mesh>
              <mesh position={[0.06, 0.022, 0.04]}>
                <boxGeometry args={[0.07, 0.02, 0.05]} />
                <meshStandardMaterial color="#22c55e" roughness={0.78} />
              </mesh>
            </group>
          )}

          {(heldItem === 'banh_da_cua' ||
            heldItem === 'pho_tai' ||
            heldItem === 'bun_ca' ||
            heldItem === 'mien_tron' ||
            heldItem === 'tra_da') && (
            <group
              position={[heldItem === 'tra_da' ? 0 : -0.18, -0.45, 0.16]}
              rotation={[0.62, 0, 0]}
            >
              <FoodDishMesh dishId={heldItem} withSteam={heldItem !== 'tra_da'} />
            </group>
          )}

          {seatedInteractable &&
            seatedInteractable.kind !== 'fitness_equipment' &&
            !heldItem &&
            diningDish &&
            diningDish !== 'tra_da' && (
            <group position={[-0.02, -0.44, 0.15]} rotation={[Math.PI / 2 - 0.18, 0.15, 0]}>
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

        {/* Sculpted Head, Neck & Hair */}
        <mesh position={[0, 1.44, 0]}>
          <cylinderGeometry args={[0.065, 0.075, 0.12, 12]} />
          <meshStandardMaterial color="#ecc09e" roughness={0.64} />
        </mesh>
        <group position={[0, 1.62, 0]}>
          <mesh castShadow={castShad}>
            <sphereGeometry args={[0.175, 16, 14]} />
            <meshStandardMaterial color="#ecc09e" roughness={0.62} />
          </mesh>
          <mesh position={[-0.065, 0.01, 0.155]}>
            <sphereGeometry args={[0.022, 8, 8]} />
            <meshStandardMaterial color="#1e293b" roughness={0.28} />
          </mesh>
          <mesh position={[0.065, 0.01, 0.155]}>
            <sphereGeometry args={[0.022, 8, 8]} />
            <meshStandardMaterial color="#1e293b" roughness={0.28} />
          </mesh>
          {/* Natural Sculpted Hair Cap */}
          <mesh position={[0, 0.055, -0.02]} scale={[1.04, 0.94, 1.06]} castShadow={castShad}>
            <sphereGeometry args={[0.178, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
            <meshStandardMaterial color="#1c1612" roughness={0.86} />
          </mesh>
          {gender === 'female' ? (
            <>
              {/* Soft Cheek Blush */}
              <mesh position={[-0.095, -0.032, 0.142]} scale={[1.2, 0.65, 0.5]}>
                <sphereGeometry args={[0.024, 6, 6]} />
                <meshStandardMaterial color="#f472b6" roughness={0.75} />
              </mesh>
              <mesh position={[0.095, -0.032, 0.142]} scale={[1.2, 0.65, 0.5]}>
                <sphereGeometry args={[0.024, 6, 6]} />
                <meshStandardMaterial color="#f472b6" roughness={0.75} />
              </mesh>
              {/* Side Framing Locks */}
              <mesh position={[-0.148, -0.04, 0.035]} castShadow={castShad}>
                <capsuleGeometry args={[0.045, 0.19, 4, 8]} />
                <meshStandardMaterial color="#1c1612" roughness={0.86} />
              </mesh>
              <mesh position={[0.148, -0.04, 0.035]} castShadow={castShad}>
                <capsuleGeometry args={[0.045, 0.19, 4, 8]} />
                <meshStandardMaterial color="#1c1612" roughness={0.86} />
              </mesh>
              {/* Long Back Curtain Hair */}
              <mesh position={[0, -0.08, -0.14]} castShadow={castShad}>
                <boxGeometry args={[0.28, 0.3, 0.08]} />
                <meshStandardMaterial color="#1c1612" roughness={0.86} />
              </mesh>
              {/* Crimson Hair Tie & Flowing Ponytail */}
              <mesh position={[0, 0.03, -0.195]} rotation={[Math.PI / 2 - 0.35, 0, 0]}>
                <cylinderGeometry args={[0.048, 0.048, 0.035, 10]} />
                <meshStandardMaterial color="#e11d48" roughness={0.5} />
              </mesh>
              <mesh position={[0, -0.1, -0.25]} rotation={[0.35, 0, 0]} castShadow={castShad}>
                <capsuleGeometry args={[0.052, 0.22, 6, 10]} />
                <meshStandardMaterial color="#1c1612" roughness={0.86} />
              </mesh>
            </>
          ) : (
            <mesh position={[0, 0.01, -0.145]} castShadow={castShad}>
              <boxGeometry args={[0.24, 0.16, 0.07]} />
              <meshStandardMaterial color="#1c1612" roughness={0.86} />
            </mesh>
          )}
          <HeadAccessoryMesh accessory={accessory} />
        </group>
      </group>
    </group>
    </group>
  );
}
