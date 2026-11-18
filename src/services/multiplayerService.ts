/**
 * ============================================================================
 * HƯỚNG DẪN CẤU HÌNH FIREBASE REALTIME DATABASE (MULTIPLAYER)
 * ============================================================================
 * Bước 1: Truy cập Firebase Console -> Project của bạn ("hpuni-virtual").
 * Bước 2: Vào mục Build -> Realtime Database -> Bấm "Create Database"
 *         (khuyến nghị chọn Singapore `asia-southeast1` hoặc US, chế độ Test Mode).
 * Bước 3: Copy đường dẫn Database URL và dán vào trường `databaseURL` bên dưới:
 *         - Nếu chọn Singapore: "https://hpuni-virtual-default-rtdb.asia-southeast1.firebasedatabase.app"
 *         - Nếu chọn US:        "https://hpuni-virtual-default-rtdb.firebaseio.com"
 * Bước 4: Đảm bảo `apiKey` khớp với Web App Config của bạn.
 *
 * Lưu ý an toàn: Nếu để trống `apiKey`/`databaseURL` hoặc chưa bật Realtime
 * Database, game sẽ tự động chuyển về chế độ Offline an toàn, không báo lỗi!
 */
export const firebaseConfig = {
  // 👇 Dán API Key từ Firebase Project Settings vào đây:
  apiKey: 'AIzaSyDFyvhcJ7OFiXgXE6cbGeJf_NvClYbxQHE',
  authDomain: 'hpuni-virtual.firebaseapp.com',
  // 👇 Dán Realtime Database URL từ Firebase Console -> Realtime Database vào đây:
  databaseURL:
    'https://hpuni-virtual-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'hpuni-virtual',
  storageBucket: 'hpuni-virtual.firebasestorage.app',
  messagingSenderId: '635186789952',
  appId: '1:635186789952:web:413d47cd4b4a09227ca9a5',
  measurementId: 'G-358TSD2L9E',
};

import { STARTER_EVENT_2011_ATTENDEES } from '../data/event2011';
import { STARTER_GUESTBOOK_ENTRIES } from '../data/guestbook';
import { FACULTIES, UNIFORM_OUTFITS } from '../data/studentProfile';
import { maskBlockedWords, validateUserText } from '../utils/moderation';
import {
  AccessoryType,
  BackpackType,
  ChatMessage,
  EmoteType,
  EventRsvpEntry,
  FacultyId,
  FootballGoalEvent,
  FootballSyncState,
  GenderType,
  GuestbookEntry,
  HeldItemType,
  KaraokeSyncAction,
  LeaderboardEntry,
  MultiplayerStatus,
  OutfitType,
  RemotePlayerState,
  StadiumKaraokeState,
  VehicleType,
} from '../types/campus';

const LOCAL_GUESTBOOK_STORAGE_KEY = 'dhhp-guestbook-local-v1';
const LOCAL_LEADERBOARD_STORAGE_KEY = 'dhhp-leaderboard-local-v1';
const LOCAL_EVENT_RSVP_STORAGE_KEY = 'dhhp-event-rsvp-local-v1';

const FIREBASE_CDN_VERSION = '11.4.0';
const FIREBASE_APP_CDN = `https://www.gstatic.com/firebasejs/${FIREBASE_CDN_VERSION}/firebase-app.js`;
const FIREBASE_AUTH_CDN = `https://www.gstatic.com/firebasejs/${FIREBASE_CDN_VERSION}/firebase-auth.js`;
const FIREBASE_DB_CDN = `https://www.gstatic.com/firebasejs/${FIREBASE_CDN_VERSION}/firebase-database.js`;

const STALE_PLAYER_MS = 120_000;
const CONNECTION_TIMEOUT_MS = 12_000;

async function resolveDatabaseUrl(configuredUrl: string): Promise<string> {
  const cleanUrl = configuredUrl.replace(/\/+$/, '');
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`${cleanUrl}/players.json?shallow=true`, {
      signal: controller.signal,
    });
    window.clearTimeout(timer);
    if (res.status === 404) {
      const body = (await res.json().catch(() => null)) as {
        correctUrl?: string;
      } | null;
      if (body?.correctUrl && body.correctUrl.startsWith('https://')) {
        return body.correctUrl.replace(/\/+$/, '');
      }
    }
  } catch {
    // Ignore probe errors and fall back to configuredUrl
  }
  return cleanUrl;
}

interface FirebaseAppModule {
  initializeApp: (config: typeof firebaseConfig, name?: string) => unknown;
  getApps: () => Array<{ name?: string }>;
}

interface FirebaseAuthUser {
  uid: string;
}

interface FirebaseAuthInstance {
  currentUser: FirebaseAuthUser | null;
}

interface FirebaseAuthModule {
  getAuth: (app: unknown) => FirebaseAuthInstance;
  signInAnonymously: (
    auth: FirebaseAuthInstance
  ) => Promise<{ user: FirebaseAuthUser }>;
}

interface FirebaseDatabaseModule {
  getDatabase: (app: unknown, url?: string) => unknown;
  ref: (db: unknown, path?: string) => unknown;
  set: (reference: unknown, value: unknown) => Promise<void>;
  update: (reference: unknown, values: Record<string, unknown>) => Promise<void>;
  push: (reference: unknown, value?: unknown) => Promise<unknown>;
  remove: (reference: unknown) => Promise<void>;
  onValue: (
    reference: unknown,
    callback: (snapshot: { val: () => unknown; exists: () => boolean }) => void,
    cancelCallback?: (error: Error) => void
  ) => () => void;
  onDisconnect: (reference: unknown) => {
    remove: () => Promise<void>;
    cancel: () => Promise<void>;
  };
  query: (reference: unknown, ...constraints: unknown[]) => unknown;
  limitToLast: (limit: number) => unknown;
}

export interface LocalSyncPayload {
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
  activity?: 'idle' | 'seated' | 'eating' | import('../types/campus').ExerciseEquipmentType;
  heldItem?: HeldItemType | null;
  diningDish?: HeldItemType | null;
  accessory?: AccessoryType;
  backpack?: BackpackType;
  vehicle?: VehicleType;
  ridingHostId?: string;
}

export interface VoiceOutboxEntry {
  sdp?: string;
  sdpAt?: number;
  ice?: string;
  iceAt?: number;
}

export interface VoicePeerSignalState {
  sessionId: string;
  name: string;
  classGroup: string;
  muted: boolean;
  speaking: boolean;
}

export interface MultiplayerCallbacks {
  onStatusChange: (status: MultiplayerStatus) => void;
  onRemotePlayersChange: (players: RemotePlayerState[]) => void;
  onChatMessagesChange: (messages: ChatMessage[]) => void;
}

function isConfigReady(): boolean {
  const key = firebaseConfig.apiKey?.trim() ?? '';
  const dbUrl = firebaseConfig.databaseURL?.trim() ?? '';
  if (!key || !dbUrl) return false;
  if (/YOUR_|PASTE_|REPLACE_|<.*>/i.test(key)) return false;
  if (/YOUR_|PASTE_|REPLACE_|<.*>/i.test(dbUrl)) return false;
  if (!dbUrl.startsWith('https://')) return false;
  return true;
}

function normalizeFaculty(raw: unknown): FacultyId {
  return FACULTIES.some((f) => f.id === raw) ? (raw as FacultyId) : 'cntt';
}

function normalizeOutfit(raw: unknown): OutfitType {
  return UNIFORM_OUTFITS.some((o) => o.id === raw)
    ? (raw as OutfitType)
    : 'windbreaker';
}

function normalizeGender(raw: unknown): GenderType {
  return raw === 'female' ? 'female' : 'male';
}

