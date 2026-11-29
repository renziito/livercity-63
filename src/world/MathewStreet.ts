import * as THREE from 'three';
import { geoToWorld } from '../data/geography';
import { LIVERPOOL_LOCATIONS, type LocationInfo } from '../data/locations';
import type { WalkableSegment } from './navigation';

const mat = (color: string, roughness = 0.82, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

function box(parent: THREE.Group, x: number, y: number, z: number, w: number, h: number, d: number, color: string, material?: THREE.Material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material ?? mat(color));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function makeSign(text: string, subtitle: string, width = 5.4) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 300;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#18272a';
  ctx.fillRect(0, 0, 1024, 300);
  ctx.fillStyle = '#c79b5b';
  ctx.fillRect(13, 13, 998, 274);
  ctx.fillStyle = '#202b2d';
  ctx.fillRect(22, 22, 980, 256);
  ctx.strokeStyle = '#dfbd7c';
  ctx.lineWidth = 5;
  ctx.strokeRect(34, 34, 956, 232);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f4e7cb';
  ctx.font = 'bold 76px Georgia';
  let title = text.toUpperCase();
  while (ctx.measureText(title).width > 890) {
    ctx.font = 'bold 62px Georgia';
    if (ctx.measureText(title).width <= 890) break;
    ctx.font = 'bold 48px Georgia';
    break;
  }
  ctx.fillText(title, 512, 145, 900);
  ctx.fillStyle = '#d6b678';
  ctx.font = '30px Arial';
  ctx.fillText(subtitle.toUpperCase(), 512, 213, 900);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.7, metalness: 0.12 });
  return new THREE.Mesh(new THREE.PlaneGeometry(width, width * 0.293), material);
}

type Venue = {
  id: string;
  name: string;
  shortName: string;
  address: string;
  description: string;
  historicalNote: string;
  website?: string;
  x: number;
  side: -1 | 1;
  width: number;
  height: number;
  brick: string;
  sign: string;
  subtitle: string;
};

