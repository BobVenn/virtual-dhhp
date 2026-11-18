import { MutableRefObject, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { STADIUM_CENTER_X, STADIUM_CENTER_Z } from '../../data/stadium';
import { multiplayerClient } from '../../services/multiplayerService';
import {
  FootballGoalEvent,
  FootballGoalSide,
  FootballHUDState,
  FootballSyncState,
  GamePhase,
  GameSettings,
  MultiplayerStatus,
  QualityPreset,
} from '../../types/campus';
import { playBallKick, playGoalWhistleAndCheer } from '../../utils/audio';

function applyCanvasTex(tex: THREE.CanvasTexture, anisotropy = 8): THREE.CanvasTexture {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

const TURF_Y = 0.042;
const BALL_RADIUS = 0.34;
const BALL_REST_Y = TURF_Y + BALL_RADIUS;
const PLAYER_RADIUS = 0.34;
const SHOOT_RADIUS = 2.2;
const GOAL_HALF_Z = 2.2;
const GOAL_HEIGHT = 2.24;
const GOAL_LINE_X = 15.2;
const GOAL_NET_DEPTH = 1.48;
const PITCH_HALF_W = 16.5;
const PITCH_HALF_D = 9.8;
const TRACK_OUTER_HALF_W = 22.2;
const TRACK_OUTER_HALF_D = 14.4;
const GRAVITY = 18.5;
const TRAIL_COUNT = 20;
const CONFETTI_COUNT = 72;

// Pre-allocated math scratch objects for zero GC inside useFrame
const _rollAxis = new THREE.Vector3();
const _deltaQuat = new THREE.Quaternion();
const _dummyObj = new THREE.Object3D();
const _tmpColor = new THREE.Color();

function createSoccerBallTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = (canvas.getContext('2d', { willReadFrequently: true }) ||
    canvas.getContext('2d'))!;

  // Clean stitched white leather base
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 256);

  // Subtle hex seam grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
  ctx.lineWidth = 2;
  const stepX = 64;
  const stepY = 48;
  for (let y = 0; y <= 256 + stepY; y += stepY) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  for (let x = 0; x <= 512; x += stepX) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }

  const drawPentagon = (cx: number, cy: number, rx: number, ry: number, rot = 0) => {
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = rot + (i * Math.PI * 2) / 5 - Math.PI / 2;
      const px = cx + Math.cos(a) * rx;
      const py = cy + Math.sin(a) * ry;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#334155';
    ctx.stroke();
  };

  // Poles (stretched horizontally for equirectangular projection)
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 24);
  ctx.fillRect(0, 232, 512, 24);

  // Upper & lower pentagon rings (including wrap-around seam at x=0/512)
  for (let i = 0; i <= 4; i++) {
    const cx = i * 128;
    drawPentagon(cx, 72, 26, 22, 0.2);
    drawPentagon(cx + 64, 184, 26, 22, -0.2);
  }
  // Equatorial pentagons
  for (let i = 0; i < 4; i++) {
    drawPentagon(i * 128 + 64, 128, 22, 22, Math.PI / 5);
  }

  // Subtle bright gold/emerald accent seams so ball stays crisp at distance
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.38)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.lineTo(512, 128);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return applyCanvasTex(tex, 4);
}

function createGoalNetTexture(tint: 'red' | 'blue'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = (canvas.getContext('2d', { willReadFrequently: true }) ||
    canvas.getContext('2d'))!;
  ctx.clearRect(0, 0, 128, 128);

  ctx.strokeStyle =
    tint === 'red' ? 'rgba(254, 226, 226, 0.78)' : 'rgba(219, 234, 254, 0.78)';
  ctx.lineWidth = 3;
  const step = 16;
  for (let i = -128; i <= 256; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 128, 128);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i, 128);
    ctx.lineTo(i + 128, 0);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return applyCanvasTex(tex, 2);
}

function createGoalHeaderTexture(label: string, color: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = (canvas.getContext('2d', { willReadFrequently: true }) ||
    canvas.getContext('2d'))!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 96);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 512, 14);
  ctx.fillRect(0, 82, 512, 14);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 256, 50);

  const tex = new THREE.CanvasTexture(canvas);
  return applyCanvasTex(tex, 4);
}

function drawScoreboardCanvas(
  canvas: HTMLCanvasElement,
  scoreRed: number,
  scoreBlue: number,
  lastTouchName: string,
  lastGoal: FootballGoalEvent | null
) {
  const ctx =
    canvas.getContext('2d', { willReadFrequently: true }) || canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;

  // Background slate LED board
  ctx.fillStyle = '#09111f';
  ctx.fillRect(0, 0, w, h);

  // Outer gold/navy frame
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  // Header strip
  ctx.fillStyle = '#0c3570';
  ctx.fillRect(14, 14, w - 28, 56);
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ĐẠI HỌC HẢI PHÒNG · SÂN VẬN ĐỘNG · BÓNG ĐÁ TỰ DO', w / 2, 43);

  // Red side block
  ctx.fillStyle = '#7f1d1d';
  ctx.fillRect(28, 86, 360, 152);
  ctx.strokeStyle = '#f87171';
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 86, 360, 152);

  ctx.fillStyle = '#fecaca';
  ctx.font = 'bold 30px system-ui, -apple-system, sans-serif';
  ctx.fillText('LƯỚI ĐỎ', 208, 122);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 78px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(String(scoreRed), 208, 192);

  // Center VS / Colon
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 68px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(':', w / 2, 174);
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
  ctx.fillText('TỈ SỐ', w / 2, 114);

  // Blue side block
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(w - 388, 86, 360, 152);
  ctx.strokeStyle = '#60a5fa';
  ctx.lineWidth = 4;
  ctx.strokeRect(w - 388, 86, 360, 152);

  ctx.fillStyle = '#bfdbfe';
  ctx.font = 'bold 30px system-ui, -apple-system, sans-serif';
  ctx.fillText('LƯỚI XANH', w - 208, 122);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 78px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(String(scoreBlue), w - 208, 192);

  // Footer ticker
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(14, h - 64, w - 28, 50);
  const recentGoal =
    lastGoal && multiplayerClient.getServerNow() - lastGoal.at < 8000 ? lastGoal : null;
  ctx.fillStyle = recentGoal ? '#fde047' : '#cbd5e1';
  ctx.font = '600 24px system-ui, -apple-system, sans-serif';
  const footerText = recentGoal
    ? `⚽ ${recentGoal.scorerName} vừa ghi bàn vào ${recentGoal.goalSide === 'red' ? 'Lưới Đỏ' : 'Lưới Xanh'}!`
    : `Chạm bóng gần nhất: ${lastTouchName || 'Chưa có'}  ·  [F / Click] Sút bóng`;
  ctx.fillText(footerText, w / 2, h - 38);
}

interface StadiumFootballProps {
  gamePhase: GamePhase;
  settings: GameSettings;
  quality: QualityPreset;
  playerName: string;
  multiplayerStatus: MultiplayerStatus;
  isFlying: boolean;
  isSeated: boolean;
  playerPosRef: MutableRefObject<THREE.Vector3>;
  playerYawRef: MutableRefObject<number>;
  isSprintingRef: MutableRefObject<boolean>;
  shootTriggerRef: MutableRefObject<(() => void) | null>;
  resetMatchTriggerRef: MutableRefObject<(() => void) | null>;
  onFootballHUDChange: (hud: FootballHUDState) => void;
}

