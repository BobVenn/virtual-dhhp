import * as THREE from 'three';
import { QualityPreset } from '../types/campus';

export interface PBRMapSet {
  map: THREE.CanvasTexture;
  bumpMap?: THREE.CanvasTexture;
  roughnessMap?: THREE.CanvasTexture;
}

const mapSetCache = new Map<string, PBRMapSet>();
const singleTexCache = new Map<string, THREE.CanvasTexture>();
const tiledTexCache = new Map<string, THREE.CanvasTexture>();
let currentMaxAnisotropy = 8;
let signFontsReady = false;
const pendingSignRedraws: Array<() => void> = [];

if (typeof document !== 'undefined' && document.fonts?.ready) {
  document.fonts.ready.then(() => {
    signFontsReady = true;
    while (pendingSignRedraws.length > 0) {
      const fn = pendingSignRedraws.shift();
      fn?.();
    }
  });
}

function finalizeSignCanvasTexture(
  canvas: HTMLCanvasElement,
  redrawFn: () => void
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.min(8, currentMaxAnisotropy);
  tex.needsUpdate = true;

  if (!signFontsReady) {
    pendingSignRedraws.push(() => {
      redrawFn();
      tex.needsUpdate = true;
    });
  }
  return tex;
}

function drawCrispText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  strokeWidth = 6,
  strokeColor = 'rgba(2, 6, 23, 0.55)'
) {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;
  ctx.lineWidth = strokeWidth;
  ctx.strokeStyle = strokeColor;
  ctx.strokeText(text, x, y, maxWidth);
  ctx.restore();
  ctx.fillText(text, x, y, maxWidth);
}

export function getEffectiveAnisotropy(): number {
  return Math.min(8, currentMaxAnisotropy);
}

export function configureRendererAnisotropy(maxAniso: number) {
  currentMaxAnisotropy = Math.min(8, Math.max(1, maxAniso));
  const apply = (tex?: THREE.Texture) => {
    if (!tex) return;
    tex.anisotropy = currentMaxAnisotropy;
    tex.needsUpdate = true;
  };
  mapSetCache.forEach((set) => {
    apply(set.map);
    apply(set.bumpMap);
    apply(set.roughnessMap);
  });
  singleTexCache.forEach((tex) => apply(tex));
  tiledTexCache.forEach((tex) => apply(tex));
}

function getAnisoForQuality(_quality: QualityPreset): number {
  return Math.min(8, currentMaxAnisotropy);
}

function getResForQuality(quality: QualityPreset, hero = false): number {
  if (quality === 'low') return 512;
  if (quality === 'high') return hero ? 1024 : 512;
  return hero ? 1024 : 512;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  // Force CPU-backed 2D rasterization so Chromium/ANGLE never allocates 90+ hardware GPU RenderTargets
  const ctx = (canvas.getContext('2d', { willReadFrequently: true }) ||
    canvas.getContext('2d'))!;
  return [canvas, ctx];
}

