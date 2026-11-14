import * as THREE from 'three';
import { QualityPreset } from '../types/campus';
import {
  getPBRBrickMaps,
  getPBRPavingMaps,
  getPBRRoofTileMaps,
  getPBRStuccoMaps,
} from './textures';

export interface CampusMaterialPalette {
  stuccoCream: THREE.MeshStandardMaterial;
  stuccoWhite: THREE.MeshStandardMaterial;
  stuccoWarm: THREE.MeshStandardMaterial;
  concretePlinth: THREE.MeshStandardMaterial;
  terracottaBand: THREE.MeshStandardMaterial;
  pinkTerracotta: THREE.MeshStandardMaterial;
  roofRedTile: THREE.MeshStandardMaterial;
  roofBurgundyTile: THREE.MeshStandardMaterial;
  roofSlate: THREE.MeshStandardMaterial;
  roofCobaltBlue: THREE.MeshStandardMaterial;
  poolSeatBlue: THREE.MeshStandardMaterial;
  brickRed: THREE.MeshStandardMaterial;
  glassCurtain: THREE.MeshPhysicalMaterial;
  glassTeal: THREE.MeshPhysicalMaterial;
  metalDark: THREE.MeshStandardMaterial;
  metalSteel: THREE.MeshStandardMaterial;
  royalBlue: THREE.MeshStandardMaterial;
  crimsonRed: THREE.MeshStandardMaterial;
  greenIron: THREE.MeshStandardMaterial;
  goldMetal: THREE.MeshStandardMaterial;
  pavingStone: THREE.MeshStandardMaterial;
}

const paletteCache = new Map<QualityPreset, CampusMaterialPalette>();

