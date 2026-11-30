import * as THREE from 'three';

// CC0 textures from Poly Haven, loaded at runtime. No build step or extra packages.
const loader = new THREE.TextureLoader();
const asset = (file: string) => `${import.meta.env.BASE_URL}assets/textures/${file}`;

function loadMap(file: string, srgb = false) {
  const texture = loader.load(asset(file));
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  // Built-in geometry has uv but not uv2; force AO to use the same channel.
  texture.channel = 0;
  if (srgb) texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

type PbrMaps = {
  map: THREE.Texture;
  normalMap: THREE.Texture;
  roughnessMap: THREE.Texture;
  aoMap: THREE.Texture;
};

let brickMaps: PbrMaps | null = null;
let cobbleMaps: PbrMaps | null = null;

function getBrickMaps() {
  if (!brickMaps) {
    brickMaps = {
      map: loadMap('brick_diff.jpg', true),
      normalMap: loadMap('brick_nor.jpg'),
      roughnessMap: loadMap('brick_rough.jpg'),
      aoMap: loadMap('brick_ao.jpg')
    };
    Object.values(brickMaps).forEach((texture) => texture.repeat.set(2.5, 3.8));
  }
  return brickMaps;
}

function getCobbleMaps() {
  if (!cobbleMaps) {
    cobbleMaps = {
      map: loadMap('cobble_diff.jpg', true),
      normalMap: loadMap('cobble_nor.jpg'),
      roughnessMap: loadMap('cobble_rough.jpg'),
      aoMap: loadMap('cobble_ao.jpg')
    };
    Object.values(cobbleMaps).forEach((texture) => texture.repeat.set(20, 6));
  }
  return cobbleMaps;
}

export function brickMaterial(color: string) {
  const maps = getBrickMaps();
  const tint = new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.72);
  return new THREE.MeshStandardMaterial({
    color: tint,
    ...maps,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.94,
    metalness: 0.02,
    aoMapIntensity: 0.75
  });
}

export function pavingMaterial() {
  return new THREE.MeshStandardMaterial({
    color: '#9ea29f',
    ...getCobbleMaps(),
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughness: 0.66,
    metalness: 0.05,
    aoMapIntensity: 0.8
  });
}

const extraCache = new Map<string, PbrMaps>();
function getExtraMaps(prefix: string, repeatX: number, repeatY: number) {
  const key = `${prefix}:${repeatX}:${repeatY}`;
  let maps = extraCache.get(key);
  if (!maps) {
    maps = {
      map: loadMap(`${prefix}_diff.jpg`, true),
      normalMap: loadMap(`${prefix}_nor.jpg`),
      roughnessMap: loadMap(`${prefix}_rough.jpg`),
      aoMap: loadMap(`${prefix}_ao.jpg`)
    };
    Object.values(maps).forEach((texture) => texture.repeat.set(repeatX, repeatY));
    extraCache.set(key, maps);
  }
  return maps;
}

export function plasterMaterial(color = '#ffffff') {
  return new THREE.MeshStandardMaterial({
    color,
    ...getExtraMaps('plaster', 1.8, 2.4),
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.94,
    metalness: 0,
    aoMapIntensity: 0.7
  });
}

export function roofMaterial() {
  return new THREE.MeshStandardMaterial({
    color: '#b8aca2',
    ...getExtraMaps('roof', 3, 2),
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 0.88,
    metalness: 0,
    aoMapIntensity: 0.8
  });
}

export function woodMaterial(color = '#ffffff') {
  return new THREE.MeshStandardMaterial({
    color,
    ...getExtraMaps('wood', 1.2, 1.4),
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughness: 0.82,
    metalness: 0,
    aoMapIntensity: 0.7
  });
}

export function stoneMaterial(color = '#ffffff') {
  return new THREE.MeshStandardMaterial({
    color,
    ...getExtraMaps('stone', 1.5, 1.2),
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughness: 0.92,
    metalness: 0,
    aoMapIntensity: 0.75
  });
}