function makeScaledSignCanvas(
  logicalW: number,
  logicalH: number,
  scale: number
): [HTMLCanvasElement, CanvasRenderingContext2D, (draw: () => void) => void] {
  const physW = Math.max(64, Math.round(logicalW * scale));
  const physH = Math.max(32, Math.round(logicalH * scale));
  const [canvas, ctx] = makeCanvas(physW, physH);
  const runScaled = (draw: () => void) => {
    ctx.save();
    ctx.setTransform(physW / logicalW, 0, 0, physH / logicalH, 0, 0);
    draw();
    ctx.restore();
  };
  return [canvas, ctx, runScaled];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  quality: QualityPreset,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = getAnisoForQuality(quality);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Creates/returns a cached repeat-adjusted clone sharing the same GPU image source
 * so each world road, plaza, and courtyard gets sharp 1:1 metric detail with zero extra VRAM.
 */
export function getTiledTexture(
  baseTex: THREE.CanvasTexture,
  cacheKey: string,
  repeatX: number,
  repeatY: number
): THREE.CanvasTexture {
  const fullKey = `${cacheKey}|${repeatX.toFixed(2)}x${repeatY.toFixed(2)}`;
  const existing = tiledTexCache.get(fullKey);
  if (existing) return existing;

  const clone = baseTex.clone();
  clone.wrapS = THREE.RepeatWrapping;
  clone.wrapT = THREE.RepeatWrapping;
  clone.repeat.set(repeatX, repeatY);
  clone.anisotropy = Math.min(8, currentMaxAnisotropy);
  clone.minFilter = THREE.LinearMipmapLinearFilter;
  clone.magFilter = THREE.LinearFilter;
  clone.needsUpdate = true;
  tiledTexCache.set(fullKey, clone);
  return clone;
}

export function getTiledPBRMaps(
  baseSet: PBRMapSet,
  cacheKey: string,
  repeatX: number,
  repeatY: number
): PBRMapSet {
  return {
    map: getTiledTexture(baseSet.map, `${cacheKey}-c`, repeatX, repeatY),
    bumpMap: baseSet.bumpMap
      ? getTiledTexture(baseSet.bumpMap, `${cacheKey}-b`, repeatX, repeatY)
      : undefined,
    roughnessMap: baseSet.roughnessMap
      ? getTiledTexture(baseSet.roughnessMap, `${cacheKey}-r`, repeatX, repeatY)
      : undefined,
  };
}

// Fast tileable 256x256 mineral noise pattern for crisp 2K/4K architectural textures
function createNoiseTile(
  seed: number,
  baseRgb: [number, number, number],
  variance: number
): HTMLCanvasElement {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  const img = ctx.createImageData(size, size);
  const rand = seededRand(seed);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (rand() - 0.5) * variance;
    img.data[i] = Math.max(0, Math.min(255, baseRgb[0] + n));
    img.data[i + 1] = Math.max(0, Math.min(255, baseRgb[1] + n));
    img.data[i + 2] = Math.max(0, Math.min(255, baseRgb[2] + n));
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

export function getPBRAsphaltMaps(quality: QualityPreset): PBRMapSet {
  const key = `asphalt-${quality}`;
  const cached = mapSetCache.get(key);
  if (cached) return cached;

  const isLow = quality === 'low';
  const size = getResForQuality(quality, true);
  const [cColor, ctxC] = makeCanvas(size, size);

  const grain = createNoiseTile(101, [68, 74, 82], 34);
  const pat = ctxC.createPattern(grain, 'repeat')!;
  ctxC.fillStyle = pat;
  ctxC.fillRect(0, 0, size, size);

  // Crisp crushed mineral aggregate speckles & tarmac grit
  const rand = seededRand(202);
  const count = isLow ? 2200 : quality === 'high' ? 7500 : 12000;
  for (let i = 0; i < count; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = Math.max(1, 0.9 + rand() * (size / 380));
    const tone = rand();
    ctxC.fillStyle =
      tone > 0.62
        ? 'rgba(205, 212, 222, 0.16)'
        : tone > 0.25
        ? 'rgba(28, 32, 38, 0.22)'
        : 'rgba(130, 138, 148, 0.14)';
    ctxC.fillRect(x, y, r, r);
  }

  // Subtle weathered hairline road seams & longitudinal surface texture
  ctxC.strokeStyle = 'rgba(22, 26, 32, 0.22)';
  ctxC.lineWidth = Math.max(1, size / 512);
  for (let i = 0; i < 6; i++) {
    let cx = rand() * size;
    let cy = rand() * size;
    ctxC.beginPath();
    ctxC.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) {
      cx += (rand() - 0.5) * (size * 0.14);
      cy += rand() * (size * 0.16);
      ctxC.lineTo(cx, cy);
    }
    ctxC.stroke();
  }

  const wear = ctxC.createLinearGradient(0, 0, size, 0);
  wear.addColorStop(0, 'rgba(0,0,0,0.09)');
  wear.addColorStop(0.28, 'rgba(255,255,255,0.04)');
  wear.addColorStop(0.5, 'rgba(0,0,0,0.04)');
  wear.addColorStop(0.72, 'rgba(255,255,255,0.04)');
  wear.addColorStop(1, 'rgba(0,0,0,0.09)');
  ctxC.fillStyle = wear;
  ctxC.fillRect(0, 0, size, size);

  let bumpMap: THREE.CanvasTexture | undefined;
  let roughnessMap: THREE.CanvasTexture | undefined;
  if (!isLow) {
    const [cBump, ctxB] = makeCanvas(size, size);
    const [cRough, ctxR] = makeCanvas(size, size);
    const bumpTile = createNoiseTile(103, [128, 128, 128], 82);
    ctxB.fillStyle = ctxB.createPattern(bumpTile, 'repeat')!;
    ctxB.fillRect(0, 0, size, size);

    const roughTile = createNoiseTile(104, [215, 215, 215], 34);
    ctxR.fillStyle = ctxR.createPattern(roughTile, 'repeat')!;
    ctxR.fillRect(0, 0, size, size);

    bumpMap = finalizeTexture(cBump, false, quality, 4, 24);
    roughnessMap = finalizeTexture(cRough, false, quality, 4, 24);
  }

  const set: PBRMapSet = {
    map: finalizeTexture(cColor, true, quality, 4, 24),
    bumpMap,
    roughnessMap,
  };
  mapSetCache.set(key, set);
  return set;
}

export function getPBRPavingMaps(quality: QualityPreset): PBRMapSet {
  const key = `paving-${quality}`;
  const cached = mapSetCache.get(key);
  if (cached) return cached;

  const isLow = quality === 'low';
  const size = getResForQuality(quality, true);
  const [cColor, ctxC] = makeCanvas(size, size);
  const pairB = isLow ? null : makeCanvas(size, size);
  const pairR = isLow ? null : makeCanvas(size, size);

  // Dark gray mortar grout base so every tile joint is sharp
  ctxC.fillStyle = '#5a5853';
  ctxC.fillRect(0, 0, size, size);

  if (pairB && pairR) {
    pairB[1].fillStyle = '#2c2c2c';
    pairB[1].fillRect(0, 0, size, size);
    pairR[1].fillStyle = '#ececec';
    pairR[1].fillRect(0, 0, size, size);
  }

  const tileGrain = createNoiseTile(301, [196, 192, 184], 24);
  const grainPat = ctxC.createPattern(tileGrain, 'repeat')!;

  const grid = 6;
  const cell = size / grid;
  const grout = Math.max(3, size / 140);
  const rand = seededRand(309);

  for (let row = 0; row < grid; row++) {
    for (let col = -1; col <= grid; col++) {
      const offset = (row % 2) * (cell * 0.5);
      const x = col * cell + offset;
      const y = row * cell;
      const shade = Math.floor((rand() - 0.5) * 20);

      // Textured stone body inside grout
      ctxC.save();
      ctxC.beginPath();
      ctxC.rect(x + grout, y + grout, cell - grout * 2, cell - grout * 2);
      ctxC.clip();
      ctxC.fillStyle = grainPat;
      ctxC.fillRect(x, y, cell, cell);
      ctxC.fillStyle = `rgba(${198 + shade}, ${194 + shade}, ${186 + shade}, 0.52)`;
      ctxC.fillRect(x + grout, y + grout, cell - grout * 2, cell - grout * 2);

      // Crisp chamfer top/left highlight & bottom/right edge shadow for depth
      ctxC.fillStyle = 'rgba(255, 255, 255, 0.24)';
      ctxC.fillRect(x + grout, y + grout, cell - grout * 2, Math.max(2, grout * 0.8));
      ctxC.fillRect(x + grout, y + grout, Math.max(2, grout * 0.8), cell - grout * 2);
      ctxC.fillStyle = 'rgba(30, 32, 36, 0.22)';
      ctxC.fillRect(x + grout, y + cell - grout * 1.8, cell - grout * 2, Math.max(2, grout * 0.8));
      ctxC.restore();

      const rVal = 192 + Math.floor(rand() * 32);
      if (pairB && pairR) {
        pairB[1].fillStyle = '#d4d4d4';
        pairB[1].fillRect(x + grout, y + grout, cell - grout * 2, cell - grout * 2);
        pairB[1].fillStyle = '#efefef';
        pairB[1].fillRect(x + grout, y + grout, cell - grout * 2, Math.max(2, grout * 0.7));

        pairR[1].fillStyle = `rgb(${rVal},${rVal},${rVal})`;
        pairR[1].fillRect(x + grout, y + grout, cell - grout * 2, cell - grout * 2);
      }
    }
  }

  const set: PBRMapSet = {
    map: finalizeTexture(cColor, true, quality, 6, 6),
    bumpMap: pairB ? finalizeTexture(pairB[0], false, quality, 6, 6) : undefined,
    roughnessMap: pairR ? finalizeTexture(pairR[0], false, quality, 6, 6) : undefined,
  };
  mapSetCache.set(key, set);
  return set;
}

export function getPBRTerracottaBrickMaps(quality: QualityPreset): PBRMapSet {
  const key = `terracotta-yard-${quality}`;
  const cached = mapSetCache.get(key);
  if (cached) return cached;

  const isLow = quality === 'low';
  const size = getResForQuality(quality, true);
  const [cColor, ctxC] = makeCanvas(size, size);
  const pairB = isLow ? null : makeCanvas(size, size);
  const pairR = isLow ? null : makeCanvas(size, size);

  // Dark gray-brown courtyard mortar grout so terracotta bricks stand out crisply
  ctxC.fillStyle = '#4e423d';
  ctxC.fillRect(0, 0, size, size);

  if (pairB && pairR) {
    pairB[1].fillStyle = '#242424';
    pairB[1].fillRect(0, 0, size, size);
    pairR[1].fillStyle = '#e8e8e8';
    pairR[1].fillRect(0, 0, size, size);
  }

  const clayGrain = createNoiseTile(351, [176, 86, 62], 24);
  const clayPat = ctxC.createPattern(clayGrain, 'repeat')!;

  const rows = 8;
  const cols = 4;
  const rowH = size / rows;
  const colW = size / cols;
  const grout = Math.max(3, size / 145);
  const rand = seededRand(361);

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset;
      const y = r * rowH;
      const delta = Math.floor((rand() - 0.5) * 26);

      ctxC.save();
      ctxC.beginPath();
      ctxC.rect(x + grout, y + grout, colW - grout * 2, rowH - grout * 2);
      ctxC.clip();
      ctxC.fillStyle = clayPat;
      ctxC.fillRect(x, y, colW, rowH);
      ctxC.fillStyle = `rgba(${176 + delta}, ${84 + Math.floor(delta * 0.5)}, ${58 + Math.floor(delta * 0.4)}, 0.58)`;
      ctxC.fillRect(x + grout, y + grout, colW - grout * 2, rowH - grout * 2);

      // Subtle beveled clay brick top/bottom highlights
      ctxC.fillStyle = 'rgba(255, 224, 196, 0.16)';
      ctxC.fillRect(x + grout, y + grout, colW - grout * 2, Math.max(2, grout * 0.7));
      ctxC.fillStyle = 'rgba(35, 14, 10, 0.22)';
      ctxC.fillRect(x + grout, y + rowH - grout * 1.7, colW - grout * 2, Math.max(2, grout * 0.7));
      ctxC.restore();

      const rVal = 188 + Math.floor(rand() * 34);
      if (pairB && pairR) {
        pairB[1].fillStyle = '#d6d6d6';
        pairB[1].fillRect(x + grout, y + grout, colW - grout * 2, rowH - grout * 2);
        pairR[1].fillStyle = `rgb(${rVal},${rVal},${rVal})`;
        pairR[1].fillRect(x + grout, y + grout, colW - grout * 2, rowH - grout * 2);
      }
    }
  }

  const set: PBRMapSet = {
    map: finalizeTexture(cColor, true, quality, 12, 9),
    bumpMap: pairB ? finalizeTexture(pairB[0], false, quality, 12, 9) : undefined,
    roughnessMap: pairR ? finalizeTexture(pairR[0], false, quality, 12, 9) : undefined,
  };
  mapSetCache.set(key, set);
  return set;
}

