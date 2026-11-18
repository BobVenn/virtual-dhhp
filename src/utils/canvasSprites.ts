import * as THREE from 'three';

const SPRITE_FONT = '"Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif';

let fontsReadyResolved = false;
const pendingSpriteRedraws: Array<() => void> = [];
const emoteTextureCache = new Map<'wave' | 'celebrate' | 'heart', THREE.CanvasTexture>();
let speakingBadgeTextureCache: THREE.CanvasTexture | null = null;

if (typeof document !== 'undefined' && document.fonts?.ready) {
  document.fonts.ready.then(() => {
    fontsReadyResolved = true;
    while (pendingSpriteRedraws.length > 0) {
      const fn = pendingSpriteRedraws.shift();
      fn?.();
    }
  });
}

function createCpuCanvas(
  logicalW: number,
  logicalH: number,
  scale = 0.55
): [HTMLCanvasElement, CanvasRenderingContext2D | null, (fn: () => void) => void] {
  const physW = Math.max(64, Math.round(logicalW * scale));
  const physH = Math.max(32, Math.round(logicalH * scale));
  const canvas = document.createElement('canvas');
  canvas.width = physW;
  canvas.height = physH;
  const ctx =
    canvas.getContext('2d', { willReadFrequently: true }) || canvas.getContext('2d');
  const runScaled = (fn: () => void) => {
    if (!ctx) return;
    ctx.save();
    ctx.setTransform(physW / logicalW, 0, 0, physH / logicalH, 0, 0);
    fn();
    ctx.restore();
  };
  return [canvas, ctx, runScaled];
}

function finalizeSpriteTexture(
  canvas: HTMLCanvasElement,
  redrawOnFontReady?: () => void
): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 8;
  texture.needsUpdate = true;

  if (!fontsReadyResolved && redrawOnFontReady && pendingSpriteRedraws.length < 48) {
    pendingSpriteRedraws.push(() => {
      redrawOnFontReady();
      texture.needsUpdate = true;
    });
  }

  return texture;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function createNameplateTexture(params: {
  facultyShort: string;
  playerName: string;
  accentColor: string;
}): THREE.CanvasTexture {
  const width = 1024;
  const height = 192;
  const [canvas, ctx, runScaled] = createCpuCanvas(width, height, 0.75);

  const render = () =>
    runScaled(() => {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);

      const tagText = `[${params.facultyShort}]`;
      const nameText = params.playerName.slice(0, 24);

      ctx.font = `800 56px ${SPRITE_FONT}`;
      const tagW = ctx.measureText(tagText).width;
      ctx.font = `700 56px ${SPRITE_FONT}`;
      const nameW = ctx.measureText(nameText).width;

      const padX = 44;
      const gap = 20;
      const pillW = Math.min(width - 36, Math.max(360, tagW + gap + nameW + padX * 2));
      const pillH = 114;
      const pillX = (width - pillW) / 2;
      const pillY = (height - pillH) / 2;

      drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 32);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.fill();

      ctx.lineWidth = 6;
      ctx.strokeStyle = params.accentColor || '#38bdf8';
      ctx.stroke();

      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      const contentW = tagW + gap + nameW;
      const startX = (width - Math.min(contentW, pillW - padX * 2)) / 2;
      const midY = height / 2 + 2;

      ctx.font = `800 56px ${SPRITE_FONT}`;
      ctx.strokeStyle = 'rgba(2, 6, 23, 0.85)';
      ctx.lineWidth = 5;
      ctx.strokeText(tagText, startX, midY);
      ctx.fillStyle = '#fde047';
      ctx.fillText(tagText, startX, midY);

      ctx.font = `700 56px ${SPRITE_FONT}`;
      const maxNameW = Math.max(120, pillW - padX * 2 - tagW - gap);
      ctx.strokeText(nameText, startX + tagW + gap, midY, maxNameW);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(nameText, startX + tagW + gap, midY, maxNameW);
    });

  render();
  return finalizeSpriteTexture(canvas, render);
}

