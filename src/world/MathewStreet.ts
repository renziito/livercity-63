import * as THREE from 'three';
import { geoToWorld } from '../data/geography';
import type { LocationInfo } from '../data/locations';
import type { WalkableSegment } from './navigation';
import { applyReferenceFacade } from './MathewStreetFacades';

const mat = (color: string, roughness = 0.82, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });


function canvasTexture(draw: (ctx: CanvasRenderingContext2D, size: number) => void, size = 1024) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable for Mathew Street textures');
  draw(ctx, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

function createBrickTexture(base: string) {
  return canvasTexture((ctx, size) => {
    ctx.fillStyle = '#b8a99a';
    ctx.fillRect(0, 0, size, size);
    const brickH = 42, brickW = 104, gap = 5;
    let row = 0;
    for (let y = -brickH; y < size + brickH; y += brickH + gap, row++) {
      const offset = row % 2 ? -brickW / 2 : 0;
      for (let x = offset - brickW; x < size + brickW; x += brickW + gap) {
        const shade = 0.78 + Math.random() * 0.38;
        const r = parseInt(base.slice(1, 3), 16);
        const g = parseInt(base.slice(3, 5), 16);
        const b = parseInt(base.slice(5, 7), 16);
        const tint = (v: number) => Math.max(0, Math.min(255, Math.round(v * shade)));
        ctx.fillStyle = `rgb(${tint(r)},${tint(g)},${tint(b)})`;
        ctx.fillRect(x, y, brickW, brickH);
        ctx.fillStyle = 'rgba(255,220,190,.12)';
        ctx.fillRect(x + 3, y + 3, brickW - 6, 2);
        ctx.fillStyle = 'rgba(25,18,15,.2)';
        ctx.fillRect(x + 2, y + brickH - 3, brickW - 4, 2);
        // Subtle aged brick pores and worn patches.
        for (let n = 0; n < 24; n++) {
          ctx.fillStyle = n % 2 ? 'rgba(35,24,20,.10)' : 'rgba(240,205,175,.10)';
          ctx.fillRect(x + Math.random() * brickW, y + Math.random() * brickH, 1 + Math.random() * 4, 1 + Math.random() * 2);
        }
      }
    }
    // Fine soot streaks and weathering soften the repeated pattern.
    for (let i = 0; i < 36; i++) {
      const x = Math.random() * size;
      const w = 2 + Math.random() * 13;
      const grad = ctx.createLinearGradient(x, 0, x + w, 0);
      grad.addColorStop(0, 'rgba(25,22,20,0)');
      grad.addColorStop(.5, 'rgba(25,22,20,.10)');
      grad.addColorStop(1, 'rgba(25,22,20,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x, Math.random() * size, w, 80 + Math.random() * 260);
    }
  });
}

function createCobbleTexture() {
  return canvasTexture((ctx, size) => {
    ctx.fillStyle = '#514f4b';
    ctx.fillRect(0, 0, size, size);
    const stoneW = 86, stoneH = 54, gap = 7;
    let row = 0;
    for (let y = -stoneH; y < size + stoneH; y += stoneH + gap, row++) {
      const offset = row % 2 ? -stoneW / 2 : 0;
      for (let x = offset - stoneW; x < size + stoneW; x += stoneW + gap) {
        const tone = 76 + Math.floor(Math.random() * 40);
        ctx.fillStyle = `rgb(${tone},${tone - 2},${tone - 7})`;
        ctx.beginPath();
        ctx.roundRect(x + 2, y + 2, stoneW - 3, stoneH - 3, 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(20,20,19,.55)';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = 'rgba(225,215,195,.10)';
        ctx.fillRect(x + 8, y + 7, stoneW - 20, 2);
        for (let n = 0; n < 9; n++) {
          ctx.fillStyle = 'rgba(25,24,22,.13)';
          ctx.fillRect(x + Math.random() * stoneW, y + Math.random() * stoneH, 2 + Math.random() * 8, 1 + Math.random() * 3);
        }
      }
    }
    // Occasional damp patches create the sheen of a frequently rained-on street.
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = 'rgba(155,170,171,.055)';
      ctx.beginPath();
      ctx.ellipse(Math.random() * size, Math.random() * size, 15 + Math.random() * 65, 5 + Math.random() * 20, Math.random(), 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function createWindowTexture() {
  return canvasTexture((ctx, size) => {
    const gradient = ctx.createLinearGradient(0, 0, size, size);
    gradient.addColorStop(0, '#30464c');
    gradient.addColorStop(.36, '#71817d');
    gradient.addColorStop(.55, '#263b43');
    gradient.addColorStop(1, '#172b32');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = 'rgba(239,224,192,.16)';
    ctx.beginPath();
    ctx.moveTo(0, size * .08); ctx.lineTo(size * .25, 0); ctx.lineTo(size * .62, size); ctx.lineTo(size * .38, size);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.10)';
    ctx.fillRect(size * .72, 0, size * .035, size);
    ctx.fillStyle = 'rgba(20,25,27,.25)';
    ctx.fillRect(0, size * .76, size, size * .24);
  });
}

const windowTexture = createWindowTexture();
const brickTextures = new Map<string, THREE.CanvasTexture>();
function brickMaterial(color: string) {
  let texture = brickTextures.get(color);
  if (!texture) {
    texture = createBrickTexture(color);
    brickTextures.set(color, texture);
  }
  texture.repeat.set(2.5, 3.8);
  return new THREE.MeshStandardMaterial({
    color: '#ffffff', map: texture, bumpMap: texture, bumpScale: 0.11,
    roughness: 0.96, metalness: 0.015
  });
}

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
  const upper = text.toUpperCase();
  const signBase = upper.includes('CAVERN') ? '#9d2927'
    : upper.includes('ERIC') ? '#171717'
    : upper.includes('BEATLES') ? '#b58b4e'
    : upper.includes('GRAPES') ? '#315341'
    : upper.includes('FLANAGAN') ? '#28583e' : '#26363a';
  ctx.fillStyle = '#18272a';
  ctx.fillRect(0, 0, 1024, 300);
  ctx.fillStyle = upper.includes('ERIC') ? '#bd4238' : '#c79b5b';
  ctx.fillRect(13, 13, 998, 274);
  ctx.fillStyle = signBase;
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


function makePoster(title: string, subtitle: string, accent: string) {
  const texture = canvasTexture((ctx, size) => {
    ctx.fillStyle = '#e8ddc6';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, size, size * 0.18);
    ctx.fillStyle = '#262c2b';
    ctx.textAlign = 'center';
    ctx.font = 'bold 82px Georgia';
    ctx.fillText(title.toUpperCase(), size / 2, size * 0.42, size * 0.88);
    ctx.font = 'bold 38px Arial';
    ctx.fillText(subtitle.toUpperCase(), size / 2, size * 0.58, size * 0.88);
    ctx.strokeStyle = '#8a7457';
    ctx.lineWidth = 8;
    ctx.strokeRect(22, 22, size - 44, size - 44);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(size / 2, size * .78, size * .12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4ead7';
    ctx.font = 'bold 70px Arial';
    ctx.fillText('♪', size / 2, size * .82);
  });
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.12), new THREE.MeshStandardMaterial({ map: texture, roughness: 0.88 }));
}

function makeStripedAwning(width: number, color: string, side: number) {
  const texture = canvasTexture((ctx, size) => {
    ctx.fillStyle = '#e5d5b7';
    ctx.fillRect(0, 0, size, size);
    const stripe = size / 8;
    for (let x = 0; x < size; x += stripe * 2) {
      ctx.fillStyle = color;
      ctx.fillRect(x, 0, stripe, size);
    }
    ctx.fillStyle = 'rgba(35,25,20,.22)';
    ctx.fillRect(0, size * .82, size, size * .18);
  }, 512);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.repeat.set(Math.max(1, width / 2.8), 1);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, 1.0), new THREE.MeshStandardMaterial({ map: texture, side: THREE.DoubleSide, roughness: .9 }));
  mesh.rotation.x = side > 0 ? -0.14 : 0.14;
  return mesh;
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
    id: 'hard-days-night-shop', name: 'Hard Days Night Shop', shortName: 'HARD DAYS NIGHT SHOP',
    address: '1 Mathew Street, Liverpool L2 6RR, Reino Unido',
    description: 'Tienda de recuerdos y productos oficiales inspirados en The Beatles, en la esquina de entrada a Mathew Street.',
    historicalNote: 'La tienda se encuentra junto al Hard Days Night Hotel, en el acceso desde North John Street.',
    x: -51, side: 1, width: 11, height: 15, brick: '#8b6048', sign: 'HARD DAYS NIGHT', subtitle: 'Beatles gift shop'
  },
  {
    id: 'sgt-peppers', name: 'Sgt Peppers', shortName: 'SGT PEPPERS',
    address: 'Mathew Street, Liverpool L2 6RE, Reino Unido',
    description: 'Bar musical de temática Beatles, situado en el tramo de entrada de Mathew Street.',
    historicalNote: 'Sgt Peppers aparece en los mapas de establecimientos del Cavern Quarter.',
    x: -36, side: 1, width: 10, height: 13, brick: '#75473b', sign: 'SGT PEPPERS', subtitle: 'Live music bar'
  },
  {
    id: 'cavern', name: 'The Cavern Club', shortName: 'CAVERN CLUB',
    address: '10 Mathew Street, Liverpool L2 6RE, Reino Unido',
    description: 'El legendario club donde The Beatles actuaron cientos de veces durante sus primeros años.',
    historicalNote: 'El club actual fue reconstruido cerca del emplazamiento original, demolido en 1973.',
    website: 'https://www.cavernclub.com/',
    x: -21, side: 1, width: 12, height: 15, brick: '#874b3d', sign: 'THE CAVERN', subtitle: 'Live music · Since 1957'
  },
  {
    id: 'beatles-gift-shop-entry', name: 'Beatles Gift Shop', shortName: 'BEATLES GIFT SHOP',
    address: 'Mathew Street, Liverpool L2 6RE, Reino Unido',
    description: 'Tienda de recuerdos Beatles en el siguiente tramo de la acera.',
    historicalNote: 'Representa los comercios de recuerdos que forman parte del recorrido turístico de Mathew Street.',
    x: -6, side: 1, width: 10, height: 12, brick: '#9a684d', sign: 'BEATLES GIFTS', subtitle: 'Souvenirs · Liverpool'
  },
  {
    id: 'flares', name: 'Flares', shortName: 'FLARES',
    address: 'Mathew Street, Liverpool L2 6RE, Reino Unido',
    description: 'Pub y local nocturno del Cavern Quarter.',
    historicalNote: 'Flares aparece junto al Cavern Club en los mapas de Mathew Street.',
    x: 9, side: 1, width: 10, height: 12, brick: '#765047', sign: 'FLARES', subtitle: 'Music · Drinks · Dancing'
  },

  {
    id: 'beatles-gift-shop-corner', name: 'Beatles Gift Shop', shortName: 'BEATLES GIFT SHOP',
    address: 'Mathew Street, Liverpool L2 6RE, Reino Unido',
    description: 'Tienda de recuerdos en la acera opuesta, frente al comienzo del recorrido.',
    historicalNote: 'Punto comercial de referencia para el recorrido peatonal de Mathew Street.',
    x: -51, side: -1, width: 11, height: 12, brick: '#9a684d', sign: 'BEATLES GIFTS', subtitle: 'Souvenirs · Liverpool'
  },
  {
    id: 'cavern-pub', name: 'The Cavern Pub', shortName: 'CAVERN PUB',
    address: '5 Mathew Street, Liverpool L2 6RE, Reino Unido',
    description: 'Pub hermano del Cavern Club, con música en directo y recuerdos de la escena musical de Liverpool.',
    historicalNote: 'Está en la misma calle y forma parte del núcleo histórico del Cavern Quarter.',
    x: -20, side: -1, width: 11, height: 13, brick: '#8b6048', sign: 'CAVERN PUB', subtitle: 'Food · Drinks · Live music'
  },
  {
    id: 'flanagans-apple', name: "Flanagan's Apple", shortName: "FLANAGAN'S APPLE",
    address: '18 Mathew Street, Liverpool L2 6RE, Reino Unido',
    description: 'Pub irlandés muy conocido del Cavern Quarter.',
    historicalNote: 'El local ocupa uno de los números comerciales más reconocibles de Mathew Street.',
    x: -5, side: -1, width: 11, height: 13, brick: '#81503d', sign: "FLANAGAN'S APPLE", subtitle: 'Irish bar · Liverpool'
  },



  {
    id: 'grapes', name: 'The Grapes', shortName: 'THE GRAPES',
    address: '25 Mathew Street, Liverpool L2 6RE, Reino Unido',
    description: 'Pub histórico frecuentado por The Beatles antes y después de sus actuaciones en el Cavern Club.',
    historicalNote: 'The Grapes es uno de los pubs históricos más conocidos de Mathew Street.',
    x: 10, side: -1, width: 11, height: 13, brick: '#87523d', sign: 'THE GRAPES', subtitle: 'A Liverpool pub'
  },
  {
    id: 'remeniss', name: "Remeniss 90's Bar", shortName: "REMENISS 90'S",
    address: 'Mathew Street, Liverpool L2 6RE, Reino Unido',
    description: "Pub de música y ambiente nocturno en Mathew Street.",
    historicalNote: "Remeniss 90's Bar aparece en el plano de establecimientos de Mathew Street.",
    x: 25, side: -1, width: 10, height: 12, brick: '#315341', sign: "REMENISS 90'S", subtitle: '90s music bar'
  },
  {
    id: 'beatles-gift-shop-end', name: 'Beatles Gift Shop', shortName: 'BEATLES GIFT SHOP',
    address: 'Mathew Street, Liverpool L2 6RE, Reino Unido',
    description: 'Tienda de recuerdos que marca el tramo final del recorrido.',
    historicalNote: 'Comercio temático representado en el layout de Mathew Street.',
    x: 43, side: -1, width: 10, height: 12, brick: '#9a684d', sign: 'BEATLES GIFTS', subtitle: 'Souvenirs · Liverpool'
  },
  {
    id: 'beatles-museum', name: 'Liverpool Beatles Museum', shortName: 'BEATLES MUSEUM',
    address: '23 Mathew Street, Liverpool L2 6RE, Reino Unido',
    description: 'Museo con la colección de memorabilia de The Beatles reunida por Roag Best, medio hermano de Pete Best.',
    historicalNote: 'El museo se encuentra en el número 23 de Mathew Street y presenta instrumentos, fotografías y objetos de distintas etapas de la banda.',
    website: 'https://www.liverpoolbeatlesmuseum.com/',
    x: 57, side: -1, width: 12, height: 15, brick: '#795044', sign: 'BEATLES MUSEUM', subtitle: 'The Roag Best collection'
  }
];

function venueLocation(v: Venue): LocationInfo {
  const base = geoToWorld({ lat: 53.40635, lon: -2.98725 });
  const world = { x: base.x + v.x, z: base.z + v.side * 8.6 };
  return {
    id: v.id, name: v.name, shortName: v.shortName, address: v.address,
    lat: 53.40635 - (v.side * 8.6) / 111000,
    lon: -2.98725 + v.x / 66470,
    description: v.description, historicalNote: v.historicalNote,
    prompt: 'EXPLORAR', color: v.brick, streetViewHeading: v.side === -1 ? 90 : 270,
    streetViewPitch: 0, gallery: [], world,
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
  const body = box(building, 0, v.height / 2, wallZ, v.width, v.height, depth, v.brick, brickMaterial(v.brick));
  body.name = v.name + ' masonry';
  box(building, 0, v.height - 0.22, wallZ, v.width + 0.5, 0.42, depth + 0.5, '#403a34');
  box(building, 0, 3.65, front, v.width - 0.8, 0.28, 0.28, '#d0b58a');
  box(building, 0, 3.88, front - v.side * 0.08, v.width - 1.1, 0.09, 0.34, '#ead8b7');
  box(building, 0, 0.38, front, v.width - 0.4, 0.22, 0.3, '#3c3430');

  // Venue-specific reference façades own the complete street-facing frontage.
  // Do not layer the old generic windows, door, awning, poster and sign over them.
  const hasReferenceFacade = [
    'cavern', 'sgt-peppers', 'beatles-gift-shop-entry',
    'beatles-gift-shop-corner', 'beatles-gift-shop-end',
    'cavern-pub', 'flares'
  ].includes(v.id);

  if (!hasReferenceFacade) {
    // Generic frontage remains only for venues that do not yet have photo references.
    box(building, 0, 1.75, front - v.side * 0.12, v.width - 2.4, 3.0, 0.18, '#26383a');
    box(building, 0, 1.75, front - v.side * 0.24, 1.35, 2.7, 0.08, '#ffffff', new THREE.MeshStandardMaterial({
      color: '#ffffff', map: windowTexture, roughness: 0.2, metalness: 0.18, emissive: '#8a7659', emissiveMap: windowTexture, emissiveIntensity: 0.16
    }));
    box(building, -v.width * 0.29, 1.75, front - v.side * 0.24, 1.8, 2.7, 0.08, '#ffffff', new THREE.MeshStandardMaterial({ color: '#ffffff', map: windowTexture, roughness: 0.2, metalness: 0.18, emissive: '#8a7659', emissiveMap: windowTexture, emissiveIntensity: 0.16 }));
    box(building, v.width * 0.29, 1.75, front - v.side * 0.24, 1.8, 2.7, 0.08, '#ffffff', new THREE.MeshStandardMaterial({ color: '#ffffff', map: windowTexture, roughness: 0.2, metalness: 0.18, emissive: '#8a7659', emissiveMap: windowTexture, emissiveIntensity: 0.16 }));
    box(building, 0, 1.75, front - v.side * 0.34, 0.13, 3.0, 0.16, '#b78b58');
    box(building, -v.width * 0.18, 1.75, front - v.side * 0.34, 0.13, 3.0, 0.16, '#b78b58');
    box(building, v.width * 0.18, 1.75, front - v.side * 0.34, 0.13, 3.0, 0.16, '#b78b58');

    // Upper-floor windows, lintels and stone details for unreferenced venues.
    const floors = Math.max(1, Math.floor((v.height - 4.8) / 3.5));
    for (let floor = 0; floor < floors; floor++) {
      const y = 7.35 + floor * 3.35;
      for (const x of [-v.width * 0.29, 0, v.width * 0.29]) {
        box(building, x, y, front, 1.65, 2.05, 0.16, '#293c40');
        box(building, x, y, front - v.side * 0.11, 1.32, 1.72, 0.07, '#ffffff', new THREE.MeshStandardMaterial({ color: '#ffffff', map: windowTexture, roughness: 0.22, metalness: 0.14 }));
        box(building, x, y - 1.13, front - v.side * 0.16, 1.9, 0.16, 0.28, '#c4ad89');
        box(building, x, y + 1.13, front - v.side * 0.16, 1.9, 0.16, 0.28, '#c4ad89');
      }
    }

    // Cornice, pilasters, signboard, lights and generic shop dressing.
    for (const x of [-v.width / 2 + 0.45, v.width / 2 - 0.45]) {
      box(building, x, v.height / 2, front - v.side * 0.12, 0.55, v.height, 0.34, '#c0a27b');
      box(building, x, v.height + 0.16, front - v.side * 0.12, 0.9, 0.28, 0.48, '#d1b78f');
    }
    for (const y of [4.95, v.height - 1.05]) {
      box(building, 0, y, front - v.side * 0.13, v.width + 0.3, 0.16, 0.42, '#b9a487');
      box(building, 0, y - 0.15, front - v.side * 0.13, v.width + 0.12, 0.07, 0.35, '#796a59');
    }

    const sign = makeSign(v.sign, v.subtitle, Math.min(v.width - 1.2, 8.4));
    const signBeam = box(building, 0, 4.45, front - v.side * 0.42, Math.min(v.width - 0.6, 9.2), 0.18, 0.42, '#3a3028');
    signBeam.castShadow = true;
    for (const bracketX of [-Math.min(v.width * 0.34, 3.2), Math.min(v.width * 0.34, 3.2)]) {
      box(building, bracketX, 4.76, front - v.side * 0.42, 0.16, 0.55, 0.18, '#3a3028');
    }
    sign.position.set(0, 5.82, front - v.side * 0.48);
    if (v.side > 0) sign.rotation.y = Math.PI;
    building.add(sign);
    for (const x of [-v.width * 0.34, v.width * 0.34]) {
      const fixture = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.3), mat('#d8ad68', 0.45, 0.45));
      fixture.position.set(x, 4.15, front - v.side * 0.75);
      building.add(fixture);
      const glow = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 8), new THREE.MeshStandardMaterial({ color: '#ffe2a8', emissive: '#ffb85f', emissiveIntensity: 1.8 }));
      glow.position.set(x, 4.05, front - v.side * 0.9);
      building.add(glow);
    }

    const awningColor = v.id === 'erics' ? '#252525'
      : v.id === 'flanagans-apple' ? '#28583e'
      : v.id === 'beatles-museum' || v.id === 'beatles-shop' ? '#9b7541'
      : v.id === 'cavern' ? '#a32e2c' : '#713a32';
    const canopy = makeStripedAwning(v.width - 1.1, awningColor, v.side);
    canopy.position.set(0, 3.25, front - v.side * 0.82);
    if (v.side > 0) canopy.rotation.y = Math.PI;
    building.add(canopy);
    const door = box(building, 0, 1.45, front - v.side * 0.42, 1.0, 2.65, 0.14, '#302622', mat('#302622', 0.42));
    door.castShadow = true;
    box(building, 0, 2.72, front - v.side * 0.52, 1.15, 0.12, 0.22, '#bd9c68');
    const handle = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), mat('#d6ad68', 0.25, 0.75));
    handle.position.set(0.34, 1.42, front - v.side * 0.56);
    building.add(handle);
    const poster = makePoster(v.sign, v.subtitle, v.id === 'erics' ? '#a43e36' : '#a97843');
    poster.position.set(-v.width * 0.39, 1.92, front - v.side * 0.4);
    if (v.side > 0) poster.rotation.y = Math.PI;
    building.add(poster);
  }

  // Venue-specific photo-matched frontage is integrated into the existing building shell.
  // Shared masonry, side walls, roofline and collision volume remain a single building.
  if (hasReferenceFacade) applyReferenceFacade(building, v, front);

  // Cast-iron rainwater downpipes and brackets remain on the side/rear returns only.
  for (const x of [-v.width / 2 + 0.28, v.width / 2 - 0.28]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, v.height, 8), mat('#343b39', 0.48, 0.38));
    pipe.position.set(x, v.height / 2, front + v.side * 0.55);
    building.add(pipe);
    for (const y of [2.2, 6.5, 10.5]) {
      const bracket = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 5, 10), mat('#55534c', 0.5, 0.3));
      bracket.rotation.x = Math.PI / 2;
      bracket.position.set(x, y, front + v.side * 0.55);
      building.add(bracket);
    }
  }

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
  const cobble = createCobbleTexture();
  cobble.repeat.set(8, 2);
  const pavingMaterial = new THREE.MeshStandardMaterial({ color: '#ffffff', map: cobble, bumpMap: cobble, bumpScale: 0.18, roughness: 0.88, metalness: 0.035 });
  const paving = new THREE.Mesh(new THREE.PlaneGeometry(140, 18), pavingMaterial);
  paving.rotation.x = -Math.PI / 2;
  paving.position.set(origin.x, 0, origin.z);
  paving.receiveShadow = true;
  area.add(paving);
  const centreTexture = createCobbleTexture();
  centreTexture.repeat.set(10, 2.5);
  const centre = new THREE.Mesh(new THREE.PlaneGeometry(136, 11.8), new THREE.MeshStandardMaterial({ color: '#ffffff', map: centreTexture, bumpMap: centreTexture, bumpScale: 0.2, roughness: 0.78, metalness: 0.04 }));
  centre.rotation.x = -Math.PI / 2;
  centre.position.set(origin.x, 0.025, origin.z);
  centre.receiveShadow = true;
  area.add(centre);

  // Kerbs, drainage strips and subtle paving joints.
  for (const side of [-1, 1]) {
    const kerb = new THREE.Mesh(new THREE.BoxGeometry(140, 0.18, 0.34), mat('#a69d8d', 0.94));
    kerb.position.set(origin.x, 0.09, origin.z + side * 6.05);
    area.add(kerb);
    const footpath = new THREE.Mesh(new THREE.PlaneGeometry(140, 2.2), new THREE.MeshStandardMaterial({ color: '#b6ad9c', roughness: 0.94, bumpMap: cobble, bumpScale: 0.045 }));
    footpath.rotation.x = -Math.PI / 2;
    footpath.position.set(origin.x, 0.035, origin.z + side * 7.15);
    area.add(footpath);
    for (let x = -66; x <= 66; x += 4) {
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

  // Continuous secondary shopfronts close every visible gap between the named venues.
  // They read as neighbouring Liverpool businesses rather than empty voids.
  for (const side of [-1, 1] as const) {
    const row = venueData.filter(venue => venue.side === side)
      .map(venue => ({ left: venue.x - venue.width / 2, right: venue.x + venue.width / 2 }))
      .sort((a, b) => a.left - b.left);
    const gaps: { left: number; right: number }[] = [];
    let cursor = -69.2;
    for (const frontage of row) {
      if (frontage.left - cursor > 1.1) gaps.push({ left: cursor, right: frontage.left });
      cursor = Math.max(cursor, frontage.right);
    }
    if (69.2 - cursor > 1.1) gaps.push({ left: cursor, right: 69.2 });

    for (const gap of gaps) {
      const width = gap.right - gap.left;
      const x = (gap.left + gap.right) / 2;
      const z = origin.z + side * 15.82;
      const masonry = new THREE.Mesh(
        new THREE.BoxGeometry(width + 0.12, 14.2, 0.82),
        brickMaterial('#805744')
      );
      masonry.position.set(origin.x + x, 7.1, z);
      masonry.castShadow = true;
      masonry.receiveShadow = true;
      masonry.name = 'Continuous neighbouring Mathew Street masonry';
      area.add(masonry);

      // A glazed ground-floor infill and upper windows make the narrow joins
      // look like adjoining independent businesses, not featureless wall slabs.
      const faceZ = z - side * 0.44;
      const glassMat = new THREE.MeshStandardMaterial({
        color: '#ffffff', map: windowTexture, roughness: 0.24,
        metalness: 0.12, emissive: '#6c6555', emissiveMap: windowTexture,
        emissiveIntensity: 0.12
      });
      if (width > 2.0) {
        const shopGlass = new THREE.Mesh(new THREE.BoxGeometry(width - 0.7, 2.65, 0.12), glassMat);
        shopGlass.position.set(origin.x + x, 1.78, faceZ);
        area.add(shopGlass);
        for (const trimX of [gap.left + 0.22, gap.right - 0.22]) {
          const trim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.0, 0.2), mat('#b18b5d'));
          trim.position.set(origin.x + trimX, 1.8, faceZ - side * 0.08);
          area.add(trim);
        }
      }
      for (let windowX = gap.left + 1.3; windowX < gap.right - 0.7; windowX += 2.7) {
        const upperWindow = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.85, 0.12), glassMat);
        upperWindow.position.set(origin.x + windowX, 8.0, faceZ);
        area.add(upperWindow);
        const sill = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.13, 0.2), mat('#b9a487'));
        sill.position.set(origin.x + windowX, 6.98, faceZ - side * 0.08);
        area.add(sill);
      }
    }
  }

  // Historic street furniture and the recognisable Lennon statue.
  colliders.push(addLennonStatue(area, origin.x - 34, origin.z - 5.45));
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
      if ((Math.abs(x) + Math.abs(z)) % 2 === 0) {
        const light = new THREE.PointLight('#ffc77d', 1.4, 5, 2);
        light.position.copy(bulb.position);
        area.add(light);
      }
    }
  }

  // End walls mark the limits of this first playable street-sized district.
  for (const x of [-70, 70]) {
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
      new THREE.Vector3(origin.x - 70, 0, origin.z + side * 8.85 - 0.25),
      new THREE.Vector3(origin.x + 70, 8, origin.z + side * 8.85 + 0.25)
    ));
  }

  // A cast-iron street-name blade marks the entrance, like a real Liverpool passage.
  const streetName = makeSign('MATHEW STREET', 'CAVERN QUARTER · LIVERPOOL', 6.8);
  streetName.position.set(origin.x - 62.5, 5.2, origin.z - 4.7);
  streetName.rotation.y = Math.PI / 2;
  area.add(streetName);

  // Brass music-note inlays and a subtle Cavern Quarter medallion break up the cobbles.
  for (const x of [-36, -12, 12, 36]) {
    const inlay = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), new THREE.MeshStandardMaterial({ color: '#b18a50', metalness: 0.72, roughness: 0.34 }));
    inlay.rotation.x = -Math.PI / 2;
    inlay.position.set(origin.x + x, 0.065, origin.z);
    area.add(inlay);
    const note = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.035, 6, 16), new THREE.MeshStandardMaterial({ color: '#473a2b', metalness: 0.45, roughness: 0.5 }));
    note.rotation.x = Math.PI / 2;
    note.position.set(origin.x + x, 0.085, origin.z);
    area.add(note);
  }

  // The player enters from North John Street and walks into Mathew Street.
  const spawnPosition = new THREE.Vector3(origin.x - 65, 0, origin.z);
  const walkableSegments: WalkableSegment[] = [{
    ax: origin.x - 68, az: origin.z, bx: origin.x + 68, bz: origin.z, halfWidth: 5.8
  }, {
    ax: origin.x - 68, az: origin.z - 3.8, bx: origin.x + 68, bz: origin.z - 3.8, halfWidth: 2.0
  }, {
    ax: origin.x - 68, az: origin.z + 3.8, bx: origin.x + 68, bz: origin.z + 3.8, halfWidth: 2.0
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