type PlayerActivityType = NonNullable<LocalSyncPayload['activity']>;
const VALID_ACTIVITIES = new Set<PlayerActivityType>([
  'idle',
  'seated',
  'eating',
  'air_walker',
  'exercise_bike',
  'waist_twister',
  'chest_press',
]);

function normalizeActivity(raw: unknown): PlayerActivityType {
  return typeof raw === 'string' && VALID_ACTIVITIES.has(raw as PlayerActivityType)
    ? (raw as PlayerActivityType)
    : 'idle';
}

const VALID_HELD_ITEMS = new Set<HeldItemType>([
  'banh_mi',
  'tra_cuc',
  'com_suat',
  'nuoc_mia',
  'banh_da_cua',
  'pho_tai',
  'bun_ca',
  'mien_tron',
  'tra_da',
]);

function normalizeHeldItem(raw: unknown): HeldItemType | null {
  return typeof raw === 'string' && VALID_HELD_ITEMS.has(raw as HeldItemType)
    ? (raw as HeldItemType)
    : null;
}

const VALID_ACCESSORIES = new Set<AccessoryType>([
  'none',
  'cap',
  'sunglasses',
  'headphones',
  'grad_hat',
  'bucket_hat',
  'bunny_ears',
  'cat_headphones',
  'halo',
  'crown',
]);

function normalizeAccessory(raw: unknown): AccessoryType {
  return typeof raw === 'string' && VALID_ACCESSORIES.has(raw as AccessoryType)
    ? (raw as AccessoryType)
    : 'none';
}

const VALID_BACKPACKS = new Set<BackpackType>([
  'classic',
  'none',
  'sport_bag',
  'bear_bag',
  'guitar',
  'angel_wings',
  'jetpack',
]);

function normalizeBackpack(raw: unknown): BackpackType {
  return typeof raw === 'string' && VALID_BACKPACKS.has(raw as BackpackType)
    ? (raw as BackpackType)
    : 'classic';
}

const VALID_VEHICLES = new Set<VehicleType>([
  'foot',
  'skateboard',
  'scooter',
  'bike',
  'cruiser_bike',
  'ebike',
]);

function normalizeVehicle(raw: unknown): VehicleType {
  return typeof raw === 'string' && VALID_VEHICLES.has(raw as VehicleType)
    ? (raw as VehicleType)
    : 'foot';
}

export class CampusMultiplayerClient {
  private sessionId = '';
  private authUid = '';
  private db: unknown = null;
  private dbMod: FirebaseDatabaseModule | null = null;
  private playerRef: unknown = null;
  private unsubConnected: (() => void) | null = null;
  private unsubServerOffset: (() => void) | null = null;
  private unsubPlayers: (() => void) | null = null;
  private unsubChat: (() => void) | null = null;
  private serverTimeOffsetMs = 0;
  private karaokeChannel: BroadcastChannel | null = null;
  private lastKaraokeEmitSig = '';
  private connectTimeoutId: number | null = null;
  private callbacks: MultiplayerCallbacks | null = null;
  private currentStatus: MultiplayerStatus = 'offline';
  private lastPayload: LocalSyncPayload | null = null;
  private lastSyncedSignature = '';
  private lastSyncAt = 0;
  private activeChatRef: { text: string; at: number } | null = null;
  private activeEmoteRef: { emote: EmoteType; at: number } | null = null;
  private seenChatAtByPlayer = new Map<string, { remoteAt: number; localSeenAt: number }>();
  private seenEmoteAtByPlayer = new Map<string, { remoteAt: number; localSeenAt: number }>();
  private voiceActive = false;
  private voiceMuted = false;
  private voiceSpeaking = false;
  private voiceOutbox: Record<string, VoiceOutboxEntry> = {};
  private latestVoicePeers: VoicePeerSignalState[] = [];
  private voiceCallbacks: {
    onPeers: (peers: VoicePeerSignalState[]) => void;
    onSignal: (fromId: string, entry: VoiceOutboxEntry) => void;
  } | null = null;
  private disposed = false;

  private setStatus(status: MultiplayerStatus) {
    if (this.currentStatus === status) return;
    this.currentStatus = status;
    this.callbacks?.onStatusChange(status);
  }

  public getStatus(): MultiplayerStatus {
    return this.currentStatus;
  }

  public getServerNow(): number {
    return Math.round(Date.now() + this.serverTimeOffsetMs);
  }