interface TrailDot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  age: number;
  maxAge: number;
}

interface ConfettiPiece {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  age: number;
  maxAge: number;
}

export function StadiumFootball({
  gamePhase,
  settings,
  quality,
  playerName,
  multiplayerStatus,
  isFlying,
  isSeated,
  playerPosRef,
  playerYawRef,
  isSprintingRef,
  shootTriggerRef,
  resetMatchTriggerRef,
  onFootballHUDChange,
}: StadiumFootballProps) {
  const { gl } = useThree();
  const castShad = quality !== 'low';

  const ballGroupRef = useRef<THREE.Group>(null);
  const ballSpinRef = useRef<THREE.Mesh>(null);
  const shadowRef = useRef<THREE.Mesh>(null);
  const haloRingRef = useRef<THREE.Mesh>(null);
  const kickRingRef = useRef<THREE.Mesh>(null);
  const trailInstancedRef = useRef<THREE.InstancedMesh>(null);
  const confettiInstancedRef = useRef<THREE.InstancedMesh>(null);

  // Ball physics & match state stored cleanly in refs to avoid React re-renders every frame
  const ballStateRef = useRef({
    lx: 0,
    y: BALL_REST_Y,
    lz: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    scoreRed: 0,
    scoreBlue: 0,
    lastTouchName: playerName || 'Tân sinh viên',
    lastTouchId: '',
    seq: 0,
    goalLockUntil: 0,
    resetBallAt: 0,
    lastGoal: null as FootballGoalEvent | null,
    outOfBoundsTimer: 0,
  });

  const remoteTargetRef = useRef<{
    active: boolean;
    lx: number;
    y: number;
    lz: number;
    blendUntil: number;
  }>({
    active: false,
    lx: 0,
    y: BALL_REST_Y,
    lz: 0,
    blendUntil: 0,
  });

  const prevPlayerPosRef = useRef<THREE.Vector3 | null>(null);
  const lastDribbleSoundRef = useRef(0);
  const lastDribbleSyncRef = useRef(0);
  const lastShotAtRef = useRef(0);
  const localAuthoritativeUntilRef = useRef(0);
  const seenGoalIdsRef = useRef<Set<string>>(new Set());
  const trailActiveUntilRef = useRef(0);
  const trailSpawnAccumRef = useRef(0);
  const trailCursorRef = useRef(0);
  const trailDotsRef = useRef<TrailDot[]>(
    Array.from({ length: TRAIL_COUNT }, () => ({
      active: false,
      x: 0,
      y: -10,
      z: 0,
      age: 0,
      maxAge: 0.34,
    }))
  );

  const confettiPiecesRef = useRef<ConfettiPiece[]>(
    Array.from({ length: CONFETTI_COUNT }, () => ({
      active: false,
      x: 0,
      y: -10,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      ry: 0,
      rz: 0,
      vrx: 0,
      vry: 0,
      age: 0,
      maxAge: 2.3,
    }))
  );

  const hudEmitRef = useRef<{
    inStadium: boolean;
    nearBall: boolean;
    scoreRed: number;
    scoreBlue: number;
    lastTouchName: string;
    goalId: string | null;
    lastEmitMs: number;
  }>({
    inStadium: false,
    nearBall: false,
    scoreRed: 0,
    scoreBlue: 0,
    lastTouchName: '',
    goalId: null,
    lastEmitMs: 0,
  });

  // Procedural textures & scoreboard canvas
  const ballTex = useMemo(() => createSoccerBallTexture(), []);
  const netRedTex = useMemo(() => createGoalNetTexture('red'), []);
  const netBlueTex = useMemo(() => createGoalNetTexture('blue'), []);
  const headerRedTex = useMemo(
    () => createGoalHeaderTexture('LƯỚI ĐỎ', '#ef4444'),
    []
  );
  const headerBlueTex = useMemo(
    () => createGoalHeaderTexture('LƯỚI XANH', '#2563eb'),
    []
  );

  const scoreboardRes = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 320;
    drawScoreboardCanvas(canvas, 0, 0, 'Chưa có', null);
    const tex = new THREE.CanvasTexture(canvas);
    applyCanvasTex(tex, 4);
    return { canvas, tex };
  }, []);

  const scoreboardVersionRef = useRef('');

  const refreshScoreboard = (
    scoreRed: number,
    scoreBlue: number,
    lastTouchName: string,
    lastGoal: FootballGoalEvent | null
  ) => {
    const sig = `${scoreRed}|${scoreBlue}|${lastTouchName}|${lastGoal?.id ?? ''}`;
    if (sig === scoreboardVersionRef.current) return;
    scoreboardVersionRef.current = sig;
    drawScoreboardCanvas(
      scoreboardRes.canvas,
      scoreRed,
      scoreBlue,
      lastTouchName,
      lastGoal
    );
    scoreboardRes.tex.needsUpdate = true;
  };

  useEffect(() => {
    return () => {
      ballTex.dispose();
      netRedTex.dispose();
      netBlueTex.dispose();
      headerRedTex.dispose();
      headerBlueTex.dispose();
      scoreboardRes.tex.dispose();
    };
  }, [ballTex, netRedTex, netBlueTex, headerRedTex, headerBlueTex, scoreboardRes]);

  const spawnConfettiBurst = (goalSide: FootballGoalSide) => {
    const gx = goalSide === 'red' ? -GOAL_LINE_X - 0.35 : GOAL_LINE_X + 0.35;
    const pieces = confettiPiecesRef.current;
    for (let i = 0; i < pieces.length; i++) {
      const p = pieces[i];
      p.active = true;
      p.x = gx + (Math.random() - 0.5) * 1.2;
      p.y = 0.8 + Math.random() * 1.3;
      p.z = (Math.random() - 0.5) * (GOAL_HALF_Z * 1.7);
      const dirSign = goalSide === 'red' ? 1 : -1;
      p.vx = dirSign * (1.2 + Math.random() * 5.2) + (Math.random() - 0.5) * 2.5;
      p.vy = 4.2 + Math.random() * 7.2;
      p.vz = (Math.random() - 0.5) * 7.5;
      p.rx = Math.random() * Math.PI * 2;
      p.ry = Math.random() * Math.PI * 2;
      p.rz = Math.random() * Math.PI * 2;
      p.vrx = (Math.random() - 0.5) * 10;
      p.vry = (Math.random() - 0.5) * 10;
      p.age = 0;
      p.maxAge = 1.9 + Math.random() * 0.8;

      if (confettiInstancedRef.current) {
        if (i % 4 === 0) _tmpColor.set('#facc15');
        else if (i % 4 === 1) _tmpColor.set(goalSide === 'red' ? '#ef4444' : '#3b82f6');
        else if (i % 4 === 2) _tmpColor.set('#ffffff');
        else _tmpColor.set('#34d399');
        confettiInstancedRef.current.setColorAt(i, _tmpColor);
      }
    }
    if (confettiInstancedRef.current?.instanceColor) {
      confettiInstancedRef.current.instanceColor.needsUpdate = true;
    }
  };

  const lastRemoteUpdatedAtRef = useRef(0);

  const publishNow = () => {
    if (multiplayerStatus !== 'online') return;
    const st = ballStateRef.current;
    st.seq += 1;
    multiplayerClient.publishFootballState({
      x: STADIUM_CENTER_X + st.lx,
      y: st.y,
      z: STADIUM_CENTER_Z + st.lz,
      vx: st.vx,
      vy: st.vy,
      vz: st.vz,
      lastTouchName: st.lastTouchName,
      lastTouchId: st.lastTouchId,
      seq: st.seq,
      updatedAt: multiplayerClient.getServerNow(),
      scoreRed: st.scoreRed,
      scoreBlue: st.scoreBlue,
      resetAt: st.resetBallAt || undefined,
      goalLockUntil: st.goalLockUntil || undefined,
      lastGoal: st.lastGoal,
    });
  };

  // Subscribe to Firebase RTDB football sync when online
  useEffect(() => {
    if (multiplayerStatus !== 'online') return;
    const mySessionId = multiplayerClient.getSessionId();

    const unsub = multiplayerClient.subscribeFootball((remote) => {
      if (!remote) return;
      const now = multiplayerClient.getServerNow();
      const st = ballStateRef.current;

      // Sync scoreboard & goal events immediately
      st.scoreRed = remote.scoreRed;
      st.scoreBlue = remote.scoreBlue;
      st.lastTouchName = remote.lastTouchName;
      st.lastTouchId = remote.lastTouchId;
      if (remote.goalLockUntil && remote.goalLockUntil > st.goalLockUntil) {
        st.goalLockUntil = remote.goalLockUntil;
      }
      if (remote.resetAt && remote.resetAt > st.resetBallAt) {
        st.resetBallAt = remote.resetAt;
      }

      if (remote.lastGoal && !seenGoalIdsRef.current.has(remote.lastGoal.id)) {
        seenGoalIdsRef.current.add(remote.lastGoal.id);
        st.lastGoal = remote.lastGoal;
        const ageMs = now - remote.lastGoal.at;
        const p = playerPosRef.current;
        const playerInStadium =
          Math.abs(p.x - STADIUM_CENTER_X) <= 24.5 &&
          Math.abs(p.z - STADIUM_CENTER_Z) <= 20.5;
        if (ageMs < 5000 && playerInStadium) {
          spawnConfettiBurst(remote.lastGoal.goalSide);
          playGoalWhistleAndCheer(settings.soundEnabled);
        }
      }

      refreshScoreboard(st.scoreRed, st.scoreBlue, st.lastTouchName, st.lastGoal);

      // Ignore own echo while local impulse authority window is active or if older seq
      if (
        remote.lastTouchId === mySessionId &&
        (now < localAuthoritativeUntilRef.current || remote.seq < st.seq)
      ) {
        return;
      }

      // Drop out-of-order stale remote updates
      if (
        remote.seq > 0 &&
        st.seq > 0 &&
        remote.seq < st.seq &&
        remote.updatedAt < lastRemoteUpdatedAtRef.current - 120
      ) {
        return;
      }
      lastRemoteUpdatedAtRef.current = Math.max(
        lastRemoteUpdatedAtRef.current,
        remote.updatedAt
      );

      const rlx = remote.x - STADIUM_CENTER_X;
      const rlz = remote.z - STADIUM_CENTER_Z;
      const elapsedSec = Math.max(0, Math.min(0.35, (now - remote.updatedAt) / 1000));
      const isGroundRoll = remote.y <= BALL_REST_Y + 0.08 && Math.abs(remote.vy) < 0.5;
      const horizDamp = isGroundRoll
        ? (1 - Math.exp(-1.55 * Math.max(elapsedSec, 0.001))) / 1.55
        : elapsedSec;
      const extrapLx = rlx + remote.vx * (elapsedSec > 0.001 ? horizDamp : 0);
      const extrapLz = rlz + remote.vz * (elapsedSec > 0.001 ? horizDamp : 0);
      const extrapY = isGroundRoll
        ? BALL_REST_Y
        : Math.max(
            BALL_REST_Y,
            remote.y + remote.vy * elapsedSec - 0.5 * GRAVITY * elapsedSec * elapsedSec
          );

      st.vx = isGroundRoll ? remote.vx * Math.exp(-1.55 * elapsedSec) : remote.vx;
      st.vy = isGroundRoll ? 0 : remote.vy - GRAVITY * elapsedSec;
      st.vz = isGroundRoll ? remote.vz * Math.exp(-1.55 * elapsedSec) : remote.vz;
      st.seq = Math.max(st.seq, remote.seq);

      const speed = Math.hypot(remote.vx, remote.vy, remote.vz);
      if (speed > 13.5 && now - remote.updatedAt < 450) {
        trailActiveUntilRef.current = performance.now() + 500;
      }

      const dist = Math.hypot(st.lx - extrapLx, st.lz - extrapLz);
      if (dist > 4.5) {
        st.lx = extrapLx;
        st.y = extrapY;
        st.lz = extrapLz;
        remoteTargetRef.current.active = false;
      } else {
        remoteTargetRef.current = {
          active: true,
          lx: extrapLx,
          y: extrapY,
          lz: extrapLz,
          blendUntil: performance.now() + 180,
        };
      }
    });

    return () => {
      unsub();
    };
  }, [multiplayerStatus, settings.soundEnabled]);

  // Execute a Power Shot in the character's facing direction
  const performPowerShot = () => {
    if (gamePhase !== 'playing' || isFlying || isSeated) return;
    const nowPerf = performance.now();
    if (nowPerf - lastShotAtRef.current < 220) return;

    const st = ballStateRef.current;
    const plx = playerPosRef.current.x - STADIUM_CENTER_X;
    const plz = playerPosRef.current.z - STADIUM_CENTER_Z;
    const dist = Math.hypot(plx - st.lx, playerPosRef.current.y - (st.y - BALL_RADIUS), plz - st.lz);
    if (dist > SHOOT_RADIUS) return;

    lastShotAtRef.current = nowPerf;
    localAuthoritativeUntilRef.current = multiplayerClient.getServerNow() + 650;
    remoteTargetRef.current.active = false;

    const yaw = playerYawRef.current;
    const dirX = Math.sin(yaw);
    const dirZ = Math.cos(yaw);
    const shotSpeed = isSprintingRef.current ? 24.5 : 21.0;

    st.vx = dirX * shotSpeed;
    st.vz = dirZ * shotSpeed;
    st.vy = 5.8;
    st.outOfBoundsTimer = 0;
    st.lastTouchName = playerName || 'Tân sinh viên';
    st.lastTouchId = multiplayerClient.getSessionId() || 'local';

    // Nudge slightly out of feet so shot leaves cleanly
    st.lx += dirX * 0.22;
    st.lz += dirZ * 0.22;

    trailActiveUntilRef.current = nowPerf + 500;
    playBallKick(settings.soundEnabled, 'shot');
    refreshScoreboard(st.scoreRed, st.scoreBlue, st.lastTouchName, st.lastGoal);
    publishNow();
  };

  const resetMatch = () => {
    const st = ballStateRef.current;
    st.lx = 0;
    st.y = BALL_REST_Y;
    st.lz = 0;
    st.vx = 0;
    st.vy = 0;
    st.vz = 0;
    st.scoreRed = 0;
    st.scoreBlue = 0;
    st.goalLockUntil = 0;
    st.resetBallAt = 0;
    st.lastGoal = null;
    st.outOfBoundsTimer = 0;
    st.lastTouchName = playerName || 'Tân sinh viên';
    st.lastTouchId = multiplayerClient.getSessionId() || 'local';
    remoteTargetRef.current.active = false;
    refreshScoreboard(0, 0, st.lastTouchName, null);
    publishNow();
  };

  shootTriggerRef.current = performPowerShot;
  resetMatchTriggerRef.current = resetMatch;

  // Bind KeyF + crisp Quick Left Click (ignores camera drags and HUD buttons)
  useEffect(() => {
    const dom = gl.domElement;
    let downX = 0;
    let downY = 0;
    let downAt = 0;
    let downOnCanvas = false;

    const onPointerDown = (e: MouseEvent) => {
      if (e.button !== 0 || gamePhase !== 'playing') {
        downOnCanvas = false;
        return;
      }
      if (document.pointerLockElement === dom) {
        shootTriggerRef.current?.();
        downOnCanvas = false;
        return;
      }
      downOnCanvas = e.target === dom;
      downX = e.clientX;
      downY = e.clientY;
      downAt = performance.now();
    };

    const onPointerUp = (e: MouseEvent) => {
      if (!downOnCanvas || e.button !== 0) return;
      downOnCanvas = false;
      if (gamePhase !== 'playing') return;
      const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
      const elapsed = performance.now() - downAt;
      if (moved < 7 && elapsed < 280) {
        shootTriggerRef.current?.();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'KeyF' || e.repeat || gamePhase !== 'playing') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      shootTriggerRef.current?.();
    };

    dom.addEventListener('mousedown', onPointerDown);
    window.addEventListener('mouseup', onPointerUp);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      dom.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('mouseup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [gl.domElement, gamePhase]);

  // Initialize hidden instanced transforms on mount
  useEffect(() => {
    if (trailInstancedRef.current) {
      for (let i = 0; i < TRAIL_COUNT; i++) {
        _dummyObj.position.set(0, -20, 0);
        _dummyObj.scale.setScalar(0.001);
        _dummyObj.updateMatrix();
        trailInstancedRef.current.setMatrixAt(i, _dummyObj.matrix);
      }
      trailInstancedRef.current.instanceMatrix.needsUpdate = true;
    }
    if (confettiInstancedRef.current) {
      for (let i = 0; i < CONFETTI_COUNT; i++) {
        _dummyObj.position.set(0, -20, 0);
        _dummyObj.scale.setScalar(0.001);
        _dummyObj.updateMatrix();
        confettiInstancedRef.current.setMatrixAt(i, _dummyObj.matrix);
        confettiInstancedRef.current.setColorAt(i, _tmpColor.set('#facc15'));
      }
      confettiInstancedRef.current.instanceMatrix.needsUpdate = true;
      if (confettiInstancedRef.current.instanceColor) {
        confettiInstancedRef.current.instanceColor.needsUpdate = true;
      }
    }
  }, []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const now = multiplayerClient.getServerNow();
    const nowPerf = performance.now();
    const st = ballStateRef.current;

    // 1. Auto-reset ball to center circle after goal celebration or out-of-bounds timer
    if (st.resetBallAt > 0 && now >= st.resetBallAt) {
      st.lx = 0;
      st.y = BALL_REST_Y;
      st.lz = 0;
      st.vx = 0;
      st.vy = 0;
      st.vz = 0;
      st.resetBallAt = 0;
      st.outOfBoundsTimer = 0;
      remoteTargetRef.current.active = false;
    }

    // 2. Smooth remote reconciliation (advance target by ball velocity while blending to prevent rubber-banding)
    if (remoteTargetRef.current.active) {
      if (nowPerf > remoteTargetRef.current.blendUntil) {
        remoteTargetRef.current.active = false;
      } else {
        remoteTargetRef.current.lx += st.vx * dt;
        remoteTargetRef.current.lz += st.vz * dt;
        const alpha = 1 - Math.exp(-16 * dt);
        st.lx = THREE.MathUtils.lerp(st.lx, remoteTargetRef.current.lx, alpha);
        st.y = THREE.MathUtils.lerp(st.y, remoteTargetRef.current.y, alpha);
        st.lz = THREE.MathUtils.lerp(st.lz, remoteTargetRef.current.lz, alpha);
      }
    }

    // 3. Local player dribbling interaction
    const plx = playerPosRef.current.x - STADIUM_CENTER_X;
    const plz = playerPosRef.current.z - STADIUM_CENTER_Z;
    const ply = playerPosRef.current.y;

    let pVelX = 0;
    let pVelZ = 0;
    if (prevPlayerPosRef.current) {
      if (dt > 0.0001) {
        pVelX = (plx - prevPlayerPosRef.current.x) / dt;
        pVelZ = (plz - prevPlayerPosRef.current.z) / dt;
      }
      prevPlayerPosRef.current.set(plx, ply, plz);
    } else {
      prevPlayerPosRef.current = new THREE.Vector3(plx, ply, plz);
    }

    const touchDistXZ = Math.hypot(st.lx - plx, st.lz - plz);
    const dist3D = Math.hypot(st.lx - plx, st.y - BALL_RADIUS - ply, st.lz - plz);

    if (
      gamePhase === 'playing' &&
      !isFlying &&
      !isSeated &&
      touchDistXZ < PLAYER_RADIUS + BALL_RADIUS + 0.14 &&
      ply < st.y + 0.85 &&
      st.y < ply + 1.55
    ) {
      let pushX = st.lx - plx;
      let pushZ = st.lz - plz;
      const pSpeed = Math.hypot(pVelX, pVelZ);

      if (pSpeed > 0.45) {
        // Blend player velocity vector with ball separation normal
        const vnx = pVelX / pSpeed;
        const vnz = pVelZ / pSpeed;
        const sepLen = Math.max(0.001, Math.hypot(pushX, pushZ));
        pushX = vnx * 0.72 + (pushX / sepLen) * 0.28;
        pushZ = vnz * 0.72 + (pushZ / sepLen) * 0.28;
      } else if (Math.hypot(pushX, pushZ) < 0.01) {
        pushX = Math.sin(playerYawRef.current);
        pushZ = Math.cos(playerYawRef.current);
      }

      const plen = Math.max(0.001, Math.hypot(pushX, pushZ));
      const nx = pushX / plen;
      const nz = pushZ / plen;

      // Separate overlap so ball never passes through player body
      const minSep = PLAYER_RADIUS + BALL_RADIUS + 0.15;
      if (touchDistXZ < minSep) {
        st.lx = plx + nx * minSep;
        st.lz = plz + nz * minSep;
      }

      const sprintMult = isSprintingRef.current ? 1.6 : 1.0;
      const dribbleSpeed = Math.max(6.8 * sprintMult, Math.min(13.5, pSpeed * 1.15 * sprintMult));
      st.vx = nx * dribbleSpeed;
      st.vz = nz * dribbleSpeed;
      if (isSprintingRef.current && st.y <= BALL_REST_Y + 0.04) {
        st.vy = Math.max(st.vy, 1.15);
      }
      st.outOfBoundsTimer = 0;
      st.lastTouchName = playerName || 'Tân sinh viên';
      st.lastTouchId = multiplayerClient.getSessionId() || 'local';
      localAuthoritativeUntilRef.current = now + 400;
      remoteTargetRef.current.active = false;

      if (nowPerf - lastDribbleSoundRef.current > 170) {
        lastDribbleSoundRef.current = nowPerf;
        playBallKick(settings.soundEnabled, 'dribble');
      }
      if (nowPerf - lastDribbleSyncRef.current > 75) {
        lastDribbleSyncRef.current = nowPerf;
        refreshScoreboard(st.scoreRed, st.scoreBlue, st.lastTouchName, st.lastGoal);
        publishNow();
      }
    }

    // 4. Integrate ball physics (gravity, turf bounce, rolling friction, goalposts & bounds)
    const prevLx = st.lx;
    st.vy -= GRAVITY * dt;
    st.lx += st.vx * dt;
    st.y += st.vy * dt;
    st.lz += st.vz * dt;

    // Ground bounce & rolling friction
    if (st.y <= BALL_REST_Y) {
      st.y = BALL_REST_Y;
      if (st.vy < -1.1) {
        st.vy = -st.vy * 0.56;
      } else {
        st.vy = 0;
      }
      const friction = Math.exp(-1.55 * dt);
      st.vx *= friction;
      st.vz *= friction;
      if (Math.hypot(st.vx, st.vz) < 0.04) {
        st.vx = 0;
        st.vz = 0;
      }
    } else {
      const airDrag = Math.exp(-0.28 * dt);
      st.vx *= airDrag;
      st.vz *= airDrag;
    }

    // Goal post & crossbar collisions (West -15.2 & East +15.2)
    for (const sideSign of [-1, 1] as const) {
      const gx = sideSign * GOAL_LINE_X;
      for (const postZ of [-GOAL_HALF_Z, GOAL_HALF_Z]) {
        if (st.y <= GOAL_HEIGHT + BALL_RADIUS) {
          const dx = st.lx - gx;
          const dz = st.lz - postZ;
          const d = Math.hypot(dx, dz);
          const minD = BALL_RADIUS + 0.07;
          if (d < minD && d > 0.0001) {
            const nx = dx / d;
            const nz = dz / d;
            st.lx = gx + nx * minD;
            st.lz = postZ + nz * minD;
            const vn = st.vx * nx + st.vz * nz;
            if (vn < 0) {
              st.vx -= 1.68 * vn * nx;
              st.vz -= 1.68 * vn * nz;
              playBallKick(settings.soundEnabled, 'post');
            }
          }
        }
      }
      // Crossbar collision
      if (Math.abs(st.lz) <= GOAL_HALF_Z + BALL_RADIUS) {
        const dx = st.lx - gx;
        const dy = st.y - GOAL_HEIGHT;
        const d = Math.hypot(dx, dy);
        const minD = BALL_RADIUS + 0.07;
        if (d < minD && d > 0.0001) {
          const nx = dx / d;
          const ny = dy / d;
          st.lx = gx + nx * minD;
          st.y = GOAL_HEIGHT + ny * minD;
          const vn = st.vx * nx + st.vy * ny;
          if (vn < 0) {
            st.vx -= 1.68 * vn * nx;
            st.vy -= 1.68 * vn * ny;
            playBallKick(settings.soundEnabled, 'post');
          }
        }
      }
    }

    // Net containment once ball crosses into either goal mouth
    const insideWestMouth =
      st.lx < -GOAL_LINE_X &&
      st.lx >= -GOAL_LINE_X - GOAL_NET_DEPTH - 0.35 &&
      Math.abs(st.lz) <= GOAL_HALF_Z + 0.1 &&
      st.y <= GOAL_HEIGHT + 0.1;
    const insideEastMouth =
      st.lx > GOAL_LINE_X &&
      st.lx <= GOAL_LINE_X + GOAL_NET_DEPTH + 0.35 &&
      Math.abs(st.lz) <= GOAL_HALF_Z + 0.1 &&
      st.y <= GOAL_HEIGHT + 0.1;

    if (insideWestMouth) {
      if (st.lx < -GOAL_LINE_X - GOAL_NET_DEPTH + BALL_RADIUS) {
        st.lx = -GOAL_LINE_X - GOAL_NET_DEPTH + BALL_RADIUS;
        st.vx = Math.abs(st.vx) * 0.25;
      }
      if (Math.abs(st.lz) > GOAL_HALF_Z - BALL_RADIUS) {
        st.lz = Math.sign(st.lz) * (GOAL_HALF_Z - BALL_RADIUS);
        st.vz *= -0.3;
      }
      if (st.y > GOAL_HEIGHT - BALL_RADIUS) {
        st.y = GOAL_HEIGHT - BALL_RADIUS;
        st.vy = -Math.abs(st.vy) * 0.3;
      }
      st.vx *= Math.exp(-3.0 * dt);
      st.vz *= Math.exp(-3.0 * dt);
    } else if (insideEastMouth) {
      if (st.lx > GOAL_LINE_X + GOAL_NET_DEPTH - BALL_RADIUS) {
        st.lx = GOAL_LINE_X + GOAL_NET_DEPTH - BALL_RADIUS;
        st.vx = -Math.abs(st.vx) * 0.25;
      }
      if (Math.abs(st.lz) > GOAL_HALF_Z - BALL_RADIUS) {
        st.lz = Math.sign(st.lz) * (GOAL_HALF_Z - BALL_RADIUS);
        st.vz *= -0.3;
      }
      if (st.y > GOAL_HEIGHT - BALL_RADIUS) {
        st.y = GOAL_HEIGHT - BALL_RADIUS;
        st.vy = -Math.abs(st.vy) * 0.3;
      }
      st.vx *= Math.exp(-3.0 * dt);
      st.vz *= Math.exp(-3.0 * dt);
    }

    // 5. Goal Detection Bounding Boxes (with 3-second score lock!)
    const crossedIntoRed =
      st.lx <= -GOAL_LINE_X - 0.16 &&
      st.lx >= -GOAL_LINE_X - GOAL_NET_DEPTH - 0.4 &&
      prevLx >= -GOAL_LINE_X - GOAL_NET_DEPTH &&
      Math.abs(st.lz) <= GOAL_HALF_Z - 0.08 &&
      st.y <= GOAL_HEIGHT - 0.05;

    const crossedIntoBlue =
      st.lx >= GOAL_LINE_X + 0.16 &&
      st.lx <= GOAL_LINE_X + GOAL_NET_DEPTH + 0.4 &&
      prevLx <= GOAL_LINE_X + GOAL_NET_DEPTH &&
      Math.abs(st.lz) <= GOAL_HALF_Z - 0.08 &&
      st.y <= GOAL_HEIGHT - 0.05;

    if ((crossedIntoRed || crossedIntoBlue) && now >= st.goalLockUntil) {
      const goalSide: FootballGoalSide = crossedIntoRed ? 'red' : 'blue';
      if (goalSide === 'red') st.scoreRed += 1;
      else st.scoreBlue += 1;

      const goalEvent: FootballGoalEvent = {
        id: `g_${now}_${Math.random().toString(36).slice(2, 6)}`,
        scorerName: st.lastTouchName || playerName || 'Tân sinh viên',
        scorerId: st.lastTouchId || '',
        goalSide,
        at: now,
      };
      seenGoalIdsRef.current.add(goalEvent.id);
      st.lastGoal = goalEvent;
      st.goalLockUntil = now + 3000;
      st.resetBallAt = now + 3000;
      st.outOfBoundsTimer = 0;
      localAuthoritativeUntilRef.current = now + 1200;

      spawnConfettiBurst(goalSide);
      playGoalWhistleAndCheer(settings.soundEnabled);
      refreshScoreboard(st.scoreRed, st.scoreBlue, st.lastTouchName, st.lastGoal);
      publishNow();
    }

    // 6. Grandstand & Outer Track Perimeter Soft Rebound + 3s Out-of-Bounds Auto-Reset
    if (Math.abs(st.lx) <= 17.6 && Math.abs(st.lz) >= 14.35 && st.y < 5.2) {
      // Soft bounce off grandstand front retaining walls outside the running track
      st.lz = Math.sign(st.lz) * 14.35;
      st.vz = -st.vz * 0.52;
    }

    if (Math.abs(st.lx) > TRACK_OUTER_HALF_W) {
      st.lx = Math.sign(st.lx) * TRACK_OUTER_HALF_W;
      st.vx = -st.vx * 0.55;
    }
    if (Math.abs(st.lz) > TRACK_OUTER_HALF_D) {
      st.lz = Math.sign(st.lz) * TRACK_OUTER_HALF_D;
      st.vz = -st.vz * 0.55;
    }

    const isOutSidePitch =
      !insideWestMouth &&
      !insideEastMouth &&
      (Math.abs(st.lx) > PITCH_HALF_W + 0.5 || Math.abs(st.lz) > PITCH_HALF_D + 0.5);

    if (isOutSidePitch && st.resetBallAt === 0 && now >= st.goalLockUntil) {
      st.outOfBoundsTimer += dt;
      if (st.outOfBoundsTimer >= 3.0) {
        st.lx = 0;
        st.y = BALL_REST_Y;
        st.lz = 0;
        st.vx = 0;
        st.vy = 0;
        st.vz = 0;
        st.outOfBoundsTimer = 0;
        publishNow();
      }
    } else if (!isOutSidePitch) {
      st.outOfBoundsTimer = 0;
    }

    // 7. Apply Ball Position, Rolling Angular Spin & Ground Indicator Rings
    if (ballGroupRef.current) {
      ballGroupRef.current.position.set(st.lx, st.y, st.lz);
    }
    if (ballSpinRef.current) {
      const groundSpeed = Math.hypot(st.vx, st.vz);
      if (groundSpeed > 0.05) {
        _rollAxis.set(st.vz, 0, -st.vx).normalize();
        const angle = (groundSpeed / BALL_RADIUS) * dt;
        _deltaQuat.setFromAxisAngle(_rollAxis, angle);
        ballSpinRef.current.quaternion.premultiply(_deltaQuat);
      }
    }
    if (shadowRef.current) {
      const lift = Math.max(0, st.y - BALL_REST_Y);
      const scale = Math.max(0.42, 1.0 - lift * 0.14);
      shadowRef.current.position.set(st.lx, TURF_Y + 0.008, st.lz);
      shadowRef.current.scale.setScalar(scale);
    }
    const nearBallNow =
      gamePhase === 'playing' &&
      !isFlying &&
      !isSeated &&
      dist3D <= SHOOT_RADIUS;

    if (haloRingRef.current) {
      haloRingRef.current.position.set(st.lx, TURF_Y + 0.011, st.lz);
    }
    if (kickRingRef.current) {
      kickRingRef.current.visible = nearBallNow;
      if (nearBallNow) {
        const pulse = 1 + Math.sin(nowPerf * 0.008) * 0.06;
        kickRingRef.current.position.set(st.lx, TURF_Y + 0.014, st.lz);
        kickRingRef.current.scale.setScalar(pulse);
      }
    }

    // 8. Shot Glowing Trail (0.5s emission)
    const dots = trailDotsRef.current;
    if (nowPerf < trailActiveUntilRef.current) {
      trailSpawnAccumRef.current += dt;
      if (trailSpawnAccumRef.current >= 0.022) {
        trailSpawnAccumRef.current = 0;
        const idx = trailCursorRef.current % TRAIL_COUNT;
        trailCursorRef.current++;
        dots[idx].active = true;
        dots[idx].x = st.lx;
        dots[idx].y = st.y;
        dots[idx].z = st.lz;
        dots[idx].age = 0;
      }
    }
    if (trailInstancedRef.current) {
      let dirtyTrail = false;
      for (let i = 0; i < TRAIL_COUNT; i++) {
        const d = dots[i];
        if (!d.active) continue;
        dirtyTrail = true;
        d.age += dt;
        if (d.age >= d.maxAge) {
          d.active = false;
          _dummyObj.position.set(0, -20, 0);
          _dummyObj.scale.setScalar(0.001);
        } else {
          const t = 1 - d.age / d.maxAge;
          _dummyObj.position.set(d.x, d.y, d.z);
          _dummyObj.scale.setScalar(0.35 + t * 0.85);
        }
        _dummyObj.rotation.set(0, 0, 0);
        _dummyObj.updateMatrix();
        trailInstancedRef.current.setMatrixAt(i, _dummyObj.matrix);
      }
      if (dirtyTrail) {
        trailInstancedRef.current.instanceMatrix.needsUpdate = true;
      }
    }

    // 9. Goal Confetti Particles
    if (confettiInstancedRef.current) {
      const pieces = confettiPiecesRef.current;
      let dirtyConfetti = false;
      for (let i = 0; i < CONFETTI_COUNT; i++) {
        const p = pieces[i];
        if (!p.active) continue;
        dirtyConfetti = true;
        p.age += dt;
        if (p.age >= p.maxAge) {
          p.active = false;
          _dummyObj.position.set(0, -20, 0);
          _dummyObj.scale.setScalar(0.001);
        } else {
          p.vy -= 9.8 * dt;
          p.vx *= Math.exp(-0.9 * dt);
          p.vz *= Math.exp(-0.9 * dt);
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
          if (p.y < TURF_Y + 0.04) {
            p.y = TURF_Y + 0.04;
            p.vy = Math.abs(p.vy) * 0.25;
            p.vx *= 0.7;
            p.vz *= 0.7;
          }
          p.rx += p.vrx * dt;
          p.ry += p.vry * dt;
          const fade = Math.min(1, (1 - p.age / p.maxAge) * 2.5);
          _dummyObj.position.set(p.x, p.y, p.z);
          _dummyObj.rotation.set(p.rx, p.ry, p.rz);
          _dummyObj.scale.setScalar(fade);
        }
        _dummyObj.updateMatrix();
        confettiInstancedRef.current.setMatrixAt(i, _dummyObj.matrix);
      }
      if (dirtyConfetti) {
        confettiInstancedRef.current.instanceMatrix.needsUpdate = true;
      }
    }

    // 10. Notify HUD when stadium presence, nearBall, scores, or goal banner state changes
    const inStadium = Math.abs(plx) <= 24.5 && Math.abs(plz) <= 20.5;
    const bannerActive =
      inStadium && st.lastGoal && now - st.lastGoal.at < 3500 ? st.lastGoal : null;
    const activeGoalId = bannerActive?.id ?? null;

    const prevHud = hudEmitRef.current;
    if (
      prevHud.inStadium !== inStadium ||
      prevHud.nearBall !== nearBallNow ||
      prevHud.scoreRed !== st.scoreRed ||
      prevHud.scoreBlue !== st.scoreBlue ||
      prevHud.lastTouchName !== st.lastTouchName ||
      prevHud.goalId !== activeGoalId
    ) {
      prevHud.inStadium = inStadium;
      prevHud.nearBall = nearBallNow;
      prevHud.scoreRed = st.scoreRed;
      prevHud.scoreBlue = st.scoreBlue;
      prevHud.lastTouchName = st.lastTouchName;
      prevHud.goalId = activeGoalId;
      prevHud.lastEmitMs = nowPerf;
      onFootballHUDChange({
        inStadium,
        nearBall: nearBallNow,
        scoreRed: st.scoreRed,
        scoreBlue: st.scoreBlue,
        lastTouchName: st.lastTouchName,
        goalBanner: bannerActive,
      });
    }
  });

  return (
    <group position={[STADIUM_CENTER_X, 0, STADIUM_CENTER_Z]} name="stadium-football-minigame">
      {/* WEST GOAL — LƯỚI ĐỎ (local x = -15.2) */}
      <group position={[-GOAL_LINE_X, 0, 0]}>
        {/* Front posts & crossbar */}
        <mesh position={[0, GOAL_HEIGHT / 2, -GOAL_HALF_Z]} castShadow={castShad}>
          <cylinderGeometry args={[0.065, 0.065, GOAL_HEIGHT, 10]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.35} metalness={0.4} />
        </mesh>
        <mesh position={[0, GOAL_HEIGHT / 2, GOAL_HALF_Z]} castShadow={castShad}>
          <cylinderGeometry args={[0.065, 0.065, GOAL_HEIGHT, 10]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.35} metalness={0.4} />
        </mesh>
        <mesh position={[0, GOAL_HEIGHT, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow={castShad}>
          <cylinderGeometry args={[0.065, 0.065, GOAL_HALF_Z * 2 + 0.12, 10]} />
          <meshStandardMaterial color="#ef4444" roughness={0.38} metalness={0.35} />
        </mesh>

        {/* Back support frame */}
        <mesh position={[-GOAL_NET_DEPTH, GOAL_HEIGHT / 2, -GOAL_HALF_Z]}>
          <cylinderGeometry args={[0.045, 0.045, GOAL_HEIGHT, 8]} />
          <meshStandardMaterial color="#dc2626" roughness={0.45} metalness={0.3} />
        </mesh>
        <mesh position={[-GOAL_NET_DEPTH, GOAL_HEIGHT / 2, GOAL_HALF_Z]}>
          <cylinderGeometry args={[0.045, 0.045, GOAL_HEIGHT, 8]} />
          <meshStandardMaterial color="#dc2626" roughness={0.45} metalness={0.3} />
        </mesh>
        <mesh position={[-GOAL_NET_DEPTH / 2, GOAL_HEIGHT, -GOAL_HALF_Z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.04, 0.04, GOAL_NET_DEPTH, 8]} />
          <meshStandardMaterial color="#dc2626" roughness={0.45} metalness={0.3} />
        </mesh>
        <mesh position={[-GOAL_NET_DEPTH / 2, GOAL_HEIGHT, GOAL_HALF_Z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.04, 0.04, GOAL_NET_DEPTH, 8]} />
          <meshStandardMaterial color="#dc2626" roughness={0.45} metalness={0.3} />
        </mesh>
        <mesh position={[-GOAL_NET_DEPTH, GOAL_HEIGHT, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.04, 0.04, GOAL_HALF_Z * 2, 8]} />
          <meshStandardMaterial color="#dc2626" roughness={0.45} metalness={0.3} />
        </mesh>

        {/* Semi-transparent Goal Net */}
        <mesh position={[-GOAL_NET_DEPTH, GOAL_HEIGHT / 2, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[GOAL_HALF_Z * 2, GOAL_HEIGHT]} />
          <meshStandardMaterial map={netRedTex} transparent depthWrite={false} side={THREE.DoubleSide} roughness={0.8} />
        </mesh>
        <mesh position={[-GOAL_NET_DEPTH / 2, GOAL_HEIGHT / 2, -GOAL_HALF_Z]}>
          <planeGeometry args={[GOAL_NET_DEPTH, GOAL_HEIGHT]} />
          <meshStandardMaterial map={netRedTex} transparent depthWrite={false} side={THREE.DoubleSide} roughness={0.8} />
        </mesh>
        <mesh position={[-GOAL_NET_DEPTH / 2, GOAL_HEIGHT / 2, GOAL_HALF_Z]}>
          <planeGeometry args={[GOAL_NET_DEPTH, GOAL_HEIGHT]} />
          <meshStandardMaterial map={netRedTex} transparent depthWrite={false} side={THREE.DoubleSide} roughness={0.8} />
        </mesh>
        <mesh position={[-GOAL_NET_DEPTH / 2, GOAL_HEIGHT, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[GOAL_NET_DEPTH, GOAL_HALF_Z * 2]} />
          <meshStandardMaterial map={netRedTex} transparent depthWrite={false} side={THREE.DoubleSide} roughness={0.8} />
        </mesh>

        {/* Header Label */}
        <mesh position={[0.05, GOAL_HEIGHT + 0.34, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[2.2, 0.42]} />
          <meshBasicMaterial map={headerRedTex} />
        </mesh>
      </group>

      {/* EAST GOAL — LƯỚI XANH (local x = +15.2) */}
      <group position={[GOAL_LINE_X, 0, 0]}>
        <mesh position={[0, GOAL_HEIGHT / 2, -GOAL_HALF_Z]} castShadow={castShad}>
          <cylinderGeometry args={[0.065, 0.065, GOAL_HEIGHT, 10]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.35} metalness={0.4} />
        </mesh>
        <mesh position={[0, GOAL_HEIGHT / 2, GOAL_HALF_Z]} castShadow={castShad}>
          <cylinderGeometry args={[0.065, 0.065, GOAL_HEIGHT, 10]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.35} metalness={0.4} />
        </mesh>
        <mesh position={[0, GOAL_HEIGHT, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow={castShad}>
          <cylinderGeometry args={[0.065, 0.065, GOAL_HALF_Z * 2 + 0.12, 10]} />
          <meshStandardMaterial color="#2563eb" roughness={0.38} metalness={0.35} />
        </mesh>

        {/* Back support frame */}
        <mesh position={[GOAL_NET_DEPTH, GOAL_HEIGHT / 2, -GOAL_HALF_Z]}>
          <cylinderGeometry args={[0.045, 0.045, GOAL_HEIGHT, 8]} />
          <meshStandardMaterial color="#1d4ed8" roughness={0.45} metalness={0.3} />
        </mesh>
        <mesh position={[GOAL_NET_DEPTH, GOAL_HEIGHT / 2, GOAL_HALF_Z]}>
          <cylinderGeometry args={[0.045, 0.045, GOAL_HEIGHT, 8]} />
          <meshStandardMaterial color="#1d4ed8" roughness={0.45} metalness={0.3} />
        </mesh>
        <mesh position={[GOAL_NET_DEPTH / 2, GOAL_HEIGHT, -GOAL_HALF_Z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.04, 0.04, GOAL_NET_DEPTH, 8]} />
          <meshStandardMaterial color="#1d4ed8" roughness={0.45} metalness={0.3} />
        </mesh>
        <mesh position={[GOAL_NET_DEPTH / 2, GOAL_HEIGHT, GOAL_HALF_Z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.04, 0.04, GOAL_NET_DEPTH, 8]} />
          <meshStandardMaterial color="#1d4ed8" roughness={0.45} metalness={0.3} />
        </mesh>
        <mesh position={[GOAL_NET_DEPTH, GOAL_HEIGHT, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.04, 0.04, GOAL_HALF_Z * 2, 8]} />
          <meshStandardMaterial color="#1d4ed8" roughness={0.45} metalness={0.3} />
        </mesh>

        {/* Semi-transparent Goal Net */}
        <mesh position={[GOAL_NET_DEPTH, GOAL_HEIGHT / 2, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[GOAL_HALF_Z * 2, GOAL_HEIGHT]} />
          <meshStandardMaterial map={netBlueTex} transparent depthWrite={false} side={THREE.DoubleSide} roughness={0.8} />
        </mesh>
        <mesh position={[GOAL_NET_DEPTH / 2, GOAL_HEIGHT / 2, -GOAL_HALF_Z]}>
          <planeGeometry args={[GOAL_NET_DEPTH, GOAL_HEIGHT]} />
          <meshStandardMaterial map={netBlueTex} transparent depthWrite={false} side={THREE.DoubleSide} roughness={0.8} />
        </mesh>
        <mesh position={[GOAL_NET_DEPTH / 2, GOAL_HEIGHT / 2, GOAL_HALF_Z]}>
          <planeGeometry args={[GOAL_NET_DEPTH, GOAL_HEIGHT]} />
          <meshStandardMaterial map={netBlueTex} transparent depthWrite={false} side={THREE.DoubleSide} roughness={0.8} />
        </mesh>
        <mesh position={[GOAL_NET_DEPTH / 2, GOAL_HEIGHT, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[GOAL_NET_DEPTH, GOAL_HALF_Z * 2]} />
          <meshStandardMaterial map={netBlueTex} transparent depthWrite={false} side={THREE.DoubleSide} roughness={0.8} />
        </mesh>

        {/* Header Label */}
        <mesh position={[-0.05, GOAL_HEIGHT + 0.34, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[2.2, 0.42]} />
          <meshBasicMaterial map={headerBlueTex} />
        </mesh>
      </group>

      {/* 3D LED SCOREBOARD ABOVE NORTH GRANDSTAND */}
      <group position={[0, 11.25, -16.15]}>
        {/* Steel mounting pillars resting cleanly onto North grandstand canopy */}
        <mesh position={[-3.3, -1.8, -0.15]}>
          <boxGeometry args={[0.24, 3.6, 0.24]} />
          <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.65} />
        </mesh>
        <mesh position={[3.3, -1.8, -0.15]}>
          <boxGeometry args={[0.24, 3.6, 0.24]} />
          <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.65} />
        </mesh>
        {/* Cabinet backing */}
        <mesh castShadow={castShad}>
          <boxGeometry args={[9.4, 3.05, 0.36]} />
          <meshStandardMaterial color="#0f172a" roughness={0.45} metalness={0.55} />
        </mesh>
        {/* Front LED screen facing pitch (+Z) */}
        <mesh position={[0, 0, 0.19]}>
          <planeGeometry args={[9.1, 2.82]} />
          <meshBasicMaterial map={scoreboardRes.tex} />
        </mesh>
        {/* Rear screen visible from KTX behind North stand */}
        <mesh position={[0, 0, -0.19]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[9.1, 2.82]} />
          <meshBasicMaterial map={scoreboardRes.tex} />
        </mesh>
      </group>

      {/* TURF GROUND SHADOW & KICK RADIUS RING */}
      <mesh
        ref={shadowRef}
        position={[0, TURF_Y + 0.008, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        userData={{ noShadow: true }}
      >
        <circleGeometry args={[BALL_RADIUS * 1.15, 20]} />
        <meshBasicMaterial color="#052e16" transparent opacity={0.42} depthWrite={false} />
      </mesh>

      <mesh
        ref={haloRingRef}
        position={[0, TURF_Y + 0.011, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        userData={{ noShadow: true }}
      >
        <ringGeometry args={[BALL_RADIUS * 1.18, BALL_RADIUS * 1.42, 28]} />
        <meshBasicMaterial color="#fde047" transparent opacity={0.65} depthWrite={false} />
      </mesh>

      <mesh
        ref={kickRingRef}
        position={[0, TURF_Y + 0.014, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        visible={false}
        userData={{ noShadow: true }}
      >
        <ringGeometry args={[0.72, 0.92, 32]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.85} depthWrite={false} />
      </mesh>

      {/* 3D SOCCER BALL */}
      <group ref={ballGroupRef} position={[0, BALL_REST_Y, 0]}>
        <mesh ref={ballSpinRef} castShadow={castShad} receiveShadow={castShad}>
          <sphereGeometry args={[BALL_RADIUS, 24, 18]} />
          <meshStandardMaterial
            map={ballTex}
            roughness={0.42}
            metalness={0.05}
            emissive="#fef08a"
            emissiveIntensity={0.08}
          />
        </mesh>
      </group>

      {/* 0.5s POWER SHOT GLOW TRAIL */}
      <instancedMesh
        ref={trailInstancedRef}
        args={[undefined, undefined, TRAIL_COUNT]}
        frustumCulled={false}
        userData={{ noShadow: true }}
      >
        <sphereGeometry args={[0.17, 10, 8]} />
        <meshBasicMaterial
          color="#fbbf24"
          transparent
          opacity={0.58}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </instancedMesh>

      {/* GOAL CELEBRATION CONFETTI BURST */}
      <instancedMesh
        ref={confettiInstancedRef}
        args={[undefined, undefined, CONFETTI_COUNT]}
        frustumCulled={false}
        userData={{ noShadow: true }}
      >
        <planeGeometry args={[0.18, 0.1]} />
        <meshBasicMaterial side={THREE.DoubleSide} />
      </instancedMesh>
    </group>
  );
}
