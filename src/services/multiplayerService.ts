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

import { FACULTIES, UNIFORM_OUTFITS } from '../data/studentProfile';
import {
  ChatMessage,
  FacultyId,
  MultiplayerStatus,
  OutfitType,
  RemotePlayerState,
} from '../types/campus';

const FIREBASE_CDN_VERSION = '11.4.0';
const FIREBASE_APP_CDN = `https://www.gstatic.com/firebasejs/${FIREBASE_CDN_VERSION}/firebase-app.js`;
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
  facultyId: FacultyId;
  outfit: OutfitType;
  x: number;
  y: number;
  z: number;
  yaw: number;
  isFlying: boolean;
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

export class CampusMultiplayerClient {
  private sessionId = '';
  private db: unknown = null;
  private dbMod: FirebaseDatabaseModule | null = null;
  private playerRef: unknown = null;
  private unsubConnected: (() => void) | null = null;
  private unsubPlayers: (() => void) | null = null;
  private unsubChat: (() => void) | null = null;
  private connectTimeoutId: number | null = null;
  private callbacks: MultiplayerCallbacks | null = null;
  private currentStatus: MultiplayerStatus = 'offline';
  private lastPayload: LocalSyncPayload | null = null;
  private lastSyncedSignature = '';
  private lastSyncAt = 0;
  private activeChatRef: { text: string; at: number } | null = null;
  private seenChatAtByPlayer = new Map<string, { remoteAt: number; localSeenAt: number }>();
  private disposed = false;

  private setStatus(status: MultiplayerStatus) {
    if (this.currentStatus === status) return;
    this.currentStatus = status;
    this.callbacks?.onStatusChange(status);
  }

