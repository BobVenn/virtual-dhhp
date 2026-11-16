import * as THREE from 'three';
import { TV_CHANNELS } from '../data/interactables';

const cachedTvTextures = new Map<number, THREE.CanvasTexture>();

// 512x256 crisp procedural canvas texture per channel (singleton cache)
export function getTvChannelTexture(channel: number, locationBadge = 'ĐH HẢI PHÒNG'): THREE.CanvasTexture {
  const ch = TV_CHANNELS[channel] ? channel : 1;
  const cacheKey = ch;
  const existing = cachedTvTextures.get(cacheKey);
  if (existing) return existing;

  const info = TV_CHANNELS[ch];
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = (canvas.getContext('2d', { willReadFrequently: true }) ||
    canvas.getContext('2d'))!;
  ctx.scale(2, 2);

  if (ch === 0) {
    // TV Off / Standby screen
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(8, 8, 240, 112);
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('TIVI ĐANG TẮT', 82, 60);
    ctx.font = '9px sans-serif';
    ctx.fillText('Bấm [E] để bật kênh ĐHHP', 68, 78);
  } else {
    const grad = ctx.createLinearGradient(0, 0, 256, 128);
    grad.addColorStop(0, info.bgStart);
    grad.addColorStop(1, info.bgEnd);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);

    // Header strip
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(0, 0, 256, 22);
    ctx.fillStyle = info.accentColor;
    ctx.fillRect(6, 4, 54, 14);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 8px sans-serif';
    ctx.fillText(info.code, 10, 14);

    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 9px sans-serif';
    ctx.fillText(info.headerTitle, 65, 14);

    // Left graphic card (campus building silhouette)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(10, 29, 76, 66);
    ctx.fillStyle = '#15803d';
    ctx.fillRect(14, 76, 68, 15);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(24, 50, 48, 26);
    ctx.fillStyle = info.accentColor;
    ctx.fillRect(20, 42, 56, 9);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 7px sans-serif';
    ctx.fillText(locationBadge.slice(0, 14), 22, 66);

    // Right news bullets
    ctx.fillStyle = 'rgba(15, 23, 42, 0.56)';
    ctx.fillRect(94, 29, 152, 66);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 8px sans-serif';
    ctx.fillText(info.headline.slice(0, 32), 100, 42);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '8px sans-serif';
    info.bullets.slice(0, 3).forEach((line, idx) => {
      ctx.fillText(line.slice(0, 35), 100, 57 + idx * 13);
    });

    // Bottom breaking ticker strip
    ctx.fillStyle = info.accentColor;
    ctx.fillRect(0, 103, 256, 25);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 8px sans-serif';
    ctx.fillText(info.tickerText.slice(0, 52), 8, 118);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  cachedTvTextures.set(cacheKey, tex);
  return tex;
}