export function getPBRLawnMaps(quality: QualityPreset): PBRMapSet {
  const key = `lawn-${quality}`;
  const cached = mapSetCache.get(key);
  if (cached) return cached;

  const isLow = quality === 'low';
  const size = getResForQuality(quality, false);
  const [cColor, ctxC] = makeCanvas(size, size);

  const baseNoise = createNoiseTile(401, [79, 114, 58], 24);
  ctxC.fillStyle = ctxC.createPattern(baseNoise, 'repeat')!;
  ctxC.fillRect(0, 0, size, size);

  // Organic dry/lush botanical variation (natural Vietnamese campus grass, avoiding cartoon neon green)
  const rand = seededRand(405);
  const patches = isLow ? 160 : 600;
  for (let i = 0; i < patches; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = (size / 32) * (0.4 + rand() * 1.1);
    const g = ctxC.createRadialGradient(x, y, 0, x, y, rad);
    if (rand() > 0.38) {
      g.addColorStop(0, 'rgba(64, 98, 45, 0.22)');
    } else {
      g.addColorStop(0, 'rgba(116, 122, 68, 0.18)');
    }
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctxC.fillStyle = g;
    ctxC.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // Fine blade strokes
  const blades = isLow ? 750 : 3600;
  ctxC.lineWidth = Math.max(1, size / 512);
  for (let i = 0; i < blades; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const h = (size / 96) * (0.6 + rand());
    ctxC.strokeStyle =
      rand() > 0.5 ? 'rgba(48, 78, 34, 0.3)' : 'rgba(128, 152, 76, 0.24)';
    ctxC.beginPath();
    ctxC.moveTo(x, y);
    ctxC.lineTo(x + (rand() - 0.5) * 4, y - h);
    ctxC.stroke();
  }

  let bumpMap: THREE.CanvasTexture | undefined;
  if (!isLow) {
    const [cBump, ctxB] = makeCanvas(size, size);
    const bumpTile = createNoiseTile(409, [128, 128, 128], 70);
    ctxB.fillStyle = ctxB.createPattern(bumpTile, 'repeat')!;
    ctxB.fillRect(0, 0, size, size);
    bumpMap = finalizeTexture(cBump, false, quality, 38, 48);
  }

  const set: PBRMapSet = {
    map: finalizeTexture(cColor, true, quality, 38, 48),
    bumpMap,
  };
  mapSetCache.set(key, set);
  return set;
}

export function getPBRRoofTileMaps(quality: QualityPreset, tintHex: string): PBRMapSet {
  const key = `rooftile-${quality}-${tintHex}`;
  const cached = mapSetCache.get(key);
  if (cached) return cached;

  const isLow = quality === 'low';
  const size = getResForQuality(quality, true);
  const [cColor, ctxC] = makeCanvas(size, size);
  const pairB = isLow ? null : makeCanvas(size, size);
  const pairR = isLow ? null : makeCanvas(size, size);

  const col = new THREE.Color(tintHex);
  const rBase = Math.round(col.r * 255);
  const gBase = Math.round(col.g * 255);
  const bBase = Math.round(col.b * 255);

  const grain = createNoiseTile(501, [rBase, gBase, bBase], 18);
  ctxC.fillStyle = ctxC.createPattern(grain, 'repeat')!;
  ctxC.fillRect(0, 0, size, size);

  if (pairB && pairR) {
    pairB[1].fillStyle = '#909090';
    pairB[1].fillRect(0, 0, size, size);
    pairR[1].fillStyle = '#a0a0a0';
    pairR[1].fillRect(0, 0, size, size);
  }

  const rows = 16;
  const cols = 20;
  const rowH = size / rows;
  const colW = size / cols;
  const rand = seededRand(507);

  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    // Horizontal tile overlap shadow
    const grad = ctxC.createLinearGradient(0, y, 0, y + rowH);
    grad.addColorStop(0, 'rgba(0,0,0,0.34)');
    grad.addColorStop(0.18, 'rgba(0,0,0,0.04)');
    grad.addColorStop(0.85, 'rgba(255,255,255,0.06)');
    grad.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctxC.fillStyle = grad;
    ctxC.fillRect(0, y, size, rowH);

    if (pairB) {
      const bGrad = pairB[1].createLinearGradient(0, y, 0, y + rowH);
      bGrad.addColorStop(0, '#303030');
      bGrad.addColorStop(0.25, '#d8d8d8');
      bGrad.addColorStop(1, '#707070');
      pairB[1].fillStyle = bGrad;
      pairB[1].fillRect(0, y, size, rowH);
    }

    for (let c = 0; c < cols; c++) {
      const x = c * colW;
      // Subtle kiln color variation per clay tile
      const v = Math.floor((rand() - 0.5) * 24);
      ctxC.fillStyle =
        v >= 0 ? `rgba(255,225,205,${v / 260})` : `rgba(20,8,6,${-v / 210})`;
      ctxC.fillRect(x, y, colW, rowH);

      // Vertical fluted rib highlight & groove
      ctxC.fillStyle = 'rgba(255,255,255,0.08)';
      ctxC.fillRect(x + colW * 0.42, y, colW * 0.16, rowH);
      ctxC.fillStyle = 'rgba(0,0,0,0.18)';
      ctxC.fillRect(x, y, Math.max(1.5, colW * 0.08), rowH);

      const rough = 125 + Math.floor(rand() * 55);
      if (pairB && pairR) {
        pairB[1].fillStyle = '#efefef';
        pairB[1].fillRect(x + colW * 0.35, y, colW * 0.3, rowH);
        pairB[1].fillStyle = '#404040';
        pairB[1].fillRect(x, y, Math.max(1.5, colW * 0.1), rowH);

        pairR[1].fillStyle = `rgb(${rough},${rough},${rough})`;
        pairR[1].fillRect(x, y, colW, rowH);
      }
    }
  }

  const set: PBRMapSet = {
    map: finalizeTexture(cColor, true, quality, 3, 2),
    bumpMap: pairB ? finalizeTexture(pairB[0], false, quality, 3, 2) : undefined,
    roughnessMap: pairR ? finalizeTexture(pairR[0], false, quality, 3, 2) : undefined,
  };
  mapSetCache.set(key, set);
  return set;
}

