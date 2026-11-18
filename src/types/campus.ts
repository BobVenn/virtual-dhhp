export type GamePhase =
  | 'start'
  | 'playing'
  | 'paused'
  | 'inspecting'
  | 'chatting'
  | 'voice_chat'
  | 'canteen_menu'
  | 'quiz'
  | 'guestbook'
  | 'event_invite'
  | 'quest_complete';

export type QuestStep = 1 | 2 | 3 | 4 | 5;

export type InteractableKind =
  | 'canteen_vendor'
  | 'tv'
  | 'seat'
  | 'bookshelf'
  | 'librarian'
  | 'chalkboard'
  | 'fitness_equipment'
  | 'track_start'
  | 'office_service'
  | 'karaoke_speaker'
  | 'event_billboard';

export type ExerciseEquipmentType =
  | 'air_walker'
  | 'exercise_bike'
  | 'waist_twister'
  | 'chest_press';

export type HeldItemType =
  | 'banh_mi'
  | 'tra_cuc'
  | 'com_suat'
  | 'nuoc_mia'
  | 'banh_da_cua'
  | 'pho_tai'
  | 'bun_ca'
  | 'mien_tron'
  | 'tra_da';

export interface DiningOrderState {
  dishId: HeldItemType;
  status: 'carrying' | 'waiting_15s' | 'eating';
  readyAt: number;
  seatId?: string;
}

export type OutfitType =
  | 'white_shirt'
  | 'volunteer'
  | 'pe'
  | 'windbreaker'
  | 'military';

export type GenderType = 'male' | 'female';

export type EmoteType = 'wave' | 'celebrate' | 'heart';

export type AccessoryType =
  | 'none'
  | 'cap'
  | 'sunglasses'
  | 'headphones'
  | 'grad_hat'
  | 'bucket_hat'
  | 'bunny_ears'
  | 'cat_headphones'
  | 'halo'
  | 'crown';

export type BackpackType =
  | 'classic'
  | 'none'
  | 'sport_bag'
  | 'bear_bag'
  | 'guitar'
  | 'angel_wings'
  | 'jetpack';

export type VehicleType =
  | 'foot'
  | 'skateboard'
  | 'scooter'
  | 'bike'
  | 'cruiser_bike'
  | 'ebike';

export type DailyQuestId = 'daily_eat' | 'daily_study' | 'daily_sport';

export interface DailyQuestProgress {
  dateKey: string;
  eatDone: boolean;
  studyDone: boolean;
  sportDone: boolean;
}

export interface DailyStreakProgress {
  currentStreak: number;
  lastClaimDateKey: string | null;
}

export interface DailyTreasureSpot {
  id: string;
  label: string;
  zoneHint: string;
  position: [number, number, number];
}

export interface DailyTreasureProgress {
  dateKey: string;
  collectedIds: string[];
}

export type PhotoFrameStyle = 'none' | 'postcard_dhhp' | 'ky_yeu';

export interface CheckinSpotDef {
  id: string;
  landmarkId: string;
  title: string;
  subtitle: string;
  accentColor: string;
  position: [number, number, number];
  radius: number;
}

export interface DailyCheckinPhotoProgress {
  dateKey: string;
  rewardedSpotIds: string[];
  rewardedToday: boolean;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  classGroup?: string;
  facultyId: FacultyId;
  repPoints: number;
  goalsScored: number;
  bestLapSec?: number | null;
  updatedAt: number;
}

export type FacultyId =
  | 'cntt'
  | 'kinh_te'
  | 'ngoai_ngu'
  | 'giao_duc'
  | 'ky_thuat'
  | 'ke_toan'
  | 'luat_xh'
  | 'the_chat'
  | 'du_lich';

export interface StudentProfile {
  studentId: string;
  name: string;
  classGroup?: string;
  gender: GenderType;
  facultyId: FacultyId;
  outfit: OutfitType;
  accessory?: AccessoryType;
  backpack?: BackpackType;
  vehicle?: VehicleType;
  createdAt: number;
}

export interface AchievementBadgeDef {
  id: string;
  title: string;
  description: string;
  hint: string;
  tone: 'amber' | 'emerald' | 'sky' | 'rose' | 'indigo';
}

