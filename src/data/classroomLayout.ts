import { WalkableBuildingDef } from '../types/campus';
import { isTieredLectureHall } from './cZoneLayout';
import {
  BuildingLayoutInfo,
  BuildingRoomPartition,
  WORLD_CORRIDOR_DEPTH,
} from './inWorldBuildings';

export interface ClassroomDeskUnit {
  x: number;
  z: number;
  length: number;
  seatOffsetsZ: [number, number];
}

export interface AcademicRoomPlan {
  roomIdx: number;
  roomW: number;
  roomD: number;
  roomMidZ: number;
  frontWallX: number;
  podiumCx: number;
  podiumCz: number;
  podiumW: number;
  podiumL: number;
  podiumH: number;
  teacherX: number;
  teacherZ: number;
  lecternX: number;
  lecternZ: number;
  tvZ: number;
  tvW: number;
  tvH: number;
  wbW: number;
  wbH: number;
  wbLeftZ: number;
  wbRightZ: number;
  desks: ClassroomDeskUnit[];
  fanCentersX: number[];
}

export function isGdqpMilitaryBuilding(def: WalkableBuildingDef): boolean {
  return def.id.startsWith('bld-gdqp-') || def.style === 'gdqp_gold';
}

export function isAcademicClassroomRoom(
  def: WalkableBuildingDef,
  floorIdx: number,
  roomIdx: number
): boolean {
  if (isGdqpMilitaryBuilding(def)) return false;
  if (def.interiorType === 'canteen' || def.interiorType === 'dorm' || def.interiorType === 'hall') {
    return false;
  }
  if (isTieredLectureHall(def.id, floorIdx)) {
    return false;
  }
  return def.interiorType === 'classroom';
}

export function getAcademicRoomPlan(
  _def: WalkableBuildingDef,
  layout: BuildingLayoutInfo,
  room: BuildingRoomPartition
): AcademicRoomPlan {
  const roomW = room.maxX - room.minX;
  const roomD = layout.corridorZMin - -layout.halfD;
  const roomMidZ = (-layout.halfD + layout.corridorZMin) / 2;
  const frontWallX = room.minX + 0.14;

  // Raised tiled podium (bục giảng) along front (-X) wall
  const podiumW = Math.min(0.98, Math.max(0.76, roomW * 0.165));
  const podiumL = Math.max(2.6, roomD - 0.38);
  const podiumCx = frontWallX + podiumW / 2;
  const podiumCz = roomMidZ;
  const podiumH = 0.15;

  // Teacher desk & chair on the -Z side, lectern on the +Z side of the podium facing +X
  const teacherX = podiumCx + 0.04;
  const teacherZ = roomMidZ - Math.max(0.95, roomD * 0.29);
  const lecternX = podiumCx + 0.12;
  const lecternZ = roomMidZ + Math.max(0.76, roomD * 0.22);

  // Center black Smart TV flanked by two whiteboards on the -X front wall
  const tvZ = roomMidZ;
  const tvW = Math.min(1.72, Math.max(1.12, roomD * 0.25));
  const tvH = 0.96;

  const sideAvail = Math.max(1.0, (roomD - 0.44 - tvW) / 2);
  const wbW = Math.min(1.85, Math.max(0.92, sideAvail - 0.16));
  const wbH = 1.02;
  const wbOffsetZ = tvW / 2 + 0.12 + wbW / 2;

  // 3 to 5 rows of light-oak desks & attached benches facing -X
  const firstX = frontWallX + podiumW + 0.72;
  const lastX = room.maxX - 0.48;
  const availSpanX = Math.max(0.7, lastX - firstX);
  const rowCount = Math.max(2, Math.min(5, Math.floor(availSpanX / 0.8) + 1));

  const rowXs: number[] = [];
  if (rowCount === 1) {
    rowXs.push((firstX + lastX) / 2);
  } else {
    for (let r = 0; r < rowCount; r++) {
      rowXs.push(firstX + (availSpanX * r) / (rowCount - 1));
    }
  }

  // 3 columns along room depth (Z) when roomD >= 6.4m, else 2 wide columns
  const colCount = roomD >= 6.4 ? 3 : 2;
  const backPadZ = 0.4;
  const frontDoorPadZ = 0.58;
  const minAisleZ = 0.62;
  const colZs: number[] = [];
  let colLen = 1.4;

  if (colCount === 3) {
    colLen = Math.min(
      1.98,
      Math.max(1.22, (roomD - backPadZ - frontDoorPadZ - minAisleZ * 2) / 3)
    );
    const aisleZ = (roomD - backPadZ - frontDoorPadZ - colLen * 3) / 2;
    const zStart = -layout.halfD + backPadZ + colLen / 2;
    colZs.push(zStart, zStart + colLen + aisleZ, zStart + (colLen + aisleZ) * 2);
  } else {
    colLen = Math.min(2.05, Math.max(1.2, (roomD - backPadZ - frontDoorPadZ - minAisleZ) / 2));
    const aisleZ = roomD - backPadZ - frontDoorPadZ - colLen * 2;
    const zStart = -layout.halfD + backPadZ + colLen / 2;
    colZs.push(zStart, zStart + colLen + aisleZ);
  }

  const desks: ClassroomDeskUnit[] = [];
  for (let ri = 0; ri < rowXs.length; ri++) {
    for (let ci = 0; ci < colZs.length; ci++) {
      const seatOff = colLen * 0.24;
      desks.push({
        x: rowXs[ri],
        z: colZs[ci],
        length: colLen,
        seatOffsetsZ: [-seatOff, seatOff],
      });
    }
  }

  const fanCentersX =
    roomW >= 4.5
      ? [room.minX + roomW * 0.34, room.minX + roomW * 0.72]
      : [room.centerX];

  return {
    roomIdx: room.roomIdx,
    roomW,
    roomD,
    roomMidZ,
    frontWallX,
    podiumCx,
    podiumCz,
    podiumW,
    podiumL,
    podiumH,
    teacherX,
    teacherZ,
    lecternX,
    lecternZ,
    tvZ,
    tvW,
    tvH,
    wbW,
    wbH,
    wbLeftZ: roomMidZ - wbOffsetZ,
    wbRightZ: roomMidZ + wbOffsetZ,
    desks,
    fanCentersX,
  };
}