  public getStatus(): MultiplayerStatus {
    return this.currentStatus;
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
      const [resolvedDbUrl, appMod, dbMod] = (await Promise.all([
        resolveDatabaseUrl(firebaseConfig.databaseURL),
        import(/* @vite-ignore */ FIREBASE_APP_CDN),
        import(/* @vite-ignore */ FIREBASE_DB_CDN),
      ])) as [string, FirebaseAppModule, FirebaseDatabaseModule];

      if (this.disposed) return;

      const existingApps = appMod.getApps();
      const app =
        existingApps.length > 0
          ? existingApps[0]
          : appMod.initializeApp(firebaseConfig);

      const db = dbMod.getDatabase(app, resolvedDbUrl);
      this.db = db;
      this.dbMod = dbMod;
      this.playerRef = dbMod.ref(db, `players/${this.sessionId}`);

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

          for (const [id, raw] of Object.entries(val)) {
            if (id === this.sessionId || !raw || typeof raw !== 'object') continue;
            const updatedAt = Number(raw.updatedAt ?? 0);
            if (updatedAt > 0 && now - updatedAt > STALE_PLAYER_MS) continue;

            const rawChatText =
              typeof raw.chatMessage === 'string' ? raw.chatMessage.trim() : '';
            const rawChatAt = Number(raw.chatAt ?? 0);

            let activeBubbleText: string | undefined;
            let activeBubbleAt: number | undefined;
            if (rawChatText && rawChatAt > 0) {
              const prevSeen = this.seenChatAtByPlayer.get(id);
              if (!prevSeen || prevSeen.remoteAt !== rawChatAt) {
                // Only pop fresh messages (or within 6s of send) on initial appearance
                const isFreshOnConnect =
                  prevSeen !== undefined || Math.abs(now - rawChatAt) < 10_000;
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
              if (tracked && tracked.localSeenAt > 0 && now - tracked.localSeenAt <= 5_200) {
                activeBubbleText = rawChatText.slice(0, 100);
                activeBubbleAt = tracked.localSeenAt;
              }
            }

            remotes.push({
              id,
              name:
                typeof raw.name === 'string' && raw.name.trim()
                  ? raw.name.trim().slice(0, 28)
                  : 'Sinh viên ĐHHP',
              facultyId: normalizeFaculty(raw.facultyId),
              outfit: normalizeOutfit(raw.outfit),
              x: Number.isFinite(Number(raw.x)) ? Number(raw.x) : 0,
              y: Number.isFinite(Number(raw.y)) ? Number(raw.y) : 0,
              z: Number.isFinite(Number(raw.z)) ? Number(raw.z) : 0,
              yaw: Number.isFinite(Number(raw.yaw)) ? Number(raw.yaw) : Math.PI,
              isFlying: Boolean(raw.isFlying),
              updatedAt: updatedAt || now,
              chatMessage: activeBubbleText,
              chatAt: activeBubbleAt,
            });
          }

          this.callbacks?.onRemotePlayersChange(remotes);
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
            const text = typeof raw.text === 'string' ? raw.text.trim() : '';
            if (!text) continue;
            list.push({
              id,
              senderId:
                typeof raw.senderId === 'string' ? raw.senderId : 'unknown',
              senderName:
                typeof raw.senderName === 'string' && raw.senderName.trim()
                  ? raw.senderName.trim().slice(0, 28)
                  : 'Sinh viên',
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
    const sig = `${rx}|${ry}|${rz}|${ryaw}|${payload.isFlying ? 1 : 0}|${payload.outfit}|${payload.facultyId}|${payload.name}`;

    const now = Date.now();
    if (!force && sig === this.lastSyncedSignature && now - this.lastSyncAt < 15_000) {
      return;
    }
    this.lastSyncedSignature = sig;
    this.lastSyncAt = now;

    const record: Record<string, unknown> = {
      name: payload.name.slice(0, 28),
      facultyId: payload.facultyId,
      outfit: payload.outfit,
      x: rx,
      y: ry,
      z: rz,
      yaw: ryaw,
      isFlying: payload.isFlying,
      updatedAt: now,
    };

    if (this.activeChatRef && now - this.activeChatRef.at <= 5_200) {
      record.chatMessage = this.activeChatRef.text;
      record.chatAt = this.activeChatRef.at;
    }

    this.dbMod.set(this.playerRef, record).catch(() => {
      // If write fails (e.g. RTDB rules locked), quietly degrade to offline
      this.fallbackOffline();
    });
  }

  public syncLocalPlayer(payload: LocalSyncPayload): void {
    this.lastPayload = payload;
    this.pushPlayerState(payload, false);
  }

  public async sendChatMessage(params: {
    text: string;
    senderName: string;
    facultyId: FacultyId;
  }): Promise<boolean> {
    const cleanText = params.text.trim().slice(0, 100);
    if (!cleanText) return false;

    const now = Date.now();
    this.activeChatRef = { text: cleanText, at: now };

    if (this.currentStatus !== 'online' || !this.dbMod || !this.db) {
      return false;
    }

    try {
      const chatListRef = this.dbMod.ref(this.db, 'chat');
      await this.dbMod.push(chatListRef, {
        senderId: this.sessionId,
        senderName: params.senderName.slice(0, 28),
        facultyId: params.facultyId,
        text: cleanText,
        createdAt: now,
      });

      if (this.playerRef) {
        await this.dbMod.update(this.playerRef, {
          chatMessage: cleanText,
          chatAt: now,
          updatedAt: now,
        });
      }
      return true;
    } catch {
      return false;
    }
  }

  private cleanupListenersOnly() {
    if (this.connectTimeoutId !== null) {
      window.clearTimeout(this.connectTimeoutId);
      this.connectTimeoutId = null;
    }
    this.unsubConnected?.();
    this.unsubPlayers?.();
    this.unsubChat?.();
    this.unsubConnected = null;
    this.unsubPlayers = null;
    this.unsubChat = null;
  }

  public disconnect(): void {
    this.disposed = true;
    this.cleanupListenersOnly();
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
    this.seenChatAtByPlayer.clear();
    this.currentStatus = 'offline';
  }
}

export const multiplayerClient = new CampusMultiplayerClient();