const venueData: Venue[] = [
  {
    id: 'cavern', name: 'The Cavern Club', shortName: 'CAVERN CLUB',
    address: '10 Mathew Street, Liverpool L2 6RE, Reino Unido',
    description: 'El club subterráneo más famoso de Liverpool. The Beatles actuaron aquí casi 300 veces entre 1961 y 1963.',
    historicalNote: 'El Cavern actual abrió en 1984 muy cerca del emplazamiento del club original, que fue demolido en 1973. Su escenario y sus ladrillos evocan el local histórico.',
    website: 'https://www.cavernclub.com/',
    x: -28, side: -1, width: 15, height: 15, brick: '#874b3d', sign: 'THE CAVERN', subtitle: 'Live music · Since 1957'
  },
  {
    id: 'cavern-pub', name: 'The Cavern Pub', shortName: 'CAVERN PUB',
    address: '5 Mathew Street, Liverpool L2 6RE, Reino Unido',
    description: 'El pub hermano del Cavern Club, con música en directo, recuerdos musicales y una atmósfera muy ligada al Cavern Quarter.',
    historicalNote: 'Está situado frente al Cavern Club y forma parte del circuito musical y nocturno de Mathew Street.',
    x: -28, side: 1, width: 13, height: 12, brick: '#8b6048', sign: 'CAVERN PUB', subtitle: 'Food · Drinks · Live music'
  },
  {
    id: 'erics', name: "Eric's", shortName: "ERIC'S",
    address: '9 Mathew Street, Liverpool L2 6RE, Reino Unido',
    description: 'El legendario club punk de Liverpool, asociado a la explosión musical de finales de los años setenta.',
    historicalNote: "Eric's funcionó entre 1976 y 1980. Por su escenario pasaron artistas como The Clash, The Ramones y Echo & the Bunnymen.",
    x: -8, side: -1, width: 12, height: 13, brick: '#74483d', sign: "ERIC'S", subtitle: 'The legendary club · 1976–1980'
  },
  {
    id: 'flanagans-apple', name: "Flanagan's Apple", shortName: "FLANAGAN'S",
    address: '18 Mathew Street, Liverpool L2 6RE, Reino Unido',
    description: 'Un pub irlandés muy conocido del Cavern Quarter, con fachada tradicional y ambiente animado.',
    historicalNote: 'El local ocupa uno de los números comerciales de Mathew Street y forma parte de la vida nocturna de la calle.',
    x: 5, side: 1, width: 13, height: 12, brick: '#81503d', sign: "FLANAGAN'S APPLE", subtitle: 'Irish bar · Liverpool'
  },
  {
    id: 'beatles-museum', name: 'Liverpool Beatles Museum', shortName: 'BEATLES MUSEUM',
    address: '23 Mathew Street, Liverpool L2 6RE, Reino Unido',
    description: 'Museo dedicado a la historia de The Beatles, con instrumentos, objetos, fotografías y recuerdos de distintas etapas de su carrera.',
    historicalNote: 'El museo está ubicado en Mathew Street y reúne una colección privada de memorabilia relacionada con la banda.',
    website: 'https://www.liverpoolbeatlesmuseum.com/',
    x: 25, side: -1, width: 14, height: 16, brick: '#795044', sign: 'BEATLES MUSEUM', subtitle: 'The Liverpool collection'
  },
  {
    id: 'beatles-shop', name: 'The Beatles Shop', shortName: 'BEATLES SHOP',
    address: '31 Mathew Street, Liverpool L2 6RE, Reino Unido',
    description: 'Tienda temática dedicada a The Beatles, con recuerdos, artículos musicales y objetos para visitantes.',
    historicalNote: 'La tienda y la galería forman parte de los comercios turísticos más reconocibles de Mathew Street.',
    x: 26, side: 1, width: 13, height: 13, brick: '#9a684d', sign: 'THE BEATLES SHOP', subtitle: 'Liverpool · Since the sixties'
  },
  {
    id: 'grapes', name: 'The Grapes', shortName: 'THE GRAPES',
    address: '25 Mathew Street, Liverpool L2 6RE, Reino Unido',
    description: 'Un pub histórico frecuentado por The Beatles antes y después de sus actuaciones en el Cavern Club.',
    historicalNote: 'El Cavern Club no servía alcohol, por lo que los músicos solían reunirse en The Grapes, situado en la misma calle.',
    x: 43, side: -1, width: 12, height: 12, brick: '#87523d', sign: 'THE GRAPES', subtitle: 'A Liverpool pub'
  },
  {
    id: 'flares', name: 'Flares', shortName: 'FLARES',
    address: '6 Mathew Street, Liverpool L2 6RE, Reino Unido',
    description: 'Bar musical y local nocturno del entorno inmediato de Mathew Street.',
    historicalNote: 'El local figura entre los establecimientos comerciales y de ocio de esta pequeña calle.',
    x: 43, side: 1, width: 11, height: 11, brick: '#765047', sign: 'FLARES', subtitle: 'The party starts here'
  }
];

function venueLocation(v: Venue): LocationInfo {
  const indexed = LIVERPOOL_LOCATIONS.find(location => location.id === v.id);
  if (indexed) return indexed;
  const base = geoToWorld({ lat: 53.40635, lon: -2.98725 });
  const world = { x: base.x + v.x, z: base.z + v.side * 8.6 };
  return {
    id: v.id, name: v.name, shortName: v.shortName, address: v.address,
    lat: 53.40635, lon: -2.98725, description: v.description,
    historicalNote: v.historicalNote, prompt: 'EXPLORAR', color: v.brick,
    streetViewHeading: 90, streetViewPitch: 0, gallery: [], world,
    ...(v.website ? { website: v.website } : {})
  };
}

