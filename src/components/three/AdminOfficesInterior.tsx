import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  AdminRoomPlan,
  getAdminRoomPlan,
  isAdminOfficeBuilding,
} from '../../data/adminOfficeLayout';
import {
  getBuildingLayout,
  WORLD_FLOOR_H,
  WORLD_PLINTH_H,
} from '../../data/inWorldBuildings';
import { WalkableBuildingDef } from '../../types/campus';

interface AdminOfficesInteriorProps {
  def: WalkableBuildingDef;
  castShad: boolean;
}

const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);

const MAT_DESK_WALNUT = new THREE.MeshStandardMaterial({
  color: '#8a5a36',
  roughness: 0.5,
  metalness: 0.05,
});
const MAT_CABINET_STEEL = new THREE.MeshStandardMaterial({
  color: '#cbd5e1',
  roughness: 0.42,
  metalness: 0.45,
});
const MAT_CABINET_TRIM = new THREE.MeshStandardMaterial({
  color: '#64748b',
  roughness: 0.38,
  metalness: 0.62,
});
const MAT_PC_BLACK = new THREE.MeshStandardMaterial({
  color: '#111827',
  roughness: 0.32,
  metalness: 0.38,
});
const MAT_SCREEN_GLOW = new THREE.MeshStandardMaterial({
  color: '#dbeafe',
  emissive: '#3b82f6',
  emissiveIntensity: 0.48,
  roughness: 0.2,
});
const MAT_LED_GREEN = new THREE.MeshStandardMaterial({
  color: '#4ade80',
  emissive: '#22c55e',
  emissiveIntensity: 0.85,
  roughness: 0.2,
});
const MAT_PRINTER_BODY = new THREE.MeshStandardMaterial({
  color: '#f1f5f9',
  roughness: 0.38,
  metalness: 0.12,
});
const MAT_PAPER_WHITE = new THREE.MeshStandardMaterial({
  color: '#ffffff',
  roughness: 0.78,
});
const MAT_BINDER_BLUE = new THREE.MeshStandardMaterial({
  color: '#1d4ed8',
  roughness: 0.55,
});
const MAT_BINDER_RED = new THREE.MeshStandardMaterial({
  color: '#dc2626',
  roughness: 0.55,
});
const MAT_GLASS_DIVIDER = new THREE.MeshPhysicalMaterial({
  color: '#bae6fd',
  roughness: 0.14,
  metalness: 0.1,
  transparent: true,
  opacity: 0.52,
  depthWrite: false,
});
const MAT_OFFICE_LIGHT = new THREE.MeshStandardMaterial({
  color: '#ffffff',
  emissive: '#fef9c3',
  emissiveIntensity: 0.62,
  roughness: 0.25,
});

const _dummy = new THREE.Object3D();

interface AdminRoomInstance {
  floorY: number;
  plan: AdminRoomPlan;
}