export interface SavedProgressData {
  profile: StudentProfile;
  questStep: QuestStep;
  hasStudentCard: boolean;
  visitedIds: string[];
  purchasedItems: HeldItemType[];
  totalPurchases: number;
  workoutsCompleted: number;
  quizSolved: boolean;
  unlockedBadges: string[];
  energy: number;
  coins?: number;
  repPoints?: number;
  goalsScored?: number;
  bestLapSec?: number | null;
  ownedAccessories?: AccessoryType[];
  ownedBackpacks?: BackpackType[];
  ownedVehicles?: VehicleType[];
  dailyQuests?: DailyQuestProgress;
  dailyStreak?: DailyStreakProgress;
  dailyTreasure?: DailyTreasureProgress;
  dailyCheckinPhoto?: DailyCheckinPhotoProgress;
  discoveredSecrets?: string[];
  playerPos?: [number, number, number];
  updatedAt: number;
}

export interface WorldInteractable {
  id: string;
  kind: InteractableKind;
  title: string;
  promptLabel: string;
  buildingId: string;
  floorIdx: number;
  x: number;
  y: number;
  z: number;
  seatPos?: [number, number, number];
  seatYaw?: number;
  tvId?: string;
  quizIndex?: number;
  exerciseType?: ExerciseEquipmentType;
}

export type QualityPreset = 'low' | 'high' | 'ultra';

export type CameraMode = 'drag' | 'pointerlock';

export type TouchControlsMode = 'auto' | 'on' | 'off';

export interface TouchInputState {
  moveX: number;
  moveY: number;
  sprint: boolean;
  jump: boolean;
  flyUp: boolean;
  flyDown: boolean;
}

export type CampusZoneId =
  | 'south_gates'
  | 'zone_c_west'
  | 'zone_b_east'
  | 'north_sports';

export type WeatherMode = 'auto' | 'sunny' | 'rain' | 'night';

export type WeatherCondition = 'clear' | 'cloudy' | 'drizzle' | 'rain' | 'storm';

export interface CampusWeatherSnapshot {
  condition: WeatherCondition;
  isDay: boolean;
  temperatureC: number;
  precipitationMm: number;
  cloudCoverPct: number;
  windSpeedKmh: number;
  wmoCode: number;
  labelVi: string;
  fetchedAt: number;
  source: 'live' | 'cache' | 'fallback' | 'manual';
}

export interface ResolvedCampusWeather extends CampusWeatherSnapshot {
  mode: WeatherMode;
  isRaining: boolean;
  rainIntensity: number;
  overcastFactor: number;
  localTimeLabel: string;
}

export interface GameSettings {
  quality: QualityPreset;
  sensitivity: number;
  invertY: boolean;
  cameraMode: CameraMode;
  autoFollowCamera: boolean;
  soundEnabled: boolean;
  showControls: boolean;
  touchControlsMode: TouchControlsMode;
  weatherMode?: WeatherMode;
}

export interface AABBCollider {
  id: string;
  type: 'box';
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY?: number;
  maxY?: number;
}

export interface CircleCollider {
  id: string;
  type: 'circle';
  x: number;
  z: number;
  radius: number;
  minY?: number;
  maxY?: number;
}

export interface OrientedBoxCollider {
  id: string;
  type: 'obox';
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  rotationY: number;
  minY?: number;
  maxY?: number;
}

export type CampusCollider = AABBCollider | CircleCollider | OrientedBoxCollider;

export interface CampusMemory {
  id: string;
  author: string;
  classYear: string;
  quote: string;
  isUserAdded?: boolean;
}

export interface LandmarkFootprint {
  x: number;
  z: number;
  width: number;
  depth: number;
  rotation?: number;
  color: string;
  shortLabel: string;
}

export interface LandmarkData {
  id: string;
  code: string;
  name: string;
  subtitle: string;
  departments: string[];
  zone: CampusZoneId;
  category: string;
  position: [number, number, number];
  interactPosition: [number, number, number];
  interactRadius: number;
  spawnFocusPosition: [number, number, number];
  footprint: LandmarkFootprint;
  summary: string;
  architectureNote: string;
  photoUrl?: string;
  photoCropTop?: boolean;
  photoCaption?: string;
  needsRealPhoto: boolean;
  photoStatusNote: string;
  memories: CampusMemory[];
}

export interface TreePlacement {
  id: string;
  x: number;
  z: number;
  scale: number;
  variant: 'oak' | 'maple' | 'pine';
  zone: CampusZoneId;
}

export type BuildingInteriorType =
  | 'classroom'
  | 'admin'
  | 'library'
  | 'canteen'
  | 'dorm'
  | 'hall';

export type BuildingStyle =
  | 'white_modern'
  | 'warm_terracotta'
  | 'cream_terracotta'
  | 'b_red_band'
  | 'gdqp_gold'
  | 'c3_pink'
  | 'c5_foreign'
  | 'library_c4';

