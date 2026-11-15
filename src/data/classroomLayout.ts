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
  // Keep A1.101 as the dedicated Model Classroom for Quest 4
  if (def.id === 'bld-a1' && floorIdx === 0 && roomIdx === 0) {
    return false;
  }
  return def.interiorType === 'classroom' || def.id === 'bld-a1';
}

export function getAcademicRoomPlan(
  def: WalkableBuildingDef,
  layout: BuildingLayoutInfo,
  room: BuildingRoomPartition
): AcademicRoomPlan {
  const roomW = room.maxX - room.minX;
  const roomD = layout.corridorZMin - -layout.halfD;
  const roomMidZ = (-layout.halfD + layout.corridorZMin) / 2;
  const frontWallX = room.minX + 0.14;

  // Raised tiled podium (bục giảng) along front (-X) wall
  const podiumW = Math.min(1.08, Math.max(0.84, roomW * 0.21));
  const podiumL = Math.max(2.5, roomD - 0.42);
  const podiumCx = frontWallX + podiumW / 2;
  const podiumCz = roomMidZ;
  const podiumH = 0.15;

  // Teacher desk & chair on the -Z side of the podium facing +X
  const teacherX = podiumCx + 0.06;
  const teacherZ = roomMidZ - Math.max(0.85, roomD * 0.3);

  // Center black Smart TV flanked by two whiteboards on the -X front wall
  const tvZ = roomMidZ;
  const tvW = Math.min(1.52, Math.max(1.05, roomD * 0.27));
  const tvH = 0.84;

  const sideAvail = Math.max(0.95, (roomD - 0.44 - tvW) / 2);
  const wbW = Math.min(1.55, Math.max(0.84, sideAvail - 0.14));
  const wbH = 0.92;
  const wbOffsetZ = tvW / 2 + 0.1 + wbW / 2;

  // 2 columns of light-oak desks & attached benches facing -X, divided by a center aisle
  const studentStartX = frontWallX + podiumW + 0.72;
  const studentEndX = room.maxX - 0.56;
  const availX = Math.max(0.8, studentEndX - studentStartX);
  const rowCount = availX >= 3.8 ? 4 : availX >= 2.65 ? 3 : availX >= 1.45 ? 2 : 1;

  const rowXs: number[] = [];
  if (rowCount === 1) {
    rowXs.push((studentStartX + studentEndX) / 2);
  } else {
    const firstX = studentStartX + 0.24;
    const lastX = studentEndX - 0.22;
    for (let r = 0; r < rowCount; r++) {
      rowXs.push(firstX + ((lastX - firstX) * r) / (rowCount - 1));
    }
  }

  const colLen = Math.min(1.88, Math.max(1.05, (roomD - 1.48) / 2));
  const centerAisle = Math.max(0.76, roomD - 0.52 - colLen * 2);
  const colOffset = centerAisle / 2 + colLen / 2;
  const colZs = [roomMidZ - colOffset, roomMidZ + colOffset];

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
    roomW >= 5.2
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