export function createChatBubbleTexture(
  text: string,
  borderColor = '#0284c7'
): THREE.CanvasTexture {
  const width = 1120;
  const height = 400;
  const [canvas, ctx, runScaled] = createCpuCanvas(width, height, 0.75);

  const render = () =>
    runScaled(() => {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);

      ctx.font = `700 56px ${SPRITE_FONT}`;
      const maxLineWidth = width - 168;
      const words = text.trim().slice(0, 100).split(/\s+/);
      const lines: string[] = [];
      let currentLine = '';

      for (const word of words) {
        const test = currentLine ? `${currentLine} ${word}` : word;
        if (ctx.measureText(test).width <= maxLineWidth) {
          currentLine = test;
        } else {
          if (currentLine) lines.push(currentLine);
          if (ctx.measureText(word).width > maxLineWidth) {
            lines.push(word.slice(0, 22) + '…');
            currentLine = '';
          } else {
            currentLine = word;
          }
        }
        if (lines.length >= 3) break;
      }
      if (currentLine && lines.length < 3) {
        lines.push(currentLine);
      }
      if (lines.length === 0) {
        lines.push('...');
      }

      const lineHeight = 72;
      const measuredW = Math.max(
        220,
        ...lines.map((l) => ctx.measureText(l).width)
      );
      const bubbleW = Math.min(width - 48, measuredW + 96);
      const bubbleH = lines.length * lineHeight + 60;
      const bubbleX = (width - bubbleW) / 2;
      const bubbleY = height - 48 - bubbleH;

      ctx.save();
      ctx.shadowColor = 'rgba(15, 23, 42, 0.32)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 5;
      drawRoundedRect(ctx, bubbleX, bubbleY, bubbleW, bubbleH, 42);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.restore();

      drawRoundedRect(ctx, bubbleX, bubbleY, bubbleW, bubbleH, 42);
      ctx.lineWidth = 8;
      ctx.strokeStyle = borderColor;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(width / 2 - 28, bubbleY + bubbleH - 4);
      ctx.lineTo(width / 2, bubbleY + bubbleH + 32);
      ctx.lineTo(width / 2 + 28, bubbleY + bubbleH - 4);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 7;
      ctx.strokeStyle = borderColor;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(width / 2 - 28, bubbleY + bubbleH - 12, 56, 14);

      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const textStartY = bubbleY + 30 + lineHeight / 2;
      lines.forEach((line, idx) => {
        ctx.fillText(line, width / 2, textStartY + idx * lineHeight);
      });
    });

  render();
  return finalizeSpriteTexture(canvas, render);
}

export function createEmoteBubbleTexture(
  emote: 'wave' | 'celebrate' | 'heart'
): THREE.CanvasTexture {
  const cached = emoteTextureCache.get(emote);
  if (cached) return cached;

  const size = 512;
  const [canvas, ctx, runScaled] = createCpuCanvas(size, size, 0.5);
  runScaled(() => {
    if (!ctx) return;
    ctx.clearRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;
    const r = 164;

    ctx.beginPath();
    ctx.arc(cx, cy, r + 28, 0, Math.PI * 2);
    ctx.fillStyle =
      emote === 'heart'
        ? 'rgba(244, 63, 94, 0.25)'
        : emote === 'celebrate'
        ? 'rgba(245, 158, 11, 0.25)'
        : 'rgba(14, 165, 233, 0.25)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 16;
    ctx.strokeStyle =
      emote === 'heart'
        ? '#e11d48'
        : emote === 'celebrate'
        ? '#d97706'
        : '#0284c7';
    ctx.stroke();

    const glyph =
      emote === 'wave' ? '👋' : emote === 'celebrate' ? '🎉' : '❤️';
    ctx.font = '192px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(glyph, cx, cy + 8);
  });

  const tex = finalizeSpriteTexture(canvas);
  emoteTextureCache.set(emote, tex);
  return tex;
}

let speakingNameplateGlowCache: THREE.CanvasTexture | null = null;

export function createSpeakingNameplateGlowTexture(): THREE.CanvasTexture {
  if (speakingNameplateGlowCache) return speakingNameplateGlowCache;

  const width = 1024;
  const height = 256;
  const [canvas, ctx, runScaled] = createCpuCanvas(width, height, 0.5);

  runScaled(() => {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);

    const cx = width / 2;
    const cy = height / 2;
    const grad = ctx.createRadialGradient(cx, cy, 48, cx, cy, width * 0.48);
    grad.addColorStop(0, 'rgba(52, 211, 153, 0.65)');
    grad.addColorStop(0.55, 'rgba(16, 185, 129, 0.32)');
    grad.addColorStop(1, 'rgba(16, 185, 129, 0)');

    ctx.save();
    ctx.scale(1, 0.42);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy / 0.42, width * 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  const tex = finalizeSpriteTexture(canvas);
  speakingNameplateGlowCache = tex;
  return tex;
}

export function createSpeakingBadgeTexture(): THREE.CanvasTexture {
  if (speakingBadgeTextureCache) return speakingBadgeTextureCache;

  const width = 560;
  const height = 148;
  const [canvas, ctx, runScaled] = createCpuCanvas(width, height, 0.55);

  const render = () => {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);

    const padX = 16;
    const padY = 18;
    const pillW = width - padX * 2;
    const pillH = height - padY * 2;

    ctx.save();
    ctx.shadowColor = 'rgba(16, 185, 129, 0.45)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 3;
    drawRoundedRect(ctx, padX, padY, pillW, pillH, pillH / 2);
    ctx.fillStyle = 'rgba(6, 78, 59, 0.94)';
    ctx.fill();
    ctx.restore();

    drawRoundedRect(ctx, padX, padY, pillW, pillH, pillH / 2);
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#34d399';
    ctx.stroke();

    ctx.font = `800 44px ${SPRITE_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ecfdf5';
    ctx.fillText('🎙️ Đang nói', width / 2, height / 2 + 2);
  };

  render();
  const tex = finalizeSpriteTexture(canvas, render);
  speakingBadgeTextureCache = tex;
  return tex;
}

