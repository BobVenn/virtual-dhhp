import { MutableRefObject, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { WORLD_FLOOR_H, WORLD_PLINTH_H } from '../../data/inWorldBuildings';
import { QualityPreset } from '../../types/campus';
import {
  createChatBubbleTexture,
  createEmoteBubbleTexture,
} from '../../utils/canvasSprites';
import { isCampusSphereVisible } from '../../utils/campusCulling';
import { isCampusSphereVisible } from '../../utils/campusCulling';

export const SECRET_COUPLE_GDQP_ID = 'secret-couple-gdqp-f2';
export const SECRET_COUPLE_SVD_ID = 'secret-couple-svd-top';
export const COUPLE_OCCUPIED_SEAT_ID = 'svd-south-t5-s20-interact';

interface CampusDatingCouplesProps {
  quality: QualityPreset;
  playerPosRef: MutableRefObject<THREE.Vector3>;
  onDiscoverCouple?: (coupleId: string, label: string) => void;
}

interface CoupleDialogueStep {
  speaker: 'boy' | 'girl';
  text: string;
}

interface DatingCoupleSpec {
  id: string;
  label: string;
  mode: 'standing' | 'seated';
  bubbleAnchor: [number, number, number];
  heartAnchor: [number, number, number];
  boyPos: [number, number, number];
  girlPos: [number, number, number];
  boyYaw: number;
  girlYaw: number;
  boyShirt: string;
  boyPants: string;
  girlShirt: string;
  girlPants: string;
  maxVisibleDist: number;
  surpriseDist: number;
  lines: CoupleDialogueStep[];
  surpriseLine: CoupleDialogueStep;
}

// Verified exact world coordinates:
// 1) GDQP&AN (bld-gdqp-gd) Tầng 2 Hành lang phía Nam (matching image_7754a27f.png)
// 2) SVĐ Khán đài Nam — Hàng ghế trên cùng Bậc 6 (tierIdx=5, matching image_07e61761.png)
const GDQP_F2_Y = WORLD_PLINTH_H + WORLD_FLOOR_H;

const COUPLE_SPECS: DatingCoupleSpec[] = [
  {
    id: SECRET_COUPLE_GDQP_ID,
    label: 'Cặp đôi hẹn hò lén lút ở Hành lang Tầng 2 GDQP&AN',
    mode: 'standing',
    boyPos: [92.0, GDQP_F2_Y, -19.0],
    girlPos: [91.5, GDQP_F2_Y, -18.5],
    boyYaw: Math.atan2(91.5 - 92.0, -18.5 - -19.0),
    girlYaw: Math.atan2(92.0 - 91.5, -19.0 - -18.5),
    bubbleAnchor: [91.75, GDQP_F2_Y + 2.4, -18.75],
    heartAnchor: [91.75, GDQP_F2_Y + 1.82, -18.75],
    boyShirt: '#4d6b3c',
    boyPants: '#384e2b',
    girlShirt: '#557542',
    girlPants: '#384e2b',
    maxVisibleDist: 56,
    surpriseDist: 3.25,
    lines: [
      {
        speaker: 'boy',
        text: 'Suỵt đứng nép vào đây nha, thầy kiểm tra nội vụ đi ngang bây giờ!',
      },
      {
        speaker: 'girl',
        text: 'Học kỳ quân sự mệt thật mà trốn lên hành lang tầng 2 gặp cậu vui ghê.',
      },
      {
        speaker: 'boy',
        text: 'Tối nay gác xong tớ mang sữa chua căng tin qua cầu thang cho cậu nhé!',
      },
      {
        speaker: 'girl',
        text: 'Nhỏ tiếng thôi kẻo mấy đứa tiểu đội bên cạnh nghe thấy lại trêu cả tuần!',
      },
    ],
    surpriseLine: {
      speaker: 'boy',
      text: 'Ơ kìa có bạn lên tầng 2 kìa!! Mau đứng nghiêm giả vờ bàn điều lệnh nhanh!',
    },
  },
  {
    id: SECRET_COUPLE_SVD_ID,
    label: 'Cặp đôi hẹn hò hàng ghế trên cùng Khán đài Sân vận động',
    mode: 'seated',
    boyPos: [-22.26, 4.3, -51.68],
    girlPos: [-21.62, 4.3, -51.68],
    boyYaw: Math.PI - 0.18,
    girlYaw: Math.PI + 0.18,
    bubbleAnchor: [-21.94, 6.58, -51.68],
    heartAnchor: [-21.94, 6.02, -51.68],
    boyShirt: '#1d4ed8',
    boyPants: '#1e293b',
    girlShirt: '#0ea5e9',
    girlPants: '#334155',
    maxVisibleDist: 76,
    surpriseDist: 3.35,
    lines: [
      {
        speaker: 'girl',
        text: 'Ngồi tít hàng ghế cuối này gió mát thật, ngắm trọn cả sân vận động luôn!',
      },
      {
        speaker: 'boy',
        text: 'Đố ai dưới sân cỏ để ý thấy tụi mình đang ngồi tâm sự tít trên này đấy!',
      },
      {
        speaker: 'girl',
        text: 'Tí nữa xem đá bóng xong mình ra cổng B ăn bánh đa cua vỉa hè nha?',
      },
      {
        speaker: 'boy',
        text: 'Chốt luôn! Ngồi đây với cậu bình yên chẳng muốn xuống chút nào...',
      },
    ],
    surpriseLine: {
      speaker: 'girl',
      text: 'Á bị phát hiện rồi!! Chào bạn nha, ghế bên cạnh còn trống ngồi hóng gió chung nè!',
    },
  },
];

interface CoupleSharedGeoMat {
  legGeo: THREE.CapsuleGeometry;
  thighGeo: THREE.CapsuleGeometry;
  shinGeo: THREE.CapsuleGeometry;
  shoeGeo: THREE.BoxGeometry;
  torsoGeo: THREE.CapsuleGeometry;
  collarGeo: THREE.CylinderGeometry;
  armGeo: THREE.CapsuleGeometry;
  handGeo: THREE.SphereGeometry;
  neckGeo: THREE.CylinderGeometry;
  headGeo: THREE.SphereGeometry;
  eyeGeo: THREE.SphereGeometry;
  hairCapGeo: THREE.SphereGeometry;
  hairBackGeo: THREE.BoxGeometry;
  ponytailGeo: THREE.CapsuleGeometry;
  hairTieGeo: THREE.TorusGeometry;
  shoeMat: THREE.MeshStandardMaterial;
  collarMat: THREE.MeshStandardMaterial;
  eyeMat: THREE.MeshStandardMaterial;
  skinMat: THREE.MeshStandardMaterial;
  hairMat: THREE.MeshStandardMaterial;
  tieMat: THREE.MeshStandardMaterial;
  heartTex: THREE.CanvasTexture;
}

function createCoupleShared(): CoupleSharedGeoMat {
  return {
    legGeo: new THREE.CapsuleGeometry(0.085, 0.44, 4, 8),
    thighGeo: new THREE.CapsuleGeometry(0.082, 0.18, 4, 8),
    shinGeo: new THREE.CapsuleGeometry(0.074, 0.21, 4, 8),
    shoeGeo: new THREE.BoxGeometry(0.14, 0.1, 0.22),
    torsoGeo: new THREE.CapsuleGeometry(0.2, 0.34, 4, 10),
    collarGeo: new THREE.CylinderGeometry(0.115, 0.135, 0.08, 10),
    armGeo: new THREE.CapsuleGeometry(0.064, 0.32, 4, 8),
    handGeo: new THREE.SphereGeometry(0.064, 8, 8),
    neckGeo: new THREE.CylinderGeometry(0.06, 0.07, 0.11, 8),
    headGeo: new THREE.SphereGeometry(0.17, 12, 10),
    eyeGeo: new THREE.SphereGeometry(0.02, 6, 6),
    hairCapGeo: new THREE.SphereGeometry(
      0.174,
      12,
      8,
      0,
      Math.PI * 2,
      0,
      Math.PI * 0.6
    ),
    hairBackGeo: new THREE.BoxGeometry(0.23, 0.15, 0.07),
    ponytailGeo: new THREE.CapsuleGeometry(0.048, 0.2, 4, 8),
    hairTieGeo: new THREE.TorusGeometry(0.042, 0.014, 6, 12),
    shoeMat: new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.6 }),
    collarMat: new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.7 }),
    eyeMat: new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.3 }),
    skinMat: new THREE.MeshStandardMaterial({ color: '#f3cfb3', roughness: 0.64 }),
    hairMat: new THREE.MeshStandardMaterial({ color: '#1e1b18', roughness: 0.85 }),
    tieMat: new THREE.MeshStandardMaterial({ color: '#e11d48', roughness: 0.45 }),
    heartTex: createEmoteBubbleTexture('heart'),
  };
}