function buildFacade(parent: THREE.Group, v: Venue, colliders: THREE.Box3[], origin: THREE.Vector3) {
  const building = new THREE.Group();
  building.name = v.name + ' · Mathew Street frontage';
  building.position.set(origin.x + v.x, 0, origin.z + v.side * 11.2);
  const front = -v.side * 4.8;
  const depth = 9.2;
  const wallZ = v.side * 0.2;
  const body = box(building, 0, v.height / 2, wallZ, v.width, v.height, depth, v.brick);
  body.name = v.name + ' masonry';
  box(building, 0, v.height - 0.22, wallZ, v.width + 0.5, 0.42, depth + 0.5, '#403a34');
  box(building, 0, 3.65, front, v.width - 0.8, 0.28, 0.28, '#d0b58a');
  box(building, 0, 0.38, front, v.width - 0.4, 0.22, 0.3, '#3c3430');

  // Ground-floor shopfront: recessed dark entrance, glazed display windows and timber framing.
  box(building, 0, 1.75, front - v.side * 0.12, v.width - 2.4, 3.0, 0.18, '#26383a');
  box(building, 0, 1.75, front - v.side * 0.24, 1.35, 2.7, 0.08, '#a7b8ad', new THREE.MeshStandardMaterial({
    color: '#a7b8ad', roughness: 0.22, metalness: 0.08, transparent: true, opacity: 0.68
  }));
  box(building, -v.width * 0.29, 1.75, front - v.side * 0.24, 1.8, 2.7, 0.08, '#a7b8ad', new THREE.MeshStandardMaterial({
    color: '#a7b8ad', roughness: 0.22, metalness: 0.08, transparent: true, opacity: 0.68
  }));
  box(building, v.width * 0.29, 1.75, front - v.side * 0.24, 1.8, 2.7, 0.08, '#a7b8ad', new THREE.MeshStandardMaterial({
    color: '#a7b8ad', roughness: 0.22, metalness: 0.08, transparent: true, opacity: 0.68
  }));
  box(building, 0, 1.75, front - v.side * 0.34, 0.13, 3.0, 0.16, '#b78b58');
  box(building, -v.width * 0.18, 1.75, front - v.side * 0.34, 0.13, 3.0, 0.16, '#b78b58');
  box(building, v.width * 0.18, 1.75, front - v.side * 0.34, 0.13, 3.0, 0.16, '#b78b58');

  // Upper-floor windows, lintels and stone details.
  const floors = Math.max(1, Math.floor((v.height - 4.8) / 3.5));
  for (let floor = 0; floor < floors; floor++) {
    const y = 5.5 + floor * 3.35;
    for (const x of [-v.width * 0.29, 0, v.width * 0.29]) {
      box(building, x, y, front, 1.65, 2.05, 0.16, '#293c40');
      box(building, x, y, front - v.side * 0.11, 1.32, 1.72, 0.07, '#91a9a7', new THREE.MeshStandardMaterial({
        color: '#91a9a7', roughness: 0.28, metalness: 0.12
      }));
      box(building, x, y - 1.13, front - v.side * 0.16, 1.9, 0.16, 0.28, '#c4ad89');
      box(building, x, y + 1.13, front - v.side * 0.16, 1.9, 0.16, 0.28, '#c4ad89');
    }
  }

  // Cornice, pilasters, signboard and warm wall lights.
  for (const x of [-v.width / 2 + 0.45, v.width / 2 - 0.45]) {
    box(building, x, v.height / 2, front - v.side * 0.12, 0.55, v.height, 0.34, '#c0a27b');
    box(building, x, v.height + 0.16, front - v.side * 0.12, 0.9, 0.28, 0.48, '#d1b78f');
  }
  const sign = makeSign(v.sign, v.subtitle, Math.min(v.width - 1.2, 8.4));
  sign.position.set(0, 4.65, front - v.side * 0.32);
  if (v.side > 0) sign.rotation.y = Math.PI;
  building.add(sign);
  for (const x of [-v.width * 0.34, v.width * 0.34]) {
    const lamp = new THREE.PointLight('#ffc77d', 8, 8, 2);
    lamp.position.set(x, 4.15, front - v.side * 0.75);
    building.add(lamp);
    const fixture = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.3), mat('#d8ad68', 0.45, 0.45));
    fixture.position.copy(lamp.position);
    building.add(fixture);
  }

  // Small pub awning/canopy to break up the continuous brick frontage.
  const canopy = box(building, 0, 3.15, front - v.side * 0.8, v.width - 1.5, 0.18, 1.15, '#5a302b');
  canopy.rotation.x = v.side * 0.035;
  parent.add(building);

  const minZ = Math.min(building.position.z - depth / 2, building.position.z + depth / 2);
  const maxZ = Math.max(building.position.z - depth / 2, building.position.z + depth / 2);
  colliders.push(new THREE.Box3(
    new THREE.Vector3(building.position.x - v.width / 2 - 0.2, 0, minZ - 0.2),
    new THREE.Vector3(building.position.x + v.width / 2 + 0.2, v.height + 0.6, maxZ + 0.2)
  ));

  const trigger = new THREE.Group();
  trigger.name = 'Interaction · ' + v.name;
  trigger.position.set(origin.x + v.x, 0, origin.z + v.side * 5.4);
  trigger.userData.interactionId = v.id;
  trigger.userData.prompt = 'EXPLORAR ' + v.name.toUpperCase();
  trigger.userData.lookAt = new THREE.Vector3(origin.x + v.x, 2.5, building.position.z + front);
  trigger.userData.location = venueLocation(v);
  parent.add(trigger);
  return trigger;
}