  public async connect(
    sessionId: string,
    initialPayload: LocalSyncPayload,
    callbacks: MultiplayerCallbacks
  ): Promise<void> {
    this.disconnect();
    this.disposed = false;
    this.sessionId = sessionId;
    this.lastPayload = initialPayload;
    this.callbacks = callbacks;

    if (!isConfigReady()) {
      this.setStatus('offline');
      return;
    }

    this.setStatus('connecting');

    this.connectTimeoutId = window.setTimeout(() => {
      if (this.currentStatus === 'connecting' && !this.disposed) {
        this.fallbackOffline();
      }
    }, CONNECTION_TIMEOUT_MS);

    try {
      const [resolvedDbUrl, appMod, authMod, dbMod] = (await Promise.all([
        resolveDatabaseUrl(firebaseConfig.databaseURL),
        import(/* @vite-ignore */ FIREBASE_APP_CDN),
        import(/* @vite-ignore */ FIREBASE_AUTH_CDN),
        import(/* @vite-ignore */ FIREBASE_DB_CDN),
      ])) as [
        string,
        FirebaseAppModule,
        FirebaseAuthModule,
        FirebaseDatabaseModule,
      ];

      if (this.disposed) return;

      const existingApps = appMod.getApps();
      const app =
        existingApps.length > 0
          ? existingApps[0]
          : appMod.initializeApp(firebaseConfig);

      // Ensure Firebase Anonymous Auth is signed in before attaching RTDB listeners
      const auth = authMod.getAuth(app);
      let uid = auth.currentUser?.uid ?? '';
      if (!uid) {
        const cred = await authMod.signInAnonymously(auth);
        uid = cred.user?.uid ?? '';
      }
      if (this.disposed) return;
      this.authUid = uid;

      const db = dbMod.getDatabase(app, resolvedDbUrl);
      this.db = db;
      this.dbMod = dbMod;
      this.playerRef = dbMod.ref(db, `players/${this.sessionId}`);

      const offsetRef = dbMod.ref(db, '.info/serverTimeOffset');
      this.unsubServerOffset = dbMod.onValue(
        offsetRef,
        (snap) => {
          const offset = Number(snap.val() ?? 0);
          if (Number.isFinite(offset)) {
            this.serverTimeOffsetMs = offset;
          }
        },
        () => {
          // Ignore offset probe errors gracefully
        }
      );

      const connectedRef = dbMod.ref(db, '.info/connected');
      this.unsubConnected = dbMod.onValue(
        connectedRef,
        (snap) => {
          if (this.disposed) return;
          const isConnected = Boolean(snap.val());
          if (!isConnected) {
            if (this.currentStatus === 'online') {
              this.setStatus('connecting');
            }
            return;
          }

          if (this.connectTimeoutId !== null) {
            window.clearTimeout(this.connectTimeoutId);
            this.connectTimeoutId = null;
          }

          try {
            dbMod.onDisconnect(this.playerRef).remove().catch(() => {});
          } catch {
            // Safe ignore
          }

          this.setStatus('online');
          if (this.lastPayload) {
            this.pushPlayerState(this.lastPayload, true);
          }
        },
        () => {
          this.fallbackOffline();
        }
      );

      const playersRef = dbMod.ref(db, 'players');
      this.unsubPlayers = dbMod.onValue(
        playersRef,
        (snap) => {
          if (this.disposed) return;
          const val = snap.val() as Record<string, Record<string, unknown>> | null;
          if (!val || typeof val !== 'object') {
            this.callbacks?.onRemotePlayersChange([]);
            return;
          }

          const now = Date.now();
          const remotes: RemotePlayerState[] = [];
          const voicePeers: VoicePeerSignalState[] = [];
          const incomingVoiceSignals: Array<{ fromId: string; entry: VoiceOutboxEntry }> = [];

          for (const [id, raw] of Object.entries(val)) {
            if (id === this.sessionId || !raw || typeof raw !== 'object') continue;
            const updatedAt = Number(raw.updatedAt ?? 0);
            if (updatedAt > 0 && now - updatedAt > STALE_PLAYER_MS) continue;

            const cleanRemoteName =
              typeof raw.name === 'string' && raw.name.trim()
                ? maskBlockedWords(raw.name, 28) || 'Sinh viên ĐHHP'
                : 'Sinh viên ĐHHP';
            const cleanRemoteClass =
              typeof raw.classGroup === 'string' && raw.classGroup.trim()
                ? maskBlockedWords(raw.classGroup, 24) || undefined
                : undefined;

            if (raw.voiceActive === true) {
              voicePeers.push({
                sessionId: id,
                name: cleanRemoteName,
                classGroup: cleanRemoteClass ?? '',
                muted: Boolean(raw.voiceMuted),
                speaking: Boolean(raw.voiceSpeaking),
              });
              if (
                this.voiceActive &&
                raw.voiceOutbox &&
                typeof raw.voiceOutbox === 'object'
              ) {
                const toMe = (raw.voiceOutbox as Record<string, unknown>)[
                  this.sessionId
                ];
                if (toMe && typeof toMe === 'object') {
                  incomingVoiceSignals.push({
                    fromId: id,
                    entry: toMe as VoiceOutboxEntry,
                  });
                }
              }
            }

            const rawChatText =
              typeof raw.chatMessage === 'string'
                ? maskBlockedWords(raw.chatMessage, 100)
                : '';
            const rawChatAt = Number(raw.chatAt ?? 0);

            let activeBubbleText: string | undefined;
            let activeBubbleAt: number | undefined;
            if (rawChatText && rawChatAt > 0) {
              const prevSeen = this.seenChatAtByPlayer.get(id);
              if (!prevSeen || prevSeen.remoteAt !== rawChatAt) {
                // Only pop fresh messages (or within 18s of send) on initial appearance
                const isFreshOnConnect =
                  prevSeen !== undefined || Math.abs(now - rawChatAt) < 18_000;
                if (isFreshOnConnect) {
                  this.seenChatAtByPlayer.set(id, {
                    remoteAt: rawChatAt,
                    localSeenAt: now,
                  });
                } else {
                  this.seenChatAtByPlayer.set(id, {
                    remoteAt: rawChatAt,
                    localSeenAt: 0,
                  });
                }
              }
              const tracked = this.seenChatAtByPlayer.get(id);
              if (tracked && tracked.localSeenAt > 0 && now - tracked.localSeenAt <= 15_500) {
                activeBubbleText = rawChatText.slice(0, 100);
                activeBubbleAt = tracked.localSeenAt;
              }
            }

            const rawEmote = raw.emote;
            const validEmote: EmoteType | undefined =
              rawEmote === 'wave' || rawEmote === 'celebrate' || rawEmote === 'heart'
                ? rawEmote
                : undefined;
            const rawEmoteAt = Number(raw.emoteAt ?? 0);
            let activeEmote: EmoteType | undefined;
            let activeEmoteAt: number | undefined;
            if (validEmote && rawEmoteAt > 0) {
              const prevEmote = this.seenEmoteAtByPlayer.get(id);
              if (!prevEmote || prevEmote.remoteAt !== rawEmoteAt) {
                const isFreshEmote =
                  prevEmote !== undefined || Math.abs(now - rawEmoteAt) < 6_000;
                this.seenEmoteAtByPlayer.set(id, {
                  remoteAt: rawEmoteAt,
                  localSeenAt: isFreshEmote ? now : 0,
                });
              }
              const trackedEmote = this.seenEmoteAtByPlayer.get(id);
              if (
                trackedEmote &&
                trackedEmote.localSeenAt > 0 &&
                now - trackedEmote.localSeenAt <= 3_800
              ) {
                activeEmote = validEmote;
                activeEmoteAt = trackedEmote.localSeenAt;
              }
            }

            remotes.push({
              id,
              name: cleanRemoteName,
              classGroup: cleanRemoteClass,
              gender: normalizeGender(raw.gender),
              facultyId: normalizeFaculty(raw.facultyId),
              outfit: normalizeOutfit(raw.outfit),
              x: Number.isFinite(Number(raw.x)) ? Number(raw.x) : 0,
              y: Number.isFinite(Number(raw.y)) ? Number(raw.y) : 0,
              z: Number.isFinite(Number(raw.z)) ? Number(raw.z) : 0,
              yaw: Number.isFinite(Number(raw.yaw)) ? Number(raw.yaw) : Math.PI,
              isFlying: Boolean(raw.isFlying),
              seatId:
                typeof raw.seatId === 'string' && raw.seatId.trim()
                  ? raw.seatId.trim().slice(0, 64)
                  : undefined,
              activity: normalizeActivity(raw.activity),
              heldItem: normalizeHeldItem(raw.heldItem),
              diningDish: normalizeHeldItem(raw.diningDish),
              accessory: normalizeAccessory(raw.accessory),
              backpack: normalizeBackpack(raw.backpack),
              vehicle: normalizeVehicle(raw.vehicle),
              ridingHostId:
                typeof raw.ridingHostId === 'string' && raw.ridingHostId.trim()
                  ? raw.ridingHostId.trim().slice(0, 64)
                  : undefined,
              updatedAt: updatedAt || now,
              chatMessage: activeBubbleText,
              chatAt: activeBubbleAt,
              emote: activeEmote,
              emoteAt: activeEmoteAt,
            });
          }

          this.latestVoicePeers = voicePeers;
          this.callbacks?.onRemotePlayersChange(remotes);
          this.voiceCallbacks?.onPeers(voicePeers);
          if (incomingVoiceSignals.length > 0 && this.voiceCallbacks) {
            for (const item of incomingVoiceSignals) {
              this.voiceCallbacks.onSignal(item.fromId, item.entry);
            }
          }
        },
        () => {
          this.fallbackOffline();
        }
      );

      const chatQuery = dbMod.query(
        dbMod.ref(db, 'chat'),
        dbMod.limitToLast(35)
      );
      this.unsubChat = dbMod.onValue(
        chatQuery,
        (snap) => {
          if (this.disposed) return;
          const val = snap.val() as Record<string, Record<string, unknown>> | null;
          if (!val || typeof val !== 'object') {
            this.callbacks?.onChatMessagesChange([]);
            return;
          }

          const list: ChatMessage[] = [];
          for (const [id, raw] of Object.entries(val)) {
            if (!raw || typeof raw !== 'object') continue;
            const text =
              typeof raw.text === 'string' ? maskBlockedWords(raw.text, 100) : '';
            if (!text) continue;
            list.push({
              id,
              senderId:
                typeof raw.senderId === 'string' ? raw.senderId : 'unknown',
              senderName:
                typeof raw.senderName === 'string' && raw.senderName.trim()
                  ? maskBlockedWords(raw.senderName, 28) || 'Sinh viên'
                  : 'Sinh viên',
              senderClass:
                typeof raw.senderClass === 'string' && raw.senderClass.trim()
                  ? maskBlockedWords(raw.senderClass, 24) || undefined
                  : undefined,
              facultyId: normalizeFaculty(raw.facultyId),
              text: text.slice(0, 100),
              createdAt: Number(raw.createdAt ?? Date.now()) || Date.now(),
            });
          }
          list.sort((a, b) => a.createdAt - b.createdAt);
          this.callbacks?.onChatMessagesChange(list.slice(-35));
        },
        () => {
          // Ignore chat read failures softly without breaking offline mode
        }
      );
    } catch {
      this.fallbackOffline();
    }
  }