export function getPBRStuccoMaps(quality: QualityPreset, tintHex: string): PBRMapSet {
  const key = `stucco-${quality}-${tintHex}`;
  const cached = mapSetCache.get(key);
  if (cached) return cached;

  const isLow = quality === 'low';
  const size = getResForQuality(quality, false);
  const [cColor, ctxC] = makeCanvas(size, size);

  const col = new THREE.Color(tintHex);
  const baseRgb: [number, number, number] = [
    Math.round(col.r * 255),
    Math.round(col.g * 255),
    Math.round(col.b * 255),
  ];

  // Crisp architectural sand-plaster grain with warm mineral depth
  const tile = createNoiseTile(601, baseRgb, 18);
  ctxC.fillStyle = ctxC.createPattern(tile, 'repeat')!;
  ctxC.fillRect(0, 0, size, size);

  const rand = seededRand(611);
  const mottles = isLow ? 70 : 180;
  for (let i = 0; i < mottles; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = (size / 20) * (0.5 + rand() * 1.1);
    const g = ctxC.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(
      0,
      rand() > 0.45 ? 'rgba(56, 48, 38, 0.055)' : 'rgba(255, 255, 255, 0.055)'
    );
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctxC.fillStyle = g;
    ctxC.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // Fine architectural mortar reveal joints (crisp plaster block seams)
  ctxC.strokeStyle = 'rgba(42, 36, 28, 0.11)';
  ctxC.lineWidth = Math.max(1.5, size / 240);
  for (let i = 1; i < 4; i++) {
    const p = (size / 4) * i;
    ctxC.beginPath();
    ctxC.moveTo(0, p);
    ctxC.lineTo(size, p);
    ctxC.stroke();
  }

  let bumpMap: THREE.CanvasTexture | undefined;
  if (!isLow) {
    const [cBump, ctxB] = makeCanvas(size, size);
    const bTile = createNoiseTile(602, [128, 128, 128], 46);
    ctxB.fillStyle = ctxB.createPattern(bTile, 'repeat')!;
    ctxB.fillRect(0, 0, size, size);
    ctxB.strokeStyle = '#525252';
    ctxB.lineWidth = Math.max(1.5, size / 240);
    for (let i = 1; i < 4; i++) {
      const p = (size / 4) * i;
      ctxB.beginPath();
      ctxB.moveTo(0, p);
      ctxB.lineTo(size, p);
      ctxB.stroke();
    }
    bumpMap = finalizeTexture(cBump, false, quality, 3, 2);
  }

  const set: PBRMapSet = {
    map: finalizeTexture(cColor, true, quality, 3, 2),
    bumpMap,
  };
  mapSetCache.set(key, set);
  return set;
}

export function getPBRBrickMaps(quality: QualityPreset): PBRMapSet {
  const key = `brick-${quality}`;
  const cached = mapSetCache.get(key);
  if (cached) return cached;

  const isLow = quality === 'low';
  const size = getResForQuality(quality, false);
  const [cColor, ctxC] = makeCanvas(size, size);
  const pairB = isLow ? null : makeCanvas(size, size);

  ctxC.fillStyle = '#c8c0b4'; // mortar
  ctxC.fillRect(0, 0, size, size);
  if (pairB) {
    pairB[1].fillStyle = '#404040';
    pairB[1].fillRect(0, 0, size, size);
  }

  const rows = 16;
  const cols = 8;
  const rowH = size / rows;
  const colW = size / cols;
  const mortar = Math.max(2, size / 180);
  const rand = seededRand(703);

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset;
      const y = r * rowH;
      const v = Math.floor((rand() - 0.5) * 28);
      ctxC.fillStyle = `rgb(${164 + v}, ${62 + Math.floor(v * 0.5)}, ${46 + Math.floor(v * 0.4)})`;
      ctxC.fillRect(x + mortar, y + mortar, colW - mortar * 2, rowH - mortar * 2);

      if (pairB) {
        pairB[1].fillStyle = '#d2d2d2';
        pairB[1].fillRect(x + mortar, y + mortar, colW - mortar * 2, rowH - mortar * 2);
      }
    }
  }

  const set: PBRMapSet = {
    map: finalizeTexture(cColor, true, quality, 2, 3),
    bumpMap: pairB ? finalizeTexture(pairB[0], false, quality, 2, 3) : undefined,
  };
  mapSetCache.set(key, set);
  return set;
}

export function getTrackTexture(quality: QualityPreset): THREE.CanvasTexture {
  const key = `track-${quality}`;
  const existing = singleTexCache.get(key);
  if (existing) return existing;

  const size = getResForQuality(quality, false);
  const [canvas, ctx] = makeCanvas(size, size);
  const tile = createNoiseTile(801, [196, 90, 66], 18);
  ctx.fillStyle = ctx.createPattern(tile, 'repeat')!;
  ctx.fillRect(0, 0, size, size);

  // Crisp lane markings
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.85)';
  ctx.lineWidth = Math.max(2, size / 240);
  const lanes = 6;
  for (let i = 1; i < lanes; i++) {
    const y = (size / lanes) * i;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }

  const tex = finalizeTexture(canvas, true, quality, 12, 1);
  singleTexCache.set(key, tex);
  return tex;
}

export function getPitchTexture(quality: QualityPreset): THREE.CanvasTexture {
  const key = `pitch-${quality}`;
  const existing = singleTexCache.get(key);
  if (existing) return existing;

  const size = getResForQuality(quality, true);
  const [canvas, ctx] = makeCanvas(size, size);
  const stripes = 14;
  const sw = size / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2b6639' : '#357844';
    ctx.fillRect(i * sw, 0, sw, size);
  }

  // Subtle turf grain overlay
  const grain = createNoiseTile(811, [128, 128, 128], 16);
  ctx.globalAlpha = 0.14;
  ctx.fillStyle = ctx.createPattern(grain, 'repeat')!;
  ctx.fillRect(0, 0, size, size);
  ctx.globalAlpha = 1;

  const pad = size * 0.045;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = Math.max(3, size / 260);
  ctx.strokeRect(pad, pad, size - pad * 2, size - pad * 2);

  // Halfway line & center circle
  ctx.beginPath();
  ctx.moveTo(size / 2, pad);
  ctx.lineTo(size / 2, size - pad);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.11, 0, Math.PI * 2);
  ctx.stroke();

  // Penalty boxes (left & right ends)
  const penW = size * 0.14;
  const penH = size * 0.44;
  ctx.strokeRect(pad, (size - penH) / 2, penW, penH);
  ctx.strokeRect(size - pad - penW, (size - penH) / 2, penW, penH);

  const tex = finalizeTexture(canvas, true, quality, 1, 1);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  singleTexCache.set(key, tex);
  return tex;
}

