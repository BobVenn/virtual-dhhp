import { MutableRefObject, useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { PLAYER_SPAWN } from '../../data/campusData';
import { clampCameraLineOfSight } from '../../data/inWorldBuildings';
import { CameraInteriorHint, GamePhase, GameSettings } from '../../types/campus';
import { updateCampusCulling } from '../../utils/campusCulling';

interface ThirdPersonCameraProps {
  gamePhase: GamePhase;
  settings: GameSettings;
  startPreviewFocus: boolean;
  isFlying: boolean;
  photoMode: boolean;
  cameraInteriorHintRef: MutableRefObject<CameraInteriorHint>;
  playerPosRef: MutableRefObject<THREE.Vector3>;
  playerYawRef: MutableRefObject<number>;
  cameraYawRef: MutableRefObject<number>;
  isSprintingRef: MutableRefObject<boolean>;
  moveIntentRef: MutableRefObject<{ moving: boolean; isBackwardOnly: boolean }>;
  recenterSeq?: number;
  touchLookDeltaRef: MutableRefObject<{ dx: number; dy: number }>;
}

const _desiredPos = new THREE.Vector3();
const _clampedPos = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();

export function ThirdPersonCamera({
  gamePhase,
  settings,
  startPreviewFocus,
  isFlying,
  photoMode,
  cameraInteriorHintRef,
  playerPosRef,
  playerYawRef,
  cameraYawRef,
  isSprintingRef,
  moveIntentRef,
  recenterSeq = 0,
  touchLookDeltaRef,
}: ThirdPersonCameraProps) {
  const { camera, gl } = useThree();
  const pitchRef = useRef(0.36);
  const distanceRef = useRef(8.0);
  const armDistRef = useRef(8.0);
  const isDraggingRef = useRef(false);
  const lastMouseRef = useRef({ x: 0, y: 0 });
  const lastManualLookMsRef = useRef(0);
  const recenterUntilRef = useRef(0);
  const currentTargetRef = useRef(
    new THREE.Vector3(PLAYER_SPAWN[0], 1.55, PLAYER_SPAWN[2])
  );
  const previewAngleRef = useRef(0.45);

  useEffect(() => {
    if (recenterSeq > 0) {
      recenterUntilRef.current = performance.now() + 380;
    }
  }, [recenterSeq]);

  useEffect(() => {
    const dom = gl.domElement;

    const handleMouseDown = (e: MouseEvent) => {
      if (gamePhase !== 'playing') return;
      const activeEl = document.activeElement;
      if (activeEl instanceof HTMLInputElement || activeEl instanceof HTMLTextAreaElement) {
        activeEl.blur();
      }
      if (settings.cameraMode === 'pointerlock' && !photoMode) {
        if (document.pointerLockElement !== dom) {
          try {
            const promise = dom.requestPointerLock?.() as unknown as Promise<void> | undefined;
            if (promise && typeof promise.catch === 'function') {
              promise.catch(() => {
                isDraggingRef.current = true;
                lastMouseRef.current = { x: e.clientX, y: e.clientY };
              });
            }
          } catch {
            isDraggingRef.current = true;
            lastMouseRef.current = { x: e.clientX, y: e.clientY };
          }
        }
      } else {
        isDraggingRef.current = true;
        lastMouseRef.current = { x: e.clientX, y: e.clientY };
      }
    };

    const handleMouseUp = () => {
      isDraggingRef.current = false;
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (gamePhase !== 'playing') return;
      const sens = 0.0052 * settings.sensitivity;
      const ySign = settings.invertY ? -1 : 1;
      const minPitch = photoMode ? -0.25 : isFlying ? -0.22 : 0.08;
      const maxPitch = photoMode ? 1.35 : isFlying ? 1.24 : 1.12;

      if (document.pointerLockElement === dom && !photoMode) {
        lastManualLookMsRef.current = performance.now();
        cameraYawRef.current -= e.movementX * sens;
        pitchRef.current = THREE.MathUtils.clamp(
          pitchRef.current + e.movementY * sens * ySign,
          minPitch,
          maxPitch
        );
      } else if (isDraggingRef.current) {
        const dx = e.clientX - lastMouseRef.current.x;
        const dy = e.clientY - lastMouseRef.current.y;
        lastMouseRef.current = { x: e.clientX, y: e.clientY };
        lastManualLookMsRef.current = performance.now();

        cameraYawRef.current -= dx * sens;
        pitchRef.current = THREE.MathUtils.clamp(
          pitchRef.current + dy * sens * ySign,
          minPitch,
          maxPitch
        );
      }
    };

    const handleWheel = (e: WheelEvent) => {
      if (gamePhase !== 'playing') return;
      distanceRef.current = THREE.MathUtils.clamp(
        distanceRef.current + e.deltaY * (photoMode ? 0.01 : 0.006),
        photoMode ? 2.0 : 2.8,
        photoMode ? 38.0 : 22.0
      );
    };

    const handleContextMenu = (e: MouseEvent) => {
      if (gamePhase === 'playing') e.preventDefault();
    };

    // Allow direct touch drag on canvas during Photo Mode (when MobileTouchControls are hidden)
    let photoTouchId: number | null = null;
    let photoLastTouch = { x: 0, y: 0 };

    const handleTouchStart = (e: TouchEvent) => {
      if (gamePhase !== 'playing' || !photoMode || photoTouchId !== null) return;
      const t = e.changedTouches[0];
      if (!t) return;
      photoTouchId = t.identifier;
      photoLastTouch = { x: t.clientX, y: t.clientY };
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (gamePhase !== 'playing' || !photoMode || photoTouchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === photoTouchId) {
          const dx = t.clientX - photoLastTouch.x;
          const dy = t.clientY - photoLastTouch.y;
          photoLastTouch = { x: t.clientX, y: t.clientY };
          touchLookDeltaRef.current.dx += dx;
          touchLookDeltaRef.current.dy += dy;
          break;
        }
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (photoTouchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === photoTouchId) {
          photoTouchId = null;
          break;
        }
      }
    };

    const handleRecenterKey = (e: KeyboardEvent) => {
      if (e.code !== 'KeyQ' || e.repeat || gamePhase !== 'playing' || photoMode) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      recenterUntilRef.current = performance.now() + 380;
    };

    dom.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('keydown', handleRecenterKey);
    dom.addEventListener('wheel', handleWheel, { passive: true });
    dom.addEventListener('contextmenu', handleContextMenu);
    dom.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('touchcancel', handleTouchEnd, { passive: true });

    return () => {
      dom.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('keydown', handleRecenterKey);
      dom.removeEventListener('wheel', handleWheel);
      dom.removeEventListener('contextmenu', handleContextMenu);
      dom.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, [gamePhase, gl.domElement, isFlying, photoMode, settings.cameraMode, settings.invertY, settings.sensitivity, cameraYawRef, touchLookDeltaRef]);

  useEffect(() => {
    if ((gamePhase !== 'playing' || photoMode) && document.pointerLockElement) {
      document.exitPointerLock?.();
    }
  }, [gamePhase, photoMode]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.12);
    const perspCam = camera as THREE.PerspectiveCamera;
    const now = performance.now();

    if (gamePhase === 'start') {
      armDistRef.current = distanceRef.current;
      if (startPreviewFocus) {
        previewAngleRef.current += dt * 0.55;
        const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 768;
        const swayX = Math.sin(previewAngleRef.current) * 0.55;
        _desiredPos.set(
          PLAYER_SPAWN[0] + (isDesktop ? -1.4 : 0.4) + swayX,
          1.62,
          PLAYER_SPAWN[2] - 3.6
        );
        camera.position.lerp(_desiredPos, 1 - Math.exp(-6 * dt));
        camera.lookAt(
          PLAYER_SPAWN[0] + (isDesktop ? -0.95 : 0),
          1.12,
          PLAYER_SPAWN[2]
        );
      } else {
        previewAngleRef.current += dt * 0.1;
        const radius = 112;
        camera.position.set(
          Math.sin(previewAngleRef.current) * radius,
          54,
          10 + Math.cos(previewAngleRef.current) * radius
        );
        camera.lookAt(0, 3, 4);
      }
      updateCampusCulling(camera, gamePhase);
      return;
    }

    if (gamePhase === 'playing') {
      const td = touchLookDeltaRef.current;
      if (td.dx !== 0 || td.dy !== 0) {
        const sens = 0.0078 * settings.sensitivity;
        const ySign = settings.invertY ? -1 : 1;
        const minPitch = photoMode ? -0.25 : isFlying ? -0.22 : 0.08;
        const maxPitch = photoMode ? 1.35 : isFlying ? 1.24 : 1.12;
        lastManualLookMsRef.current = now;
        cameraYawRef.current -= td.dx * sens;
        pitchRef.current = THREE.MathUtils.clamp(
          pitchRef.current + td.dy * sens * ySign,
          minPitch,
          maxPitch
        );
        td.dx = 0;
        td.dy = 0;
      }

      const targetBehindYaw = playerYawRef.current + Math.PI;
      if (now < recenterUntilRef.current) {
        let diff = targetBehindYaw - cameraYawRef.current;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        cameraYawRef.current += diff * (1 - Math.exp(-13 * dt));
      } else if (
        settings.autoFollowCamera &&
        settings.cameraMode === 'drag' &&
        !photoMode &&
        !isDraggingRef.current &&
        moveIntentRef.current.moving &&
        !moveIntentRef.current.isBackwardOnly &&
        now - lastManualLookMsRef.current > 950
      ) {
        let diff = targetBehindYaw - cameraYawRef.current;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        cameraYawRef.current += diff * (1 - Math.exp(-0.95 * dt));
      }
    }

    const hint = cameraInteriorHintRef.current;
    const isManualLooking =
      isDraggingRef.current || now - lastManualLookMsRef.current < 160;

    _lookTarget.set(
      playerPosRef.current.x,
      playerPosRef.current.y + (hint.inClosedRoom ? 1.45 : 1.52),
      playerPosRef.current.z
    );
    currentTargetRef.current.lerp(
      _lookTarget,
      1 - Math.exp(-(isManualLooking ? 28 : 22) * dt)
    );

    const dist =
      !isFlying && !photoMode && hint.inClosedRoom
        ? THREE.MathUtils.clamp(distanceRef.current, 1.85, 4.2)
        : !isFlying && !photoMode && hint.insideBuilding
        ? THREE.MathUtils.clamp(distanceRef.current, 2.4, 6.8)
        : distanceRef.current;
    const pitch =
      !isFlying && !photoMode && hint.inClosedRoom
        ? THREE.MathUtils.clamp(pitchRef.current, 0.04, 0.38)
        : !isFlying && !photoMode && hint.insideBuilding
        ? THREE.MathUtils.clamp(pitchRef.current, 0.05, 0.45)
        : photoMode
        ? THREE.MathUtils.clamp(pitchRef.current, -0.25, 1.35)
        : isFlying
        ? pitchRef.current
        : THREE.MathUtils.clamp(pitchRef.current, 0.08, 1.12);
    const yaw = cameraYawRef.current;

    const horizDist = dist * Math.cos(pitch);
    const vertOffset = dist * Math.sin(pitch);

    const minFloorCamY = isFlying || photoMode
      ? 0.75
      : Math.max(1.0, playerPosRef.current.y + 0.52);

    _desiredPos.set(
      currentTargetRef.current.x + Math.sin(yaw) * horizDist,
      Math.max(minFloorCamY, currentTargetRef.current.y + vertOffset),
      currentTargetRef.current.z + Math.cos(yaw) * horizDist
    );

    if (!isFlying && !photoMode && hint.insideBuilding && hint.ceilingY !== null) {
      _desiredPos.y = Math.min(_desiredPos.y, hint.ceilingY);
      _desiredPos.y = Math.max(_desiredPos.y, playerPosRef.current.y + 0.48);
    }

    const losOriginX = currentTargetRef.current.x;
    const losOriginY = currentTargetRef.current.y;
    const losOriginZ = currentTargetRef.current.z;

    let isOccluded = false;
    let targetArmDist = Math.hypot(
      _desiredPos.x - losOriginX,
      _desiredPos.y - losOriginY,
      _desiredPos.z - losOriginZ
    );

    if (!isFlying) {
      const los = clampCameraLineOfSight(
        losOriginX,
        losOriginY,
        losOriginZ,
        _desiredPos.x,
        _desiredPos.y,
        _desiredPos.z
      );
      if (los.occluded) {
        _desiredPos.set(los.x, los.y, los.z);
        targetArmDist = Math.hypot(
          los.x - losOriginX,
          los.y - losOriginY,
          los.z - losOriginZ
        );
        isOccluded = true;
      }
    }

    // Asymmetric spring-arm: pull inward immediately on wall contact, expand smoothly when clear
    if (isOccluded && targetArmDist < armDistRef.current) {
      armDistRef.current = targetArmDist;
    } else if (targetArmDist < armDistRef.current) {
      armDistRef.current = THREE.MathUtils.damp(armDistRef.current, targetArmDist, 20, dt);
    } else {
      armDistRef.current = THREE.MathUtils.damp(armDistRef.current, targetArmDist, 8.5, dt);
    }

    const fullRayLen = Math.hypot(
      _desiredPos.x - losOriginX,
      _desiredPos.y - losOriginY,
      _desiredPos.z - losOriginZ
    );
    if (fullRayLen > 0.001) {
      const armScale = Math.min(1, armDistRef.current / fullRayLen);
      _clampedPos.set(
        losOriginX + (_desiredPos.x - losOriginX) * armScale,
        losOriginY + (_desiredPos.y - losOriginY) * armScale,
        losOriginZ + (_desiredPos.z - losOriginZ) * armScale
      );
    } else {
      _clampedPos.copy(_desiredPos);
    }

    const followRate = isOccluded ? 48 : isManualLooking ? 48 : 22;
    camera.position.lerp(_clampedPos, 1 - Math.exp(-followRate * dt));

    // Final post-lerp guarantee: rapid mouse/touch drags never slice camera chord through walls
    if (!isFlying && camera.position.distanceToSquared(_clampedPos) > 0.015) {
      const postLos = clampCameraLineOfSight(
        losOriginX,
        losOriginY,
        losOriginZ,
        camera.position.x,
        camera.position.y,
        camera.position.z
      );
      if (postLos.occluded) {
        camera.position.set(postLos.x, postLos.y, postLos.z);
      }
    }

    camera.lookAt(currentTargetRef.current);

    const targetFov = isFlying && isSprintingRef.current
      ? 58
      : isSprintingRef.current
      ? 55
      : photoMode
      ? 46
      : 50;
    if (Math.abs(perspCam.fov - targetFov) > 0.05) {
      perspCam.fov = THREE.MathUtils.damp(perspCam.fov, targetFov, 8, dt);
      perspCam.updateProjectionMatrix();
    }
    updateCampusCulling(camera, gamePhase);
  });

  return null;
}
