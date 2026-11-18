// Content moderation & anti-spam helpers for public multiplayer names, chat, and guestbook.

const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F\u200B-\u200F\u202A-\u202E\uFEFF]/g;
const URL_LIKE_RE =
  /(https?:\/\/|www\.|[a-z0-9-]+\.(com|net|org|vn|io|app|xyz|me|top|club|vip|bet|win)\b|bit\.ly\/|tinyurl\.com\/|t\.me\/|discord\.gg\/)/i;

// Accent-folded word/phrase list (Vietnamese + English severe profanity, slurs, spam triggers).
// Matched against normalized ASCII text with word boundaries so normal Vietnamese words aren't false-flagged.
const BLOCKED_NORMALIZED_PATTERNS: RegExp[] = [
  /\bd[iu]t\s*(me|m|bo|cu|con|may|cho)\b/i,
  /\bdm+\b/i,
  /\bdcm+\b/i,
  /\bdkm+\b/i,
  /\bvcl+\b/i,
  /\bvl+\b/i,
  /\bcc+\b/i,
  /\bclmm?\b/i,
  /\bclgt\b/i,
  /\blon\b/i,
  /\bbuoi\b/i,
  /\bcac\b/i,
  /\bdu\s*ma+\b/i,
  /\bdo\s*cho\b/i,
  /\bmat\s*day\b/i,
  /\bngu\s*(vcl|vl|loz|lon)\b/i,
  /\bloz+\b/i,
  /\bchich\b/i,
  /\bf+u+c+k+(ing|er|ed)?\b/i,
  /\bsh[i1]t+\b/i,
  /\bb[i1]tch(es)?\b/i,
  /\basshole\b/i,
  /\bn[i1]gg(a|er)s?\b/i,
  /\b(nha\s*cai|ca\s*cuoc|tai\s*xiu|no\s*hu|kubet|8xbet|hi88|f8bet|789bet|jun88|new88|shbet|sunwin|go88)\b/i,
];

// Direct Unicode patterns for exact accented Vietnamese slurs that might match cleaner with diacritics
const BLOCKED_UNICODE_PATTERNS: RegExp[] = [
  /(^|[^\p{L}])(địt|đụ|lồn|buồi|cặc|đéo|đĩ|phò)([^\p{L}]|$)/iu,
];

export function stripInvisibleAndTrim(text: string): string {
  return text.replace(CONTROL_CHARS_RE, '').replace(/\s+/g, ' ').trim();
}

export function normalizeForModeration(text: string): string {
  return stripInvisibleAndTrim(text)
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[@4]/g, 'a')
    .replace(/[0]/g, 'o')
    .replace(/[!1|]/g, 'i')
    .replace(/[3]/g, 'e')
    .replace(/[5$]/g, 's')
    .replace(/[.\-_*~`]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function containsExternalLink(text: string): boolean {
  return URL_LIKE_RE.test(stripInvisibleAndTrim(text));
}

export function containsBlockedLanguage(text: string): boolean {
  const raw = stripInvisibleAndTrim(text);
  if (!raw) return false;
  for (const re of BLOCKED_UNICODE_PATTERNS) {
    if (re.test(raw)) return true;
  }
  const normalized = normalizeForModeration(raw);
  for (const re of BLOCKED_NORMALIZED_PATTERNS) {
    if (re.test(normalized)) return true;
  }
  return false;
}

export function sanitizeDisplayText(text: string, maxLen: number): string {
  return stripInvisibleAndTrim(text).slice(0, maxLen);
}

/**
 * Defense-in-depth sanitizer for text loaded from remote RTDB.
 * Strips external spam URLs and masks severe profanity without altering normal Vietnamese prose.
 */
export function maskBlockedWords(text: string, maxLen = 180): string {
  let clean = sanitizeDisplayText(text, maxLen);
  if (!clean) return '';

  if (URL_LIKE_RE.test(clean)) {
    clean = clean.replace(
      /(https?:\/\/\S+|www\.\S+|[a-z0-9-]+\.(com|net|org|vn|io|app|xyz|me|top|club|vip|bet|win)(\/\S*)?|bit\.ly\/\S+|tinyurl\.com\/\S+|t\.me\/\S+|discord\.gg\/\S+)/gi,
      '[liên kết ẩn]'
    );
  }

  if (containsBlockedLanguage(clean)) {
    clean = clean.replace(
      /(^|[^\p{L}])(địt|đụ|lồn|buồi|cặc|đéo|đĩ|phò|dm|dcm|dkm|vcl|vl|loz|fuck|shit|bitch|asshole|kubet|8xbet|hi88|f8bet|789bet|jun88|new88|shbet|sunwin|go88)([^\p{L}]|$)/giu,
      '$1***$3'
    );
    if (containsBlockedLanguage(clean)) {
      return '***';
    }
  }

  return clean.slice(0, maxLen);
}

export interface ValidationResult {
  ok: boolean;
  cleaned: string;
  reason?: string;
}

export function validateUserText(
  text: string,
  options: {
    maxLen: number;
    required?: boolean;
    fieldLabel?: string;
    allowLinks?: boolean;
  }
): ValidationResult {
  const {
    maxLen,
    required = true,
    fieldLabel = 'Nội dung',
    allowLinks = false,
  } = options;
  const cleaned = sanitizeDisplayText(text, maxLen);

  if (!cleaned) {
    if (!required) {
      return { ok: true, cleaned: '' };
    }
    return {
      ok: false,
      cleaned: '',
      reason: `Vui lòng nhập ${fieldLabel.toLowerCase()}.`,
    };
  }

  if (!allowLinks && containsExternalLink(cleaned)) {
    return {
      ok: false,
      cleaned,
      reason: `${fieldLabel} không được chứa đường link hoặc tên miền quảng cáo.`,
    };
  }

  if (containsBlockedLanguage(cleaned)) {
    return {
      ok: false,
      cleaned,
      reason: `${fieldLabel} chứa từ ngữ không phù hợp. Vui lòng dùng ngôn từ lịch sự!`,
    };
  }

  return { ok: true, cleaned };
}
