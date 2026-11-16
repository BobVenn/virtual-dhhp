import * as THREE from 'three';
import { QualityPreset } from '../types/campus';
import {
  getPBRBrickMaps,
  getPBRPavingMaps,
  getPBRRoofTileMaps,
  getPBRStuccoMaps,
  getPBRTerracottaBrickMaps,
} from './textures';

export interface CampusMaterialPalette {
  stuccoCream: THREE.MeshStandardMaterial;
  stuccoWhite: THREE.MeshStandardMaterial;
  stuccoWarm: THREE.MeshStandardMaterial;
  stuccoGold: THREE.MeshStandardMaterial;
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
  pavingTerracotta: THREE.MeshStandardMaterial;
}

const paletteCache = new Map<QualityPreset, CampusMaterialPalette>();

export function getCampusMaterials(quality: QualityPreset): CampusMaterialPalette {
  const existing = paletteCache.get(quality);
  if (existing) return existing;

  const isLow = quality === 'low';
  const envBoost = quality === 'ultra' ? 0.92 : quality === 'high' ? 0.85 : 0.72;

  const creamMaps = getPBRStuccoMaps(quality, '#ebe2d1');
  const whiteMaps = getPBRStuccoMaps(quality, '#f2f0ea');
  const warmMaps = getPBRStuccoMaps(quality, '#e5d4b6');
  const goldMaps = getPBRStuccoMaps(quality, '#dfb960');
  const redRoofMaps = getPBRRoofTileMaps(quality, '#a9342b');
  const burgRoofMaps = getPBRRoofTileMaps(quality, '#872928');
  const brickMaps = getPBRBrickMaps(quality);
  const pavingMaps = getPBRPavingMaps(quality);
  const terracottaMaps = getPBRTerracottaBrickMaps(quality);

  const palette: CampusMaterialPalette = {
    stuccoCream: new THREE.MeshStandardMaterial({
      map: creamMaps.map,
      bumpMap: isLow ? undefined : creamMaps.bumpMap,
      bumpScale: 0.026,
      roughness: 0.86,
      metalness: 0.02,
      envMapIntensity: envBoost * 0.45,
    }),
    stuccoWhite: new THREE.MeshStandardMaterial({
      map: whiteMaps.map,
      bumpMap: isLow ? undefined : whiteMaps.bumpMap,
      bumpScale: 0.022,
      roughness: 0.82,
      metalness: 0.02,
      envMapIntensity: envBoost * 0.48,
    }),
    stuccoWarm: new THREE.MeshStandardMaterial({
      map: warmMaps.map,
      bumpMap: isLow ? undefined : warmMaps.bumpMap,
      bumpScale: 0.026,
      roughness: 0.86,
      metalness: 0.02,
      envMapIntensity: envBoost * 0.45,
    }),
    stuccoGold: new THREE.MeshStandardMaterial({
      map: goldMaps.map,
      bumpMap: isLow ? undefined : goldMaps.bumpMap,
      bumpScale: 0.028,
      roughness: 0.84,
      metalness: 0.02,
      envMapIntensity: envBoost * 0.45,
    }),
    concretePlinth: new THREE.MeshStandardMaterial({
      color: '#a8a296',
      bumpMap: isLow ? undefined : creamMaps.bumpMap,
      bumpScale: 0.03,
      roughness: 0.9,
      metalness: 0.02,
      envMapIntensity: envBoost * 0.4,
    }),
    terracottaBand: new THREE.MeshStandardMaterial({
      color: '#b54f3d',
      roughness: 0.8,
      metalness: 0.03,
      envMapIntensity: envBoost * 0.5,
    }),
    pinkTerracotta: new THREE.MeshStandardMaterial({
      color: '#cb7e74',
      bumpMap: isLow ? undefined : whiteMaps.bumpMap,
      bumpScale: 0.018,
      roughness: 0.82,
      metalness: 0.02,
      envMapIntensity: envBoost * 0.5,
    }),
    roofRedTile: new THREE.MeshStandardMaterial({
      map: redRoofMaps.map,
      bumpMap: isLow ? undefined : redRoofMaps.bumpMap,
      bumpScale: 0.06,
      roughnessMap: isLow ? undefined : redRoofMaps.roughnessMap,
      roughness: 0.62,
      metalness: 0.05,
      envMapIntensity: envBoost * 0.78,
    }),
    roofBurgundyTile: new THREE.MeshStandardMaterial({
      map: burgRoofMaps.map,
      bumpMap: isLow ? undefined : burgRoofMaps.bumpMap,
      bumpScale: 0.06,
      roughnessMap: isLow ? undefined : burgRoofMaps.roughnessMap,
      roughness: 0.6,
      metalness: 0.05,
      envMapIntensity: envBoost * 0.78,
    }),
    roofSlate: new THREE.MeshStandardMaterial({
      color: '#4e5c6b',
      bumpMap: isLow ? undefined : creamMaps.bumpMap,
      bumpScale: 0.025,
      roughness: 0.66,
      metalness: 0.14,
      envMapIntensity: envBoost * 0.85,
    }),
    roofCobaltBlue: new THREE.MeshStandardMaterial({
      color: '#1e66de',
      bumpMap: isLow ? undefined : redRoofMaps.bumpMap,
      bumpScale: 0.038,
      roughness: 0.38,
      metalness: 0.36,
      envMapIntensity: envBoost * 1.15,
    }),
    poolSeatBlue: new THREE.MeshStandardMaterial({
      color: '#1e3fa8',
      roughness: 0.52,
      metalness: 0.08,
      envMapIntensity: envBoost * 0.75,
    }),
    brickRed: new THREE.MeshStandardMaterial({
      map: brickMaps.map,
      bumpMap: isLow ? undefined : brickMaps.bumpMap,
      bumpScale: 0.05,
      roughness: 0.86,
      metalness: 0.02,
      envMapIntensity: envBoost * 0.42,
    }),
    glassCurtain: new THREE.MeshPhysicalMaterial({
      color: '#183240',
      roughness: 0.08,
      metalness: 0.24,
      clearcoat: isLow ? 0.2 : 1.0,
      clearcoatRoughness: 0.08,
      reflectivity: 0.9,
      envMapIntensity: envBoost * 1.4,
    }),
    glassTeal: new THREE.MeshPhysicalMaterial({
      color: '#0e6961',
      roughness: 0.1,
      metalness: 0.28,
      clearcoat: isLow ? 0.2 : 0.95,
      clearcoatRoughness: 0.08,
      reflectivity: 0.9,
      envMapIntensity: envBoost * 1.4,
    }),
    metalDark: new THREE.MeshStandardMaterial({
      color: '#28323e',
      roughness: 0.36,
      metalness: 0.72,
      envMapIntensity: envBoost * 1.05,
    }),
    metalSteel: new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.28,
      metalness: 0.82,
      envMapIntensity: envBoost * 1.15,
    }),
    royalBlue: new THREE.MeshStandardMaterial({
      color: '#0d56ad',
      roughness: 0.48,
      metalness: 0.12,
      envMapIntensity: envBoost * 0.9,
    }),
    crimsonRed: new THREE.MeshStandardMaterial({
      color: '#a82222',
      roughness: 0.58,
      metalness: 0.08,
      envMapIntensity: envBoost * 0.85,
    }),
    greenIron: new THREE.MeshStandardMaterial({
      color: '#1e5737',
      roughness: 0.44,
      metalness: 0.52,
      envMapIntensity: envBoost * 0.95,
    }),
    goldMetal: new THREE.MeshStandardMaterial({
      color: '#e0b238',
      roughness: 0.28,
      metalness: 0.78,
      envMapIntensity: envBoost * 1.25,
    }),
    pavingStone: new THREE.MeshStandardMaterial({
      map: pavingMaps.map,
      bumpMap: isLow ? undefined : pavingMaps.bumpMap,
      bumpScale: 0.04,
      roughnessMap: isLow ? undefined : pavingMaps.roughnessMap,
      roughness: 0.88,
      metalness: 0.02,
      envMapIntensity: envBoost * 0.4,
    }),
    pavingTerracotta: new THREE.MeshStandardMaterial({
      map: terracottaMaps.map,
      bumpMap: isLow ? undefined : terracottaMaps.bumpMap,
      bumpScale: 0.045,
      roughnessMap: isLow ? undefined : terracottaMaps.roughnessMap,
      roughness: 0.88,
      metalness: 0.02,
      envMapIntensity: envBoost * 0.4,
    }),
  };

  paletteCache.set(quality, palette);
  return palette;
}