function addStreetLamp(parent: THREE.Group, x: number, z: number) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  const iron = mat('#273337', 0.52, 0.58);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.12, 5.2, 10), iron);
  pole.position.y = 2.6;
  pole.castShadow = true;
  group.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.08), iron);
  arm.position.set(0.38, 4.95, 0);
  group.add(arm);
  const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.55, 0.52), new THREE.MeshStandardMaterial({
    color: '#f7c77e', emissive: '#e9a34d', emissiveIntensity: 1.15, roughness: 0.35
  }));
  lantern.position.set(0.78, 4.62, 0);
  group.add(lantern);
  const light = new THREE.PointLight('#ffc77d', 11, 13, 2);
  light.position.set(0.78, 4.5, 0);
  group.add(light);
  parent.add(group);
}

function addLennonStatue(parent: THREE.Group, x: number, z: number) {
  const statue = new THREE.Group();
  statue.name = 'John Lennon statue · Mathew Street';
  statue.position.set(x, 0, z);
  const stone = mat('#b6a98d', 0.72, 0.12);
  const dark = mat('#4c4a43');
  const pedestal = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.15, 1.45), dark);
  pedestal.position.y = 0.58;
  statue.add(pedestal);
  const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 1.1, 10), stone);
  legs.position.set(0, 1.7, 0);
  statue.add(legs);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.43, 1.05, 5, 10), stone);
  torso.position.y = 2.8;
  torso.rotation.z = -0.08;
  statue.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), stone);
  head.position.set(0.04, 3.85, 0);
  statue.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.39, 14, 10), dark);
  hair.scale.set(1.05, 0.62, 1.05);
  hair.position.set(0.04, 4.02, 0);
  statue.add(hair);
  const guitar = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.15, 0.18), dark);
  guitar.position.set(0.65, 2.65, 0.3);
  guitar.rotation.z = -0.42;
  statue.add(guitar);
  statue.traverse(object => {
    if (object instanceof THREE.Mesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });
  parent.add(statue);
  return new THREE.Box3(new THREE.Vector3(x - 1.1, 0, z - 0.9), new THREE.Vector3(x + 1.1, 5, z + 0.9));
}

