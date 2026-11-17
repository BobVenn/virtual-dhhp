import { MutableRefObject, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  AUDITORIUM_A1_HEIGHT,
  WALKABLE_BUILDINGS,
  WORLD_CORRIDOR_DEPTH,
  WORLD_PLINTH_H,
} from '../../data/inWorldBuildings';
import { GamePhase } from '../../types/campus';
import { isCampusBoxVisible } from '../../utils/campusCulling';
import { CampusMaterialPalette, getSignMaterial } from '../../utils/materials';
import {
  getA1CrownSignTexture,
  getA1WelcomeStandeeTexture,
  getChalkboardTexture,
  getHpUniCrestTexture,
} from '../../utils/textures';
import { DetailLevel, useNearBuilding } from './BuildingLOD';
import { BuildingSign } from './BuildingSign';
import { ModelClassroomInterior } from './ModelClassroomInterior';

interface AuditoriumA1BuildingProps {
  mats: CampusMaterialPalette;
  lod: DetailLevel;
  castShad: boolean;
  gamePhase: GamePhase;
  playerPosRef: MutableRefObject<THREE.Vector3>;
}

const MAT_GRANITE_STEP = new THREE.MeshStandardMaterial({
  color: '#1e2530',
  roughness: 0.64,
  metalness: 0.08,
});
const MAT_MARBLE_LOBBY = new THREE.MeshStandardMaterial({
  color: '#ece8df',
  roughness: 0.68,
  metalness: 0.05,
});
const MAT_ACOUSTIC_WAINSCOT = new THREE.MeshStandardMaterial({
  color: '#9c6336',
  roughness: 0.62,
});
const MAT_A1_TEAL_GLASS = new THREE.MeshPhysicalMaterial({
  color: '#0e6980',
  roughness: 0.14,
  metalness: 0.25,
  transparent: true,
  opacity: 0.86,
  clearcoat: 0.85,
});
const MAT_A1_CLEAR_DOOR_GLASS = new THREE.MeshPhysicalMaterial({
  color: '#1a5f70',
  roughness: 0.12,
  metalness: 0.18,
  transparent: true,
  opacity: 0.45,
  depthWrite: false,
  clearcoat: 0.7,
});
const MAT_EAVE_SILVER = new THREE.MeshStandardMaterial({
  color: '#cbd5e1',
  roughness: 0.52,
  metalness: 0.18,
});
const MAT_TOPIARY_GREEN = new THREE.MeshStandardMaterial({
  color: '#255c2b',
  roughness: 0.86,
});
const MAT_CEILING_LIGHT = new THREE.MeshStandardMaterial({
  color: '#fffbeb',
  emissive: '#fef3c7',
  emissiveIntensity: 0.6,
  roughness: 0.3,
});