  private fallbackOffline() {
    this.cleanupListenersOnly();
    this.setStatus('offline');
    this.callbacks?.onRemotePlayersChange([]);
  }

  private pushPlayerState(payload: LocalSyncPayload, force = false) {
    if (
      this.disposed ||
      this.currentStatus !== 'online' ||
      !this.dbMod ||
      !this.playerRef
    ) {
      return;
    }

    const rx = Number(payload.x.toFixed(2));
    const ry = Number(payload.y.toFixed(2));
    const rz = Number(payload.z.toFixed(2));
    const ryaw = Number(payload.yaw.toFixed(3));
    const cleanName = maskBlockedWords(payload.name, 28) || 'Sinh viên ĐHHP';
    const classStr = payload.classGroup
      ? maskBlockedWords(payload.classGroup, 24)
      : '';
    const seatIdStr = (payload.seatId ?? '').trim().slice(0, 64);
    const activityStr = payload.activity ?? 'idle';
    const heldItemStr = payload.heldItem ?? '';
    const diningDishStr = payload.diningDish ?? '';
    const accessoryStr = payload.accessory ?? 'none';
    const backpackStr = payload.backpack ?? 'classic';
    const vehicleStr = payload.vehicle ?? 'foot';
    const ridingHostStr = (payload.ridingHostId ?? '').trim().slice(0, 64);
    const sig = `${rx}|${ry}|${rz}|${ryaw}|${payload.isFlying ? 1 : 0}|${seatIdStr}|${activityStr}|${heldItemStr}|${diningDishStr}|${accessoryStr}|${backpackStr}|${vehicleStr}|${ridingHostStr}|${payload.gender}|${payload.outfit}|${payload.facultyId}|${cleanName}|${classStr}`;

    const now = Date.now();
    if (!force && sig === this.lastSyncedSignature && now - this.lastSyncAt < 15_000) {
      return;
    }
    this.lastSyncedSignature = sig;
    this.lastSyncAt = now;

    const record: Record<string, unknown> = {
      uid: this.authUid,
      name: cleanName,
      classGroup: classStr,
      gender: payload.gender,
      facultyId: payload.facultyId,
      outfit: payload.outfit,
      x: rx,
      y: ry,
      z: rz,
      yaw: ryaw,
      isFlying: payload.isFlying,
      seatId: seatIdStr,
      activity: activityStr,
      heldItem: heldItemStr,
      diningDish: diningDishStr,
      accessory: accessoryStr,
      backpack: backpackStr,
      vehicle: vehicleStr,
      ridingHostId: ridingHostStr,
      updatedAt: now,
    };

    if (this.activeChatRef && now - this.activeChatRef.at <= 15_500) {
      record.chatMessage = this.activeChatRef.text;
      record.chatAt = this.activeChatRef.at;
    } else if (this.activeChatRef) {
      this.activeChatRef = null;
    }

    if (this.activeEmoteRef && now - this.activeEmoteRef.at <= 3_800) {
      record.emote = this.activeEmoteRef.emote;
      record.emoteAt = this.activeEmoteRef.at;
    } else if (this.activeEmoteRef) {
      this.activeEmoteRef = null;
    }

    if (this.voiceActive) {
      record.voiceActive = true;
      record.voiceMuted = this.voiceMuted;
      record.voiceSpeaking = this.voiceMuted ? false : this.voiceSpeaking;
      if (Object.keys(this.voiceOutbox).length > 0) {
        record.voiceOutbox = this.voiceOutbox;
      }
    }

    this.dbMod.set(this.playerRef, record).catch(() => {
      this.fallbackOffline();
    });
  }

  public syncLocalPlayer(payload: LocalSyncPayload): void {
    this.lastPayload = payload;
    this.pushPlayerState(payload, false);
  }

  public subscribeVoiceSignals(callbacks: {
    onPeers: (peers: VoicePeerSignalState[]) => void;
    onSignal: (fromId: string, entry: VoiceOutboxEntry) => void;
  }): () => void {
    this.voiceCallbacks = callbacks;
    callbacks.onPeers(this.latestVoicePeers);
    return () => {
      if (this.voiceCallbacks === callbacks) {
        this.voiceCallbacks = null;
      }
    };
  }

  public async setVoicePresence(params: {
    active: boolean;
    muted: boolean;
    speaking: boolean;
  }): Promise<{ ok: boolean; error?: string }> {
    this.voiceActive = params.active;
    this.voiceMuted = params.muted;
    this.voiceSpeaking = params.muted ? false : params.speaking;
    if (!params.active) {
      this.voiceOutbox = {};
    }

    if (
      this.disposed ||
      this.currentStatus !== 'online' ||
      !this.dbMod ||
      !this.playerRef
    ) {
      return { ok: false, error: 'Chưa kết nối máy chủ online.' };
    }

    try {
      await this.dbMod.update(this.playerRef, {
        ...(this.authUid ? { uid: this.authUid } : {}),
        voiceActive: this.voiceActive ? true : null,
        voiceMuted: this.voiceActive ? this.voiceMuted : null,
        voiceSpeaking: this.voiceActive ? this.voiceSpeaking : null,
        ...(!this.voiceActive ? { voiceOutbox: null } : {}),
        updatedAt: Date.now(),
      });
      return { ok: true };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      return {
        ok: false,
        error: /PERMISSION_DENIED/i.test(msg)
          ? 'Firebase Rules chưa cho phép đồng bộ trạng thái thoại.'
          : 'Không thể đồng bộ trạng thái thoại lên Firebase.',
      };
    }
  }

  public async sendVoiceSignal(
    targetId: string,
    entry: VoiceOutboxEntry
  ): Promise<void> {
    if (!this.voiceActive || !targetId) return;
    this.voiceOutbox[targetId] = entry;
    if (
      this.disposed ||
      this.currentStatus !== 'online' ||
      !this.dbMod ||
      !this.db
    ) {
      return;
    }
    try {
      const signalRef = this.dbMod.ref(
        this.db,
        `players/${this.sessionId}/voiceOutbox/${targetId}`
      );
      await this.dbMod.set(signalRef, entry);
    } catch {
      // Safe ignore transient signaling drop
    }
  }

  public clearVoiceTarget(targetId: string): void {
    if (!targetId) return;
    delete this.voiceOutbox[targetId];
    if (
      this.disposed ||
      this.currentStatus !== 'online' ||
      !this.dbMod ||
      !this.db
    ) {
      return;
    }
    try {
      const signalRef = this.dbMod.ref(
        this.db,
        `players/${this.sessionId}/voiceOutbox/${targetId}`
      );
      void this.dbMod.remove(signalRef).catch(() => {});
    } catch {
      // Ignore
    }
  }

  public async triggerEmote(emote: EmoteType): Promise<void> {
    const now = Date.now();
    this.activeEmoteRef = { emote, at: now };
    if (this.currentStatus !== 'online' || !this.dbMod || !this.playerRef) {
      return;
    }
    try {
      await this.dbMod.update(this.playerRef, {
        ...(this.authUid ? { uid: this.authUid } : {}),
        emote,
        emoteAt: now,
        updatedAt: now,
      });
    } catch {
      // Safe ignore
    }
  }