interface CoupleCharacterProps {
  position: [number, number, number];
  baseYaw: number;
  isFemale: boolean;
  isSeated: boolean;
  shirtColor: string;
  pantsColor: string;
  shared: CoupleSharedGeoMat;
  castShad: boolean;
  bodyRef: MutableRefObject<THREE.Group | null>;
  headRef: MutableRefObject<THREE.Group | null>;
}

function CoupleCharacter({
  position,
  baseYaw,
  isFemale,
  isSeated,
  shirtColor,
  pantsColor,
  shared,
  castShad,
  bodyRef,
  headRef,
}: CoupleCharacterProps) {
  const mats = useMemo(
    () => ({
      shirt: new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.76 }),
      pants: new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.84 }),
    }),
    [pantsColor, shirtColor]
  );

  useEffect(() => {
    return () => {
      mats.shirt.dispose();
      mats.pants.dispose();
    };
  }, [mats]);

  const armRotX = isSeated ? -0.52 : -0.14;
  const bodyY = isSeated ? -0.245 : 0;
  const torsoZ = isSeated ? -0.02 : 0;
  const torsoRotX = isSeated ? -0.06 : 0;

  return (
    <group position={position} userData={{ noCastShadow: !castShad }}>
      <group ref={bodyRef} position={[0, bodyY, 0]} rotation={[0, baseYaw, 0]}>
        {isSeated ? (
          <>
            {/* Seated Left Leg: thigh resting horizontally on chair pan + bent knee with shin & shoe down to tier step */}
            <group position={[-0.115, 0.72, -0.01]}>
              <mesh
                position={[0, 0, 0.12]}
                rotation={[Math.PI / 2, 0, 0]}
                geometry={shared.thighGeo}
                material={mats.pants}
                castShadow={castShad}
              />
              <mesh
                position={[0, -0.19, 0.26]}
                rotation={[0.08, 0, 0]}
                geometry={shared.shinGeo}
                material={mats.pants}
                castShadow={castShad}
              />
              <mesh
                position={[0, -0.415, 0.31]}
                geometry={shared.shoeGeo}
                material={shared.shoeMat}
              />
            </group>

            {/* Seated Right Leg */}
            <group position={[0.115, 0.72, -0.01]}>
              <mesh
                position={[0, 0, 0.12]}
                rotation={[Math.PI / 2, 0, 0]}
                geometry={shared.thighGeo}
                material={mats.pants}
                castShadow={castShad}
              />
              <mesh
                position={[0, -0.19, 0.26]}
                rotation={[0.08, 0, 0]}
                geometry={shared.shinGeo}
                material={mats.pants}
                castShadow={castShad}
              />
              <mesh
                position={[0, -0.415, 0.31]}
                geometry={shared.shoeGeo}
                material={shared.shoeMat}
              />
            </group>
          </>
        ) : (
          <>
            {/* Standing Left Leg */}
            <group position={[-0.125, 0.72, 0]}>
              <mesh
                position={[0, -0.32, 0]}
                geometry={shared.legGeo}
                material={mats.pants}
                castShadow={castShad}
              />
              <mesh
                position={[0, -0.66, 0.04]}
                geometry={shared.shoeGeo}
                material={shared.shoeMat}
              />
            </group>

            {/* Standing Right Leg */}
            <group position={[0.125, 0.72, 0]}>
              <mesh
                position={[0, -0.32, 0]}
                geometry={shared.legGeo}
                material={mats.pants}
                castShadow={castShad}
              />
              <mesh
                position={[0, -0.66, 0.04]}
                geometry={shared.shoeGeo}
                material={shared.shoeMat}
              />
            </group>
          </>
        )}

        {/* Torso */}
        <mesh
          position={[0, 1.05, torsoZ]}
          rotation={[torsoRotX, 0, 0]}
          scale={isFemale ? [1.06, 0.98, 0.7] : [1.15, 1.0, 0.72]}
          geometry={shared.torsoGeo}
          material={mats.shirt}
          castShadow={castShad}
        />
        <mesh
          position={[0, 1.36, torsoZ + 0.02]}
          geometry={shared.collarGeo}
          material={shared.collarMat}
        />

        {/* Left Arm */}
        <group position={[-0.28, 1.29, 0]} rotation={[armRotX, 0, 0.06]}>
          <mesh
            position={[0, -0.21, 0]}
            geometry={shared.armGeo}
            material={mats.shirt}
            castShadow={castShad}
          />
          <mesh
            position={[0, -0.44, 0]}
            geometry={shared.handGeo}
            material={shared.skinMat}
          />
        </group>

        {/* Right Arm */}
        <group position={[0.28, 1.29, 0]} rotation={[armRotX, 0, -0.06]}>
          <mesh
            position={[0, -0.21, 0]}
            geometry={shared.armGeo}
            material={mats.shirt}
            castShadow={castShad}
          />
          <mesh
            position={[0, -0.44, 0]}
            geometry={shared.handGeo}
            material={shared.skinMat}
          />
        </group>

        {/* Neck & Head */}
        <mesh
          position={[0, 1.43, 0]}
          geometry={shared.neckGeo}
          material={shared.skinMat}
        />
        <group ref={headRef} position={[0, 1.61, 0]}>
          <mesh
            geometry={shared.headGeo}
            material={shared.skinMat}
            castShadow={castShad}
          />
          <mesh
            position={[-0.06, 0.01, 0.15]}
            geometry={shared.eyeGeo}
            material={shared.eyeMat}
          />
          <mesh
            position={[0.06, 0.01, 0.15]}
            geometry={shared.eyeGeo}
            material={shared.eyeMat}
          />
          <mesh
            position={[0, 0.05, -0.02]}
            scale={[1.04, 0.94, 1.06]}
            geometry={shared.hairCapGeo}
            material={shared.hairMat}
          />
          <mesh
            position={[0, 0.01, -0.14]}
            geometry={shared.hairBackGeo}
            material={shared.hairMat}
          />
          {isFemale && (
            <group position={[0, 0.02, -0.17]}>
              <mesh
                rotation={[Math.PI / 2, 0, 0]}
                geometry={shared.hairTieGeo}
                material={shared.tieMat}
              />
              <mesh
                position={[0, -0.13, -0.04]}
                rotation={[0.35, 0, 0]}
                geometry={shared.ponytailGeo}
                material={shared.hairMat}
              />
            </group>
          )}
        </group>
      </group>
    </group>
  );
}