function AuditoriumHippedRoof({
  width,
  depth,
  height,
  yBase,
  material,
  trimMaterial,
  castShad,
}: {
  width: number;
  depth: number;
  height: number;
  yBase: number;
  material: THREE.Material;
  trimMaterial: THREE.Material;
  castShad: boolean;
}) {
  const geom = useMemo(() => {
    const hw = width / 2 + 0.42;
    const hd = depth / 2 + 0.42;
    const ridgeW = Math.max(0, hw - hd * 0.82);
    const ridgeD = Math.max(0, hd - hw * 0.82);
    const rx = width >= depth ? ridgeW : 0;
    const rz = depth > width ? ridgeD : 0;

    const vertices = new Float32Array([
      -hw, 0, hd, hw, 0, hd, rx, height, rz,
      -hw, 0, hd, rx, height, rz, -rx, height, -rz,
      hw, 0, hd, hw, 0, -hd, rx, height, -rz,
      hw, 0, hd, rx, height, -rz, rx, height, rz,
      hw, 0, -hd, -hw, 0, -hd, -rx, height, -rz,
      hw, 0, -hd, -rx, height, -rz, rx, height, -rz,
      -hw, 0, -hd, -hw, 0, hd, -rx, height, rz,
      -hw, 0, -hd, -rx, height, rz, -rx, height, -rz,
    ]);

    const uvs = new Float32Array(24 * 2);
    for (let i = 0; i < 24; i++) {
      uvs[i * 2] = (vertices[i * 3] + vertices[i * 3 + 2]) * 0.12;
      uvs[i * 2 + 1] = vertices[i * 3 + 1] * 0.35;
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    g.computeVertexNormals();
    return g;
  }, [width, depth, height]);

  useEffect(() => {
    return () => {
      geom.dispose();
    };
  }, [geom]);

  return (
    <group position={[0, yBase, 0]}>
      <mesh position={[0, 0.14, 0]} material={trimMaterial} castShadow={castShad}>
        <boxGeometry args={[width + 0.56, 0.28, depth + 0.56]} />
      </mesh>
      <mesh geometry={geom} material={material} position={[0, 0.28, 0]} castShadow={castShad} />
    </group>
  );
}

export function AuditoriumA1Building({
  mats,
  lod,
  castShad,
  gamePhase,
  playerPosRef,
}: AuditoriumA1BuildingProps) {
  const def = useMemo(
    () => WALKABLE_BUILDINGS.find((b) => b.id === 'bld-a1')!,
    []
  );
  const isNear32m = useNearBuilding(def.center, 34, gamePhase, playerPosRef);

  const crownSignTex = useMemo(() => getA1CrownSignTexture(), []);
  const crestTex = useMemo(() => getHpUniCrestTexture(), []);
  const standeeTex = useMemo(() => getA1WelcomeStandeeTexture(), []);
  const chalkboardTex = useMemo(
    () => (isNear32m ? getChalkboardTexture(def.boardSubject, def.boardLines) : null),
    [def.boardLines, def.boardSubject, isNear32m]
  );

  // Angled trapezoidal side teal-glass accent geometry (matching image_2860d080.png & image_8aa3af7f.png)
  const sideTrapGlassGeom = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.56, -1.25);
    shape.lineTo(0.56, -1.25);
    shape.lineTo(0.56, 1.38);
    shape.lineTo(-0.56, 0.88);
    shape.closePath();
    const g = new THREE.ShapeGeometry(shape);
    g.computeVertexNormals();
    return g;
  }, []);

  useEffect(() => {
    return () => {
      sideTrapGlassGeom.dispose();
    };
  }, [sideTrapGlassGeom]);

  const halfW = def.width / 2; // 7.2
  const halfD = def.depth / 2; // 9.6
  const corridorZMin = halfD - WORLD_CORRIDOR_DEPTH; // 7.2
  const wallH = AUDITORIUM_A1_HEIGHT; // 5.5m grand 1-story auditorium
  const topY = WORLD_PLINTH_H + wallH; // 5.74m
  const showDetailed = lod !== 'low';
  const rootRef = useRef<THREE.Group>(null);

  useFrame(() => {
    if (!rootRef.current) return;
    rootRef.current.visible = isCampusBoxVisible(
      def.center[0],
      WORLD_PLINTH_H + wallH * 0.5 + 0.8,
      def.center[1],
      halfW + 1.4,
      wallH * 0.5 + 2.4,
      halfD + 2.5,
      def.rotationY,
      def.id,
      26
    );
  });

  return (
    <group
      ref={rootRef}
      name="auditorium-a1-grand-1floor"
      position={[def.center[0], 0, def.center[1]]}
      rotation={[0, def.rotationY, 0]}
    >
      {/* 1. NỀN ĐÁ & 5 BẬC TAM CẤP ĐÁ HOA CƯƠNG ĐEN RỘNG MẶT TIỀN (z = halfD .. halfD + 1.85) */}
      <mesh
        position={[0, WORLD_PLINTH_H / 2, 0]}
        material={MAT_MARBLE_LOBBY}
        castShadow={castShad}
        receiveShadow={castShad}
      >
        <boxGeometry args={[def.width + 0.24, WORLD_PLINTH_H, def.depth + 0.24]} />
      </mesh>
      {[0, 1, 2, 3].map((sIdx) => {
        const stepH = (WORLD_PLINTH_H * (4 - sIdx)) / 4;
        const stepD = 0.44 + sIdx * 0.46;
        return (
          <mesh
            key={`a1-step-${sIdx}`}
            position={[0, stepH / 2, halfD + stepD / 2]}
            material={MAT_GRANITE_STEP}
            receiveShadow={castShad}
          >
            <boxGeometry args={[11.2, stepH, stepD]} />
          </mesh>
        );
      })}
      {/* White cheek walls flanking granite front steps */}
      {[-5.75, 5.75].map((cx, ci) => (
        <mesh
          key={`a1-cheek-${ci}`}
          position={[cx, 0.22, halfD + 0.92]}
          material={mats.stuccoWhite}
          castShadow={castShad}
        >
          <boxGeometry args={[0.36, 0.44, 1.88]} />
        </mesh>
      ))}

      {/* 2. TƯỜNG HỘI TRƯỜNG 1 TẦNG LỚN (TRẮNG HIỆN ĐẠI + CỬA SỔ CAO KHÁN PHÒNG + ỐP GỖ TIÊU ÂM) */}
      {/* Rear North Wall (-halfD) */}
      <mesh
        position={[0, WORLD_PLINTH_H + wallH / 2, -halfD + 0.09]}
        material={mats.stuccoWhite}
        castShadow={castShad}
        receiveShadow={castShad}
      >
        <boxGeometry args={[def.width, wallH, 0.18]} />
      </mesh>

      {/* Left (-X) & Right (+X) Tall 1-Story Side Walls */}
      {[-halfW + 0.09, halfW - 0.09].map((sx, sideIdx) => {
        const signDir = sideIdx === 0 ? -1 : 1;
        return (
          <group key={`a1-side-${sideIdx}`}>
            {/* Solid lower & upper wall bands */}
            <mesh
              position={[sx, WORLD_PLINTH_H + 1.15, 0]}
              material={mats.stuccoWhite}
              castShadow={castShad}
              receiveShadow={castShad}
            >
              <boxGeometry args={[0.18, 2.3, def.depth]} />
            </mesh>
            <mesh
              position={[sx, WORLD_PLINTH_H + wallH - 0.65, 0]}
              material={mats.stuccoWhite}
              castShadow={castShad}
            >
              <boxGeometry args={[0.18, 1.3, def.depth]} />
            </mesh>
            {/* Vertical pilaster columns framing high auditorium clerestory windows */}
            {[-8.4, -4.8, -1.2, 2.4, 6.0, 9.2].map((pz, pi) => (
              <mesh
                key={`pil-${pi}`}
                position={[sx + signDir * 0.06, WORLD_PLINTH_H + wallH / 2, pz]}
                material={mats.stuccoWhite}
                castShadow={castShad}
              >
                <boxGeometry args={[0.26, wallH, 0.56]} />
              </mesh>
            ))}
            {/* High teal auditorium windows along side bays */}
            {showDetailed &&
              [-6.6, -3.0, 0.6, 4.2].map((wz, wi) => (
                <mesh
                  key={`swin-${wi}`}
                  position={[sx, WORLD_PLINTH_H + 3.25, wz]}
                  material={MAT_A1_TEAL_GLASS}
                >
                  <boxGeometry args={[0.08, 1.9, 2.85]} />
                </mesh>
              ))}
            {/* Interior warm acoustic wood wainscoting */}
            {isNear32m && (
              <mesh
                position={[sx - signDir * 0.1, WORLD_PLINTH_H + 0.95, -1.1]}
                material={MAT_ACOUSTIC_WAINSCOT}
              >
                <boxGeometry args={[0.05, 1.85, 15.8]} />
              </mesh>
            )}
          </group>
        );
      })}

      {/* 3. MẶT TIỀN CHÍNH HỘI TRƯỜNG A1 (+Z SOUTH FACADE — ĐÚNG ẢNH THỰC TẾ image_2860d080 & image_8aa3af7f) */}
      {/* Outer White Front Wings (|x| = 4.05 .. 7.20) */}
      {[-1, 1].map((dir) => (
        <group key={`a1-fwing-${dir}`}>
          <mesh
            position={[dir * 5.625, WORLD_PLINTH_H + wallH / 2, (corridorZMin + halfD) / 2]}
            material={mats.stuccoWhite}
            castShadow={castShad}
            receiveShadow={castShad}
          >
            <boxGeometry args={[3.15, wallH, WORLD_CORRIDOR_DEPTH]} />
          </mesh>
          {/* Crisp square portico framing pilaster at x = ±4.18 */}
          <mesh
            position={[dir * 4.18, WORLD_PLINTH_H + wallH / 2 + 0.1, halfD + 0.08]}
            material={mats.stuccoWhite}
            castShadow={castShad}
          >
            <boxGeometry args={[0.42, wallH + 0.2, 0.34]} />
          </mesh>
          {/* Vertical teal curtain glass accent strip flanking portico pilaster (x = ±4.82) */}
          <mesh
            position={[dir * 4.82, WORLD_PLINTH_H + 2.58, halfD + 0.12]}
            material={MAT_A1_TEAL_GLASS}
          >
            <boxGeometry args={[0.82, 4.65, 0.06]} />
          </mesh>
          {/* Characteristic Angled Trapezoidal Teal-Blue Glass Side Panel (x = ±6.12) */}
          <mesh
            position={[dir * 6.12, WORLD_PLINTH_H + 3.45, halfD + 0.13]}
            scale={[dir, 1, 1]}
            geometry={sideTrapGlassGeom}
            material={MAT_A1_TEAL_GLASS}
          />
        </group>
      ))}

      {/* 2 Cột Tròn Trắng Đứng Giữa Sảnh Đón (Two Tall Round White Portico Columns at x = ±1.45) */}
      {[-1.45, 1.45].map((cx, ci) => (
        <group key={`a1-rcol-${ci}`} position={[cx, 0, halfD - 0.48]}>
          <mesh
            position={[0, WORLD_PLINTH_H + 2.48, 0]}
            material={mats.stuccoWhite}
            castShadow={castShad}
            receiveShadow={castShad}
          >
            <cylinderGeometry args={[0.26, 0.28, 4.96, 18]} />
          </mesh>
          <mesh position={[0, WORLD_PLINTH_H + 0.08, 0]} material={MAT_GRANITE_STEP}>
            <cylinderGeometry args={[0.33, 0.35, 0.16, 18]} />
          </mesh>
        </group>
      ))}

      {/* Vách kính lớn xanh ngọc phía trên mái hiên kính (Upper Teal Glass Curtain Facade) */}
      <mesh
        position={[0, WORLD_PLINTH_H + 4.38, halfD - 0.18]}
        material={MAT_A1_TEAL_GLASS}
      >
        <boxGeometry args={[8.12, 1.68, 0.1]} />
      </mesh>
      {showDetailed &&
        [-2.7, -1.35, 0, 1.35, 2.7].map((mx, mi) => (
          <mesh
            key={`a1-mul-${mi}`}
            position={[mx, WORLD_PLINTH_H + 4.38, halfD - 0.12]}
            material={mats.metalDark}
          >
            <boxGeometry args={[0.06, 1.68, 0.08]} />
          </mesh>
        ))}

      {/* Mái kính cường lực treo dây cáp che sảnh đón (Suspended Glass Awning Canopy) */}
      <group position={[0, WORLD_PLINTH_H + 3.36, halfD + 0.34]}>
        <mesh material={MAT_A1_TEAL_GLASS} castShadow={castShad}>
          <boxGeometry args={[8.4, 0.07, 1.65]} />
        </mesh>
        {[-3.8, -1.45, 1.45, 3.8].map((rx, ri) => (
          <group key={`canopy-rib-${ri}`} position={[rx, 0, 0]}>
            <mesh position={[0, -0.05, 0]} material={mats.metalDark}>
              <boxGeometry args={[0.07, 0.07, 1.68]} />
            </mesh>
            {showDetailed && (
              <mesh
                position={[0, 0.38, -0.18]}
                rotation={[-0.68, 0, 0]}
                material={mats.metalSteel}
              >
                <cylinderGeometry args={[0.02, 0.02, 1.15, 6]} />
              </mesh>
            )}
          </group>
        ))}
      </group>

      {/* Vách kính sảnh trong (z = corridorZMin = 7.2) mở rộng 3 bộ cửa kính đôi thông suốt vào Hội trường */}
      <group position={[0, WORLD_PLINTH_H, corridorZMin]}>
        {/* Transom glass band above the 3 open double doorways */}
        <mesh position={[0, 3.72, 0]} material={MAT_A1_TEAL_GLASS}>
          <boxGeometry args={[8.1, 2.48, 0.08]} />
        </mesh>
        <mesh position={[0, 2.48, 0]} material={mats.stuccoWhite}>
          <boxGeometry args={[8.14, 0.12, 0.18]} />
        </mesh>
        {/* 4 Mullion/glass piers matching colliders [-4.05..-3.45], [-2.15..-1.02], [1.02..2.15], [3.45..4.05] */}
        {[
          [-3.75, 0.6],
          [-1.585, 1.13],
          [1.585, 1.13],
          [3.75, 0.6],
        ].map(([px, pw], pi) => (
          <group key={`vest-pier-${pi}`} position={[px, 1.24, 0]}>
            <mesh material={MAT_A1_TEAL_GLASS}>
              <boxGeometry args={[pw, 2.44, 0.08]} />
            </mesh>
            <mesh position={[-pw / 2, 0, 0]} material={mats.stuccoWhite}>
              <boxGeometry args={[0.09, 2.48, 0.16]} />
            </mesh>
            <mesh position={[pw / 2, 0, 0]} material={mats.stuccoWhite}>
              <boxGeometry args={[0.09, 2.48, 0.16]} />
            </mesh>
          </group>
        ))}
        {/* Swung-open glass double door leaves inviting players straight inside */}
        {showDetailed &&
          [-2.8, 0, 2.8].map((dcx, di) => {
            const halfDoor = di === 1 ? 0.96 : 0.6;
            return (
              <group key={`a1-open-door-${di}`} position={[dcx, 1.22, 0]}>
                <mesh
                  position={[-halfDoor + 0.04, 0, -0.44]}
                  rotation={[0, -0.18, 0]}
                  material={MAT_A1_CLEAR_DOOR_GLASS}
                >
                  <boxGeometry args={[0.05, 2.38, 0.84]} />
                </mesh>
                <mesh
                  position={[halfDoor - 0.04, 0, -0.44]}
                  rotation={[0, 0.18, 0]}
                  material={MAT_A1_CLEAR_DOOR_GLASS}
                >
                  <boxGeometry args={[0.05, 2.38, 0.84]} />
                </mesh>
              </group>
            );
          })}
      </group>

      {/* 4. DIỀM MÁI TRẮNG "TRƯỜNG ĐẠI HỌC HẢI PHÒNG", LOGO TRÒN, CỜ ĐỎ & MÁI NGÓI ĐỎ TRUNG TÂM */}
      {/* Main flat ceiling slab + projecting white side eaves */}
      <mesh
        position={[0, topY - 0.08, 0]}
        material={mats.stuccoWhite}
        castShadow={castShad}
      >
        <boxGeometry args={[def.width + 0.72, 0.22, def.depth + 0.72]} />
      </mesh>
      {/* Silver-grey side flat roof decks flanking the central red hipped roof (per satellite image_d1b7e544.png) */}
      {[-5.95, 5.95].map((rx, ri) => (
        <mesh
          key={`a1-side-deck-${ri}`}
          position={[rx, topY + 0.08, -0.6]}
          material={MAT_EAVE_SILVER}
          receiveShadow={castShad}
        >
          <boxGeometry args={[2.75, 0.12, 16.4]} />
        </mesh>
      ))}

      {/* Elevated Front White Architectural Crown Fascia with "TRƯỜNG ĐẠI HỌC HẢI PHÒNG" */}
      <group position={[0, topY + 0.36, halfD + 0.22]}>
        <mesh material={mats.stuccoWhite} castShadow={castShad}>
          <boxGeometry args={[10.8, 0.92, 0.62]} />
        </mesh>
        <mesh position={[0, 0.02, 0.32]} material={getSignMaterial(crownSignTex)}>
          <planeGeometry args={[10.4, 0.82]} />
        </mesh>

        {/* Stepped Central Pedestal + Circular HPUni Crest Emblem + Red Flag */}
        <mesh position={[0, 0.78, -0.04]} material={mats.stuccoWhite} castShadow={castShad}>
          <boxGeometry args={[2.25, 0.72, 0.48]} />
        </mesh>
        <mesh position={[0, 0.68, -0.04]} material={mats.stuccoWhite}>
          <boxGeometry args={[3.4, 0.44, 0.42]} />
        </mesh>
        <mesh position={[0, 0.78, 0.22]} material={getSignMaterial(crestTex)}>
          <circleGeometry args={[0.56, 24]} />
        </mesh>
        {/* Rooftop Crimson Flagpole */}
        <mesh position={[0, 1.56, -0.04]} material={mats.metalSteel}>
          <cylinderGeometry args={[0.03, 0.035, 1.35, 8]} />
        </mesh>
        <mesh position={[0.32, 1.98, -0.04]} material={mats.crimsonRed}>
          <boxGeometry args={[0.62, 0.4, 0.03]} />
        </mesh>
      </group>

      {/* Central Red Hipped Auditorium Roof (matching satellite image_d1b7e544.png) */}
      <AuditoriumHippedRoof
        width={9.6}
        depth={15.6}
        height={2.15}
        yBase={topY}
        material={mats.roofRedTile}
        trimMaterial={mats.stuccoWhite}
        castShad={castShad}
      />

      {/* Back Sign for orientation from North courtyard */}
      <BuildingSign
        code="A1"
        sublabel="HỘI TRƯỜNG"
        position={[0, 4.15, -halfD - 0.1]}
        rotationY={Math.PI}
      />

      {/* 5. CÂY TÙNG THÁP CẮT TỈA & BẢNG CHÀO MỪNG 20/11 TRƯỚC BẬC THỀM A1 (image_2860d080.png) */}
      {[-5.15, 5.15].map((tx, ti) => (
        <group key={`a1-topiary-${ti}`} position={[tx, 0, halfD + 0.65]}>
          <mesh position={[0, 0.24, 0]} material={mats.brickRed} castShadow={castShad}>
            <cylinderGeometry args={[0.62, 0.68, 0.48, 12]} />
          </mesh>
          <mesh position={[0, 1.85, 0]} material={MAT_TOPIARY_GREEN} castShadow={castShad}>
            <coneGeometry args={[0.88, 2.95, 12]} />
          </mesh>
        </group>
      ))}
      {showDetailed &&
        [-6.05, 6.05].map((bx, bi) => {
          const rotIn = bi === 0 ? 0.18 : -0.18;
          return (
            <group
              key={`a1-standee-${bi}`}
              position={[bx, 0, halfD + 2.05]}
              rotation={[0, rotIn, 0]}
            >
              <mesh position={[0, 0.08, 0]} material={mats.metalDark}>
                <boxGeometry args={[2.15, 0.16, 0.48]} />
              </mesh>
              <mesh position={[0, 0.88, 0]} material={mats.stuccoWhite} castShadow={castShad}>
                <boxGeometry args={[2.08, 1.44, 0.08]} />
              </mesh>
              <mesh position={[0, 0.88, 0.048]} material={getSignMaterial(standeeTex)}>
                <planeGeometry args={[2.0, 1.36]} />
              </mesh>
            </group>
          );
        })}

      {/* 6. NỘI THẤT KHÁN PHÒNG HỘI TRƯỜNG 1 TẦNG LỚN & ĐÈN TRẦN (< 34m LOD) */}
      {isNear32m && (
        <group position={[0, WORLD_PLINTH_H, 0]}>
          {/* Warm Auditorium Ceiling Luminaire Grid */}
          {[-3.6, 0, 3.6].map((lx) =>
            [-5.5, -1.5, 2.5].map((lz) => (
              <mesh
                key={`a1-ceil-lt-${lx}-${lz}`}
                position={[lx, wallH - 0.14, lz]}
                material={MAT_CEILING_LIGHT}
              >
                <boxGeometry args={[1.35, 0.05, 0.36]} />
              </mesh>
            ))
          )}
          <ModelClassroomInterior
            mats={mats}
            chalkboardTex={chalkboardTex}
            castShad={castShad}
          />
        </group>
      )}
    </group>
  );
}