  public async sendNearbyChatMessage(text: string): Promise<boolean> {
    const check = validateUserText(text, {
      maxLen: 100,
      fieldLabel: 'Tin nhắn',
    });
    if (!check.ok) return false;
    const cleanText = check.cleaned;

    const now = Date.now();
    this.activeChatRef = { text: cleanText, at: now };

    if (this.currentStatus !== 'online' || !this.dbMod || !this.db || !this.playerRef) {
      return false;
    }

    try {
      await this.dbMod.update(this.playerRef, {
        ...(this.authUid ? { uid: this.authUid } : {}),
        chatMessage: cleanText,
        chatAt: now,
        updatedAt: now,
      });

      const expectedAt = now;
      window.setTimeout(() => {
        if (this.disposed || this.currentStatus !== 'online' || !this.dbMod || !this.playerRef) {
          return;
        }
        if (this.activeChatRef?.at === expectedAt) {
          this.activeChatRef = null;
          void this.dbMod
            .update(this.playerRef, {
              chatMessage: null,
              chatAt: null,
              updatedAt: Date.now(),
            })
            .catch(() => {});
        }
      }, 15_800);

      return true;
    } catch {
      return false;
    }
  }

  public async sendChatMessage(params: {
    text: string;
    senderName: string;
    senderClass?: string;
    facultyId: FacultyId;
  }): Promise<boolean> {
    const check = validateUserText(params.text, {
      maxLen: 100,
      fieldLabel: 'Tin nhắn',
    });
    if (!check.ok) return false;
    const cleanText = check.cleaned;

    const now = Date.now();

    if (this.currentStatus !== 'online' || !this.dbMod || !this.db) {
      return false;
    }

    try {
      const chatListRef = this.dbMod.ref(this.db, 'chat');
      await this.dbMod.push(chatListRef, {
        uid: this.authUid,
        senderId: this.sessionId,
        senderName: maskBlockedWords(params.senderName, 28) || 'Sinh viên',
        senderClass: params.senderClass
          ? maskBlockedWords(params.senderClass, 24)
          : '',
        facultyId: params.facultyId,
        text: cleanText,
        createdAt: now,
      });
      return true;
    } catch {
      return false;
    }
  }

  public subscribeGuestbook(
    hotspotId: string,
    onEntries: (entries: GuestbookEntry[]) => void
  ): () => void {
    const starters = STARTER_GUESTBOOK_ENTRIES[hotspotId] ?? [];
    const loadLocal = (): GuestbookEntry[] => {
      try {
        const raw = localStorage.getItem(LOCAL_GUESTBOOK_STORAGE_KEY);
        const parsed = raw ? (JSON.parse(raw) as Record<string, GuestbookEntry[]>) : {};
        const userList = Array.isArray(parsed?.[hotspotId]) ? parsed[hotspotId] : [];
        return [...userList, ...starters].sort((a, b) => b.createdAt - a.createdAt);
      } catch {
        return [...starters];
      }
    };

    if (this.currentStatus !== 'online' || !this.dbMod || !this.db) {
      onEntries(loadLocal());
      return () => {};
    }

    const gbQuery = this.dbMod.query(
      this.dbMod.ref(this.db, `guestbook/${hotspotId}`),
      this.dbMod.limitToLast(40)
    );
    return this.dbMod.onValue(
      gbQuery,
      (snap) => {
        const val = snap.val() as Record<string, Record<string, unknown>> | null;
        const remoteList: GuestbookEntry[] = [];
        if (val && typeof val === 'object') {
          for (const [id, raw] of Object.entries(val)) {
            if (!raw || typeof raw !== 'object') continue;
            const msg =
              typeof raw.message === 'string'
                ? maskBlockedWords(raw.message, 180)
                : '';
            if (!msg) continue;
            remoteList.push({
              id,
              hotspotId,
              authorName:
                typeof raw.authorName === 'string' && raw.authorName.trim()
                  ? maskBlockedWords(raw.authorName, 28) || 'Sinh viên ĐHHP'
                  : 'Sinh viên ĐHHP',
              authorClass:
                typeof raw.authorClass === 'string' && raw.authorClass.trim()
                  ? maskBlockedWords(raw.authorClass, 24) || 'Sinh viên'
                  : 'Sinh viên',
              message: msg.slice(0, 180),
              createdAt: Number(raw.createdAt ?? Date.now()) || Date.now(),
            });
          }
        }
        const merged = [...remoteList, ...starters].sort(
          (a, b) => b.createdAt - a.createdAt
        );
        onEntries(merged);
      },
      () => {
        onEntries(loadLocal());
      }
    );
  }