function DatingCoupleActor({
  spec,
  shared,
  castShad,
  playerPosRef,
  onDiscoverCouple,
}: {
  spec: DatingCoupleSpec;
  shared: CoupleSharedGeoMat;
  castShad: boolean;
  playerPosRef: MutableRefObject<THREE.Vector3>;
  onDiscoverCouple?: (coupleId: string, label: string) => void;
}) {
  const rootRef = useRef<THREE.Group | null>(null);
  const rootRef = useRef<THREE.Group | null>(null);
  const boyBodyRef = useRef<THREE.Group | null>(null);
  const girlBodyRef = useRef<THREE.Group | null>(null);
  const boyHeadRef = useRef<THREE.Group | null>(null);
  const girlHeadRef = useRef<THREE.Group | null>(null);
  const bubbleSpriteRef = useRef<THREE.Sprite | null>(null);
  const heartSpriteRef = useRef<THREE.Sprite | null>(null);

  const [lineIdx, setLineIdx] = useState(0);
  const [isSurprised, setIsSurprised] = useState(false);
  const [isNearBubbleRange, setIsNearBubbleRange] = useState(false);
  const surprisedRef = useRef(false);
  const nearBubbleRef = useRef(false);
  const discoveredFiredRef = useRef(false);
  const frameThrottleRef = useRef(0);

  // Lazy-allocate speech bubble CanvasTextures only when player walks near this couple
  const bubbleTextures = useMemo(() => {
    if (!isNearBubbleRange) return null;
    const lineTexs = spec.lines.map((l) =>
      createChatBubbleTexture(l.text, '#ec4899')
    );
    const surpriseTex = createChatBubbleTexture(
      spec.surpriseLine.text,
      '#e11d48'
    );
    return { lineTexs, surpriseTex };
  }, [isNearBubbleRange, spec.lines, spec.surpriseLine.text]);

  useEffect(() => {
    if (!bubbleTextures) return;
    return () => {
      bubbleTextures.lineTexs.forEach((t) => t.dispose());
      bubbleTextures.surpriseTex.dispose();
    };
  }, [bubbleTextures]);

  useEffect(() => {
    if (!isNearBubbleRange) return;
    const timer = window.setInterval(() => {
      setLineIdx((prev) => (prev + 1) % spec.lines.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [isNearBubbleRange, spec.lines.length]);

  const activeSpeaker = isSurprised
    ? spec.surpriseLine.speaker
    : spec.lines[lineIdx]?.speaker ?? 'boy';
  const activeTexture = bubbleTextures
    ? isSurprised
      ? bubbleTextures.surpriseTex
      : bubbleTextures.lineTexs[lineIdx] ?? bubbleTextures.lineTexs[0]
    : null;

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = clock.getElapsedTime();

    const p = playerPosRef.current;
    const cx = spec.bubbleAnchor[0];
    const cy = spec.boyPos[1];
    const cz = spec.bubbleAnchor[2];

    const dx = p.x - cx;
    const dy = p.y - cy;
    const dz = p.z - cz;
    const dist3D = Math.sqrt(dx * dx + dy * dy + dz * dz);

    // Throttled proximity check (~10Hz) so React state updates only on boundary cross
    frameThrottleRef.current = (frameThrottleRef.current + 1) % 6;
    if (frameThrottleRef.current === 0) {
      const withinBubbleLoad = dist3D < spec.maxVisibleDist + 6;
      if (withinBubbleLoad !== nearBubbleRef.current) {
        nearBubbleRef.current = withinBubbleLoad;
        setIsNearBubbleRange(withinBubbleLoad);
      }
      const nearNow = dist3D < spec.surpriseDist && Math.abs(dy) < 2.2;
      if (nearNow !== surprisedRef.current) {
        surprisedRef.current = nearNow;
        setIsSurprised(nearNow);
      }
      if (nearNow && !discoveredFiredRef.current) {
        discoveredFiredRef.current = true;
        onDiscoverCouple?.(spec.id, spec.label);
      }
    }

    const isVisible =
      dist3D < 16 || isCampusSphereVisible(cx, cy + 1.0, cz, 2.2, 18);
    if (rootRef.current) {
      rootRef.current.visible = isVisible;
    }
    if (!isVisible) return;

    const isVisible =
      dist3D < 16 || isCampusSphereVisible(cx, cy + 1.0, cz, 2.2, 18);
    if (rootRef.current) {
      rootRef.current.visible = isVisible;
    }
    if (!isVisible) return;

    const visibleBubble = dist3D < spec.maxVisibleDist && Boolean(activeTexture);
    if (bubbleSpriteRef.current) {
      bubbleSpriteRef.current.visible = visibleBubble;
      if (visibleBubble) {
        const speakerX =
          activeSpeaker === 'boy' ? spec.boyPos[0] : spec.girlPos[0];
        const speakerZ =
          activeSpeaker === 'boy' ? spec.boyPos[2] : spec.girlPos[2];
        bubbleSpriteRef.current.position.x = THREE.MathUtils.damp(
          bubbleSpriteRef.current.position.x,
          (speakerX + cx) * 0.5,
          8,
          dt
        );
        bubbleSpriteRef.current.position.z = THREE.MathUtils.damp(
          bubbleSpriteRef.current.position.z,
          (speakerZ + cz) * 0.5,
          8,
          dt
        );
        bubbleSpriteRef.current.position.y =
          spec.bubbleAnchor[1] + Math.sin(t * 2.2) * 0.04;
      }
    }

    if (heartSpriteRef.current) {
      const showHeart = visibleBubble && !surprisedRef.current;
      heartSpriteRef.current.visible = showHeart;
      if (showHeart) {
        heartSpriteRef.current.position.y =
          spec.heartAnchor[1] + Math.sin(t * 2.8 + 1.1) * 0.055;
      }
    }

    if (dist3D > 48) return;

    // Subtle shy head tilt / turn toward player when caught!
    if (boyHeadRef.current && girlHeadRef.current) {
      if (surprisedRef.current) {
        const lookBoy =
          Math.atan2(p.x - spec.boyPos[0], p.z - spec.boyPos[2]) - spec.boyYaw;
        const lookGirl =
          Math.atan2(p.x - spec.girlPos[0], p.z - spec.girlPos[2]) - spec.girlYaw;
        const clampYaw = (a: number) => {
          let w = a;
          while (w > Math.PI) w -= Math.PI * 2;
          while (w < -Math.PI) w += Math.PI * 2;
          return THREE.MathUtils.clamp(w, -0.85, 0.85);
        };
        boyHeadRef.current.rotation.y = THREE.MathUtils.damp(
          boyHeadRef.current.rotation.y,
          clampYaw(lookBoy),
          10,
          dt
        );
        girlHeadRef.current.rotation.y = THREE.MathUtils.damp(
          girlHeadRef.current.rotation.y,
          clampYaw(lookGirl),
          10,
          dt
        );
      } else {
        const nodBoy =
          activeSpeaker === 'boy' ? Math.sin(t * 5.2) * 0.06 : Math.sin(t * 1.8) * 0.03;
        const nodGirl =
          activeSpeaker === 'girl' ? Math.sin(t * 5.2) * 0.06 : Math.sin(t * 1.9) * 0.03;
        boyHeadRef.current.rotation.x = nodBoy;
        girlHeadRef.current.rotation.x = nodGirl;
        boyHeadRef.current.rotation.y = THREE.MathUtils.damp(
          boyHeadRef.current.rotation.y,
          Math.sin(t * 0.9) * 0.08,
          6,
          dt
        );
        girlHeadRef.current.rotation.y = THREE.MathUtils.damp(
          girlHeadRef.current.rotation.y,
          -Math.sin(t * 0.9) * 0.08,
          6,
          dt
        );
      }
    }
  });

  return (
    <group ref={rootRef} name={`dating-couple-${spec.id}`}>
      <CoupleCharacter
        position={spec.boyPos}
        baseYaw={spec.boyYaw}
        isFemale={false}
        isSeated={spec.mode === 'seated'}
        shirtColor={spec.boyShirt}
        pantsColor={spec.boyPants}
        shared={shared}
        castShad={castShad}
        bodyRef={boyBodyRef}
        headRef={boyHeadRef}
      />
      <CoupleCharacter
        position={spec.girlPos}
        baseYaw={spec.girlYaw}
        isFemale={true}
        isSeated={spec.mode === 'seated'}
        shirtColor={spec.girlShirt}
        pantsColor={spec.girlPants}
        shared={shared}
        castShad={castShad}
        bodyRef={girlBodyRef}
        headRef={girlHeadRef}
      />

      {/* Floating subtle heart icon between couple */}
      <sprite
        ref={heartSpriteRef}
        position={spec.heartAnchor}
        scale={[0.42, 0.42, 1]}
      >
        <spriteMaterial
          map={shared.heartTex}
          transparent
          depthWrite={false}
          toneMapped={false}
        />
      </sprite>

      {/* Overhead rose-pink speech bubble lazy-rendered when near */}
      {activeTexture && (
        <sprite
          ref={bubbleSpriteRef}
          position={spec.bubbleAnchor}
          scale={[2.65, 0.95, 1]}
        >
          <spriteMaterial
            map={activeTexture}
            transparent
            depthWrite={false}
            toneMapped={false}
          />
        </sprite>
      )}
    </group>
  );
}

export function CampusDatingCouples({
  quality,
  playerPosRef,
  onDiscoverCouple,
}: CampusDatingCouplesProps) {
  const shared = useMemo(() => createCoupleShared(), []);
  const castShad = quality !== 'low';

  useEffect(() => {
    return () => {
      shared.legGeo.dispose();
      shared.thighGeo.dispose();
      shared.shinGeo.dispose();
      shared.shoeGeo.dispose();
      shared.torsoGeo.dispose();
      shared.collarGeo.dispose();
      shared.armGeo.dispose();
      shared.handGeo.dispose();
      shared.neckGeo.dispose();
      shared.headGeo.dispose();
      shared.eyeGeo.dispose();
      shared.hairCapGeo.dispose();
      shared.hairBackGeo.dispose();
      shared.ponytailGeo.dispose();
      shared.hairTieGeo.dispose();
      shared.shoeMat.dispose();
      shared.collarMat.dispose();
      shared.eyeMat.dispose();
      shared.skinMat.dispose();
      shared.hairMat.dispose();
      shared.tieMat.dispose();
    };
  }, [shared]);

  return (
    <group name="campus-secret-dating-couples">
      {COUPLE_SPECS.map((spec) => (
        <DatingCoupleActor
          key={spec.id}
          spec={spec}
          shared={shared}
          castShad={castShad}
          playerPosRef={playerPosRef}
          onDiscoverCouple={onDiscoverCouple}
        />
      ))}
    </group>
  );
}