export function getBarkMaps(quality: QualityPreset): PBRMapSet {
  const key = `bark-${quality}`;
  const cached = mapSetCache.get(key);
  if (cached) return cached;

  const size = quality === 'low' ? 256 : 512;
  const [cColor, ctxC] = makeCanvas(size, size);
  const [cBump, ctxB] = makeCanvas(size, size);

  ctxC.fillStyle = '#5c4636';
  ctxC.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, size, size);

  const rand = seededRand(901);
  for (let i = 0; i < 240; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 2 + rand() * (size / 36);
    const h = (size / 8) * (0.5 + rand() * 1.4);
    ctxC.fillStyle =
      rand() > 0.45 ? 'rgba(34,24,18,0.45)' : 'rgba(116,94,74,0.3)';
    ctxC.fillRect(x, y, w, h);

    ctxB.fillStyle = rand() > 0.5 ? '#353535' : '#c8c8c8';
    ctxB.fillRect(x, y, w, h);
  }

  const set: PBRMapSet = {
    map: finalizeTexture(cColor, true, quality, 2, 3),
    bumpMap: finalizeTexture(cBump, false, quality, 2, 3),
  };
  mapSetCache.set(key, set);
  return set;
}

export function getFoliageTexture(quality: QualityPreset): THREE.CanvasTexture {
  const key = `foliage-${quality}`;
  const existing = singleTexCache.get(key);
  if (existing) return existing;

  const size = quality === 'low' ? 256 : 512;
  const [canvas, ctx] = makeCanvas(size, size);
  ctx.clearRect(0, 0, size, size);

  const rand = seededRand(951);
  // Paint dense overlapping natural leaf blades inside organic botanical silhouette
  for (let i = 0; i < 420; i++) {
    const angle = rand() * Math.PI * 2;
    const rad = Math.pow(rand(), 0.65) * (size * 0.44);
    const cx = size / 2 + Math.cos(angle) * rad;
    const cy = size / 2 + Math.sin(angle) * rad;
    const lw = (size / 22) * (0.7 + rand() * 0.8);
    const lh = lw * (1.4 + rand() * 0.7);
    const rot = rand() * Math.PI;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    const tone = rand();
    ctx.fillStyle =
      tone < 0.3
        ? '#2e5124'
        : tone < 0.7
        ? '#3f6831'
        : '#55813f';
    ctx.beginPath();
    ctx.ellipse(0, 0, lw, lh, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = getAnisoForQuality(quality);
  tex.needsUpdate = true;
  singleTexCache.set(key, tex);
  return tex;
}

export function getContactShadowTexture(): THREE.CanvasTexture {
  const key = 'contact-shadow';
  const existing = singleTexCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(10, 18, 12, 0.46)');
  grad.addColorStop(0.55, 'rgba(10, 18, 12, 0.18)');
  grad.addColorStop(1, 'rgba(10, 18, 12, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  singleTexCache.set(key, tex);
  return tex;
}

export function getSignTexture(
  text: string,
  bgColor: string,
  textColor: string,
  subtext?: string
): THREE.CanvasTexture {
  const key = `sign|${text}|${bgColor}|${textColor}|${subtext ?? ''}`;
  const existing = singleTexCache.get(key);
  if (existing) return existing;

  const w = 1024;
  const h = 256;
  const [canvas, ctx, runScaled] = makeScaledSignCanvas(w, h, 1.0);

  const render = () =>
    runScaled(() => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, w, h);

      // Subtle crisp architectural top/bottom bevel & inner frame
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(0, 0, w, 6);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(0, h - 6, w, 6);
      ctx.strokeStyle = 'rgba(255,255,255,0.32)';
      ctx.lineWidth = 4;
      ctx.strokeRect(10, 10, w - 20, h - 20);

      ctx.fillStyle = textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = subtext
        ? '800 68px "Plus Jakarta Sans", "Segoe UI", sans-serif'
        : '800 74px "Plus Jakarta Sans", "Segoe UI", sans-serif';
      drawCrispText(ctx, text, w / 2, subtext ? 96 : 128, w - 72, 7, 'rgba(2, 6, 23, 0.5)');

      if (subtext) {
        ctx.font = '700 42px "Plus Jakarta Sans", "Segoe UI", sans-serif';
        ctx.fillStyle = '#f8fafc';
        drawCrispText(ctx, subtext, w / 2, 186, w - 84, 5, 'rgba(2, 6, 23, 0.48)');
      }
    });

  render();
  const tex = finalizeSignCanvasTexture(canvas, render);
  singleTexCache.set(key, tex);
  return tex;
}

export function getBuildingBadgeTexture(
  code: string,
  sublabel?: string,
  bgColor = '#163d73',
  textColor = '#ffffff',
  compact = false
): THREE.CanvasTexture {
  const key = `badge|${compact ? 'sm' : 'lg'}|${code}|${sublabel ?? ''}|${bgColor}|${textColor}`;
  const existing = singleTexCache.get(key);
  if (existing) return existing;

  const isWide = code.length > 4 || Boolean(sublabel);
  const w = isWide ? 1536 : 1024;
  const h = 512;
  const scale = compact ? 0.75 : 1.0;
  const [canvas, ctx, runScaled] = makeScaledSignCanvas(w, h, scale);

  const render = () =>
    runScaled(() => {
      ctx.clearRect(0, 0, w, h);

      // Clean royal/navy architectural enamel plate
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, w, h);

      // Subtle top highlight & bottom bevel
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, 'rgba(255,255,255,0.10)');
      grad.addColorStop(0.5, 'rgba(255,255,255,0)');
      grad.addColorStop(1, 'rgba(0,0,0,0.18)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Crisp inner white border frame (matching ĐHHP blue-and-white signage)
      const pad = 28;
      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.lineWidth = 14;
      ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

      ctx.fillStyle = textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      if (sublabel) {
        const mainSize = code.length <= 4 ? 228 : 148;
        ctx.font = `800 ${mainSize}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
        drawCrispText(ctx, code, w / 2, h * 0.4, w - 120, 10, 'rgba(2, 6, 23, 0.55)');

        ctx.font = '700 72px "Plus Jakarta Sans", "Segoe UI", sans-serif';
        ctx.fillStyle = '#fde68a';
        drawCrispText(ctx, sublabel, w / 2, h * 0.77, w - 120, 7, 'rgba(2, 6, 23, 0.55)');
      } else {
        const mainSize =
          code.length <= 2
            ? 308
            : code.length <= 3
            ? 268
            : code.length <= 5
            ? 208
            : code.length <= 8
            ? 168
            : 152;
        ctx.font = `800 ${mainSize}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
        drawCrispText(ctx, code, w / 2, h / 2 + 8, w - 112, 10, 'rgba(2, 6, 23, 0.55)');
      }
    });

  render();
  const tex = finalizeSignCanvasTexture(canvas, render);
  singleTexCache.set(key, tex);
  return tex;
}