export function getCampusMaterials(quality: QualityPreset): CampusMaterialPalette {
  const existing = paletteCache.get(quality);
  if (existing) return existing;

  const isLow = quality === 'low';
  const envBoost = quality === 'ultra' ? 1.45 : quality === 'high' ? 1.2 : 0.9;

  const creamMaps = getPBRStuccoMaps(quality, '#efe8da');
  const whiteMaps = getPBRStuccoMaps(quality, '#f5f4f0');
  const warmMaps = getPBRStuccoMaps(quality, '#eadbc0');
  const redRoofMaps = getPBRRoofTileMaps(quality, '#a9342b');
  const burgRoofMaps = getPBRRoofTileMaps(quality, '#872928');
  const brickMaps = getPBRBrickMaps(quality);
  const pavingMaps = getPBRPavingMaps(quality);

  const palette: CampusMaterialPalette = {
    stuccoCream: new THREE.MeshStandardMaterial({
      map: creamMaps.map,
      bumpMap: isLow ? undefined : creamMaps.bumpMap,
      bumpScale: 0.018,
      roughness: 0.8,
      metalness: 0.02,
      envMapIntensity: envBoost * 0.7,
    }),
    stuccoWhite: new THREE.MeshStandardMaterial({
      map: whiteMaps.map,
      bumpMap: isLow ? undefined : whiteMaps.bumpMap,
      bumpScale: 0.015,
      roughness: 0.72,
      metalness: 0.03,
      envMapIntensity: envBoost * 0.8,
    }),
    stuccoWarm: new THREE.MeshStandardMaterial({
      map: warmMaps.map,
      bumpMap: isLow ? undefined : warmMaps.bumpMap,
      bumpScale: 0.018,
      roughness: 0.8,
      metalness: 0.02,
      envMapIntensity: envBoost * 0.7,
    }),
    concretePlinth: new THREE.MeshStandardMaterial({
      color: '#ada79b',
      bumpMap: isLow ? undefined : creamMaps.bumpMap,
      bumpScale: 0.025,
      roughness: 0.88,
      metalness: 0.02,
    }),
    terracottaBand: new THREE.MeshStandardMaterial({
      color: '#b85341',
      roughness: 0.76,
      metalness: 0.03,
    }),
    pinkTerracotta: new THREE.MeshStandardMaterial({
      color: '#cf8278',
      bumpMap: isLow ? undefined : whiteMaps.bumpMap,
      bumpScale: 0.012,
      roughness: 0.78,
      metalness: 0.02,
    }),
    roofRedTile: new THREE.MeshStandardMaterial({
      map: redRoofMaps.map,
      bumpMap: isLow ? undefined : redRoofMaps.bumpMap,
      bumpScale: 0.055,
      roughnessMap: isLow ? undefined : redRoofMaps.roughnessMap,
      roughness: 0.58,
      metalness: 0.06,
      envMapIntensity: envBoost,
    }),
    roofBurgundyTile: new THREE.MeshStandardMaterial({
      map: burgRoofMaps.map,
      bumpMap: isLow ? undefined : burgRoofMaps.bumpMap,
      bumpScale: 0.055,
      roughnessMap: isLow ? undefined : burgRoofMaps.roughnessMap,
      roughness: 0.56,
      metalness: 0.06,
      envMapIntensity: envBoost,
    }),
    roofSlate: new THREE.MeshStandardMaterial({
      color: '#52606e',
      bumpMap: isLow ? undefined : creamMaps.bumpMap,
      bumpScale: 0.02,
      roughness: 0.64,
      metalness: 0.14,
      envMapIntensity: envBoost * 0.9,
    }),
    roofCobaltBlue: new THREE.MeshStandardMaterial({
      color: '#1f6ae6',
      bumpMap: isLow ? undefined : redRoofMaps.bumpMap,
      bumpScale: 0.035,
      roughness: 0.36,
      metalness: 0.38,
      envMapIntensity: envBoost * 1.15,
    }),
    poolSeatBlue: new THREE.MeshStandardMaterial({
      color: '#1e3fa8',
      roughness: 0.48,
      metalness: 0.08,
      envMapIntensity: envBoost * 0.8,
    }),
    brickRed: new THREE.MeshStandardMaterial({
      map: brickMaps.map,
      bumpMap: isLow ? undefined : brickMaps.bumpMap,
      bumpScale: 0.045,
      roughness: 0.84,
      metalness: 0.02,
    }),
    glassCurtain: new THREE.MeshPhysicalMaterial({
      color: '#1b3542',
      roughness: 0.08,
      metalness: 0.24,
      clearcoat: isLow ? 0.2 : 1.0,
      clearcoatRoughness: 0.08,
      reflectivity: 0.9,
      envMapIntensity: envBoost * 1.35,
    }),
    glassTeal: new THREE.MeshPhysicalMaterial({
      color: '#0e6961',
      roughness: 0.1,
      metalness: 0.28,
      clearcoat: isLow ? 0.2 : 0.95,
      clearcoatRoughness: 0.08,
      reflectivity: 0.9,
      envMapIntensity: envBoost * 1.35,
    }),
    metalDark: new THREE.MeshStandardMaterial({
      color: '#28323e',
      roughness: 0.36,
      metalness: 0.72,
      envMapIntensity: envBoost,
    }),
    metalSteel: new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.28,
      metalness: 0.82,
      envMapIntensity: envBoost * 1.1,
    }),
    royalBlue: new THREE.MeshStandardMaterial({
      color: '#0d56ad',
      roughness: 0.45,
      metalness: 0.12,
      envMapIntensity: envBoost,
    }),
    crimsonRed: new THREE.MeshStandardMaterial({
      color: '#a82222',
      roughness: 0.56,
      metalness: 0.08,
      envMapIntensity: envBoost * 0.9,
    }),
    greenIron: new THREE.MeshStandardMaterial({
      color: '#1e5737',
      roughness: 0.42,
      metalness: 0.52,
      envMapIntensity: envBoost,
    }),
    goldMetal: new THREE.MeshStandardMaterial({
      color: '#e0b238',
      roughness: 0.28,
      metalness: 0.78,
      envMapIntensity: envBoost * 1.2,
    }),
    pavingStone: new THREE.MeshStandardMaterial({
      map: pavingMaps.map,
      bumpMap: isLow ? undefined : pavingMaps.bumpMap,
      bumpScale: 0.03,
      roughnessMap: isLow ? undefined : pavingMaps.roughnessMap,
      roughness: 0.86,
      metalness: 0.02,
    }),
  };

  paletteCache.set(quality, palette);
  return palette;
}