export function AdminOfficesInterior({
  def,
  castShad,
}: AdminOfficesInteriorProps) {
  const layout = useMemo(() => getBuildingLayout(def), [def]);

  const roomInstances = useMemo<AdminRoomInstance[]>(() => {
    if (!isAdminOfficeBuilding(def)) return [];
    const list: AdminRoomInstance[] = [];
    for (let fIdx = 0; fIdx < def.floors; fIdx++) {
      const floorY = WORLD_PLINTH_H + fIdx * WORLD_FLOOR_H;
      for (let rIdx = 0; rIdx < layout.rooms.length; rIdx++) {
        list.push({
          floorY,
          plan: getAdminRoomPlan(def, layout, layout.rooms[rIdx]),
        });
      }
    }
    return list;
  }, [def, layout]);

  const counts = useMemo(() => {
    let cabs = 0;
    let desks = 0;
    let glassCounters = 0;
    let lights = 0;
    roomInstances.forEach(({ plan }) => {
      cabs += plan.cabinets.length;
      desks += plan.workstations.length;
      glassCounters += plan.workstations.filter((w) => w.hasGlassCounter).length;
      lights += plan.lightCentersX.length;
    });
    return {
      rooms: roomInstances.length,
      cabs,
      desks,
      glassCounters,
      lights,
    };
  }, [roomInstances]);

  const walnutRef = useRef<THREE.InstancedMesh>(null);
  const cabBodyRef = useRef<THREE.InstancedMesh>(null);
  const cabTrimRef = useRef<THREE.InstancedMesh>(null);
  const blackTechRef = useRef<THREE.InstancedMesh>(null);
  const screenRef = useRef<THREE.InstancedMesh>(null);
  const ledRef = useRef<THREE.InstancedMesh>(null);
  const printerBodyRef = useRef<THREE.InstancedMesh>(null);
  const paperRef = useRef<THREE.InstancedMesh>(null);
  const binderBlueRef = useRef<THREE.InstancedMesh>(null);
  const binderRedRef = useRef<THREE.InstancedMesh>(null);
  const glassRef = useRef<THREE.InstancedMesh>(null);
  const lightRef = useRef<THREE.InstancedMesh>(null);

  // Exact instance counts per material bucket:
  // walnut: per desk (top + modesty panel + drawer pedestal = 3) + per room (printer cabinet = 1)
  const walnutCount = counts.desks * 3 + counts.rooms;
  // cabBody: per cabinet (main tall steel body = 1)
  const cabBodyCount = counts.cabs;
  // cabTrim: per cabinet (center seam + 2 handles = 3) + per desk (2 steel legs + 2 chair bases = 4)
  const cabTrimCount = counts.cabs * 3 + counts.desks * 4;
  // blackTech: per desk (PC tower + monitor bezel + monitor stand + keyboard + mouse + staff seat + staff back + visitor seat + visitor back = 9)
  //          + per room (printer scanner lid + printer output tray = 2)
  const blackTechCount = counts.desks * 9 + counts.rooms * 2;
  // screen: per desk (LCD screen = 1)
  const screenCount = counts.desks;
  // led: per desk (PC tower power LED = 1) + per room (printer ready LED = 1)
  const ledCount = counts.desks + counts.rooms;
  // printerBody: per room (main laser copier chassis + lower paper cassette + wall AC = 3)
  const printerBodyCount = counts.rooms * 3;
  // paper: per desk (student form stack = 1) + per room (output paper sheet + 2 A4 paper reams = 3)
  const paperCount = counts.desks + counts.rooms * 3;
  // binders: 2 blue + 2 red binder rows per cabinet + 1 red stamp pad per desk
  const binderBlueCount = counts.cabs * 2;
  const binderRedCount = counts.cabs * 2 + counts.desks;

  useLayoutEffect(() => {
    if (counts.rooms === 0) return;
    if (
      !walnutRef.current ||
      !cabBodyRef.current ||
      !cabTrimRef.current ||
      !blackTechRef.current ||
      !screenRef.current ||
      !ledRef.current ||
      !printerBodyRef.current ||
      !paperRef.current ||
      !binderBlueRef.current ||
      !binderRedRef.current ||
      !lightRef.current
    ) {
      return;
    }

    let iWalnut = 0;
    let iCab = 0;
    let iTrim = 0;
    let iBlack = 0;
    let iScreen = 0;
    let iLed = 0;
    let iPrinter = 0;
    let iPaper = 0;
    let iBlue = 0;
    let iRed = 0;
    let iGlass = 0;
    let iLight = 0;

    const ceilY = WORLD_FLOOR_H - 0.17;
    _dummy.rotation.set(0, 0, 0);

    roomInstances.forEach(({ floorY, plan }) => {
      // 1. Tall Filing Cabinets (Tủ đựng hồ sơ nhiều ngăn)
      plan.cabinets.forEach((cab) => {
        _dummy.position.set(cab.x, floorY + cab.height / 2, cab.z);
        _dummy.scale.set(cab.width, cab.height, cab.depth);
        _dummy.updateMatrix();
        cabBodyRef.current!.setMatrixAt(iCab++, _dummy.matrix);

        // Center door seam
        _dummy.position.set(cab.x, floorY + cab.height / 2, cab.z + cab.depth / 2 + 0.008);
        _dummy.scale.set(0.02, cab.height - 0.1, 0.015);
        _dummy.updateMatrix();
        cabTrimRef.current!.setMatrixAt(iTrim++, _dummy.matrix);

        // Twin chrome handles
        [-0.07, 0.07].forEach((hx) => {
          _dummy.position.set(cab.x + hx, floorY + 1.02, cab.z + cab.depth / 2 + 0.02);
          _dummy.scale.set(0.025, 0.18, 0.025);
          _dummy.updateMatrix();
          cabTrimRef.current!.setMatrixAt(iTrim++, _dummy.matrix);
        });

        // Colorful ring binders stacked on top/open shelf strip (hồ sơ lưu trữ)
        [-0.22, 0.18].forEach((bx) => {
          _dummy.position.set(cab.x + bx, floorY + cab.height + 0.13, cab.z);
          _dummy.scale.set(0.16, 0.26, 0.28);
          _dummy.updateMatrix();
          binderBlueRef.current!.setMatrixAt(iBlue++, _dummy.matrix);
        });
        [-0.02, 0.33].forEach((bx) => {
          _dummy.position.set(cab.x + bx, floorY + cab.height + 0.12, cab.z);
          _dummy.scale.set(0.12, 0.24, 0.28);
          _dummy.updateMatrix();
          binderRedRef.current!.setMatrixAt(iRed++, _dummy.matrix);
        });
      });

      // 2. Multifunction Office Laser Printer / Photocopier Station (Máy in & Photocopy văn phòng)
      const px = plan.printerX;
      const pz = plan.printerZ;
      // Wooden printer cabinet stand
      _dummy.position.set(px, floorY + 0.36, pz);
      _dummy.scale.set(plan.printerStandW, 0.72, plan.printerStandD);
      _dummy.updateMatrix();
      walnutRef.current!.setMatrixAt(iWalnut++, _dummy.matrix);

      // Main white-grey laser printer/copier body
      _dummy.position.set(px - 0.08, floorY + 0.9, pz);
      _dummy.scale.set(0.5, 0.36, 0.44);
      _dummy.updateMatrix();
      printerBodyRef.current!.setMatrixAt(iPrinter++, _dummy.matrix);

      // Lower paper cassette drawer
      _dummy.position.set(px - 0.08, floorY + 0.76, pz + 0.02);
      _dummy.scale.set(0.46, 0.1, 0.45);
      _dummy.updateMatrix();
      printerBodyRef.current!.setMatrixAt(iPrinter++, _dummy.matrix);

      // Wall-mounted white AC unit on back wall
      _dummy.position.set(plan.leftWallX + plan.roomW * 0.48, floorY + ceilY - 0.34, plan.backWallZ + 0.12);
      _dummy.scale.set(0.88, 0.26, 0.22);
      _dummy.updateMatrix();
      printerBodyRef.current!.setMatrixAt(iPrinter++, _dummy.matrix);

      // Dark scanner lid / automatic document feeder (ADF) on top of printer
      _dummy.position.set(px - 0.08, floorY + 1.11, pz);
      _dummy.scale.set(0.48, 0.06, 0.42);
      _dummy.updateMatrix();
      blackTechRef.current!.setMatrixAt(iBlack++, _dummy.matrix);

      // Dark paper output tray
      _dummy.position.set(px + 0.2, floorY + 0.92, pz);
      _dummy.scale.set(0.18, 0.03, 0.3);
      _dummy.updateMatrix();
      blackTechRef.current!.setMatrixAt(iBlack++, _dummy.matrix);

      // Green ready status LED on printer panel
      _dummy.position.set(px - 0.08, floorY + 1.09, pz + 0.225);
      _dummy.scale.set(0.08, 0.025, 0.02);
      _dummy.updateMatrix();
      ledRef.current!.setMatrixAt(iLed++, _dummy.matrix);

      // Printed white A4 sheet on output tray + 2 wrapped A4 paper reams beside printer
      _dummy.position.set(px + 0.19, floorY + 0.945, pz);
      _dummy.scale.set(0.21, 0.015, 0.26);
      _dummy.updateMatrix();
      paperRef.current!.setMatrixAt(iPaper++, _dummy.matrix);

      [0.76, 0.83].forEach((py) => {
        _dummy.position.set(px + 0.25, floorY + py, pz - 0.08);
        _dummy.scale.set(0.21, 0.055, 0.29);
        _dummy.updateMatrix();
        paperRef.current!.setMatrixAt(iPaper++, _dummy.matrix);
      });

      // 3. Administrative Workstations (Bàn làm việc + Tủ hộc kéo + Máy tính cây PC + Màn hình + Ghế)
      plan.workstations.forEach((ws) => {
        // Desk top
        _dummy.position.set(ws.x, floorY + 0.74, ws.z);
        _dummy.scale.set(ws.width, 0.045, ws.depth);
        _dummy.updateMatrix();
        walnutRef.current!.setMatrixAt(iWalnut++, _dummy.matrix);

        // Front modesty panel
        _dummy.position.set(ws.x, floorY + 0.46, ws.z + ws.depth / 2 - 0.04);
        _dummy.scale.set(ws.width - 0.12, 0.52, 0.035);
        _dummy.updateMatrix();
        walnutRef.current!.setMatrixAt(iWalnut++, _dummy.matrix);

        // Under-desk 3-drawer cabinet pedestal (opposite side from PC tower)
        const drawerX = ws.x - ws.pcTowerOffsetX;
        _dummy.position.set(drawerX, floorY + 0.36, ws.z);
        _dummy.scale.set(0.38, 0.68, ws.depth - 0.08);
        _dummy.updateMatrix();
        walnutRef.current!.setMatrixAt(iWalnut++, _dummy.matrix);

        // Steel desk frame legs
        [-ws.width / 2 + 0.05, ws.width / 2 - 0.05].forEach((lx) => {
          _dummy.position.set(ws.x + lx, floorY + 0.36, ws.z);
          _dummy.scale.set(0.04, 0.72, ws.depth - 0.06);
          _dummy.updateMatrix();
          cabTrimRef.current!.setMatrixAt(iTrim++, _dummy.matrix);
        });

        // Desktop PC Tower Case (Máy tính cây đặt cạnh chân bàn)
        const towerX = ws.x + ws.pcTowerOffsetX;
        _dummy.position.set(towerX, floorY + 0.22, ws.z - 0.04);
        _dummy.scale.set(0.2, 0.43, 0.42);
        _dummy.updateMatrix();
        blackTechRef.current!.setMatrixAt(iBlack++, _dummy.matrix);

        // Glowing green/cyan power LED on PC tower front
        _dummy.position.set(towerX, floorY + 0.38, ws.z - 0.255);
        _dummy.scale.set(0.05, 0.025, 0.02);
        _dummy.updateMatrix();
        ledRef.current!.setMatrixAt(iLed++, _dummy.matrix);

        // 24" Flat LCD Monitor bezel + stand on desk
        const monX = ws.x - 0.14;
        const monZ = ws.z + 0.06;
        _dummy.position.set(monX, floorY + 0.99, monZ);
        _dummy.scale.set(0.54, 0.33, 0.035);
        _dummy.updateMatrix();
        blackTechRef.current!.setMatrixAt(iBlack++, _dummy.matrix);

        _dummy.position.set(monX, floorY + 0.81, monZ + 0.02);
        _dummy.scale.set(0.14, 0.12, 0.12);
        _dummy.updateMatrix();
        blackTechRef.current!.setMatrixAt(iBlack++, _dummy.matrix);

        // Illuminated LCD Screen facing staff (-Z)
        _dummy.position.set(monX, floorY + 0.99, monZ - 0.022);
        _dummy.scale.set(0.5, 0.29, 0.01);
        _dummy.updateMatrix();
        screenRef.current!.setMatrixAt(iScreen++, _dummy.matrix);

        // Keyboard + Mouse in front of monitor
        _dummy.position.set(monX, floorY + 0.77, ws.z - 0.14);
        _dummy.scale.set(0.38, 0.018, 0.13);
        _dummy.updateMatrix();
        blackTechRef.current!.setMatrixAt(iBlack++, _dummy.matrix);

        _dummy.position.set(monX + 0.26, floorY + 0.77, ws.z - 0.14);
        _dummy.scale.set(0.06, 0.02, 0.09);
        _dummy.updateMatrix();
        blackTechRef.current!.setMatrixAt(iBlack++, _dummy.matrix);

        // Student paperwork A4 stack + Red official stamp box (con dấu đỏ) on desk
        _dummy.position.set(ws.x + 0.34, floorY + 0.775, ws.z + 0.08);
        _dummy.scale.set(0.22, 0.03, 0.29);
        _dummy.updateMatrix();
        paperRef.current!.setMatrixAt(iPaper++, _dummy.matrix);

        _dummy.position.set(ws.x + 0.34, floorY + 0.785, ws.z - 0.12);
        _dummy.scale.set(0.09, 0.045, 0.09);
        _dummy.updateMatrix();
        binderRedRef.current!.setMatrixAt(iRed++, _dummy.matrix);

        // Frosted glass one-stop service counter divider (Quầy một cửa xin giấy tờ)
        if (ws.hasGlassCounter && glassRef.current) {
          _dummy.position.set(ws.x, floorY + 0.96, ws.z + ws.depth / 2 - 0.02);
          _dummy.scale.set(ws.width - 0.06, 0.38, 0.025);
          _dummy.updateMatrix();
          glassRef.current.setMatrixAt(iGlass++, _dummy.matrix);
        }

        // Staff Swivel Chair (-Z side facing +Z)
        _dummy.position.set(ws.x - 0.06, floorY + 0.44, ws.staffChairZ);
        _dummy.scale.set(0.46, 0.06, 0.46);
        _dummy.updateMatrix();
        blackTechRef.current!.setMatrixAt(iBlack++, _dummy.matrix);

        _dummy.position.set(ws.x - 0.06, floorY + 0.74, ws.staffChairZ - 0.2);
        _dummy.scale.set(0.44, 0.54, 0.055);
        _dummy.updateMatrix();
        blackTechRef.current!.setMatrixAt(iBlack++, _dummy.matrix);

        _dummy.position.set(ws.x - 0.06, floorY + 0.22, ws.staffChairZ);
        _dummy.scale.set(0.07, 0.42, 0.07);
        _dummy.updateMatrix();
        cabTrimRef.current!.setMatrixAt(iTrim++, _dummy.matrix);

        // Student Visitor Chair (+Z side facing -Z desk)
        _dummy.position.set(ws.x, floorY + 0.43, ws.visitorChairZ);
        _dummy.scale.set(0.44, 0.055, 0.42);
        _dummy.updateMatrix();
        blackTechRef.current!.setMatrixAt(iBlack++, _dummy.matrix);

        _dummy.position.set(ws.x, floorY + 0.68, ws.visitorChairZ + 0.19);
        _dummy.scale.set(0.42, 0.44, 0.05);
        _dummy.updateMatrix();
        blackTechRef.current!.setMatrixAt(iBlack++, _dummy.matrix);

        _dummy.position.set(ws.x, floorY + 0.21, ws.visitorChairZ);
        _dummy.scale.set(0.38, 0.42, 0.38);
        _dummy.updateMatrix();
        cabTrimRef.current!.setMatrixAt(iTrim++, _dummy.matrix);
      });

      // 4. Ceiling Office LED Panel Lights
      plan.lightCentersX.forEach((lx) => {
        _dummy.position.set(lx, floorY + ceilY - 0.03, plan.roomMidZ);
        _dummy.scale.set(1.18, 0.045, 0.36);
        _dummy.updateMatrix();
        lightRef.current!.setMatrixAt(iLight++, _dummy.matrix);
      });
    });

    [
      walnutRef,
      cabBodyRef,
      cabTrimRef,
      blackTechRef,
      screenRef,
      ledRef,
      printerBodyRef,
      paperRef,
      binderBlueRef,
      binderRedRef,
      glassRef,
      lightRef,
    ].forEach((r) => {
      if (!r.current) return;
      r.current.instanceMatrix.needsUpdate = true;
      r.current.computeBoundingSphere();
    });
  }, [counts.rooms, roomInstances]);

  if (counts.rooms === 0) return null;

  return (
    <group name={`admin-offices-${def.id}`}>
      <instancedMesh
        ref={walnutRef}
        args={[UNIT_BOX, MAT_DESK_WALNUT, walnutCount]}
        castShadow={castShad}
        receiveShadow={castShad}
        frustumCulled={false}
      />
      <instancedMesh
        ref={cabBodyRef}
        args={[UNIT_BOX, MAT_CABINET_STEEL, cabBodyCount]}
        castShadow={castShad}
        receiveShadow={castShad}
        frustumCulled={false}
      />
      <instancedMesh
        ref={cabTrimRef}
        args={[UNIT_BOX, MAT_CABINET_TRIM, cabTrimCount]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={blackTechRef}
        args={[UNIT_BOX, MAT_PC_BLACK, blackTechCount]}
        castShadow={castShad}
        frustumCulled={false}
      />
      <instancedMesh
        ref={screenRef}
        args={[UNIT_BOX, MAT_SCREEN_GLOW, screenCount]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={ledRef}
        args={[UNIT_BOX, MAT_LED_GREEN, ledCount]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={printerBodyRef}
        args={[UNIT_BOX, MAT_PRINTER_BODY, printerBodyCount]}
        castShadow={castShad}
        frustumCulled={false}
      />
      <instancedMesh
        ref={paperRef}
        args={[UNIT_BOX, MAT_PAPER_WHITE, paperCount]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={binderBlueRef}
        args={[UNIT_BOX, MAT_BINDER_BLUE, binderBlueCount]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={binderRedRef}
        args={[UNIT_BOX, MAT_BINDER_RED, binderRedCount]}
        frustumCulled={false}
      />
      {counts.glassCounters > 0 && (
        <instancedMesh
          ref={glassRef}
          args={[UNIT_BOX, MAT_GLASS_DIVIDER, counts.glassCounters]}
          frustumCulled={false}
        />
      )}
      <instancedMesh
        ref={lightRef}
        args={[UNIT_BOX, MAT_OFFICE_LIGHT, counts.lights]}
        frustumCulled={false}
      />
    </group>
  );
}