export function getChalkboardTexture(subject: string, lines: string[]): THREE.CanvasTexture {
  const key = `chalk|${subject}|${lines.join('|')}`;
  const existing = singleTexCache.get(key);
  if (existing) return existing;

  const [canvas, ctx, runScaled] = makeScaledSignCanvas(1024, 512, 0.85);
  const render = () =>
    runScaled(() => {
      const grad = ctx.createLinearGradient(0, 0, 1024, 512);
      grad.addColorStop(0, '#183f2e');
      grad.addColorStop(0.5, '#1d4935');
      grad.addColorStop(1, '#153728');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1024, 512);

      const rand = seededRand(991);
      for (let i = 0; i < 24; i++) {
        const x = rand() * 1024;
        const y = rand() * 512;
        const r = 60 + rand() * 120;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, 'rgba(235, 245, 240, 0.045)');
        g.addColorStop(1, 'rgba(235, 245, 240, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }

      ctx.fillStyle = '#fde047';
      ctx.font = '800 42px "Plus Jakarta Sans", "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(subject, 54, 40, 916);

      ctx.strokeStyle = 'rgba(255,255,255,0.52)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(54, 100);
      ctx.lineTo(970, 100);
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.font = '600 33px "Plus Jakarta Sans", "Segoe UI", sans-serif';
      lines.slice(0, 5).forEach((line, idx) => {
        ctx.fillText(line, 62, 126 + idx * 66, 900);
      });
    });

  render();
  const tex = finalizeSignCanvasTexture(canvas, render);
  singleTexCache.set(key, tex);
  return tex;
}

export function getInteriorFloorTexture(quality: QualityPreset, warm = false): THREE.CanvasTexture {
  const key = `intfloor|${quality}|${warm ? 'warm' : 'cool'}`;
  const existing = singleTexCache.get(key);
  if (existing) return existing;

  const size = quality === 'low' ? 256 : 512;
  const [canvas, ctx] = makeCanvas(size, size);
  ctx.fillStyle = warm ? '#e7dfd3' : '#e2e6ea';
  ctx.fillRect(0, 0, size, size);

  const grid = 4;
  const cell = size / grid;
  const rand = seededRand(warm ? 712 : 719);
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const delta = Math.floor((rand() - 0.5) * 10);
      ctx.fillStyle = warm
        ? `rgb(${232 + delta}, ${223 + delta}, ${210 + delta})`
        : `rgb(${226 + delta}, ${230 + delta}, ${234 + delta})`;
      ctx.fillRect(c * cell + 2, r * cell + 2, cell - 4, cell - 4);
      ctx.strokeStyle = 'rgba(120, 126, 134, 0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(c * cell, r * cell, cell, cell);
    }
  }

  const tex = finalizeTexture(canvas, true, quality, 6, 4);
  singleTexCache.set(key, tex);
  return tex;
}

export function getMarbleFloorTexture(quality: QualityPreset): THREE.CanvasTexture {
  const key = `marble|${quality}`;
  const existing = singleTexCache.get(key);
  if (existing) return existing;

  const size = quality === 'low' ? 256 : 512;
  const [canvas, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#f6f8fa';
  ctx.fillRect(0, 0, size, size);

  const grid = 4;
  const cell = size / grid;
  const rand = seededRand(884);
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const v = Math.floor((rand() - 0.5) * 8);
      ctx.fillStyle = `rgb(${245 + v}, ${247 + v}, ${250 + v})`;
      ctx.fillRect(c * cell + 1, r * cell + 1, cell - 2, cell - 2);

      // Subtle pale-gray marble vein inside each tile
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
      ctx.lineWidth = Math.max(1, size / 280);
      ctx.beginPath();
      const sx = c * cell + rand() * cell * 0.4;
      const sy = r * cell + rand() * cell * 0.4;
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(
        c * cell + cell * 0.55,
        r * cell + cell * (0.3 + rand() * 0.4),
        c * cell + cell * (0.7 + rand() * 0.25),
        r * cell + cell * (0.6 + rand() * 0.35)
      );
      ctx.stroke();

      ctx.strokeStyle = 'rgba(180, 190, 202, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(c * cell, r * cell, cell, cell);
    }
  }

  const tex = finalizeTexture(canvas, true, quality, 6, 4);
  singleTexCache.set(key, tex);
  return tex;
}

export function getLibraryPosterTexture(
  variant: 'info' | 'startbig' | 'landscape'
): THREE.CanvasTexture {
  const key = `libposter|${variant}`;
  const existing = singleTexCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(1024, 512);
  const render = () => {
    ctx.clearRect(0, 0, 1024, 512);
    if (variant === 'info') {
      ctx.fillStyle = '#9a4f25';
      ctx.fillRect(0, 0, 1024, 512);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 392, 1024, 120);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 88px "Plus Jakarta Sans", "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('INFORMATION DESK', 512, 204);
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 44px "Plus Jakarta Sans", "Segoe UI", sans-serif';
      ctx.fillText('THƯ VIỆN TRUNG TÂM · C4', 512, 452);
    } else if (variant === 'startbig') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 1024, 512);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(0, 424, 1024, 88);
      ctx.fillStyle = '#1d4ed8';
      ctx.font = '800 64px "Plus Jakarta Sans", "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('START SMALL', 512, 144);
      ctx.fillStyle = '#0f172a';
      ctx.font = '800 116px "Plus Jakarta Sans", "Segoe UI", sans-serif';
      ctx.fillText('THINK BIG!', 512, 296);
    } else {
      const sky = ctx.createLinearGradient(0, 0, 0, 300);
      sky.addColorStop(0, '#38bdf8');
      sky.addColorStop(1, '#bae6fd');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, 1024, 320);
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.moveTo(0, 320);
      ctx.lineTo(260, 176);
      ctx.lineTo(540, 280);
      ctx.lineTo(820, 152);
      ctx.lineTo(1024, 260);
      ctx.lineTo(1024, 320);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#0369a1';
      ctx.fillRect(0, 320, 1024, 192);
    }
  };

  render();
  const tex = finalizeSignCanvasTexture(canvas, render);
  singleTexCache.set(key, tex);
  return tex;
}

export function getGdqpPlaqueTexture(): THREE.CanvasTexture {
  const key = 'gdqp|plaque';
  const existing = singleTexCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(1024, 512);
  const render = () => {
    const grad = ctx.createLinearGradient(0, 0, 1024, 512);
    grad.addColorStop(0, '#5a1f1a');
    grad.addColorStop(0.5, '#68241e');
    grad.addColorStop(1, '#4c1814');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);

    ctx.strokeStyle = '#e5c158';
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, 996, 484);

    ctx.fillStyle = '#fde68a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = '800 44px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    drawCrispText(ctx, 'TRƯỜNG ĐẠI HỌC HẢI PHÒNG', 512, 86, 940, 5, 'rgba(20, 5, 5, 0.7)');

    ctx.font = '800 54px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    drawCrispText(ctx, 'TRUNG TÂM', 512, 166, 940, 6, 'rgba(20, 5, 5, 0.7)');

    ctx.font = '800 62px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillStyle = '#fef08a';
    drawCrispText(ctx, 'GIÁO DỤC QUỐC PHÒNG - AN NINH', 512, 260, 950, 7, 'rgba(20, 5, 5, 0.75)');

    ctx.fillStyle = '#fde68a';
    ctx.font = '700 29px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    drawCrispText(
      ctx,
      'ĐỊA CHỈ: 171 ĐƯỜNG PHAN ĐĂNG LƯU - KIẾN AN - HẢI PHÒNG',
      512,
      362,
      940,
      4,
      'rgba(20, 5, 5, 0.65)'
    );

    ctx.font = '700 27px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    drawCrispText(
      ctx,
      'ĐIỆN THOẠI: 031 3.591721 · 069 813 263',
      512,
      424,
      940,
      4,
      'rgba(20, 5, 5, 0.65)'
    );
  };

  render();
  const tex = finalizeSignCanvasTexture(canvas, render);
  singleTexCache.set(key, tex);
  return tex;
}