  public async addGuestbookEntry(
    hotspotId: string,
    params: { authorName: string; authorClass: string; message: string }
  ): Promise<GuestbookEntry | null> {
    const msgCheck = validateUserText(params.message, {
      maxLen: 180,
      fieldLabel: 'Lời nhắn',
    });
    if (!msgCheck.ok) return null;

    const authorCheck = validateUserText(params.authorName, {
      maxLen: 28,
      required: false,
      fieldLabel: 'Tên hiển thị',
    });
    const classCheck = validateUserText(params.authorClass, {
      maxLen: 24,
      required: false,
      fieldLabel: 'Lớp / Khóa',
    });

    const cleanMsg = msgCheck.cleaned;
    const cleanAuthor =
      (authorCheck.ok ? authorCheck.cleaned : '') || 'Sinh viên ĐHHP';
    const cleanClass =
      (classCheck.ok ? classCheck.cleaned : '') || 'ĐH Hải Phòng';

    const now = Date.now();
    const localEntry: GuestbookEntry = {
      id: `gb-${now}-${Math.random().toString(36).slice(2, 6)}`,
      hotspotId,
      authorName: cleanAuthor,
      authorClass: cleanClass,
      message: cleanMsg,
      createdAt: now,
    };

    if (this.currentStatus === 'online' && this.dbMod && this.db) {
      try {
        const gbRef = this.dbMod.ref(this.db, `guestbook/${hotspotId}`);
        await this.dbMod.push(gbRef, {
          uid: this.authUid,
          authorName: cleanAuthor,
          authorClass: cleanClass,
          message: cleanMsg,
          createdAt: now,
        });
        return localEntry;
      } catch {
        // Fall through to localStorage
      }
    }

    try {
      const raw = localStorage.getItem(LOCAL_GUESTBOOK_STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as Record<string, GuestbookEntry[]>) : {};
      const prev = Array.isArray(parsed?.[hotspotId]) ? parsed[hotspotId] : [];
      const next = {
        ...parsed,
        [hotspotId]: [localEntry, ...prev].slice(0, 40),
      };
      localStorage.setItem(LOCAL_GUESTBOOK_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
    return localEntry;
  }

  public getSessionId(): string {
    return this.sessionId;
  }

  public subscribeFootball(
    onUpdate: (state: FootballSyncState | null) => void
  ): () => void {
    if (this.currentStatus !== 'online' || !this.dbMod || !this.db) {
      onUpdate(null);
      return () => {};
    }

    const ballRef = this.dbMod.ref(this.db, 'minigames/football');
    return this.dbMod.onValue(
      ballRef,
      (snap) => {
        const raw = snap.val() as Record<string, unknown> | null;
        if (!raw || typeof raw !== 'object') {
          onUpdate(null);
          return;
        }
        const rawGoal = raw.lastGoal as Record<string, unknown> | null | undefined;
        let lastGoal: FootballGoalEvent | null = null;
        if (rawGoal && typeof rawGoal === 'object' && typeof rawGoal.id === 'string') {
          lastGoal = {
            id: rawGoal.id,
            scorerName:
              typeof rawGoal.scorerName === 'string' && rawGoal.scorerName.trim()
                ? maskBlockedWords(rawGoal.scorerName, 28) || 'Sinh viên ĐHHP'
                : 'Sinh viên ĐHHP',
            scorerId:
              typeof rawGoal.scorerId === 'string' ? rawGoal.scorerId : undefined,
            goalSide: rawGoal.goalSide === 'blue' ? 'blue' : 'red',
            at: Number(rawGoal.at ?? 0) || this.getServerNow(),
          };
        }

        const state: FootballSyncState = {
          x: Number.isFinite(Number(raw.x)) ? Number(raw.x) : -22,
          y: Number.isFinite(Number(raw.y)) ? Number(raw.y) : 0.382,
          z: Number.isFinite(Number(raw.z)) ? Number(raw.z) : -69,
          vx: Number.isFinite(Number(raw.vx)) ? Number(raw.vx) : 0,
          vy: Number.isFinite(Number(raw.vy)) ? Number(raw.vy) : 0,
          vz: Number.isFinite(Number(raw.vz)) ? Number(raw.vz) : 0,
          lastTouchName:
            typeof raw.lastTouchName === 'string' && raw.lastTouchName.trim()
              ? maskBlockedWords(raw.lastTouchName, 28) || 'Sinh viên ĐHHP'
              : 'Sinh viên ĐHHP',
          lastTouchId:
            typeof raw.lastTouchId === 'string' ? raw.lastTouchId : '',
          seq: Number.isFinite(Number(raw.seq)) ? Number(raw.seq) : 0,
          updatedAt: Number.isFinite(Number(raw.updatedAt))
            ? Number(raw.updatedAt)
            : this.getServerNow(),
          scoreRed: Math.max(0, Math.floor(Number(raw.scoreRed ?? 0) || 0)),
          scoreBlue: Math.max(0, Math.floor(Number(raw.scoreBlue ?? 0) || 0)),
          resetAt: Number.isFinite(Number(raw.resetAt))
            ? Number(raw.resetAt)
            : undefined,
          goalLockUntil: Number.isFinite(Number(raw.goalLockUntil))
            ? Number(raw.goalLockUntil)
            : undefined,
          lastGoal,
        };
        onUpdate(state);
      },
      () => {
        // Ignore football read failures silently in offline mode
      }
    );
  }

  public publishFootballState(state: FootballSyncState): void {
    if (
      this.disposed ||
      this.currentStatus !== 'online' ||
      !this.dbMod ||
      !this.db
    ) {
      return;
    }
    const ballRef = this.dbMod.ref(this.db, 'minigames/football');
    const cleanPayload: Record<string, unknown> = {
      x: Number(state.x.toFixed(3)),
      y: Number(state.y.toFixed(3)),
      z: Number(state.z.toFixed(3)),
      vx: Number(state.vx.toFixed(3)),
      vy: Number(state.vy.toFixed(3)),
      vz: Number(state.vz.toFixed(3)),
      lastTouchName: state.lastTouchName.slice(0, 28),
      lastTouchId: state.lastTouchId,
      seq: state.seq,
      updatedAt: state.updatedAt,
      scoreRed: state.scoreRed,
      scoreBlue: state.scoreBlue,
    };
    if (state.resetAt) cleanPayload.resetAt = state.resetAt;
    if (state.goalLockUntil) cleanPayload.goalLockUntil = state.goalLockUntil;
    if (state.lastGoal) cleanPayload.lastGoal = state.lastGoal;

    this.dbMod.set(ballRef, cleanPayload).catch(() => {});
  }

  public subscribeStadiumKaraoke(
    onUpdate: (state: StadiumKaraokeState | null) => void
  ): () => void {
    const validActions = new Set<KaraokeSyncAction>([
      'track',
      'play',
      'pause',
      'seek',
      'variant',
      'mode',
    ]);

    const parseRawKaraoke = (
      raw: Record<string, unknown> | null
    ): StadiumKaraokeState | null => {
      if (!raw || typeof raw !== 'object' || typeof raw.trackId !== 'string') {
        return null;
      }
      const wasLegacyKaraoke = raw.audioVariant === 'karaoke';
      const youtubeIds =
        !wasLegacyKaraoke && Array.isArray(raw.youtubeIds)
          ? raw.youtubeIds
              .filter(
                (id): id is string =>
                  typeof id === 'string' && /^[A-Za-z0-9_-]{11}$/.test(id)
              )
              .slice(0, 6)
          : [];
      const rawDur = Number(raw.durationMs ?? 200_000);
      const durationMs =
        Number.isFinite(rawDur) && rawDur > 35_000 ? rawDur : 200_000;
      const rawPausedSec = Number(raw.pausedPositionSec ?? 0);
      const pausedPositionSec =
        Number.isFinite(rawPausedSec) && rawPausedSec >= 0
          ? Math.min(durationMs / 1000, rawPausedSec)
          : 0;
      const rawSeq = Number(raw.seq ?? 0);
      const seq = Number.isFinite(rawSeq) && rawSeq >= 0 ? Math.floor(rawSeq) : 0;
      const lastAction =
        typeof raw.lastAction === 'string' &&
        validActions.has(raw.lastAction as KaraokeSyncAction)
          ? (raw.lastAction as KaraokeSyncAction)
          : undefined;

      return {
        playlistId:
          typeof raw.playlistId === 'string' && raw.playlistId
            ? raw.playlistId
            : '37i9dQZEVXbLdGSmz6xilI',
        playlistTitle:
          typeof raw.playlistTitle === 'string' && raw.playlistTitle
            ? raw.playlistTitle.slice(0, 80)
            : 'Top 50 Việt Nam',
        trackId: raw.trackId.slice(0, 40),
        uri:
          typeof raw.uri === 'string'
            ? raw.uri.slice(0, 80)
            : `spotify:track:${raw.trackId}`,
        title:
          typeof raw.title === 'string' && raw.title.trim()
            ? raw.title.trim().slice(0, 90)
            : 'Spotify Track',
        artist:
          typeof raw.artist === 'string' && raw.artist.trim()
            ? raw.artist.trim().slice(0, 90)
            : 'Nhiều nghệ sĩ',
        durationMs,
        youtubeIds,
        audioVariant: 'vocal',
        previewUrl:
          typeof raw.previewUrl === 'string' && raw.previewUrl.startsWith('https://')
            ? raw.previewUrl
            : null,
        spotifyUrl:
          typeof raw.spotifyUrl === 'string' && raw.spotifyUrl.startsWith('https://')
            ? raw.spotifyUrl
            : `https://open.spotify.com/track/${raw.trackId}`,
        coverUrl:
          typeof raw.coverUrl === 'string' && raw.coverUrl.startsWith('https://')
            ? raw.coverUrl
            : undefined,
        isPlaying: Boolean(raw.isPlaying),
        startedAt: Number(raw.startedAt ?? 0) || 0,
        pausedPositionSec,
        seq,
        lastAction,
        djName:
          typeof raw.djName === 'string' && raw.djName.trim()
            ? raw.djName.trim().slice(0, 28)
            : 'Sinh viên ĐHHP',
        djId: typeof raw.djId === 'string' ? raw.djId : '',
        updatedAt: Number(raw.updatedAt ?? Date.now()) || Date.now(),
        playbackMode: 'speaker',
        embedUri:
          typeof raw.embedUri === 'string' && raw.embedUri
            ? raw.embedUri.slice(0, 80)
            : `spotify:track:${raw.trackId}`,
      };
    };

    const emitIdempotent = (parsed: StadiumKaraokeState | null) => {
      if (!parsed) {
        onUpdate(null);
        return;
      }
      const sig = `${parsed.seq ?? 0}|${parsed.updatedAt}|${parsed.trackId}|${parsed.audioVariant}|${parsed.isPlaying ? 1 : 0}|${parsed.startedAt}|${(parsed.pausedPositionSec ?? 0).toFixed(2)}|${parsed.youtubeIds.join(',')}|${parsed.playbackMode}|${parsed.embedUri}`;
      if (sig === this.lastKaraokeEmitSig) return;
      this.lastKaraokeEmitSig = sig;
      onUpdate(parsed);
    };

    const loadLocal = (): StadiumKaraokeState | null => {
      try {
        const raw = localStorage.getItem('dhhp-stadium-karaoke-v1');
        return raw ? parseRawKaraoke(JSON.parse(raw) as Record<string, unknown>) : null;
      } catch {
        return null;
      }
    };

    let bc: BroadcastChannel | null = null;
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        bc = new BroadcastChannel('dhhp-stadium-karaoke-v2');
        bc.onmessage = (ev: MessageEvent<Record<string, unknown>>) => {
          const parsed = parseRawKaraoke(ev.data ?? null);
          if (parsed) {
            emitIdempotent(parsed);
          }
        };
      } catch {
        bc = null;
      }
    }

    const onStorage = (ev: StorageEvent) => {
      if (ev.key !== 'dhhp-stadium-karaoke-v1' || !ev.newValue) return;
      try {
        const parsed = parseRawKaraoke(JSON.parse(ev.newValue) as Record<string, unknown>);
        if (parsed) {
          emitIdempotent(parsed);
        }
      } catch {
        // Ignore malformed storage payload
      }
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', onStorage);
    }

    const cleanupLocalBus = () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('storage', onStorage);
      }
      if (bc) {
        try {
          bc.close();
        } catch {
          // Ignore
        }
      }
    };

    if (this.currentStatus !== 'online' || !this.dbMod || !this.db) {
      emitIdempotent(loadLocal());
      return cleanupLocalBus;
    }

    const karaokeRef = this.dbMod.ref(this.db, 'minigames/stadiumKaraoke');
    const unsubRtdb = this.dbMod.onValue(
      karaokeRef,
      (snap) => {
        const raw = snap.val() as Record<string, unknown> | null;
        const parsed = parseRawKaraoke(raw);
        if (parsed) {
          try {
            localStorage.setItem('dhhp-stadium-karaoke-v1', JSON.stringify(parsed));
          } catch {
            // Ignore quota
          }
        }
        emitIdempotent(parsed);
      },
      () => {
        emitIdempotent(loadLocal());
      }
    );

    return () => {
      unsubRtdb();
      cleanupLocalBus();
    };
  }

  public publishStadiumKaraoke(state: StadiumKaraokeState): void {
    const cleanRecord: Record<string, unknown> = {
      playlistId: state.playlistId.slice(0, 40),
      playlistTitle: state.playlistTitle.slice(0, 80),
      trackId: state.trackId.slice(0, 40),
      uri: state.uri.slice(0, 80),
      title: state.title.slice(0, 90),
      artist: state.artist.slice(0, 90),
      durationMs: Math.max(40_000, Math.round(state.durationMs || 200_000)),
      youtubeIds: (state.youtubeIds ?? [])
        .filter((id) => /^[A-Za-z0-9_-]{11}$/.test(id))
        .slice(0, 6),
      audioVariant: 'vocal',
      previewUrl: state.previewUrl ?? '',
      spotifyUrl: state.spotifyUrl.slice(0, 120),
      coverUrl: state.coverUrl ?? '',
      isPlaying: Boolean(state.isPlaying),
      startedAt: Math.round(state.startedAt || 0),
      pausedPositionSec: Number(
        Math.max(0, state.pausedPositionSec ?? 0).toFixed(2)
      ),
      seq: Math.max(0, Math.floor(state.seq ?? 0)),
      lastAction: state.lastAction ?? 'track',
      djName: state.djName.slice(0, 28),
      djId: state.djId.slice(0, 40),
      updatedAt: Math.round(state.updatedAt || this.getServerNow()),
      playbackMode: 'speaker',
      embedUri: state.embedUri.slice(0, 80),
    };

    try {
      localStorage.setItem('dhhp-stadium-karaoke-v1', JSON.stringify(cleanRecord));
    } catch {
      // Ignore storage quota errors
    }

    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        if (!this.karaokeChannel) {
          this.karaokeChannel = new BroadcastChannel('dhhp-stadium-karaoke-v2');
        }
        this.karaokeChannel.postMessage(cleanRecord);
      } catch {
        // Ignore BroadcastChannel errors
      }
    }

    if (
      this.disposed ||
      this.currentStatus !== 'online' ||
      !this.dbMod ||
      !this.db
    ) {
      return;
    }

    const karaokeRef = this.dbMod.ref(this.db, 'minigames/stadiumKaraoke');
    this.dbMod.set(karaokeRef, cleanRecord).catch(() => {});
  }

  public subscribeLeaderboard(
    onEntries: (entries: LeaderboardEntry[]) => void
  ): () => void {
    const loadLocal = (): LeaderboardEntry[] => {
      try {
        const raw = localStorage.getItem(LOCAL_LEADERBOARD_STORAGE_KEY);
        const list = raw ? (JSON.parse(raw) as LeaderboardEntry[]) : [];
        return Array.isArray(list)
          ? list.sort((a, b) => b.repPoints - a.repPoints || b.goalsScored - a.goalsScored)
          : [];
      } catch {
        return [];
      }
    };

    if (this.currentStatus !== 'online' || !this.dbMod || !this.db) {
      onEntries(loadLocal());
      return () => {};
    }

    const lbRef = this.dbMod.ref(this.db, 'leaderboard');
    return this.dbMod.onValue(
      lbRef,
      (snap) => {
        const val = snap.val() as Record<string, Record<string, unknown>> | null;
        if (!val || typeof val !== 'object') {
          onEntries([]);
          return;
        }
        const rows: LeaderboardEntry[] = [];
        for (const [id, raw] of Object.entries(val)) {
          if (!raw || typeof raw !== 'object') continue;
          const name =
            typeof raw.name === 'string' && raw.name.trim()
              ? maskBlockedWords(raw.name, 28) || 'Sinh viên ĐHHP'
              : 'Sinh viên ĐHHP';
          rows.push({
            id,
            name,
            classGroup:
              typeof raw.classGroup === 'string' && raw.classGroup.trim()
                ? maskBlockedWords(raw.classGroup, 24) || undefined
                : undefined,
            facultyId: normalizeFaculty(raw.facultyId),
            repPoints: Math.max(0, Math.floor(Number(raw.repPoints ?? 0) || 0)),
            goalsScored: Math.max(0, Math.floor(Number(raw.goalsScored ?? 0) || 0)),
            bestLapSec:
              typeof raw.bestLapSec === 'number' && Number.isFinite(raw.bestLapSec)
                ? Number(raw.bestLapSec.toFixed(2))
                : null,
            updatedAt: Number(raw.updatedAt ?? Date.now()) || Date.now(),
          });
        }
        rows.sort(
          (a, b) =>
            b.repPoints - a.repPoints ||
            b.goalsScored - a.goalsScored ||
            b.updatedAt - a.updatedAt
        );
        onEntries(rows.slice(0, 30));
      },
      () => {
        onEntries(loadLocal());
      }
    );
  }

  public async publishLeaderboardEntry(params: {
    studentId: string;
    name: string;
    classGroup?: string;
    facultyId: FacultyId;
    repPoints: number;
    goalsScored: number;
    bestLapSec?: number | null;
  }): Promise<void> {
    const entryId = (params.studentId || this.sessionId || 'local').replace(/[.#$/[\]]/g, '_');
    const cleanEntry: LeaderboardEntry = {
      id: entryId,
      name: maskBlockedWords(params.name, 28) || 'Sinh viên ĐHHP',
      classGroup: params.classGroup
        ? maskBlockedWords(params.classGroup, 24) || undefined
        : undefined,
      facultyId: params.facultyId,
      repPoints: Math.max(0, Math.floor(params.repPoints)),
      goalsScored: Math.max(0, Math.floor(params.goalsScored)),
      bestLapSec:
        typeof params.bestLapSec === 'number' && Number.isFinite(params.bestLapSec)
          ? Number(params.bestLapSec.toFixed(2))
          : null,
      updatedAt: Date.now(),
    };

    try {
      const raw = localStorage.getItem(LOCAL_LEADERBOARD_STORAGE_KEY);
      const prev = raw ? (JSON.parse(raw) as LeaderboardEntry[]) : [];
      const filtered = Array.isArray(prev) ? prev.filter((r) => r.id !== entryId) : [];
      const next = [cleanEntry, ...filtered]
        .sort((a, b) => b.repPoints - a.repPoints || b.goalsScored - a.goalsScored)
        .slice(0, 30);
      localStorage.setItem(LOCAL_LEADERBOARD_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }

    if (this.currentStatus !== 'online' || !this.dbMod || !this.db) {
      return;
    }

    try {
      const entryRef = this.dbMod.ref(this.db, `leaderboard/${entryId}`);
      await this.dbMod.set(entryRef, {
        ...(this.authUid ? { uid: this.authUid } : {}),
        name: cleanEntry.name,
        classGroup: cleanEntry.classGroup ?? '',
        facultyId: cleanEntry.facultyId,
        repPoints: cleanEntry.repPoints,
        goalsScored: cleanEntry.goalsScored,
        bestLapSec: cleanEntry.bestLapSec ?? null,
        updatedAt: cleanEntry.updatedAt,
      });
    } catch {
      // Ignore write failures in fallback
    }
  }

  public subscribeEventRsvp(
    eventId: string,
    onEntries: (entries: EventRsvpEntry[]) => void
  ): () => void {
    const validFaculties = new Set<FacultyId>(FACULTIES.map((f) => f.id));
    const loadLocal = (): EventRsvpEntry[] => {
      try {
        const raw = localStorage.getItem(LOCAL_EVENT_RSVP_STORAGE_KEY);
        const parsed = raw ? (JSON.parse(raw) as Record<string, EventRsvpEntry[]>) : {};
        const userList = Array.isArray(parsed?.[eventId]) ? parsed[eventId] : [];
        return [...userList, ...STARTER_EVENT_2011_ATTENDEES].sort(
          (a, b) => b.joinedAt - a.joinedAt
        );
      } catch {
        return [...STARTER_EVENT_2011_ATTENDEES];
      }
    };

    if (this.currentStatus !== 'online' || !this.dbMod || !this.db) {
      onEntries(loadLocal());
      return () => {};
    }

    const rsvpQuery = this.dbMod.query(
      this.dbMod.ref(this.db, `events/${eventId}/attendees`),
      this.dbMod.limitToLast(60)
    );
    return this.dbMod.onValue(
      rsvpQuery,
      (snap) => {
        const val = snap.val() as Record<string, Record<string, unknown>> | null;
        const remoteList: EventRsvpEntry[] = [];
        if (val && typeof val === 'object') {
          for (const [id, raw] of Object.entries(val)) {
            if (!raw || typeof raw !== 'object') continue;
            const name =
              typeof raw.name === 'string' && raw.name.trim()
                ? maskBlockedWords(raw.name, 28)
                : '';
            if (!name) continue;
            const rawFaculty = String(raw.facultyId ?? 'cntt') as FacultyId;
            remoteList.push({
              id,
              sessionId:
                typeof raw.sessionId === 'string' && raw.sessionId.trim()
                  ? raw.sessionId
                  : id,
              name,
              facultyId: validFaculties.has(rawFaculty) ? rawFaculty : 'cntt',
              classGroup:
                typeof raw.classGroup === 'string' && raw.classGroup.trim()
                  ? maskBlockedWords(raw.classGroup, 24) || undefined
                  : undefined,
              joinedAt: Number(raw.joinedAt ?? Date.now()) || Date.now(),
            });
          }
        }
        const merged = [...remoteList, ...STARTER_EVENT_2011_ATTENDEES].sort(
          (a, b) => b.joinedAt - a.joinedAt
        );
        onEntries(merged);
      },
      () => {
        onEntries(loadLocal());
      }
    );
  }

  public async setEventRsvp(
    eventId: string,
    joining: boolean,
    params: { name: string; facultyId: FacultyId; classGroup?: string }
  ): Promise<boolean> {
    const cleanName = maskBlockedWords(params.name, 28) || 'Sinh viên ĐHHP';
    const cleanClass = params.classGroup
      ? maskBlockedWords(params.classGroup, 24)
      : '';
    const now = this.getServerNow();

    // Persist locally too so offline/reload keeps local RSVP state cleanly
    try {
      const raw = localStorage.getItem(LOCAL_EVENT_RSVP_STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as Record<string, EventRsvpEntry[]>) : {};
      const prev = Array.isArray(parsed?.[eventId]) ? parsed[eventId] : [];
      const filtered = prev.filter((e) => e.sessionId !== this.sessionId);
      const nextList = joining
        ? [
            {
              id: this.sessionId,
              sessionId: this.sessionId,
              name: cleanName,
              facultyId: params.facultyId,
              classGroup: cleanClass || undefined,
              joinedAt: now,
            },
            ...filtered,
          ].slice(0, 60)
        : filtered;
      localStorage.setItem(
        LOCAL_EVENT_RSVP_STORAGE_KEY,
        JSON.stringify({ ...parsed, [eventId]: nextList })
      );
    } catch {
      // Ignore storage errors
    }

    if (this.currentStatus === 'online' && this.dbMod && this.db) {
      try {
        const attendeeRef = this.dbMod.ref(
          this.db,
          `events/${eventId}/attendees/${this.sessionId}`
        );
        if (joining) {
          await this.dbMod.set(attendeeRef, {
            uid: this.authUid,
            sessionId: this.sessionId,
            name: cleanName,
            facultyId: params.facultyId,
            classGroup: cleanClass,
            joinedAt: now,
          });
        } else {
          await this.dbMod.remove(attendeeRef);
        }
        return true;
      } catch {
        return false;
      }
    }

    return true;
  }

  private cleanupListenersOnly() {
    if (this.connectTimeoutId !== null) {
      window.clearTimeout(this.connectTimeoutId);
      this.connectTimeoutId = null;
    }
    this.unsubConnected?.();
    this.unsubServerOffset?.();
    this.unsubPlayers?.();
    this.unsubChat?.();
    this.unsubConnected = null;
    this.unsubServerOffset = null;
    this.unsubPlayers = null;
    this.unsubChat = null;
  }

  public disconnect(): void {
    this.disposed = true;
    this.cleanupListenersOnly();
    if (this.karaokeChannel) {
      try {
        this.karaokeChannel.close();
      } catch {
        // Ignore
      }
      this.karaokeChannel = null;
    }
    if (this.dbMod && this.playerRef) {
      try {
        this.dbMod.remove(this.playerRef).catch(() => {});
      } catch {
        // Safe ignore
      }
    }
    this.playerRef = null;
    this.db = null;
    this.dbMod = null;
    this.lastSyncedSignature = '';
    this.lastKaraokeEmitSig = '';
    this.seenChatAtByPlayer.clear();
    this.seenEmoteAtByPlayer.clear();
    this.voiceActive = false;
    this.voiceMuted = false;
    this.voiceSpeaking = false;
    this.voiceOutbox = {};
    this.latestVoicePeers = [];
    this.voiceCallbacks = null;
    this.currentStatus = 'offline';
  }
}

export const multiplayerClient = new CampusMultiplayerClient();
