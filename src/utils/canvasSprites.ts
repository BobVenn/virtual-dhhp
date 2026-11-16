import * as THREE from 'three';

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
  const width = 512;
  const height = 96;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, width, height);

    const tagText = `[${params.facultyShort}]`;
    const nameText = params.playerName.slice(0, 24);

    ctx.font = 'bold 28px "Inter", "Segoe UI", sans-serif';
    const tagW = ctx.measureText(tagText).width;
    ctx.font = '600 28px "Inter", "Segoe UI", sans-serif';
    const nameW = ctx.measureText(nameText).width;

    const padX = 22;
    const gap = 10;
    const pillW = Math.min(width - 20, Math.max(180, tagW + gap + nameW + padX * 2));
    const pillH = 56;
    const pillX = (width - pillW) / 2;
    const pillY = (height - pillH) / 2;

    // Outer dark pill
    drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 16);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    ctx.fill();

    ctx.lineWidth = 3;
    ctx.strokeStyle = params.accentColor || '#38bdf8';
    ctx.stroke();

    // Text centered inside pill
    ctx.textBaseline = 'middle';
    const contentW = tagW + gap + nameW;
    const startX = (width - Math.min(contentW, pillW - padX * 2)) / 2;
    const midY = height / 2 + 1;

    ctx.font = 'bold 28px "Inter", "Segoe UI", sans-serif';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(tagText, startX, midY);

    ctx.font = '600 28px "Inter", "Segoe UI", sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(
      nameText,
      startX + tagW + gap,
      midY,
      Math.max(60, pillW - padX * 2 - tagW - gap)
    );
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function createChatBubbleTexture(
  text: string,
  borderColor = '#0284c7'
): THREE.CanvasTexture {
  const width = 560;
  const height = 200;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, width, height);

    ctx.font = '600 28px "Inter", "Segoe UI", sans-serif';
    const maxLineWidth = width - 84;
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

    const lineHeight = 36;
    const measuredW = Math.max(
      110,
      ...lines.map((l) => ctx.measureText(l).width)
    );
    const bubbleW = Math.min(width - 24, measuredW + 48);
    const bubbleH = lines.length * lineHeight + 30;
    const bubbleX = (width - bubbleW) / 2;
    const bubbleY = height - 24 - bubbleH;

    // Drop shadow
    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.35)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    drawRoundedRect(ctx, bubbleX, bubbleY, bubbleW, bubbleH, 22);
    ctx.fillStyle = '#fffdf9';
    ctx.fill();
    ctx.restore();

    // Crisp border
    drawRoundedRect(ctx, bubbleX, bubbleY, bubbleW, bubbleH, 22);
    ctx.lineWidth = 4;
    ctx.strokeStyle = borderColor;
    ctx.stroke();

    // Speech pointer triangle at bottom center
    ctx.beginPath();
    ctx.moveTo(width / 2 - 14, bubbleY + bubbleH - 2);
    ctx.lineTo(width / 2, bubbleY + bubbleH + 16);
    ctx.lineTo(width / 2 + 14, bubbleY + bubbleH - 2);
    ctx.closePath();
    ctx.fillStyle = '#fffdf9';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = borderColor;
    ctx.stroke();

    // Cover top edge of triangle seam
    ctx.fillStyle = '#fffdf9';
    ctx.fillRect(width / 2 - 14, bubbleY + bubbleH - 6, 28, 7);

    // Draw wrapped message lines
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const textStartY = bubbleY + 15 + lineHeight / 2;
    lines.forEach((line, idx) => {
      ctx.fillText(line, width / 2, textStartY + idx * lineHeight);
    });
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function createEmoteBubbleTexture(
  emote: 'wave' | 'celebrate' | 'heart'
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;

  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;
    const r = 82;

    ctx.beginPath();
    ctx.arc(cx, cy, r + 14, 0, Math.PI * 2);
    ctx.fillStyle =
      emote === 'heart'
        ? 'rgba(244, 63, 94, 0.25)'
        : emote === 'celebrate'
        ? 'rgba(245, 158, 11, 0.25)'
        : 'rgba(14, 165, 233, 0.25)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#fffdf9';
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle =
      emote === 'heart'
        ? '#e11d48'
        : emote === 'celebrate'
        ? '#d97706'
        : '#0284c7';
    ctx.stroke();

    const glyph =
      emote === 'wave' ? '👋' : emote === 'celebrate' ? '🎉' : '❤️';
    ctx.font = '96px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(glyph, cx, cy + 4);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