export function getGdqpBannerTexture(): THREE.CanvasTexture {
  const key = 'gdqp|banner';
  const existing = singleTexCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(1024, 256);
  const render = () => {
    ctx.fillStyle = '#c81e1e';
    ctx.fillRect(0, 0, 1024, 256);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 1004, 236);

    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 46px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    drawCrispText(
      ctx,
      'NHIỆT LIỆT CHÀO MỪNG TÂN SINH VIÊN ĐHHP',
      512,
      88,
      960,
      6,
      'rgba(69, 10, 10, 0.7)'
    );

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 40px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    drawCrispText(
      ctx,
      'TRUNG TÂM GIÁO DỤC QUỐC PHÒNG - AN NINH',
      512,
      172,
      960,
      6,
      'rgba(69, 10, 10, 0.7)'
    );
  };

  render();
  const tex = finalizeSignCanvasTexture(canvas, render);
  singleTexCache.set(key, tex);
  return tex;
}

export function getWhiteboardTexture(): THREE.CanvasTexture {
  const key = 'classroom|whiteboard';
  const existing = singleTexCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(1024, 512);
  const render = () => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 1024, 512);

    const sheen = ctx.createLinearGradient(0, 0, 1024, 512);
    sheen.addColorStop(0, 'rgba(255,255,255,0.4)');
    sheen.addColorStop(0.5, 'rgba(226,232,240,0.22)');
    sheen.addColorStop(1, 'rgba(255,255,255,0.35)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, 1024, 512);

    ctx.fillStyle = '#1e3a8a';
    ctx.font = '800 40px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('BÀI GIẢNG ĐH HẢI PHÒNG', 48, 76);

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(48, 104);
    ctx.lineTo(590, 104);
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = '600 30px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('1. Khái niệm cơ bản & Mô hình hóa', 52, 168);
    ctx.fillText('2. Phân tích thuật toán: O(n log n)', 52, 228);
    ctx.fillText('3. Ứng dụng thực tiễn & Thảo luận nhóm', 52, 288);

    ctx.fillStyle = '#b91c1c';
    ctx.font = '700 28px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('Ghi chú: Sinh viên chuẩn bị bài tập tuần tới', 52, 368);

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(710, 390);
    ctx.lineTo(710, 156);
    ctx.moveTo(710, 390);
    ctx.lineTo(964, 390);
    ctx.stroke();

    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(724, 364);
    ctx.quadraticCurveTo(820, 336, 944, 184);
    ctx.stroke();
  };

  render();
  const tex = finalizeSignCanvasTexture(canvas, render);
  singleTexCache.set(key, tex);
  return tex;
}