export interface WalkableBuildingDef {
  id: string;
  code: string;
  name: string;
  sublabel?: string;
  center: [number, number];
  width: number;
  depth: number;
  floors: number;
  rotationY: number;
  style: BuildingStyle;
  interiorType: BuildingInteriorType;
  roomPrefix: string;
  stairSide: 'center' | 'right' | 'none';
  roofType: 'hipped' | 'flat_pergola' | 'flat_slate' | 'canteen_pitched';
  hasFrontPortico?: boolean;
  hasRooftopCupola?: boolean;
  hasGdqpEmblem?: boolean;
  hasBanners?: boolean;
  signSides?: ('front' | 'back' | 'left' | 'right')[];
  boardSubject: string;
  boardLines: string[];
}

export interface CameraInteriorHint {
  insideBuilding: boolean;
  ceilingY: number | null;
  inClosedRoom: boolean;
}

export interface InteriorLocationState {
  buildingId: string | null;
  buildingCode: string | null;
  buildingName: string | null;
  floors: number;
  floor: number;
  roomName: string | null;
  nearExit: boolean;
}

export type MultiplayerStatus = 'offline' | 'connecting' | 'online';

export interface RemotePlayerState {
  id: string;
  name: string;
  classGroup?: string;
  gender: GenderType;
  facultyId: FacultyId;
  outfit: OutfitType;
  x: number;
  y: number;
  z: number;
  yaw: number;
  isFlying: boolean;
  seatId?: string;
  activity?: 'idle' | 'seated' | 'eating' | ExerciseEquipmentType;
  heldItem?: HeldItemType | null;
  diningDish?: HeldItemType | null;
  accessory?: AccessoryType;
  backpack?: BackpackType;
  vehicle?: VehicleType;
  ridingHostId?: string;
  updatedAt: number;
  chatMessage?: string;
  chatAt?: number;
  emote?: EmoteType;
  emoteAt?: number;
}

export type ChatChannel = 'nearby' | 'global';

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderClass?: string;
  facultyId: FacultyId;
  text: string;
  createdAt: number;
  isLocalOnly?: boolean;
}

export interface GuestbookHotspot {
  id: string;
  landmarkId: string;
  title: string;
  subtitle: string;
  position: [number, number, number];
  radius: number;
  accentColor: string;
}

export interface GuestbookEntry {
  id: string;
  hotspotId: string;
  authorName: string;
  authorClass: string;
  message: string;
  createdAt: number;
}

export type FootballGoalSide = 'red' | 'blue';

export interface FootballGoalEvent {
  id: string;
  scorerName: string;
  scorerId?: string;
  goalSide: FootballGoalSide;
  at: number;
}

export interface FootballSyncState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  lastTouchName: string;
  lastTouchId: string;
  seq: number;
  updatedAt: number;
  scoreRed: number;
  scoreBlue: number;
  resetAt?: number;
  goalLockUntil?: number;
  lastGoal?: FootballGoalEvent | null;
}

export interface FootballHUDState {
  inStadium: boolean;
  nearBall: boolean;
  scoreRed: number;
  scoreBlue: number;
  lastTouchName: string;
  goalBanner: FootballGoalEvent | null;
}

export interface KaraokeTrackInfo {
  trackId: string;
  uri: string;
  title: string;
  artist: string;
  durationMs: number;
  previewUrl: string | null;
  spotifyUrl: string;
  coverUrl?: string;
  youtubeIds?: string[];
}

export interface SpotifyPlaylistPreset {
  id: string;
  label: string;
  subtitle: string;
  spotifyUrl: string;
}

export type KaraokeSyncAction =
  | 'track'
  | 'play'
  | 'pause'
  | 'seek'
  | 'variant'
  | 'mode';

export interface StadiumKaraokeState {
  playlistId: string;
  playlistTitle: string;
  trackId: string;
  uri: string;
  title: string;
  artist: string;
  durationMs: number;
  youtubeIds: string[];
  audioVariant: 'vocal' | 'karaoke';
  previewUrl: string | null;
  spotifyUrl: string;
  coverUrl?: string;
  isPlaying: boolean;
  startedAt: number;
  pausedPositionSec?: number;
  seq?: number;
  lastAction?: KaraokeSyncAction;
  djName: string;
  djId: string;
  updatedAt: number;
  playbackMode: 'speaker' | 'spotify_embed';
  embedUri: string;
}

export interface EventRsvpEntry {
  id: string;
  sessionId: string;
  name: string;
  facultyId: FacultyId;
  classGroup?: string;
  joinedAt: number;
}

