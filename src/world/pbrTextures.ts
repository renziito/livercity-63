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