export function getDoanTnHeaderTexture(): THREE.CanvasTexture {
  const key = 'b8|doan-tn-header';
  const existing = singleTexCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(1024, 320);
  const render = () => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 1024, 320);

    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.arc(760, 190, 118, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const emblems = [
      { x: 432, bg: '#166534', ring: '#facc15', inner: '#dc2626' },
      { x: 512, bg: '#1d4ed8', ring: '#93c5fd', inner: '#ffffff' },
      { x: 592, bg: '#0369a1', ring: '#e0f2fe', inner: '#facc15' },
    ];
    emblems.forEach((em) => {
      ctx.fillStyle = em.ring;
      ctx.beginPath();
      ctx.arc(em.x, 62, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = em.bg;
      ctx.beginPath();
      ctx.arc(em.x, 62, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = em.inner;
      ctx.beginPath();
      ctx.arc(em.x, 62, 13, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#1e50b5';
    ctx.font = '800 52px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('ĐOÀN THANH NIÊN - HỘI SINH VIÊN', 512, 168, 960);

    ctx.fillStyle = '#c81e1e';
    ctx.font = '800 44px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('TRƯỜNG ĐẠI HỌC HẢI PHÒNG', 512, 248, 880);
  };

  render();
  const tex = finalizeSignCanvasTexture(canvas, render);
  singleTexCache.set(key, tex);
  return tex;
}

export function getDoanTnSloganTexture(): THREE.CanvasTexture {
  const key = 'b8|doan-tn-slogan';
  const existing = singleTexCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(1024, 128);
  const render = () => {
    const grad = ctx.createLinearGradient(0, 0, 1024, 0);
    grad.addColorStop(0, '#1256a8');
    grad.addColorStop(0.5, '#1b6dc8');
    grad.addColorStop(1, '#1256a8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 128);

    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 1016, 120);

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 32px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    drawCrispText(
      ctx,
      'TUỔI TRẺ TRƯỜNG ĐẠI HỌC HẢI PHÒNG ĐOÀN KẾT - TIÊN PHONG - BẢN LĨNH - SÁNG TẠO - PHÁT TRIỂN',
      512,
      65,
      984,
      4,
      'rgba(10, 30, 68, 0.65)'
    );
  };

  render();
  const tex = finalizeSignCanvasTexture(canvas, render);
  singleTexCache.set(key, tex);
  return tex;
}

export function getHpUniCrestTexture(): THREE.CanvasTexture {
  const key = 'hpu|crest-circle';
  const existing = singleTexCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(512, 512);
  const render = () => {
    ctx.clearRect(0, 0, 512, 512);
    const cx = 256;
    const cy = 256;

    // Outer white & royal-blue emblem rings
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(cx, cy, 246, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#1e4f91';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(cx, cy, 236, 0, Math.PI * 2);
    ctx.stroke();

    // Outer ring band
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(cx, cy, 228, 0, Math.PI * 2);
    ctx.fill();

    // Inner sky-blue disc
    const innerGrad = ctx.createRadialGradient(cx, cy - 30, 20, cx, cy, 162);
    innerGrad.addColorStop(0, '#38bdf8');
    innerGrad.addColorStop(1, '#0369a1');
    ctx.fillStyle = innerGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 158, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(cx, cy, 158, 0, Math.PI * 2);
    ctx.stroke();

    // Stylized HPUni torch/book/sail monogram in gold & crimson
    ctx.fillStyle = '#fde047';
    ctx.fillRect(cx - 56, cy - 64, 28, 124);
    ctx.fillRect(cx - 56, cy - 12, 84, 24);
    ctx.beginPath();
    ctx.arc(cx + 12, cy - 22, 44, -Math.PI / 2, Math.PI / 2);
    ctx.lineWidth = 24;
    ctx.strokeStyle = '#f97316';
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 26px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('1959', cx, cy + 108);

    // Top & bottom curved ring captions
    ctx.fillStyle = '#0f2c59';
    ctx.font = '800 25px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('TRƯỜNG ĐẠI HỌC HẢI PHÒNG', cx, 58, 340);
    ctx.font = '800 22px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('HAI PHONG UNIVERSITY', cx, 456, 310);
  };

  render();
  const tex = finalizeSignCanvasTexture(canvas, render);
  singleTexCache.set(key, tex);
  return tex;
}

export function getA1CrownSignTexture(): THREE.CanvasTexture {
  const key = 'a1|crown-fascia';
  const existing = singleTexCache.get(key);
  if (existing) return existing;

  const [canvas, ctx, runScaled] = makeScaledSignCanvas(2048, 256, 1.0);
  const render = () =>
    runScaled(() => {
      const bg = ctx.createLinearGradient(0, 0, 0, 256);
      bg.addColorStop(0, '#f8fafc');
      bg.addColorStop(0.55, '#eef2f6');
      bg.addColorStop(1, '#e2e8f0');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 2048, 256);

      // Subtle architectural panel seams matching A1 cladding
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 3;
      for (let x = 256; x < 2048; x += 256) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 256);
        ctx.stroke();
      }

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 102px "Plus Jakarta Sans", "Segoe UI", sans-serif';

      // Extruded 3D drop-shadow effect for raised white-silver channel letters
      ctx.fillStyle = 'rgba(51, 65, 85, 0.55)';
      ctx.fillText('TRƯỜNG ĐẠI HỌC HẢI PHÒNG', 1028, 142, 1880);
      ctx.fillStyle = 'rgba(100, 116, 139, 0.45)';
      ctx.fillText('TRƯỜNG ĐẠI HỌC HẢI PHÒNG', 1026, 139, 1880);

      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 4;
      ctx.strokeText('TRƯỜNG ĐẠI HỌC HẢI PHÒNG', 1024, 134, 1880);
      ctx.fillText('TRƯỜNG ĐẠI HỌC HẢI PHÒNG', 1024, 134, 1880);
    });

  render();
  const tex = finalizeSignCanvasTexture(canvas, render);
  singleTexCache.set(key, tex);
  return tex;
}

export function getA8WoodWallTexture(): THREE.CanvasTexture {
  const key = 'a8|wood-slat-wall';
  const existing = singleTexCache.get(key);
  if (existing) return existing;

  const [canvas, ctx, runScaled] = makeScaledSignCanvas(1024, 1024, 1.0);
  const render = () =>
    runScaled(() => {
      // Rich warm vertical teak wood-slat background (per photo image_d4e92cb8.png)
      ctx.fillStyle = '#7c4322';
      ctx.fillRect(0, 0, 1024, 1024);

    const slatCount = 64;
    const slatW = 1024 / slatCount;
    for (let i = 0; i < slatCount; i++) {
      const x = i * slatW;
      const tone = (i * 17) % 3 === 0 ? '#8c4e29' : (i * 17) % 3 === 1 ? '#784020' : '#834725';
      ctx.fillStyle = tone;
      ctx.fillRect(x, 0, slatW - 3, 1024);
      ctx.fillStyle = '#4a2410';
      ctx.fillRect(x + slatW - 3, 0, 3, 1024);
      ctx.fillStyle = 'rgba(255, 220, 185, 0.08)';
      ctx.fillRect(x + 1, 0, 2, 1024);
    }

    // Circular HPUni crest near upper center
    const cx = 512;
    const cy = 248;
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(cx, cy, 108, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1e4f91';
    ctx.lineWidth = 6;
    ctx.stroke();

    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.arc(cx, cy, 74, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.fillStyle = '#fde047';
    ctx.fillRect(cx - 26, cy - 30, 14, 58);
    ctx.fillRect(cx - 26, cy - 6, 40, 12);
    ctx.beginPath();
    ctx.arc(cx + 6, cy - 10, 20, -Math.PI / 2, Math.PI / 2);
    ctx.lineWidth = 11;
    ctx.strokeStyle = '#f97316';
    ctx.stroke();

    ctx.fillStyle = '#0f2c59';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 13px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('TRƯỜNG ĐẠI HỌC HẢI PHÒNG', cx, cy - 88, 165);
    ctx.fillText('HAI PHONG UNIVERSITY', cx, cy + 88, 155);

    // Gleaming metallic gold channel lettering across center of wood wall
    const goldGrad = ctx.createLinearGradient(0, 415, 0, 560);
    goldGrad.addColorStop(0, '#fef08a');
    goldGrad.addColorStop(0.5, '#facc15');
    goldGrad.addColorStop(1, '#ca8a04');

    ctx.font = '800 50px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillStyle = 'rgba(28, 12, 4, 0.72)';
    ctx.fillText('TRƯỜNG ĐẠI HỌC HẢI PHÒNG', cx + 3, 456, 940);
    ctx.fillStyle = goldGrad;
    ctx.fillText('TRƯỜNG ĐẠI HỌC HẢI PHÒNG', cx, 452, 940);

    ctx.font = '700 33px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillStyle = 'rgba(28, 12, 4, 0.72)';
    ctx.fillText('HAI PHONG UNIVERSITY', cx + 2, 520, 760);
      ctx.fillStyle = '#fde68a';
      ctx.fillText('HAI PHONG UNIVERSITY', cx, 517, 760);
    });

  render();
  const tex = finalizeSignCanvasTexture(canvas, render);
  singleTexCache.set(key, tex);
  return tex;
}

export function getA1WelcomeStandeeTexture(): THREE.CanvasTexture {
  const key = 'a1|welcome-standee';
  const existing = singleTexCache.get(key);
  if (existing) return existing;

  const [canvas, ctx, runScaled] = makeScaledSignCanvas(1024, 640, 0.85);
  const render = () =>
    runScaled(() => {
    const sky = ctx.createLinearGradient(0, 0, 1024, 640);
    sky.addColorStop(0, '#e0f2fe');
    sky.addColorStop(0.65, '#bae6fd');
    sky.addColorStop(1, '#1d4ed8');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1024, 640);

    // Decorative blue & gold wave ribbons at bottom
    ctx.fillStyle = '#0c4a6e';
    ctx.beginPath();
    ctx.moveTo(0, 510);
    ctx.quadraticCurveTo(360, 440, 1024, 540);
    ctx.lineTo(1024, 640);
    ctx.lineTo(0, 640);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(0, 506);
    ctx.quadraticCurveTo(360, 436, 1024, 536);
    ctx.stroke();

    // Small crest at top
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.arc(512, 74, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#1e3a8a';
    ctx.font = '800 30px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('TRƯỜNG ĐẠI HỌC HẢI PHÒNG', 512, 144, 920);

    ctx.fillStyle = '#be123c';
    ctx.font = '800 48px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('CHÀO MỪNG KỶ NIỆM', 512, 214, 920);

    ctx.fillStyle = '#1e40af';
    ctx.font = '800 38px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('NGÀY NHÀ GIÁO VIỆT NAM 20/11', 512, 282, 940);

    // Stylized bouquet & books accent on bottom-left
    ctx.fillStyle = '#e11d48';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(130 + (i % 3) * 34, 465 + Math.floor(i / 3) * 30, 18, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fde047';
    ctx.font = '700 28px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('HỘI TRƯỜNG LỚN A1 · 171 PHAN ĐĂNG LƯU', 560, 582, 820);
  });

  render();
  const tex = finalizeSignCanvasTexture(canvas, render);
  singleTexCache.set(key, tex);
  return tex;
}

