import * as THREE from 'three';
import { emptyStreetModule, addInteractionRing, unknownBuildingLocation, type StreetModule } from './StreetModule';

// Second street module: Rainford Gardens, Liverpool L2 (Cavern Quarter).
// Real verified facts ONLY (OpenStreetMap way 4887075 `highway=pedestrian`,
// `name=Rainford Gardens`, `postal_code=L2`; spur joining Mathew Street at
// node 31724196; south end node 31197422; no `surface`, no `width`, no `kerb`,
// no `motor_vehicle`, no `lanes`, no `oneway`, no `railway`, no listed claim).
// Geometry here is SCHEMATIC, not measured. No invented venue/photos/Beatles.
// OSM extract: `npm run convert:street -- "Rainford Gardens" <south,west,north,east>`
//   → public/data/streets/rainford-gardens.json
// See docs/STREET_FRAMEWORK.md.

const BRICK = '#765047';

export function buildRainfordGardens(parent: THREE.Group, origin: THREE.Vector3): StreetModule {
  const mod = emptyStreetModule('Rainford Gardens · Cavern Quarter', origin);
  const group = mod.group;
  const len = 24; // schematic length along the spur (not measured)
  const width = 5; // schematic width (not measured; OSM has no width)

  // Pedestrian paving (schematic).
  const paving = new THREE.Mesh(
    new THREE.PlaneGeometry(width, len),
    new THREE.MeshStandardMaterial({ color: '#9a9184', roughness: 0.95 })
  );
  paving.rotation.x = -Math.PI / 2;
  paving.position.set(origin.x, 0, origin.z + len / 2);
  paving.receiveShadow = true;
  paving.name = 'Rainford Gardens · schematic pedestrian paving';
  group.add(paving);

  // Street-name sign (Mathew Street spelling; real name Rainford Gardens).
  const sign = makeSign('RAINFORD GARDENS', 'MATHEW STREET SPUR · L2', 5.2);
  sign.position.set(origin.x + width / 2 + 0.4, 5.0, origin.z + 1);
  sign.rotation.y = Math.PI / 2;
  group.add(sign);

  // Generic brick side buildings (no verified named business invented).
  const mk = (x: number, z: number, w: number, h: number, side: -1 | 1) => {
    const shell = new THREE.Mesh(new THREE.BoxGeometry(w, h, 8.4), new THREE.MeshStandardMaterial({ color: BRICK, roughness: 0.94 }));
    shell.position.set(origin.x + x, h / 2, origin.z + z);
    shell.castShadow = true; shell.receiveShadow = true;
    group.add(shell);
    mod.colliders.push(new THREE.Box3(
      new THREE.Vector3(origin.x + x - w / 2, 0, origin.z + z - 4.2),
      new THREE.Vector3(origin.x + x + w / 2, h + 1, origin.z + z + 4.2)
    ));
    const trigger = new THREE.Group();
    trigger.name = 'Interaction · Rainford Gardens building';
    trigger.position.set(origin.x + x - side * (w / 2 + 1.0), 0, origin.z + z);
    trigger.userData.interactionId = 'rainford-gardens-building';
    trigger.userData.prompt = 'EXPLORAR EDIFICIO';
    trigger.userData.lookAt = new THREE.Vector3(origin.x + x, 2.5, origin.z + z);
    trigger.userData.location = unknownBuildingLocation({
      streetName: 'Rainford Gardens',
      address: 'Rainford Gardens, Liverpool L2',
      lat: 53.4059, lon: -2.9855,
      world: { x: origin.x + x, z: origin.z + z },
      color: BRICK, side
    });
    addInteractionRing(trigger, { color: BRICK });
    group.add(trigger);
    mod.interactables.push(trigger);
  };
  mk(-(width / 2 + 4.1), 6, 8, 12, -1);
  mk(-(width / 2 + 4.1), 18, 8, 13, -1);
  mk(width / 2 + 4.1, 6, 8, 12, 1);
  mk(width / 2 + 4.1, 18, 8, 12, 1);

  // The verified venue: The White Star, 2-4 Rainford Gardens (not on Mathew kerb).
  const whiteStar = new THREE.Mesh(new THREE.BoxGeometry(9, 13, 8.4), new THREE.MeshStandardMaterial({ color: '#765047', roughness: 0.94 }));
  whiteStar.position.set(origin.x + width / 2 + 4.5, 6.5, origin.z + len - 4);
  whiteStar.castShadow = true; whiteStar.receiveShadow = true;
  group.add(whiteStar);
  mod.colliders.push(new THREE.Box3(
    new THREE.Vector3(origin.x + width / 2 + 4.5 - 4.5, 0, origin.z + len - 8.2),
    new THREE.Vector3(origin.x + width / 2 + 4.5 + 4.5, 14, origin.z + len - 0.2)
  ));
  const wsSign = makeSign('WHITE STAR', 'PUB · RAINFORD GARDENS', 4.2);
  wsSign.position.set(origin.x + width / 2 + 4.5, 4.6, origin.z + len - 4.2 - 4.3);
  wsSign.rotation.y = Math.PI;
  group.add(wsSign);
  const wsTrigger = new THREE.Group();
  wsTrigger.name = 'Interaction · The White Star';
  wsTrigger.position.set(origin.x + width / 2 + 1.2, 0, origin.z + len - 4);
  wsTrigger.userData.interactionId = 'white-star-pub';
  wsTrigger.userData.prompt = 'EXPLORAR THE WHITE STAR';
  wsTrigger.userData.lookAt = new THREE.Vector3(origin.x + width / 2 + 4.5, 2.5, origin.z + len - 4);
  wsTrigger.userData.location = {
    id: 'white-star-pub', name: 'The White Star', shortName: 'WHITE STAR PUB',
    address: '2-4 Rainford Gardens, Liverpool L2 6PT, Reino Unido',
    lat: 53.4059, lon: -2.9855,
    description: 'Pub histórico en Rainford Gardens (rama peatonal de Mathew Street); no está en la acera de Mathew Street.',
    historicalNote: 'En la realidad está en 2-4 Rainford Gardens, no en la acera de Mathew Street; no data de The Beatles.',
    beatlesReason: 'Pub histórico en Rainford Gardens junto a Mathew Street; no data de Beatles, parte del ambiente del Cavern Quarter.',
    category: 'Pub',
    prompt: 'EXPLORAR', color: BRICK, streetViewHeading: 270, streetViewPitch: 0, gallery: [],
    world: { x: origin.x + width / 2 + 4.5, z: origin.z + len - 4 }
  };
  addInteractionRing(wsTrigger, { color: BRICK });
  group.add(wsTrigger);
  mod.interactables.push(wsTrigger);

  mod.walkableSegments.push({ ax: origin.x, az: origin.z, bx: origin.x, bz: origin.z + len, halfWidth: width / 2 });
  mod.spawnPosition.set(origin.x, 0, origin.z);
  mod.heading = 0;
  mod.destinationLabel = 'RAINFORD GARDENS';
  parent.add(group);
  return mod;
}

function makeSign(upper: string, lower: string, width: number): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 768; canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#182329'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#e4a84c'; ctx.fillRect(8, 8, canvas.width - 16, canvas.height - 16);
    ctx.fillStyle = '#182329'; ctx.textAlign = 'center';
    ctx.font = '900 76px Georgia'; ctx.fillText(upper, canvas.width / 2, 108);
    ctx.font = '500 34px monospace'; ctx.fillText(lower, canvas.width / 2, 184);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(width, width / 3), new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide }));
}
