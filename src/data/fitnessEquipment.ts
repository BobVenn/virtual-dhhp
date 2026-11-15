import {
  CampusCollider,
  ExerciseEquipmentType,
  WorldInteractable,
} from '../types/campus';

export interface OutdoorFitnessStationDef {
  id: string;
  exerciseType: ExerciseEquipmentType;
  title: string;
  promptLabel: string;
  benefitText: string;
  x: number;
  z: number;
  rotationY: number;
  localSeatPos: [number, number, number];
  localSeatYaw: number;
  colliderHalfW: number;
  colliderHalfD: number;
}

export function localToWorld(
  cx: number,
  cz: number,
  rotY: number,
  lx: number,
  ly: number,
  lz: number
): [number, number, number] {
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  return [
    cx + lx * cos + lz * sin,
    ly,
    cz - lx * sin + lz * cos,
  ];
}

export const OUTDOOR_FITNESS_STATIONS: OutdoorFitnessStationDef[] = [
  {
    id: 'fit-air-walker',
    exerciseType: 'air_walker',
    title: 'Máy tập đi bộ lắc tay trên không',
    promptLabel: 'Tập đi bộ trên không',
    benefitText:
      'Đang tập Máy đi bộ trên không — Rèn luyện sự dẻo dai khớp gối, vai, eo & hỗ trợ tim mạch!',
    x: -8.6,
    z: 55.6,
    rotationY: 0.24,
    localSeatPos: [0, 0.24, -0.05],
    localSeatYaw: 0,
    colliderHalfW: 0.62,
    colliderHalfD: 0.72,
  },
  {
    id: 'fit-exercise-bike',
    exerciseType: 'exercise_bike',
    title: 'Xe đạp tập tại chỗ ngoài trời',
    promptLabel: 'Đạp xe ngoài trời',
    benefitText:
      'Đang đạp Xe đạp tập ngoài trời — Lưu thông máu, săn chắc cơ đùi & bảo vệ khớp gối!',
    x: -7.5,
    z: 51.8,
    rotationY: 0.24,
    localSeatPos: [0, 0.34, -0.22],
    localSeatYaw: 0,
    colliderHalfW: 0.45,
    colliderHalfD: 0.68,
  },
  {
    id: 'fit-waist-twister',
    exerciseType: 'waist_twister',
    title: 'Thiết bị xoay eo 3 vị trí',
    promptLabel: 'Tập xoay eo',
    benefitText:
      'Đang tập Thiết bị xoay eo — Giúp vòng eo thon gọn, thư giãn cột sống & cơ hông!',
    x: 2.4,
    z: 56.2,
    rotationY: 0,
    localSeatPos: [0, 0.16, 0.72],
    localSeatYaw: Math.PI,
    colliderHalfW: 0.68,
    colliderHalfD: 0.68,
  },
  {
    id: 'fit-chest-press',
    exerciseType: 'chest_press',
    title: 'Máy đẩy ngực & kéo tay ngoài trời',
    promptLabel: 'Tập đẩy tay vai',
    benefitText:
      'Đang tập Máy đẩy ngực & vai — Tăng cường sức mạnh cơ tay, vai, lưng & lồng ngực!',
    x: 7.6,
    z: 56.0,
    rotationY: -0.22,
    localSeatPos: [0, 0.1, 0.16],
    localSeatYaw: 0,
    colliderHalfW: 0.56,
    colliderHalfD: 0.72,
  },
];

const WAIST_TWISTER_ANGLES = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3] as const;

const waistTwisterStation = OUTDOOR_FITNESS_STATIONS.find((s) => s.id === 'fit-waist-twister');

export const FITNESS_STATION_BY_ID = new Map<string, OutdoorFitnessStationDef>([
  ...OUTDOOR_FITNESS_STATIONS.map((s) => [s.id, s] as [string, OutdoorFitnessStationDef]),
  ...(waistTwisterStation
    ? [
        ['fit-waist-twister-2', waistTwisterStation] as [string, OutdoorFitnessStationDef],
        ['fit-waist-twister-3', waistTwisterStation] as [string, OutdoorFitnessStationDef],
      ]
    : []),
]);

export const OUTDOOR_FITNESS_COLLIDERS: CampusCollider[] =
  OUTDOOR_FITNESS_STATIONS.map((s) => ({
    id: `col-${s.id}`,
    type: 'obox',
    x: s.x,
    z: s.z,
    halfW: s.colliderHalfW,
    halfD: s.colliderHalfD,
    rotationY: s.rotationY,
    minY: 0,
    maxY: 1.9,
  }));

export const OUTDOOR_FITNESS_INTERACTABLES: WorldInteractable[] =
  OUTDOOR_FITNESS_STATIONS.flatMap((s) => {
    if (s.id === 'fit-waist-twister') {
      return WAIST_TWISTER_ANGLES.map((ang, idx) => {
        const lx = Math.sin(ang) * 0.72;
        const lz = Math.cos(ang) * 0.72;
        const worldSeat = localToWorld(s.x, s.z, s.rotationY, lx, 0.16, lz);
        return {
          id: idx === 0 ? 'fit-waist-twister' : `fit-waist-twister-${idx + 1}`,
          kind: 'fitness_equipment' as const,
          exerciseType: s.exerciseType,
          title: `${s.title} · Vị trí ${idx + 1}`,
          promptLabel: `Tập xoay eo (${idx + 1})`,
          buildingId: 'outdoor-fitness-b8',
          floorIdx: 0,
          x: worldSeat[0],
          y: 0,
          z: worldSeat[2],
          seatPos: worldSeat,
          seatYaw: s.rotationY + ang + Math.PI,
        };
      });
    }
    return [
      {
        id: s.id,
        kind: 'fitness_equipment' as const,
        exerciseType: s.exerciseType,
        title: s.title,
        promptLabel: s.promptLabel,
        buildingId: 'outdoor-fitness-b8',
        floorIdx: 0,
        x: s.x,
        y: 0,
        z: s.z,
        seatPos: localToWorld(
          s.x,
          s.z,
          s.rotationY,
          s.localSeatPos[0],
          s.localSeatPos[1],
          s.localSeatPos[2]
        ),
        seatYaw: s.rotationY + s.localSeatYaw,
      },
    ];
  });

/**
 * Shared frame-synced workout state updated inside StudentCharacter / RemotePlayers
 * and consumed by OutdoorFitnessZone machinery pivots with zero React re-renders.
 */
export const WORKOUT_RUNTIME = {
  activeId: null as string | null,
  phase: 0,
  remoteActiveIds: new Set<string>(),
};
