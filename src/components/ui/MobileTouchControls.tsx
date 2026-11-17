import { MutableRefObject, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, CircleDot, Hand, Wind, Zap } from 'lucide-react';
import { TouchInputState } from '../../types/campus';

interface MobileTouchControlsProps {
  visible: boolean;
  canFly?: boolean;
  isFlying: boolean;
  isSeated: boolean;
  isRidingBike?: boolean;
  isEating?: boolean;
  hasInteractTarget: boolean;
  interactHintLabel?: string | null;
  nearBall?: boolean;
  onShootBall?: () => void;
  touchInputRef: MutableRefObject<TouchInputState>;
  touchLookDeltaRef: MutableRefObject<{ dx: number; dy: number }>;
  onInteract: () => void;
  onToggleFly: () => void;
}

const JOYSTICK_MAX_RADIUS = 42;
const JOYSTICK_DEADZONE = 0.1;

export function MobileTouchControls({
  visible,
  canFly = false,
  isFlying,
  isSeated,
  isRidingBike = false,
  isEating = false,
  hasInteractTarget,
  interactHintLabel,
  nearBall = false,
  onShootBall,
  touchInputRef,
  touchLookDeltaRef,
  onInteract,
  onToggleFly,
}: MobileTouchControlsProps) {
  const joystickRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const lookZoneRef = useRef<HTMLDivElement>(null);
  const [joyActive, setJoyActive] = useState(false);
  const [sprintLocked, setSprintLocked] = useState(false);

  // Sync sprintLocked state to ref
  useEffect(() => {
    touchInputRef.current.sprint = visible && sprintLocked;
  }, [sprintLocked, touchInputRef, visible]);

  // Always reset touch inputs when hidden or unmounted (e.g. opening modal)
  useEffect(() => {
    if (!visible) {
      touchInputRef.current.moveX = 0;
      touchInputRef.current.moveY = 0;
      touchInputRef.current.sprint = false;
      touchInputRef.current.jump = false;
      touchInputRef.current.flyUp = false;
      touchInputRef.current.flyDown = false;
      touchLookDeltaRef.current.dx = 0;
      touchLookDeltaRef.current.dy = 0;
      if (knobRef.current) {
        knobRef.current.style.transform = 'translate3d(0px, 0px, 0)';
      }
      setJoyActive(false);
    }
  }, [visible, touchInputRef, touchLookDeltaRef]);

  // Clear flyUp / flyDown when switching out of flight mode
  useEffect(() => {
    if (!isFlying) {
      touchInputRef.current.flyUp = false;
      touchInputRef.current.flyDown = false;
    } else {
      touchInputRef.current.jump = false;
    }
  }, [isFlying, touchInputRef]);

  // Virtual Joystick (Bottom-Left) with smooth touch-down origin & independent touch.identifier
  useEffect(() => {
    if (!visible) return;
    const el = joystickRef.current;
    if (!el) return;

    let activeTouchId: number | null = null;
    let originX = 0;
    let originY = 0;

    const updateStick = (clientX: number, clientY: number) => {
      const rawDx = clientX - originX;
      const rawDy = clientY - originY;
      const dist = Math.hypot(rawDx, rawDy);
      const clampedDist = Math.min(JOYSTICK_MAX_RADIUS, dist);
      const angle = Math.atan2(rawDy, rawDx);
      const kx = clampedDist * Math.cos(angle);
      const ky = clampedDist * Math.sin(angle);

      const normMag = clampedDist / JOYSTICK_MAX_RADIUS;
      if (normMag < JOYSTICK_DEADZONE) {
        touchInputRef.current.moveX = 0;
        touchInputRef.current.moveY = 0;
      } else {
        const linear = (normMag - JOYSTICK_DEADZONE) / (1 - JOYSTICK_DEADZONE);
        const curved = Math.pow(linear, 1.15);
        const dirX = dist > 0.001 ? rawDx / dist : 0;
        const dirY = dist > 0.001 ? rawDy / dist : 0;
        touchInputRef.current.moveX = dirX * curved;
        touchInputRef.current.moveY = dirY * curved;
      }
      if (knobRef.current) {
        knobRef.current.style.transform = `translate3d(${kx}px, ${ky}px, 0)`;
      }
    };

    const resetStick = () => {
      activeTouchId = null;
      touchInputRef.current.moveX = 0;
      touchInputRef.current.moveY = 0;
      if (knobRef.current) {
        knobRef.current.style.transform = 'translate3d(0px, 0px, 0)';
      }
      setJoyActive(false);
    };

    const onTouchStart = (e: TouchEvent) => {
      if (activeTouchId !== null) return;
      const touch = e.changedTouches[0];
      if (!touch) return;
      const activeEl = document.activeElement;
      if (activeEl instanceof HTMLInputElement || activeEl instanceof HTMLTextAreaElement) {
        activeEl.blur();
      }
      e.preventDefault();
      e.stopPropagation();

      // Anchor stick to where thumb touches down so movement starts smoothly at 0
      originX = touch.clientX;
      originY = touch.clientY;
      activeTouchId = touch.identifier;
      setJoyActive(true);
      updateStick(touch.clientX, touch.clientY);
    };

    const onTouchMove = (e: TouchEvent) => {
      if (activeTouchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === activeTouchId) {
          e.preventDefault();
          e.stopPropagation();
          updateStick(t.clientX, t.clientY);
          break;
        }
      }
    };

    const onTouchEndOrCancel = (e: TouchEvent) => {
      if (activeTouchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === activeTouchId) {
          e.preventDefault();
          e.stopPropagation();
          resetStick();
          break;
        }
      }
    };

    el.addEventListener('touchstart', onTouchStart, { passive: false });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEndOrCancel, { passive: false });
    window.addEventListener('touchcancel', onTouchEndOrCancel, { passive: false });

    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEndOrCancel);
      window.removeEventListener('touchcancel', onTouchEndOrCancel);
    };
  }, [visible, touchInputRef]);

  // Right-half screen Touch-Drag Camera Pad (supports multi-touch alongside left joystick)
  useEffect(() => {
    if (!visible) return;
    const el = lookZoneRef.current;
    if (!el) return;

    let activeTouchId: number | null = null;
    let lastX = 0;
    let lastY = 0;

    const onTouchStart = (e: TouchEvent) => {
      if (activeTouchId !== null) return;
      const touch = e.changedTouches[0];
      if (!touch) return;
      const activeEl = document.activeElement;
      if (activeEl instanceof HTMLInputElement || activeEl instanceof HTMLTextAreaElement) {
        activeEl.blur();
      }
      e.preventDefault();
      activeTouchId = touch.identifier;
      lastX = touch.clientX;
      lastY = touch.clientY;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (activeTouchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === activeTouchId) {
          e.preventDefault();
          const dx = t.clientX - lastX;
          const dy = t.clientY - lastY;
          lastX = t.clientX;
          lastY = t.clientY;
          touchLookDeltaRef.current.dx += dx;
          touchLookDeltaRef.current.dy += dy;
          break;
        }
      }
    };

    const onTouchEndOrCancel = (e: TouchEvent) => {
      if (activeTouchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === activeTouchId) {
          activeTouchId = null;
          break;
        }
      }
    };

    el.addEventListener('touchstart', onTouchStart, { passive: false });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEndOrCancel, { passive: false });
    window.addEventListener('touchcancel', onTouchEndOrCancel, { passive: false });

    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEndOrCancel);
      window.removeEventListener('touchcancel', onTouchEndOrCancel);
    };
  }, [visible, touchLookDeltaRef]);

  if (!visible) return null;

  const setHoldAction = (key: 'jump' | 'flyUp' | 'flyDown', pressed: boolean) => {
    touchInputRef.current[key] = pressed;
  };

  const canInteractNow = !isFlying && (hasInteractTarget || isSeated || isRidingBike);

  return (
    <>
      {/* Right-Half Camera Touch-Drag Zone (behind HUD & action buttons at z-[5]) */}
      <div
        ref={lookZoneRef}
        aria-hidden="true"
        className="fixed top-0 right-0 bottom-0 left-[44%] z-[5] touch-none select-none"
      />

      {/* Bottom-Left Virtual Joystick */}
      <div className="fixed left-4 bottom-4 sm:left-6 sm:bottom-6 z-20 pointer-events-auto touch-none select-none flex flex-col items-center gap-1.5">
        {sprintLocked && (
          <span className="px-2 py-0.5 rounded bg-amber-400/95 text-slate-950 text-[10px] font-bold tracking-wide shadow">
            CHẠY NHANH
          </span>
        )}
        <div
          ref={joystickRef}
          role="application"
          aria-label="Joystick di chuyển nhân vật"
          className={`relative w-28 h-28 rounded-full border-2 flex items-center justify-center transition-colors ${
            joyActive
              ? 'bg-slate-950/85 border-amber-400/80 shadow-xl'
              : 'bg-slate-950/65 border-white/25 shadow-lg'
          }`}
        >
          {/* Crosshair guide */}
          <div className="w-16 h-16 rounded-full border border-white/15 pointer-events-none" />
          <span className="absolute top-1.5 text-[9px] font-bold text-white/45 pointer-events-none">
            ▲
          </span>
          <span className="absolute bottom-1.5 text-[9px] font-bold text-white/45 pointer-events-none">
            ▼
          </span>
          <span className="absolute left-2 text-[9px] font-bold text-white/45 pointer-events-none">
            ◀
          </span>
          <span className="absolute right-2 text-[9px] font-bold text-white/45 pointer-events-none">
            ▶
          </span>

          {/* Movable Thumb Knob */}
          <div
            ref={knobRef}
            className={`w-12 h-12 rounded-full border-2 pointer-events-none shadow-lg will-change-transform transition-colors ${
              joyActive
                ? 'bg-amber-400 border-white text-slate-950'
                : 'bg-slate-200/85 border-white text-slate-900'
            }`}
            style={{
              transform: 'translate3d(0px, 0px, 0)',
            }}
          />
        </div>
      </div>

      {/* Bottom-Right Action Cluster */}
      <div className="fixed right-4 bottom-4 sm:right-6 sm:bottom-6 z-20 pointer-events-auto touch-none select-none flex flex-col items-end gap-2.5">
        {/* Flight Altitude Buttons: Shown ONLY in Flight Mode */}
        {isFlying && (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              aria-label="Bay lên"
              onTouchStart={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setHoldAction('flyUp', true);
              }}
              onTouchEnd={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setHoldAction('flyUp', false);
              }}
              onTouchCancel={() => setHoldAction('flyUp', false)}
              onMouseDown={() => setHoldAction('flyUp', true)}
              onMouseUp={() => setHoldAction('flyUp', false)}
              onMouseLeave={() => setHoldAction('flyUp', false)}
              className="w-14 h-14 rounded-2xl bg-sky-500/95 active:bg-sky-400 text-slate-950 border-2 border-sky-200 shadow-xl flex flex-col items-center justify-center gap-0.5 cursor-pointer"
            >
              <ArrowUp className="w-5 h-5" />
              <span className="text-[10px] font-bold leading-none">Lên</span>
            </button>
            <button
              type="button"
              aria-label="Bay xuống"
              onTouchStart={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setHoldAction('flyDown', true);
              }}
              onTouchEnd={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setHoldAction('flyDown', false);
              }}
              onTouchCancel={() => setHoldAction('flyDown', false)}
              onMouseDown={() => setHoldAction('flyDown', true)}
              onMouseUp={() => setHoldAction('flyDown', false)}
              onMouseLeave={() => setHoldAction('flyDown', false)}
              className="w-14 h-14 rounded-2xl bg-sky-900/95 active:bg-sky-800 text-white border-2 border-sky-400/70 shadow-xl flex flex-col items-center justify-center gap-0.5 cursor-pointer"
            >
              <ArrowDown className="w-5 h-5" />
              <span className="text-[10px] font-bold leading-none">Xuống</span>
            </button>
          </div>
        )}

        {/* Contextual Football Power Shot Button (visible ONLY within 2.2m of ball) */}
        {!isFlying && !isSeated && nearBall && onShootBall && (
          <button
            type="button"
            aria-label="Sút bóng mạnh"
            onTouchStart={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onShootBall();
            }}
            onClick={(e) => {
              if (e.detail === 0) return;
              if ('ontouchstart' in window && navigator.maxTouchPoints > 0) return;
              onShootBall();
            }}
            className="px-4 h-12 rounded-2xl bg-emerald-500 active:bg-emerald-400 text-slate-950 border-2 border-white shadow-2xl flex items-center justify-center gap-1.5 font-bold text-xs cursor-pointer"
          >
            <CircleDot className="w-4 h-4" />
            <span>SÚT BÓNG</span>
          </button>
        )}

        {/* Main Row: [Chạy] + [Nhảy] + [V Bay] + Prominent [E Tương tác] */}
        <div className="flex items-end gap-2">
          <button
            type="button"
            aria-label="Bật/tắt chạy nhanh"
            aria-pressed={sprintLocked}
            onTouchStart={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setSprintLocked((v) => !v);
            }}
            onClick={(e) => {
              if (e.detail === 0) return;
              if ('ontouchstart' in window && navigator.maxTouchPoints > 0) return;
              setSprintLocked((v) => !v);
            }}
            className={`w-12 h-12 rounded-2xl border shadow-xl flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              sprintLocked
                ? 'bg-amber-400 text-slate-950 border-white font-bold'
                : 'bg-slate-950/80 text-white border-white/25 active:bg-slate-800'
            }`}
          >
            <Zap className={`w-4 h-4 ${sprintLocked ? 'text-slate-950' : 'text-amber-300'}`} />
            <span className="text-[9px] font-bold leading-none">Chạy</span>
          </button>

          {!isFlying && (
            <button
              type="button"
              aria-label="Nhảy"
              onTouchStart={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setHoldAction('jump', true);
              }}
              onTouchEnd={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setHoldAction('jump', false);
              }}
              onTouchCancel={() => setHoldAction('jump', false)}
              onMouseDown={() => setHoldAction('jump', true)}
              onMouseUp={() => setHoldAction('jump', false)}
              onMouseLeave={() => setHoldAction('jump', false)}
              className="w-12 h-12 rounded-2xl bg-slate-950/80 active:bg-slate-800 text-white border border-white/25 shadow-xl flex flex-col items-center justify-center gap-0.5 cursor-pointer"
            >
              <ArrowUp className="w-4 h-4 text-emerald-300" />
              <span className="text-[9px] font-semibold leading-none">Nhảy</span>
            </button>
          )}

          {(canFly || isFlying) && (
            <button
              type="button"
              aria-label={isFlying ? 'Hạ cánh (V)' : 'Bay tự do (V)'}
              onTouchStart={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onToggleFly();
              }}
              onClick={(e) => {
                // Prevent duplicate trigger when touchstart already handled on touch screens
                if (e.detail === 0) return;
                if ('ontouchstart' in window && navigator.maxTouchPoints > 0) return;
                onToggleFly();
              }}
              className={`w-12 h-12 rounded-2xl border-2 shadow-xl flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer ${
                isFlying
                  ? 'bg-sky-400 text-slate-950 border-white font-bold'
                  : 'bg-slate-950/82 text-white border-white/25 active:bg-slate-800'
              }`}
            >
              <Wind className={`w-4 h-4 ${isFlying ? 'text-slate-950' : 'text-sky-400'}`} />
              <span className="text-[9px] font-bold leading-none">
                {isFlying ? 'Hạ cánh' : 'Bay (V)'}
              </span>
            </button>
          )}

          {/* Interact E Button */}
          <button
            type="button"
            aria-label="Tương tác (E)"
            onTouchStart={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onInteract();
            }}
            onClick={(e) => {
              if (e.detail === 0) return;
              if ('ontouchstart' in window && navigator.maxTouchPoints > 0) return;
              onInteract();
            }}
            className={`w-16 h-16 rounded-2xl border-2 shadow-2xl flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer ${
              canInteractNow
                ? 'bg-amber-400 text-slate-950 border-amber-100 ring-4 ring-amber-300/45 scale-105 shadow-amber-400/40'
                : 'bg-slate-950/75 text-slate-300 border-white/20 opacity-85'
            }`}
          >
            <div className="flex items-center gap-1">
              <Hand className="w-4 h-4" />
              <span className="font-mono-key text-base font-extrabold leading-none">
                E
              </span>
            </div>
            <span className="text-[10px] font-bold leading-tight max-w-[58px] truncate">
              {isRidingBike
                ? 'Xuống xe'
                : isSeated
                ? isEating
                  ? 'Ăn xong'
                  : 'Đứng dậy'
                : canInteractNow && interactHintLabel
                ? interactHintLabel
                : 'Tương tác'}
            </span>
          </button>
        </div>
      </div>
    </>
  );
}