export function buildMathewStreet(parent: THREE.Group, colliders: THREE.Box3[]) {
  const area = new THREE.Group();
  area.name = 'MATHEW STREET · CAVERN QUARTER';
  const originPoint = geoToWorld({ lat: 53.40635, lon: -2.98725 });
  const origin = new THREE.Vector3(originPoint.x, 0, originPoint.z);
  area.position.set(0, 0, 0);

  // A narrow pedestrian passage with a cobbled centre and raised stone edges.
  const paving = new THREE.Mesh(new THREE.PlaneGeometry(108, 18), mat('#77736b', 0.96));
  paving.rotation.x = -Math.PI / 2;
  paving.position.set(origin.x, 0, origin.z);
  paving.receiveShadow = true;
  area.add(paving);
  const centre = new THREE.Mesh(new THREE.PlaneGeometry(104, 11.8), mat('#565653', 0.98));
  centre.rotation.x = -Math.PI / 2;
  centre.position.set(origin.x, 0.025, origin.z);
  centre.receiveShadow = true;
  area.add(centre);

  // Kerbs, drainage strips and subtle paving joints.
  for (const side of [-1, 1]) {
    const kerb = new THREE.Mesh(new THREE.BoxGeometry(108, 0.18, 0.34), mat('#b2a895'));
    kerb.position.set(origin.x, 0.09, origin.z + side * 6.05);
    area.add(kerb);
    const footpath = new THREE.Mesh(new THREE.PlaneGeometry(108, 2.2), mat('#aaa394'));
    footpath.rotation.x = -Math.PI / 2;
    footpath.position.set(origin.x, 0.035, origin.z + side * 7.15);
    area.add(footpath);
    for (let x = -48; x <= 48; x += 4) {
      const joint = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.025, 2.05), mat('#888276'));
      joint.position.set(origin.x + x, 0.055, origin.z + side * 7.15);
      area.add(joint);
    }
  }

  const interactables: THREE.Object3D[] = [];
  const venueColliders: THREE.Box3[] = [];
  for (const venue of venueData) {
    interactables.push(buildFacade(area, venue, venueColliders, origin));
  }
  colliders.push(...venueColliders);

  // Historic street furniture and the recognisable Lennon statue.
  colliders.push(addLennonStatue(area, origin.x - 12, origin.z + 0.2));
  addStreetLamp(area, origin.x - 42, origin.z - 5.5);
  addStreetLamp(area, origin.x - 4, origin.z + 5.5);
  addStreetLamp(area, origin.x + 36, origin.z - 5.5);

  // Hanging strings of warm bulbs make the passage read as a compact music quarter at night.
  for (const x of [-30, -5, 20]) {
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 15, 6), mat('#303538'));
    cable.position.set(origin.x + x, 9.5, origin.z);
    cable.rotation.z = Math.PI / 2;
    area.add(cable);
    for (const z of [-4.5, 0, 4.5]) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshStandardMaterial({
        color: '#ffe0a1', emissive: '#ffb75d', emissiveIntensity: 1.7
      }));
      bulb.position.set(origin.x + x, 9.35, origin.z + z);
      area.add(bulb);
      const light = new THREE.PointLight('#ffc77d', 3.5, 7, 2);
      light.position.copy(bulb.position);
      area.add(light);
    }
  }

  // End walls mark the limits of this first playable street-sized district.
  for (const x of [-54, 54]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.7, 7, 18), mat('#554b43'));
    wall.position.set(origin.x + x, 3.5, origin.z);
    wall.castShadow = true;
    wall.receiveShadow = true;
    area.add(wall);
    colliders.push(new THREE.Box3(
      new THREE.Vector3(origin.x + x - 0.35, 0, origin.z - 9),
      new THREE.Vector3(origin.x + x + 0.35, 7, origin.z + 9)
    ));
  }

  // Low invisible side barriers prevent leaving the passage through gaps between façades.
  for (const side of [-1, 1]) {
    colliders.push(new THREE.Box3(
      new THREE.Vector3(origin.x - 54, 0, origin.z + side * 8.85 - 0.25),
      new THREE.Vector3(origin.x + 54, 8, origin.z + side * 8.85 + 0.25)
    ));
  }

  // The start is at the Rainford Gardens end, looking down the passage toward the Cavern Quarter.
  const spawnPosition = new THREE.Vector3(origin.x - 47, 0, origin.z);
  const walkableSegments: WalkableSegment[] = [{
    ax: origin.x - 52, az: origin.z, bx: origin.x + 52, bz: origin.z, halfWidth: 5.8
  }, {
    ax: origin.x - 52, az: origin.z - 3.8, bx: origin.x + 52, bz: origin.z - 3.8, halfWidth: 2.0
  }, {
    ax: origin.x - 52, az: origin.z + 3.8, bx: origin.x + 52, bz: origin.z + 3.8, halfWidth: 2.0
  }];

  parent.add(area);
  return {
    area,
    interactables,
    walkableSegments,
    spawnPosition,
    heading: -Math.PI / 2,
    destinationLabel: 'MATHEW STREET'
  };
}
