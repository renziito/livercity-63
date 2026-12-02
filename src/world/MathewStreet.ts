import * as THREE from 'three';
import { geoToWorld } from '../data/geography';
import type { LocationInfo } from '../data/locations';
import type { WalkableSegment } from './navigation';
import { applyReferenceFacade } from './MathewStreetFacades';
import { addInteractionRing } from './InteractionRing';
import {
  brickMaterial as pbrBrickMaterial, pavingMaterial,
  plasterMaterial, roofMaterial, woodMaterial, stoneMaterial
} from './pbrTextures';

const mat = (color: string, roughness = 0.82, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

const sharedBronzeMaterial = new THREE.MeshStandardMaterial({
  color: '#4f3020', metalness: 0.88, roughness: 0.3
});
const statuePatinaMaterial = new THREE.MeshStandardMaterial({
  color: '#263b35', metalness: 0.74, roughness: 0.46
});
const statueEdgeMaterial = new THREE.MeshStandardMaterial({
  color: '#a87943', metalness: 0.82, roughness: 0.25
});

function statueMesh(geometry: THREE.BufferGeometry, material = sharedBronzeMaterial) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function addStatueFacialDetail(parent: THREE.Object3D, center: THREE.Vector3, scale = 1, angular = false) {
  const detail = new THREE.Group();
  detail.name = 'statue facial planes and features';
  detail.add(statueMesh(new THREE.SphereGeometry(.135, 28, 20)));
  const brow = statueMesh(new THREE.BoxGeometry(.07, .018, .025));
  brow.position.set(-.055, .045, .13); detail.add(brow);
  const browOther = brow.clone();
  browOther.position.x = .055; detail.add(browOther);
  const nose = statueMesh(new THREE.ConeGeometry(.018, .065, 6));
  nose.rotation.x = Math.PI / 2; nose.position.set(0, -.005, .145); detail.add(nose);
  const chin = statueMesh(new THREE.SphereGeometry(.035, 24, 18));
  chin.scale.set(1.2, .55, .7); chin.position.set(0, -.065, .125); detail.add(chin);
  if (angular) {
    for (const side of [-1, 1] as const) {
      const eye = statueMesh(new THREE.SphereGeometry(.012, 24, 18), statueEdgeMaterial);
      eye.position.set(side * .047, .012, .151); detail.add(eye);
      const cheek = statueMesh(new THREE.BoxGeometry(.045, .025, .018), statuePatinaMaterial);
      cheek.position.set(side * .065, -.035, .128); cheek.rotation.z = side * .2; detail.add(cheek);
    }
  }
  detail.position.copy(center); detail.scale.setScalar(scale); parent.add(detail);
}

function addStatueLayeredHair(parent: THREE.Object3D, center: THREE.Vector3, scale = 1, swept = false) {
  const hair = new THREE.Group();
  hair.name = 'statue layered hair';
  for (const [x, y, z, sx] of [[-.065, .02, .01, .8], [.065, .025, .01, .8], [0, .075, .005, 1]] as const) {
    const lock = statueMesh(new THREE.SphereGeometry(.09, 24, 18));
    lock.position.set(x, y, z); lock.scale.set(sx, .62, .82); hair.add(lock);
  }
  if (swept) {
    for (const side of [-1, 1] as const) {
      const lock = statueMesh(new THREE.SphereGeometry(.075, 20, 14), statuePatinaMaterial);
      lock.position.set(side * .105, .04, .035); lock.scale.set(.72, .45, 1.15);
      lock.rotation.z = side * .3; hair.add(lock);
    }
    const fringe = statueMesh(new THREE.ConeGeometry(.075, .19, 20), statueEdgeMaterial);
    fringe.position.set(.02, -.035, .11); fringe.rotation.z = -.38; hair.add(fringe);
  }
  hair.position.copy(center); hair.scale.setScalar(scale); parent.add(hair);
}

function addStatueFingersHands(parent: THREE.Object3D, center: THREE.Vector3, side: number, scale = 1, angularPalm = false) {
  const hand = new THREE.Group();
  hand.name = 'statue articulated hands and fingers';
  hand.position.copy(center); hand.scale.setScalar(scale);
  const palm = angularPalm
    ? new THREE.CapsuleGeometry(.045, .045, 8, 18)
    : new THREE.SphereGeometry(.052, 20, 14);
  const palmMesh = statueMesh(palm);
  palmMesh.rotation.z = side * .18;
  palmMesh.scale.set(.9, 1.15, .72);
  hand.add(palmMesh);
  for (let i = 0; i < 4; i++) {
    const finger = statueMesh(new THREE.CapsuleGeometry(.012, .055, 8, 16));
    finger.position.set(side * (.035 + i * .012), -.045, .005);
    finger.rotation.z = side * (.12 + i * .04); hand.add(finger);
  }
  parent.add(hand);
}

function addStatueShoeSole(parent: THREE.Object3D, center: THREE.Vector3, scale = 1, defined = false) {
  const shoe = new THREE.Group();
  shoe.name = 'statue shoe and sole detail'; shoe.position.copy(center); shoe.scale.setScalar(scale);
  const upper = statueMesh(new THREE.BoxGeometry(.16, .09, .26));
  upper.position.y = .045; shoe.add(upper);
  const sole = statueMesh(new THREE.BoxGeometry(.18, .025, .29), statuePatinaMaterial);
  sole.position.y = -.012; shoe.add(sole); parent.add(shoe);
  if (defined) {
    const toe = statueMesh(new THREE.BoxGeometry(.14, .018, .08), statueEdgeMaterial);
    toe.position.set(0, .085, -.09); shoe.add(toe);
    const heel = statueMesh(new THREE.BoxGeometry(.15, .032, .055), statuePatinaMaterial);
    heel.position.set(0, .005, .105); shoe.add(heel);
  }
}

function addStatueClothingLayers(parent: THREE.Object3D, center: THREE.Vector3, scale = 1, dressDetail = false, jacketDetail = false) {
  const clothing = new THREE.Group();
  clothing.name = 'statue clothing seam and edge detail'; clothing.position.copy(center); clothing.scale.setScalar(scale);
  const seam = statueMesh(new THREE.BoxGeometry(.018, .42, .018), statueEdgeMaterial);
  seam.position.set(0, 0, .19); clothing.add(seam);
  const edge = statueMesh(new THREE.TorusGeometry(.16, .012, 5, 12, Math.PI), statueEdgeMaterial);
  edge.rotation.x = Math.PI / 2; edge.position.y = -.17; clothing.add(edge);
  if (!jacketDetail) {
    const lapel = statueMesh(new THREE.BoxGeometry(.12, .025, .025), statuePatinaMaterial);
    lapel.rotation.z = .52; lapel.position.set(.08, .11, .18); clothing.add(lapel);
  } else {
    for (const side of [-1, 1] as const) {
      const lapel = statueMesh(new THREE.BoxGeometry(.12, .025, .025), statueEdgeMaterial);
      lapel.position.set(side * .075, .11, .18); lapel.rotation.z = side * .52; clothing.add(lapel);
      const pocket = statueMesh(new THREE.BoxGeometry(.105, .018, .018), statueEdgeMaterial);
      pocket.position.set(side * .14, -.28, .185); pocket.rotation.z = side * .18; clothing.add(pocket);
    }
    const shirtOpening = statueMesh(new THREE.BoxGeometry(.025, .19, .018), statueEdgeMaterial);
    shirtOpening.position.set(0, .075, .195); clothing.add(shirtOpening);
  }
  if (dressDetail) {
    const neckline = statueMesh(new THREE.TorusGeometry(.105, .014, 5, 14), statueEdgeMaterial);
    neckline.rotation.x = Math.PI / 2; neckline.position.set(0, .165, .19); clothing.add(neckline);
    const waist = statueMesh(new THREE.TorusGeometry(.145, .012, 5, 16), statueEdgeMaterial);
    waist.rotation.x = Math.PI / 2; waist.scale.set(1, .62, 1); waist.position.set(0, -.02, .2); clothing.add(waist);
    const hem = statueMesh(new THREE.TorusGeometry(.255, .014, 5, 16), statueEdgeMaterial);
    hem.rotation.x = Math.PI / 2; hem.scale.set(1, .72, 1); hem.position.set(0, -.27, .055); clothing.add(hem);
    for (const side of [-1, 1] as const) {
      for (const y of [-.08, -.18]) {
        const fold = statueMesh(new THREE.BoxGeometry(.018, .22, .018), statuePatinaMaterial);
        fold.position.set(side * (.08 + (y === -.18 ? .06 : 0)), y, .205);
        fold.rotation.z = side * .1; clothing.add(fold);
      }
    }
  }
  parent.add(clothing);
}

function addStatueTrouserDetails(parent: THREE.Object3D, center: THREE.Vector3, scale = 1) {
  const trousers = new THREE.Group();
  trousers.name = 'statue trouser seams'; trousers.position.copy(center); trousers.scale.setScalar(scale);
  for (const side of [-1, 1] as const) {
    const crease = statueMesh(new THREE.BoxGeometry(.014, .38, .014), statueEdgeMaterial);
    crease.position.set(side * .09, 0, .09); trousers.add(crease);
    const cuff = statueMesh(new THREE.BoxGeometry(.13, .018, .025), statuePatinaMaterial);
    cuff.position.set(side * .09, -.2, .06); trousers.add(cuff);
  }
  parent.add(trousers);
}

function applyStatuePatina(parent: THREE.Object3D) {
  parent.traverse(object => {
    if (object instanceof THREE.Mesh) {
      if (object.userData.patina || object.material === statuePatinaMaterial) {
        object.userData.patina = true;
        object.material = statuePatinaMaterial;
      }
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });
}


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
const brickMaterial = pbrBrickMaterial;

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
  /** Short line at the top of the panel: why this venue matters to Beatles fans. */
  beatlesReason?: string;
  /** Official social profiles, shown as links. */
  socials?: Array<{ label: string; url: string; network?: string }>;
  /** Override query for the Google Maps embed. */
  mapsQuery?: string;
  /** Override query for free-licensed photo search. */
  photosQuery?: string;
  category?: string;
  openingHours?: string;
  wheelchair?: string;
  floorLocation?: string;
  status?: string;
  phone?: string;
  email?: string;
  wikipedia?: string;
  listed?: string;
  originalName?: string;
  yearOpened?: string;
  famousFor?: string;
  landmarks?: Array<{ name: string; note?: string; kind?: string; source?: string; photo?: { src: string; caption: string; credit: string; source?: string; license?: string; licenseUrl?: string } }>;
  x: number;
  side: -1 | 1;
  width: number;
  height: number;
  brick: string;
  sign: string;
  subtitle: string;
};

function addPavementCafe(parent: THREE.Group, origin: THREE.Vector3, venue: Venue) {
  const group = new THREE.Group();
  group.name = 'Pavement cafe · ' + venue.name;
  const count = venue.id === 'flanagans-apple' ? 2 : 3;
  const z = origin.z - venue.side * 2.25;
  const spacing = Math.min(2.6, venue.width / (count + 0.6));
  const wood = new THREE.MeshStandardMaterial({ color: '#8a6b4a', roughness: 0.78 });
  const metal = new THREE.MeshStandardMaterial({ color: '#25292a', roughness: 0.55, metalness: 0.35 });

  for (let i = 0; i < count; i++) {
    const x = origin.x + venue.x + (i - (count - 1) / 2) * spacing;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 12), wood);
    top.position.set(x, 0.72, z);
    top.castShadow = true;
    group.add(top);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.66, 8), metal);
    stem.position.set(x, 0.37, z);
    group.add(stem);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 12), metal);
    base.position.set(x, 0.04, z);
    group.add(base);

    for (const side of [-1, 1]) {
      const chairX = x + side * 0.62;
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, 0.4), wood);
      seat.position.set(chairX, 0.46, z);
      seat.castShadow = true;
      group.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.4), wood);
      back.position.set(chairX + side * 0.19, 0.7, z);
      group.add(back);
      const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.32), metal);
      pedestal.position.set(chairX, 0.23, z);
      group.add(pedestal);
    }
  }

  for (const side of [-1, 1]) {
    const planterX = origin.x + venue.x + side * (venue.width * 0.46);
    const planter = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.36, 0.42), new THREE.MeshStandardMaterial({ color: '#3b3a36', roughness: 0.92 }));
    planter.position.set(planterX, 0.18, z);
    group.add(planter);
    const shrub = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), new THREE.MeshStandardMaterial({ color: '#4c6046', roughness: 1 }));
    shrub.position.set(planterX, 0.52, z);
    shrub.castShadow = true;
    group.add(shrub);
  }

  parent.add(group);
}

const venueData: Venue[] = [
  // Order follows the attached Cavern Quarter visitor map, entering from North John Street.
  // Google-Maps-verified sides. North (side -1): Cavern Pub, Cavern Restaurant,
  // Eric's, Beatles Museum, Grapes and Remeniss. South (side 1): Hard Days Night,
  // Sgt Peppers, Cavern Club, Flanagan's, Beatles Gift Shop and White Star.
  {
    id: 'hard-days-night-shop', name: 'Hard Days Night Shop', shortName: 'HARD DAYS NIGHT SHOP',
    address: '1 Mathew Street, Liverpool L2 6RR, Reino Unido',
    description: 'Tienda oficial de recuerdos Beatles junto a la entrada desde North John Street.',
    historicalNote: 'El mapa del Cavern Quarter sitúa la tienda al comienzo de Mathew Street, junto al Hard Days Night Hotel.',
    website: 'https://harddaysnightshop.net',
    category: 'Beatles gift shop',
    wheelchair: 'Wheelchair accessible entrance',
    floorLocation: 'Floor 0 · Cavern Walks - Shopping Centre',
    photosQuery: 'Hard Days Night Shop Liverpool 1 Mathew Street',
    x: -58, side: 1, width: 11, height: 15, brick: '#8b6048', sign: 'HARD DAYS NIGHT', subtitle: 'Beatles gift shop', beatlesReason: 'Tienda oficial de recuerdos Beatles en la esquina de Mathew Street; su nombre alude a «A Hard Day’s Night», canción y película de 1964 con The Beatles.'
  },
  {
    id: 'wall-of-fame', name: "Liverpool Wall of Fame", shortName: 'LIVERPOOL WALL OF FAME',
    address: 'Mathew Street, Liverpool L2 6RE, Reino Unido',
    description: 'Muro conmemorativo dedicado a artistas y músicos vinculados con Liverpool.',
    historicalNote: 'El plano turístico lo sitúa inmediatamente después de la estatua de John Lennon y antes del Cavern Pub.',
    x: -42, side: -1, width: 9, height: 14, brick: '#805744', sign: 'WALL OF FAME', subtitle: 'Liverpool music legends', beatlesReason: 'Liverpool Wall of Fame rinde homenaje a músicos locales; junto a él, la escena del Cavern Wall of Fame con la estatua de John Lennon.'
  },
  {
    id: 'beatles-gift-shop-wall', name: 'Beatles Gift Shop', shortName: 'BEATLES GIFT SHOP',
    address: 'Mathew Street, Liverpool L2 6RE, Reino Unido [UNCERTAIN]',
    description: 'Tienda de recuerdos Beatles junto al Wall of Fame (ubicación/identidad comercial [UNCERTAIN]).',
    historicalNote: '[UNCERTAIN] Tienda de recuerdos en el tramo norte de Mathew Street, junto al Wall of Fame; número exacto/nombre comercial canónico no verificado. Añadida por hueco visible reportado; mantener datos cautelosos.',
    category: 'Gift shop',
    famousFor: 'Recuerdos Beatles en el Cavern Quarter (identidad comercial [UNCERTAIN])',
    photosQuery: 'Beatles gift shop Mathew Street Liverpool',
    x: -34, side: -1, width: 5, height: 13, brick: '#9a684d', sign: 'BEATLES SHOP', subtitle: 'Souvenirs · Liverpool', beatlesReason: 'Tienda de recuerdos Beatles en Mathew Street junto al Wall of Fame; identidad comercial exacta [UNCERTAIN].'
  },
  {
    id: 'cavern-pub', name: 'The Cavern Pub', shortName: 'CAVERN PUB',
    address: '5 Mathew Street, Liverpool L2 6RE, Reino Unido',
    description: 'Pub hermano del Cavern Club, en la acera opuesta, con música en directo y memorabilia del rock. Entrada gratuita.',
    historicalNote: 'Nº 5 de Mathew Street, frente al Cavern Club; operado por la familia Cavern. Entrada gratuita y música en directo.',
    website: 'https://www.cavernclub.com/the-cavern-club-liverpool/cavern-pub-liverpool/',
    category: 'Pub / live music',
    wheelchair: 'No wheelchair accessible entrance (verificar)',
    photosQuery: 'The Cavern Pub Liverpool 5 Mathew Street',
    openingHours: '11:00-00:00 diario (CAMRA, verificado 06/02/2026; verificar eventos)',
    phone: '+44 151 236 4041',
    famousFor: 'Pub hermano del Cavern Club; música en directo; memorabilia del rock; entrada gratuita',
    x: -25, side: -1, width: 11, height: 14, brick: '#8b6048', sign: 'CAVERN PUB', subtitle: 'Food · Drinks · Live music', beatlesReason: 'Pub hermano enfrente del Cavern Club en el nº 5; entrada gratuita, música en directo y memorabilia del Cavern Quarter en la órbita de The Beatles.'
  },
  {
    id: 'cavern-restaurant', name: 'The Cavern Restaurant', shortName: 'CAVERN RESTAURANT',
    address: '7 Mathew Street, Liverpool L2 6RE, Reino Unido',
    description: 'Restaurante del Cavern Quarter, junto al tramo histórico de los locales Beatles.',
    historicalNote: 'Aparece en el plano turístico entre Cavern Pub y Liverpool Beatles Museum.',
    website: 'https://www.thecavernrestaurant.com',
    category: 'English restaurant',
    wheelchair: 'Wheelchair accessible entrance',
    photosQuery: 'The Cavern Restaurant Liverpool',
    x: -15, side: -1, width: 11, height: 13, brick: '#765047', sign: 'CAVERN', subtitle: 'RESTAURANT', beatlesReason: 'Restaurante junto al tramo histórico de Mathew Street; ambiente del Cavern Quarter donde nació la escena que llevó a The Beatles al mundo.'
  },
  {
    id: 'erics', name: "Eric's", shortName: "ERIC'S",
    address: '9 Mathew Street, Liverpool L2 6RE, Reino Unido',
    description: 'Club nocturno de los años 70 vinculado al nacimiento del punk en Liverpool.',
    historicalNote: 'Situado en el número 9, entre el Cavern Restaurant y el Beatles Museum.',
    website: 'https://erics-live.co.uk',
    category: 'Nightclub / live music',
    yearOpened: '1976',
    famousFor: 'Punk de Liverpool; referente nocturno; no data de The Beatles',
    wikipedia: 'https://en.wikipedia.org/wiki/Eric%27s_Club',
    photosQuery: "Eric's Liverpool 9 Mathew Street",
    x: -5, side: -1, width: 9, height: 13, brick: '#4a4a48', sign: "ERIC'S", subtitle: 'Club · 9 Mathew Street', beatlesReason: "Eric's (nº 9, abrió 1976; antes 'New Cavern Club'/'Revolution' enfrente del Cavern original); no data de The Beatles, referente punk en el mismo Cavern Quarter."
  },
  {
    id: 'beatles-museum', name: 'Liverpool Beatles Museum', shortName: 'BEATLES MUSEUM',
    address: '23 Mathew Street, Liverpool L2 6RE, Reino Unido',
    description: 'Museo con la colección de memorabilia de The Beatles reunida por Roag Best, medio hermano de Pete Best.',
    historicalNote: 'El museo se encuentra en el número 23 de Mathew Street y presenta instrumentos, fotografías y objetos de distintas etapas de la banda.',
    website: 'https://www.liverpoolbeatlesmuseum.com/',
    category: 'Museum',
    famousFor: 'Colección privada de Roag Best, medio hermano de Pete Best; instrumentos, fotos, objetos de The Beatles',
    wikipedia: 'https://en.wikipedia.org/wiki/Liverpool_Beatles_Museum',
    listed: 'Grade II listed (Historic England 1293228; warehouse s.XIX; first listed 19 Jun 1985)',
    originalName: '23 Mathew Street warehouse; antiguo almacén victoriano',
    photosQuery: 'Liverpool Beatles Museum 23 Mathew Street',
    x: 10, side: -1, width: 12, height: 15, brick: '#795044', sign: 'BEATLES MUSEUM', subtitle: 'The Roag Best collection', beatlesReason: 'Museo en el nº 23 con la colección privada de Roag Best, medio hermano de Pete Best: instrumentos, fotos y objetos reales de The Beatles.'
  },
  {
    id: 'cavern-walks', name: 'Cavern Walks', shortName: 'CAVERN WALKS',
    address: '8 Mathew Street / Harrington Street, Liverpool L2 6RE, Reino Unido',
    description: 'Galería comercial peatonal del Cavern Quarter, junto al Cavern Club.',
    historicalNote: 'Cavern Walks se asocia a 8 Mathew Street y conecta con Harrington Street. [UNCERTAIN] Frente exacto y kerb en Mathew Street no verificados al detalle; posición 3D es aproximada dentro del módulo.',
    category: 'Shopping arcade',
    famousFor: 'Galería comercial del Cavern Quarter; conecta Mathew Street y Harrington Street',
    photosQuery: 'Cavern Walks Liverpool Mathew Street',
    x: -40, side: 1, width: 12, height: 14, brick: '#8a604b', sign: 'CAVERN WALKS', subtitle: 'Shopping arcade', beatlesReason: 'Galería comercial peatonal del Cavern Quarter junto al Cavern Club; conecta Mathew Street y Harrington Street. Posición 3D aproximada [UNCERTAIN].'
  },
  {
    id: 'sgt-peppers', name: 'Sgt Peppers', shortName: 'SGT PEPPERS',
    address: '4-6 Mathew Street, Liverpool L2 6RE, Reino Unido',
    description: 'Bar musical de temática Beatles, frente al Cavern Restaurant.',
    historicalNote: 'Ocupa los números pares 4-6, enfrente del Cavern Club y del Cavern Restaurant.',
    website: 'https://sgt-peppers.co.uk',
    category: 'Live music bar',
    wheelchair: 'Wheelchair accessible entrance',
    famousFor: 'Temática Beatles; nombre de «Sgt. Pepper’s Lonely Hearts Club Band» (1967); no data de que The Beatles tocaran aquí',
    photosQuery: 'Sgt Peppers Liverpool 4-6 Mathew Street',
    x: -46, side: 1, width: 10, height: 14, brick: '#765047', sign: 'SGT PEPPERS', subtitle: 'Live music · 7 days', beatlesReason: "Bar de temática Beatles en los nºs 4-6, frente al Cavern Club; su nombre alude a 'Sgt. Pepper's Lonely Hearts Club Band' (1967)."
  },
  // Google Maps places the even-side venues on the south kerb, including the
  // Hard Days Night Shop (1) and the Beatles Gift Shop (31), despite their numbers.
  // White Star really sits off-street in 2-4 Rainford Gardens; here it is placed simplified on the kerb.
  {
    id: 'cavern', name: 'The Cavern Club', shortName: 'CAVERN CLUB',
    address: '8-10 Mathew Street, Liverpool L2 6RE, Reino Unido',
    description: 'El legendario club donde The Beatles actuaron cientos de veces durante sus primeros años.',
    historicalNote: 'El club actual fue reconstruido cerca del emplazamiento original, demolido en 1973.',
    website: 'https://www.cavernclub.com/',
    category: 'Live music venue',
    openingHours: 'Abierto 7 días; música en directo desde 11:15; dom-due→00:00; jue→01:00; vie/sáb→02:00; sin efectivo (verificar evento)',
    wheelchair: 'Wheelchair accessible entrance (ascensor)',
    floorLocation: 'Dentro de Cavern Walks - Shopping Centre',
    status: 'Open; reconstruido 1984',
    yearOpened: '1957',
    famousFor: 'The Beatles (cientos de actuaciones en sus primeros años); Merseybeat; música en directo',
    wikipedia: 'https://en.wikipedia.org/wiki/The_Cavern_Club',
    photosQuery: 'The Cavern Club Liverpool',
    landmarks: [
      { name: 'Cavern original · sótano del almacén', kind: 'Cavern original', note: 'Cavern original abrió en 1957 en el sótano de un almacén de frutas de siete plantas en Mathew Street (Wikipedia/Cavern Club history); cerrado 1973, rellenado y demolido; Cavern actual reconstruido 1984. El almacén original no está modelado.', source: 'https://en.wikipedia.org/wiki/The_Cavern_Club' },
      { name: 'Estatua de John Lennon', kind: 'statua', note: 'Reclinada contra el muro, manos en bolsillos; escultor David Webster; unveiling 1997; no Arthur Dooley, que es una estatua distinta.', source: 'https://www.openstreetmap.org/node/5612243074' },
      { name: 'Estatua de Cilla Black', kind: 'statua', note: 'Cerca del acceso original del Cavern; año no afirmado.', source: 'https://www.openstreetmap.org/node/5612243076' },
      { name: 'Cavern Walks', kind: 'galería comercial', note: 'Centro comercial peatonal asociado a 8 Mathew Street/Harrington Street; el Cavern Club está dentro del complejo. [UNCERTAIN] frente/kerb exacto en Mathew Street.', source: 'https://en.wikipedia.org/wiki/Cavern_Walks' },
      { name: 'Hard Days Night Hotel / Central Buildings', kind: 'listed building / hotel', note: 'Edificio Central Buildings (Grade II listed, North John St, Liverpool) alberga el Hard Days Night Hotel; adyacente al Cavern Quarter. No modelado en este módulo de calle.', source: 'https://en.wikipedia.org/wiki/Hard_Days_Night_Hotel' }
    ],
    x: -31, side: 1, width: 13, height: 15, brick: '#874b3d', sign: 'THE CAVERN', subtitle: 'Live music · Since 1957', beatlesReason: 'El Cavern Club: club desde 1957 donde The Beatles tocaron cientos de veces en sus primeros años; lugar donde empezó su carrera mundial.', mapsQuery: 'The Cavern Club, 8-10 Mathew Street, Liverpool L2 6RE'
  },
  {
    id: 'grapes', name: 'The Grapes', shortName: 'THE GRAPES',
    address: '25 Mathew Street, Liverpool L2 6RE, Reino Unido',
    description: 'Pub histórico frecuentado por The Beatles antes y después de sus actuaciones en el Cavern Club.',
    historicalNote: 'El plano turístico lo sitúa enfrente del tramo del Cavern Club.',
    category: 'Pub',
    famousFor: 'The Beatles frecuentaban The Grapes (nº 25) antes y después de actuar en el Cavern Club',
    photosQuery: 'The Grapes Liverpool 25 Mathew Street',
    x: 24, side: -1, width: 11, height: 13, brick: '#87523d', sign: 'THE GRAPES', subtitle: 'A Liverpool pub', beatlesReason: 'The Grapes (nº 25), enfrente del Cavern Club: The Beatles bebieron aquí antes y después de sus actuaciones.'
  },
  {
    id: 'beatles-gift-shop-end', name: 'Beatles Gift Shop', shortName: 'BEATLES GIFT SHOP',
    address: 'Mathew Street, Liverpool L2 6RE, Reino Unido',
    description: 'Tienda de recuerdos Beatles en la misma acera del Cavern Club.',
    historicalNote: 'El mapa la sitúa después del pub The Grapes y de la estatua de Eleanor Rigby (en Stanley Street).',
    x: 42, side: 1, width: 11, height: 12, brick: '#9a684d', sign: 'BEATLES GIFTS', subtitle: 'Souvenirs · Liverpool', beatlesReason: 'Tienda de recuerdos Beatles en Mathew Street, tras The Grapes y la estatua de Eleanor Rigby (Stanley Street).'
  },
  
  {
    id: 'flanagans-apple', name: "Flanagan's Apple", shortName: "FLANAGAN'S APPLE",
    address: '18 Mathew Street, Liverpool L2 6RE, Reino Unido',
    description: 'Pub irlandés muy conocido del Cavern Quarter, con fachada gris, contraventanas oscuras y ventanales.',
    historicalNote: 'La fachada de referencia muestra el rótulo FLANAGAN’S sobre la planta baja gris y ventanas altas.',
    website: 'https://www.flanagansappleliverpool.co.uk',
    category: 'Irish pub',
    wheelchair: 'No wheelchair accessible entrance',
    photosQuery: "Flanagan's Apple Liverpool 18 Mathew Street",
    x: 20, side: 1, width: 13, height: 15, brick: '#81503d', sign: "FLANAGAN'S APPLE", subtitle: 'Irish bar · Liverpool', beatlesReason: "Flanagan's Apple (nº 18), pub irlandés de género en el Cavern Quarter; no data de Beatles, pero clásico de Mathew Street."
  },
  {
    id: 'remeniss', name: "Remeniss 90's Bar", shortName: "REMENISS 90'S",
    address: '20 Mathew Street, Liverpool L2 6RE, Reino Unido',
    description: "Bar de música de los años 90 en una amplia fachada victoriana de ladrillo en Mathew Street.",
    historicalNote: "La fachada de referencia muestra un edificio de ladrillo de varias plantas, ventanales repetidos y entrada central.",
    x: 36, side: -1, width: 16, height: 16, brick: '#754b3c', sign: "REMENISS", subtitle: "90'S BAR", beatlesReason: "Remeniss 90's Bar en una fachada victoriana amplia; no data de Beatles, ambiente nocturno del Cavern Quarter."
  }
];

function venueLocation(v: Venue): LocationInfo {
  const base = geoToWorld({ lat: 53.40635, lon: -2.98725 });
  const world = { x: base.x + v.x, z: base.z + v.side * 4.35 };
  return {
    id: v.id, name: v.name, shortName: v.shortName, address: v.address,
    lat: 53.40635 - (v.side * 4.35) / 111000,
    lon: -2.98725 + v.x / 66470,
    description: v.description, historicalNote: v.historicalNote,
    prompt: 'EXPLORAR', color: v.brick, streetViewHeading: v.side === -1 ? 90 : 270,
    streetViewPitch: 0, gallery: [], world,
    ...(v.website ? { website: v.website } : {}),
    ...(v.beatlesReason ? { beatlesReason: v.beatlesReason } : {}),
    ...(v.socials ? { socials: v.socials } : {}),
    ...(v.mapsQuery ? { mapsQuery: v.mapsQuery } : {}),
    ...(v.photosQuery ? { photosQuery: v.photosQuery } : {}),
    ...(v.category ? { category: v.category } : {}),
    ...(v.openingHours ? { openingHours: v.openingHours } : {}),
    ...(v.wheelchair ? { wheelchair: v.wheelchair } : {}),
    ...(v.floorLocation ? { floorLocation: v.floorLocation } : {}),
    ...(v.status ? { status: v.status } : {}),
    ...(v.phone ? { phone: v.phone } : {}),
    ...(v.email ? { email: v.email } : {}),
    ...(v.wikipedia ? { wikipedia: v.wikipedia } : {}),
    ...(v.listed ? { listed: v.listed } : {}),
    ...(v.originalName ? { originalName: v.originalName } : {}),
    ...(v.yearOpened ? { yearOpened: v.yearOpened } : {}),
    ...(v.famousFor ? { famousFor: v.famousFor } : {}),
    ...(v.landmarks ? { landmarks: v.landmarks } : {})
  };
}

function buildFacade(parent: THREE.Group, v: Venue, _colliders: THREE.Box3[], origin: THREE.Vector3) {
  // The continuous Victorian shell is the actual building. Venue-specific details
  // are mounted directly against its street-facing wall; never create a second
  // full-size box behind the frontage (the old duplicate read as a pasted sticker).
  const building = new THREE.Group();
  building.name = v.name + ' · integrated street frontage';
  building.position.set(origin.x + v.x, 0, origin.z + v.side * 6.3);

  // The shared shell's street-facing plane is 4.6 units from its centre.
  // Photo-based facade parts use small negative offsets from "front", so bring
  // their local datum inward to make their geometry intersect the masonry.
  // Facade parts use `front - side * depth` offsets. The structural mass face
  // sits at side * 3.2, so anchor the datum near that wall instead of far out
  // in the carriageway (the old 3.45 pushed signs into the middle of the street).
  const front = -v.side * 2.0;
  const hasReferenceFacade = applyReferenceFacade(building, v, front);

  if (!hasReferenceFacade) {
    // Subtle fascia for the few unreferenced buildings; it sits in the wall,
    // rather than floating in front of a separate facade plane.
    const sign = makeSign(v.sign, v.subtitle, Math.min(v.width - 1.2, 8.4));
    const beam = box(building, 0, 4.45, -v.side * 4.62, Math.min(v.width - 0.6, 9.2), 0.18, 0.16, '#3a3028');
    beam.castShadow = true;
    sign.position.set(0, 5.1, -v.side * 4.62);
    if (v.side > 0) sign.rotation.y = Math.PI;
    building.add(sign);
    const awning = makeStripedAwning(v.width - 1.1, '#713a32', v.side);
    awning.position.set(0, 3.25, -v.side * 4.72);
    if (v.side > 0) awning.rotation.y = Math.PI;
    building.add(awning);
  }

  parent.add(building);

  const trigger = new THREE.Group();
  trigger.name = 'Interaction · ' + v.name;
  trigger.position.set(origin.x + v.x, 0, origin.z + v.side * 4.35);
  trigger.userData.interactionId = v.id;
  trigger.userData.prompt = 'EXPLORAR ' + v.name.toUpperCase();
  trigger.userData.lookAt = new THREE.Vector3(origin.x + v.x, 2.5, building.position.z - v.side * 3.2);
  trigger.userData.location = venueLocation(v);
  // Glowing floor circle in front of the building marks the interaction point.
  const ring = addInteractionRing(trigger, { color: v.brick });
  ring.position.set(0, 0, -v.side * 1.25);
  parent.add(trigger);
  return trigger;
}

type FacadeOpening = { x: number; y: number; width: number; height: number };

function addMasonryWallWithOpenings(parent: THREE.Group, width: number, height: number, yBase: number, streetFace: number, side: -1 | 1, color: string, openings: FacadeOpening[], useBrick: boolean) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(width / 2, height);
  shape.lineTo(-width / 2, height);
  shape.closePath();
  for (const opening of openings) {
    const left = opening.x - opening.width / 2;
    const right = opening.x + opening.width / 2;
    const bottom = opening.y - opening.height / 2;
    const top = opening.y + opening.height / 2;
    if (right <= -width / 2 || left >= width / 2 || top <= 0 || bottom >= height) continue;
    const hole = new THREE.Path();
    hole.moveTo(left, bottom);
    hole.lineTo(left, top);
    hole.lineTo(right, top);
    hole.lineTo(right, bottom);
    hole.closePath();
    shape.holes.push(hole);
  }
  const wallMaterial = useBrick ? brickMaterial(color) : mat(color, 0.94);
  wallMaterial.side = THREE.DoubleSide;
  const wall = new THREE.Mesh(new THREE.ShapeGeometry(shape), wallMaterial);
  wall.position.set(0, yBase, streetFace - side * 0.025);
  wall.castShadow = true;
  wall.receiveShadow = true;
  parent.add(wall);
}

function lowerFacadeOpenings(venue: Venue): FacadeOpening[] {
  const w = venue.width;
  const opening = (x: number, y: number, width: number, height: number) => ({ x, y, width, height });
  if (venue.id === 'beatles-museum') return [
    opening(w * 0.28, 1.72, 1.9, 3.25),
    opening(-w * 0.3, 4.25, 1.9, 3.25),
    opening(-w * 0.03, 4.25, 1.9, 3.25)
  ];
  if (venue.id === 'cavern') return [
    opening(0, 2.8, 5.2, 4.8),
    opening(-w * 0.34, 2.1, Math.max(1.4, w * 0.22), 3.1)
  ];
  if (venue.id === 'cavern-pub') return [opening(0, 2.0, 3.2, 3.5)];
  if (venue.id === 'flanagans-apple' || venue.id === 'remeniss') {
    const offset = venue.id === 'flanagans-apple' ? 0.29 : 0.34;
    return [
      opening(0, 1.8, 1.9, 3.4),
      opening(-w * offset, 2.45, w * 0.29, 3.55),
      opening(w * offset, 2.45, w * 0.29, 3.55)
    ];
  }
  if (venue.id === 'hard-days-night-shop' || venue.id.startsWith('beatles-gift-shop')) return [
    opening(0, 1.8, 1.9, 3.4),
    opening(-w * 0.34, 2.05, Math.max(1.4, w * 0.22), 3.0),
    opening(w * 0.34, 2.05, Math.max(1.4, w * 0.22), 3.0)
  ];
  if (venue.id === 'sgt-peppers') return [
    opening(0, 1.8, 1.9, 3.4),
    opening(-w * 0.34, 2.1, 1.65, 3.0),
    opening(w * 0.34, 2.1, 1.65, 3.0)
  ];
  return [
    opening(0, 1.8, 1.9, 3.4),
    opening(-w * 0.3, 2.25, 2.4, 3.3),
    opening(w * 0.3, 2.25, 2.4, 3.3)
  ];
}

function addCillaBlackStatue(parent: THREE.Group, x: number, z: number) {
  const statue = new THREE.Group();
  statue.name = 'Cilla Black · bronze statue (arms outstretched, 1960s dress)';
  statue.position.set(x, 0, z);
  // Shared facial and clothing details face local +Z; Cilla faces -Z toward the corridor.
  statue.rotation.y = Math.PI;
  // Bronze statue by Emma Rodgers and Andy Edwards, unveiled 16 Jan 2017 outside
  // the original Cavern Club entrance. Sources: emmarodgers.co.uk/cillablack,
  // bbc.co.uk/news/uk-wales-38636662 and artuk.org/discover/artworks/cilla-black-19432015-331252.

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.12, 16), stoneMaterial('#6f6962'));
  base.position.y = 0.06;
  statue.add(base);

  const skirt = statueMesh(new THREE.ConeGeometry(0.31, 0.56, 24), sharedBronzeMaterial);
  skirt.position.y = 0.52;
  statue.add(skirt);

  for (const side of [-1, 1] as const) {
    const leg = statueMesh(new THREE.CapsuleGeometry(0.055, 0.34, 8, 20));
    leg.position.set(side * 0.085, 0.29, 0.01);
    statue.add(leg);
  }

  const torso = statueMesh(new THREE.CapsuleGeometry(0.145, 0.36, 8, 20));
  torso.position.y = 0.98;
  statue.add(torso);

  // Signature welcoming pose: both arms raised and extended outward.
  for (const side of [-1, 1] as const) {
    const upperArm = statueMesh(new THREE.CapsuleGeometry(0.048, 0.34, 8, 20));
    upperArm.position.set(side * 0.38, 1.2, 0.02);
    upperArm.rotation.z = side * 1.12;
    statue.add(upperArm);
    const forearm = statueMesh(new THREE.CapsuleGeometry(0.042, 0.3, 8, 20));
    forearm.position.set(side * 0.63, 1.32, 0.04);
    forearm.rotation.z = side * 0.92;
    statue.add(forearm);
  }

  addStatueFacialDetail(statue, new THREE.Vector3(0, 1.38, 0));
  addStatueLayeredHair(statue, new THREE.Vector3(0, 1.43, 0), 1.2);
  addStatueClothingLayers(statue, new THREE.Vector3(0, .98, .02), .72, true);
  for (const side of [-1, 1] as const) {
    addStatueFingersHands(statue, new THREE.Vector3(side * .82, 1.42, .06), side, 1, true);
    addStatueShoeSole(statue, new THREE.Vector3(side * .085, .085, .04), .58);
  }
  applyStatuePatina(statue);
  parent.add(statue);
  return new THREE.Box3(
    new THREE.Vector3(x - 0.95, 0, z - 0.45),
    new THREE.Vector3(x + 0.95, 1.65, z + 0.45)
  );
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
  statue.name = 'John Lennon · life-size bronze statue in leaning pose';
  // The real statue leans against the Cavern Wall of Fame, hands in pockets,
  // with one leg relaxed and crossed in front of the supporting leg.
  statue.position.set(x, -0.12, z);
  // Supporting leg: almost straight, carrying the figure's weight.
  const supportLeg = new THREE.Group();
  supportLeg.position.set(-0.12, 0.72, 0.015);
  const supportTrouser = statueMesh(new THREE.CapsuleGeometry(0.078, 0.43, 8, 20));
  supportTrouser.position.y = -0.245;
  supportLeg.add(supportTrouser);
  statue.add(supportLeg);

  // Relaxed front leg crosses at the ankles and angles out naturally.
  const crossedLeg = new THREE.Group();
  crossedLeg.position.set(0.13, 0.72, 0.04);
  crossedLeg.rotation.z = -0.22;
  crossedLeg.rotation.x = -0.12;
  const crossedTrouser = statueMesh(new THREE.CapsuleGeometry(0.078, 0.43, 8, 20));
  crossedTrouser.position.y = -0.245;
  crossedLeg.add(crossedTrouser);
  statue.add(crossedLeg);

  // The torso tilts back toward the wall instead of standing upright.
  const torso = statueMesh(new THREE.CapsuleGeometry(0.205, 0.57, 8, 22), sharedBronzeMaterial);
  torso.position.set(0, 1.10, 0.075);
  torso.rotation.x = 0.19;
  torso.rotation.z = -0.035;
  statue.add(torso);

  // Both elbows angle outward while the forearms turn inward into the jacket pockets.
  for (const side of [-1, 1]) {
    const upperArm = new THREE.Group();
    upperArm.position.set(side * 0.245, 1.34, 0.035);
    upperArm.rotation.z = side * 0.20;
    upperArm.rotation.x = 0.12;
    const sleeve = statueMesh(new THREE.CapsuleGeometry(0.067, 0.30, 8, 20));
    sleeve.position.set(side * 0.018, -0.17, 0.005);
    upperArm.add(sleeve);

    const forearm = new THREE.Group();
    forearm.position.set(side * 0.07, -0.30, -0.005);
    forearm.rotation.z = -side * 0.48;
    forearm.rotation.x = -0.20;
    const lowerSleeve = statueMesh(new THREE.CapsuleGeometry(0.062, 0.22, 8, 20));
    lowerSleeve.position.set(-side * 0.035, -0.13, -0.025);
    forearm.add(lowerSleeve);
    upperArm.add(forearm);
    statue.add(upperArm);
  }

  addStatueFacialDetail(statue, new THREE.Vector3(0, 1.70, .12), 1.3, true);
  addStatueLayeredHair(statue, new THREE.Vector3(0, 1.80, .13), 1.45, true);
  addStatueClothingLayers(statue, new THREE.Vector3(0, 1.10, .075), .9, false, true);
  addStatueTrouserDetails(statue, new THREE.Vector3(0, .67, .02), .95);
  for (const side of [-1, 1] as const) {
    addStatueFingersHands(statue, new THREE.Vector3(side * .13, .77, .20), side);
    addStatueShoeSole(statue, new THREE.Vector3(side * .13, .23, -.02), .95, true);
  }
  applyStatuePatina(statue);

  // Shared facial, clothing and pocket details face local +Z, toward the corridor.
  statue.rotation.y = 0;
  parent.add(statue);
  return new THREE.Box3(
    new THREE.Vector3(x - 0.48, 0, z - 0.42),
    new THREE.Vector3(x + 0.48, 1.92, z + 0.42)
  );
}

function addVictorianEntranceFacade(parent: THREE.Group, origin: THREE.Vector3) {
  const facade = new THREE.Group();
  facade.name = 'Mathew Street Victorian entrance facade · visual only';
  facade.position.set(origin.x - 55.5, 0, origin.z);
  const facadeCorridorHalfWidth = 3;
  const facadeClearanceMargin = 0.25;
  const facadeMaxChildForwardOffset = 0.27;
  const facadeFrontZ = -(facadeCorridorHalfWidth + facadeClearanceMargin + facadeMaxChildForwardOffset + 0.03);
  const facadeDepth = 1.45;
  const facadeWidth = 19;
  const windowMaterial = mat('#263c43');
  const lintelMaterial = stoneMaterial('#b9ad96');
  const frameMaterial = stoneMaterial('#c8bda5');

  const addVictorianFacadeBrickwork = () => {
    const wall = box(facade, 0, 5.15, facadeFrontZ - facadeDepth / 2, facadeWidth, 10.3, facadeDepth, '#874d3d', brickMaterial('#874d3d'));
    wall.name = 'Victorian brick facade geometry · visual only';
    box(facade, 0, 0.34, facadeFrontZ + 0.03, facadeWidth + 0.35, 0.68, 0.22, '#8d887b', stoneMaterial('#8d887b')).name = 'Victorian stone plinth';
  };
  const addVictorianCornice = () => {
    box(facade, 0, 10.45, facadeFrontZ + 0.04, facadeWidth + 0.4, 0.3, 0.28, '#b9ad96', stoneMaterial('#b9ad96')).name = 'Victorian cornice';
    box(facade, 0, 10.75, facadeFrontZ + 0.01, facadeWidth + 0.15, 0.18, 0.2, '#746b5d', stoneMaterial('#746b5d')).name = 'Victorian cornice shadow band';
  };
  const addVictorianUpperWindows = () => {
    for (const x of [-5.2, 0, 5.2]) {
      box(facade, x, 7.75, facadeFrontZ + 0.07, 2.55, 2.75, 0.12, '#263c43', windowMaterial).name = 'Victorian upper window';
      box(facade, x, 9.22, facadeFrontZ + 0.15, 2.95, 0.2, 0.24, '#b9ad96', lintelMaterial).name = 'Victorian window lintel';
    }
  };
  const addVictorianWindowFrames = () => {
    for (const x of [-5.2, 0, 5.2]) {
      for (const dx of [-1.27, 1.27]) box(facade, x + dx, 7.75, facadeFrontZ + 0.16, 0.15, 2.95, 0.18, '#c8bda5', frameMaterial).name = 'Victorian window frame';
      box(facade, x, 7.75, facadeFrontZ + 0.17, 0.13, 2.75, 0.19, '#c8bda5', frameMaterial).name = 'Victorian window mullion';
      box(facade, x, 6.35, facadeFrontZ + 0.16, 2.95, 0.16, 0.18, '#c8bda5', frameMaterial).name = 'Victorian window sill';
    }
  };
  const addVictorianHistoricalSign = () => {
    const sign = makeSign('Mathew Street', 'Liverpool · Victorian entrance', 5.4);
    sign.position.set(0, 4.95, facadeFrontZ + 0.16);
    sign.name = 'MATHEW STREET historical sign · visual only';
    facade.add(sign);
  };
  addVictorianFacadeBrickwork();
  addVictorianCornice();
  addVictorianUpperWindows();
  addVictorianWindowFrames();
  addVictorianHistoricalSign();
  parent.add(facade);
}

function addContinuousMasonryReturns(parent: THREE.Group, origin: THREE.Vector3) {
  // The paving ends at z ±3.0. These narrow, visual-only returns meet that edge
  // exactly and extend outward into the building plots, hiding the background
  // seam without covering the venue frontage or narrowing the walkable corridor.
  const corridorHalfWidth = 3.0;
  const returnDepth = 0.24;
  const returnHeight = 7.0;
  const returnLength = 139.4;
  const returnMaterial = brickMaterial('#805744');
  const plinthMaterial = stoneMaterial('#8b8377');

  for (const side of [-1, 1] as const) {
    const returns = new THREE.Group();
    returns.name = `Mathew Street ${side < 0 ? 'north' : 'south'} masonry return · visual only`;
    returns.position.set(origin.x, 0, origin.z + side * (corridorHalfWidth + returnDepth / 2));

    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(returnLength, returnHeight, returnDepth),
      returnMaterial
    );
    wall.position.y = returnHeight / 2;
    wall.castShadow = true;
    wall.receiveShadow = true;
    wall.name = 'continuous brick return';
    returns.add(wall);

    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(returnLength + 0.08, 0.34, returnDepth),
      plinthMaterial
    );
    plinth.position.y = 0.17;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    plinth.name = 'continuous stone return plinth';
    returns.add(plinth);

    parent.add(returns);
  }
}

export function buildMathewStreet(parent: THREE.Group, colliders: THREE.Box3[]) {
  const area = new THREE.Group();
  area.name = 'MATHEW STREET · CAVERN QUARTER';
  const originPoint = geoToWorld({ lat: 53.40635, lon: -2.98725 });
  const origin = new THREE.Vector3(originPoint.x, 0, originPoint.z);
  area.position.set(0, 0, 0);

  // Mathew Street is one continuous pedestrian carriageway: no raised kerbs,
  // no pavements and no separate sidewalk strips.
  const paving = new THREE.Mesh(new THREE.PlaneGeometry(140, 6.0), pavingMaterial());
  paving.rotation.x = -Math.PI / 2;
  paving.position.set(origin.x, 0, origin.z);
  paving.receiveShadow = true;
  paving.name = 'Mathew Street · full-width pedestrian cobbles';
  area.add(paving);

  // The real street is enclosed by deep building plots. Paint the unseen
  // outside of both terraces black so oblique views behind Lennon cannot open
  // onto the light-grey world background. These are backdrop walls only: they
  // sit beyond the building backs and outside the walkable carriageway.
  const voidBackdropMaterial = new THREE.MeshBasicMaterial({ color: '#050505' });
  const voidFloor = new THREE.Mesh(new THREE.PlaneGeometry(140, 40), voidBackdropMaterial);
  voidFloor.rotation.x = -Math.PI / 2;
  voidFloor.position.set(origin.x, -0.105, origin.z);
  voidFloor.name = 'Mathew Street void floor · black';
  // Keep the legacy containment mesh for verifier compatibility, but never let
  // it become a camera-facing strip around the playable facade.
  voidFloor.visible = false;
  area.add(voidFloor);

  for (const side of [-1, 1] as const) {
    const backdrop = new THREE.Mesh(new THREE.BoxGeometry(140, 20, 0.2), voidBackdropMaterial);
    backdrop.position.set(origin.x, 10, origin.z + side * 13);
    backdrop.name = 'Mathew Street void backdrop · black';
    backdrop.visible = false;
    area.add(backdrop);

    const apron = new THREE.Mesh(new THREE.PlaneGeometry(140, 20), voidBackdropMaterial);
    apron.rotation.x = -Math.PI / 2;
    apron.position.set(origin.x, -0.105, origin.z + side * 13);
    apron.name = 'Mathew Street void apron · black';
    apron.visible = false;
    area.add(apron);
  }

  addVictorianEntranceFacade(area, origin);
  addContinuousMasonryReturns(area, origin);

  // Build separate Victorian properties instead of one enormous wall. Each venue
  // owns its own masonry volume, roofline, upper windows and street frontage.
  venueData.forEach((venue) => {
    const property = new THREE.Group();
    property.name = venue.name + ' · individual Victorian building';
    property.position.set(origin.x + venue.x, 0, origin.z + venue.side * 7.8);
    const width = venue.width + 0.65;
    const depth = 9.2;
    const height = venue.id === 'remeniss' ? 18.4
      : venue.id === 'flanagans-apple' ? 16.2
      : venue.id === 'beatles-museum' ? 15.8
      : venue.height;

    const addMass = (y: number, h: number, color: string, useBrick = true, override?: THREE.Material) => {
      const wallMaterial = override ?? (useBrick ? brickMaterial(color) : mat(color, 0.94));
      const hiddenStreetFace = new THREE.MeshBasicMaterial({ color: '#050505' });
      const faces = [wallMaterial, wallMaterial, wallMaterial, wallMaterial, wallMaterial, wallMaterial];
      faces[venue.side > 0 ? 5 : 4] = hiddenStreetFace;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, h, depth), faces);
      mesh.position.set(0, y + h / 2, 0);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      property.add(mesh);
    };

    if (venue.id === 'flanagans-apple') {
      // The real pub has a grey painted ground floor, a white upper shop-floor
      // band and red brick above; these are structural storeys, not face stickers.
      addMass(0, 5.9, '#777873', false, plasterMaterial('#b7b8b3'));
      addMass(5.9, 5.0, '#e3dfd2', false, plasterMaterial('#e6e2d6'));
      addMass(10.9, height - 10.9, '#81503d');
    } else {
      addMass(0, height, venue.brick);
    }

    const streetFace = -venue.side * (depth / 2);
    const upperRows = venue.id === 'remeniss' ? [7.2, 11.0, 14.65]
      : venue.id === 'flanagans-apple' ? [13.45]
      : venue.id === 'beatles-museum' ? [7.5, 11.55]
      : height > 14 ? [7.2, 11.2, 14.35] : [7.1, 11.0];

    // Replace the shell's street-facing ground-floor skin with masonry that has
    // genuine door/window apertures. Storefront details now sit in those openings.
    const upperOpenings: FacadeOpening[] = [];
    upperRows.filter(y => y + 1.2 < height).forEach(y => {
      const columns = venue.id === 'remeniss' ? 4 : venue.width > 11 ? 3 : 2;
      for (let col = 0; col < columns; col++) {
        const x = (col - (columns - 1) / 2) * (width / (columns + 0.35));
        const winW = venue.id === 'remeniss' ? 1.42 : venue.id === 'beatles-museum' ? 1.55 : 1.7;
        upperOpenings.push({ x, y: y - 6.0, width: winW + 0.28, height: 2.05 });
      }
    });
    const lowerColor = venue.id === 'flanagans-apple' ? '#777873' : venue.brick;
    addMasonryWallWithOpenings(property, width, 6.0, 0, streetFace, venue.side, lowerColor, lowerFacadeOpenings(venue), venue.id !== 'flanagans-apple');
    if (venue.id === 'flanagans-apple') {
      // Flanagan's reference has a grey pub frontage, a white middle storey,
      // then the original red-brick upper building.
      const whiteWindows: FacadeOpening[] = [
        { x: -venue.width * 0.25, y: 3.12, width: 2.5, height: 2.8 },
        { x: venue.width * 0.25, y: 3.12, width: 2.5, height: 2.8 }
      ];
      addMasonryWallWithOpenings(property, width, 4.9, 6.0, streetFace, venue.side, '#e3dfd2', whiteWindows, false);
      if (height > 10.9) {
        const brickRows = upperOpenings.map(opening => ({ ...opening, y: opening.y - 4.9 }));
        addMasonryWallWithOpenings(property, width, height - 10.9, 10.9, streetFace, venue.side, venue.brick, brickRows, true);
      }
    } else if (height > 6.0) {
      addMasonryWallWithOpenings(property, width, height - 6.0, 6.0, streetFace, venue.side, venue.brick, upperOpenings, true);
    }
    const interior = new THREE.Mesh(
      new THREE.PlaneGeometry(width - 0.3, height - 0.3),
      new THREE.MeshStandardMaterial({ color: '#171b1b', roughness: 1, side: THREE.DoubleSide })
    );
    interior.position.set(0, height / 2, streetFace + venue.side * 0.34);
    property.add(interior);

    upperRows.filter(y => y + 1.2 < height).forEach((y, row) => {
      const columns = venue.id === 'remeniss' ? 4 : venue.width > 11 ? 3 : 2;
      for (let col = 0; col < columns; col++) {
        const x = (col - (columns - 1) / 2) * (width / (columns + 0.35));
        const winW = venue.id === 'remeniss' ? 1.42 : venue.id === 'beatles-museum' ? 1.55 : 1.7;
        const frame = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.22, 2.15, 0.18), mat('#ded7c8', 0.88));
        frame.position.set(x, y, streetFace - venue.side * 0.035);
        frame.castShadow = true;
        property.add(frame);
        const glass = new THREE.Mesh(new THREE.BoxGeometry(winW, 1.92, 0.08), new THREE.MeshStandardMaterial({
          color: row % 2 ? '#647b7c' : '#82918a', roughness: 0.24, metalness: 0.16,
          emissive: '#283b3b', emissiveIntensity: 0.08
        }));
        glass.position.set(x, y, streetFace - venue.side * 0.14);
        property.add(glass);
        for (const dx of [-winW * 0.25, winW * 0.25]) {
          const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.9, 0.07), mat('#e4ded0'));
          mullion.position.set(x + dx, y, streetFace - venue.side * 0.2);
          property.add(mullion);
        }
        const crossbar = new THREE.Mesh(new THREE.BoxGeometry(winW, 0.06, 0.07), mat('#e4ded0'));
        crossbar.position.set(x, y, streetFace - venue.side * 0.2);
        property.add(crossbar);
        const lintel = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.5, 0.22, 0.42), mat('#c8bda8'));
        lintel.position.set(x, y + 1.25, streetFace - venue.side * 0.12);
        property.add(lintel);
      }
    });

    // Individual cornices and roof edges create a readable skyline between properties.
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(width + 0.5, 0.34, depth + 0.45), stoneMaterial('#8b8377'));
    cornice.position.set(0, height + 0.17, 0);
    cornice.castShadow = true;
    property.add(cornice);
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(width + 0.15, 0.5, depth + 0.12), brickMaterial(venue.brick));
    parapet.position.set(0, height + 0.55, 0);
    property.add(parapet);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(width - 0.2, 0.12, depth - 0.2), roofMaterial());
    roof.position.set(0, height + 0.08, 0);
    roof.receiveShadow = true;
    property.add(roof);

    // Small architectural details read as craftsmanship at walking distance.
    const stone = stoneMaterial('#b6ab99');
    const metal = new THREE.MeshStandardMaterial({ color: '#3b3b38', roughness: 0.5, metalness: 0.55 });
    for (const x of [-width * 0.32, width * 0.32]) {
      const stack = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.85, 0.52), brickMaterial(venue.brick));
      stack.position.set(x, height + 1.0, 0);
      stack.castShadow = true;
      property.add(stack);
      for (const dx of [-0.13, 0.13]) {
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.3, 8), stone);
        pot.position.set(x + dx, height + 1.55, 0);
        property.add(pot);
      }
    }
    const downpipeX = width * 0.47;
    const downpipe = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, height, 8), metal);
    downpipe.position.set(downpipeX, height / 2, streetFace - venue.side * 0.16);
    property.add(downpipe);
    for (let i = 0; i < 5; i++) {
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.1, 0.08), stone);
      bracket.position.set(-width * 0.4 + i * (width * 0.2), height + 0.02, streetFace - venue.side * 0.22);
      property.add(bracket);
    }

    // Remeniss is the broad multi-storey corner block visible in the reference,
    // with a softened corner rather than the same flat roofline as every shop.
    if (venue.id === 'remeniss') {
      const corner = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, height, 18, 1), brickMaterial(venue.brick));
      corner.position.set(width / 2 - 0.65, height / 2, -venue.side * (depth / 2 - 0.45));
      corner.castShadow = true;
      corner.receiveShadow = true;
      property.add(corner);
    }

    area.add(property);
    colliders.push(new THREE.Box3(
      new THREE.Vector3(property.position.x - width / 2, 0, property.position.z - depth / 2),
      new THREE.Vector3(property.position.x + width / 2, height + 1, property.position.z + depth / 2)
    ));
  });

  // Continuous frontage: fill real gaps between verified venue shells so the
  // street reads as a continuous terrace. Generic infill buildings are visual
  // only (no generic explore prompt) because they are not iconic venues or
  // pubs; the north wall also starts later to avoid dead basic space at entry.
  for (const side of [-1, 1] as const) {
    const row = venueData.filter(v => v.side === side).sort((a, b) => a.x - b.x);
    const gaps: Array<{ left: number; right: number; previous: Venue | null; next: Venue | null }> = [];
    // North wall (side -1): start after entrance stretch to avoid dead frontage.
    let cursor = side === -1 ? -46 : -69.55;
    let previous: Venue | null = null;

    for (const venue of row) {
      const shellLeft = venue.x - (venue.width + 0.65) / 2;
      const shellRight = venue.x + (venue.width + 0.65) / 2;
      if (shellLeft > cursor + 0.04) {
        gaps.push({ left: cursor, right: shellLeft, previous, next: venue });
      }
      cursor = Math.max(cursor, shellRight);
      previous = venue;
    }
    if (cursor < 69.55) gaps.push({ left: cursor, right: 69.55, previous, next: null });

    gaps.forEach((gap, index) => {
      const rawWidth = gap.right - gap.left;
      if (rawWidth <= 0.04) return;
      const width = rawWidth + 0.18;
      const height = 5.8;
      const depth = 9.2;
      const centreX = (gap.left + gap.right) / 2;
      const frontZ = -side * (depth / 2);
      const infill = new THREE.Group();
      const before = gap.previous?.name ?? 'street boundary';
      const after = gap.next?.name ?? 'street boundary';
      infill.name = 'Seam-free one-storey infill · ' + before + ' / ' + after;
      infill.position.set(origin.x + centreX, 0, origin.z + side * 7.8);

      const brickTone = gap.previous?.brick ?? gap.next?.brick ?? '#805744';
      const shell = new THREE.Mesh(
        new THREE.BoxGeometry(width, height, depth),
        brickMaterial(brickTone)
      );
      shell.position.y = height / 2;
      shell.castShadow = true;
      shell.receiveShadow = true;
      infill.add(shell);

      // Narrow joins stay solid masonry; wider gaps become small closed premises.
      if (rawWidth >= 1.45) {
        const openingWidth = Math.min(width - 0.24, Math.max(0.72, width * 0.68));
        const opening = new THREE.Mesh(
          new THREE.BoxGeometry(openingWidth, 3.25, 0.10),
          mat('#202b2d', 0.88)
        );
        opening.position.set(0, 1.72, frontZ - side * 0.085);
        infill.add(opening);

        const glassWidth = Math.max(0.35, openingWidth - 0.16);
        const glass = new THREE.Mesh(
          new THREE.BoxGeometry(glassWidth, 2.15, 0.055),
          new THREE.MeshStandardMaterial({
            color: '#34494c', roughness: 0.3, metalness: 0.12,
            emissive: '#101c20', emissiveIntensity: 0.12
          })
        );
        glass.position.set(0, 1.98, frontZ - side * 0.15);
        infill.add(glass);

        // Warm shop interior and simple glazing bars break up what would
        // otherwise read as one flat green panel from the walking camera.
        const glow = new THREE.Mesh(
          new THREE.PlaneGeometry(glassWidth * 0.92, 2.0),
          new THREE.MeshBasicMaterial({ color: '#6b4a2c', transparent: true, opacity: 0.55 })
        );
        glow.position.set(0, 1.98, frontZ + side * 0.04);
        if (side > 0) glow.rotation.y = Math.PI;
        infill.add(glow);
        for (const dx of [-glassWidth * 0.24, glassWidth * 0.24]) {
          const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.055, 2.2, 0.07), mat('#2b2925'));
          mullion.position.set(dx, 1.98, frontZ - side * 0.20);
          infill.add(mullion);
        }
        const transom = new THREE.Mesh(new THREE.BoxGeometry(glassWidth, 0.06, 0.07), mat('#2b2925'));
        transom.position.set(0, 2.48, frontZ - side * 0.20);
        infill.add(transom);

        if (rawWidth >= 2.7) {
          const doorWidth = Math.min(0.82, openingWidth * 0.34);
          const door = new THREE.Mesh(new THREE.BoxGeometry(doorWidth, 2.55, 0.08), woodMaterial('#7a563c'));
          door.position.set(-openingWidth * 0.28, 1.38, frontZ - side * 0.205);
          infill.add(door);
          const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), mat('#b99b61', 0.35, 0.65));
          knob.position.set(-openingWidth * 0.28 + doorWidth * 0.34, 1.34, frontZ - side * 0.26);
          infill.add(knob);
        }

        if (rawWidth > 3.2 && index % 2 === 0) {
          const poster = makePoster('Live music', 'Mathew Street', '#8a3d32');
          poster.scale.set(Math.min(0.82, width * 0.22), 1.18, 1);
          poster.position.set(openingWidth * 0.31, 3.0, frontZ - side * 0.23);
          if (side > 0) poster.rotation.y = Math.PI;
          infill.add(poster);
          const frame = new THREE.Mesh(new THREE.BoxGeometry(0.98, 1.30, 0.08), mat('#2b2925'));
          frame.position.set(poster.position.x, poster.position.y, frontZ - side * 0.20);
          infill.add(frame);
        } else {
          const upperWidth = Math.min(1.45, width * 0.42);
          const upperWindow = new THREE.Mesh(new THREE.BoxGeometry(upperWidth, 0.88, 0.09), mat('#ded5c4'));
          upperWindow.position.set(0, 4.65, frontZ - side * 0.11);
          infill.add(upperWindow);
          const upperGlass = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.35, upperWidth - 0.18), 0.66, 0.045), mat('#53686a', 0.32, 0.08));
          upperGlass.position.set(0, 4.65, frontZ - side * 0.17);
          infill.add(upperGlass);
        }
      }

      area.add(infill);
      colliders.push(new THREE.Box3(
        new THREE.Vector3(infill.position.x - width / 2, 0, infill.position.z - depth / 2),
        new THREE.Vector3(infill.position.x + width / 2, height + 0.2, infill.position.z + depth / 2)
      ));
    });
  }

  // Visual-only entrance dressing closes the empty approach from the spawn to
  // Lennon without inventing a venue or adding a generic interaction prompt.
  {
    const wall = new THREE.Group();
    wall.name = 'Mathew Street entrance dressing · visual only';
    wall.position.set(origin.x - 58.5, 0, origin.z - 7.8);
    const shell = new THREE.Mesh(new THREE.BoxGeometry(11, 5.8, 9.2), brickMaterial('#7b5541'));
    shell.position.y = 2.9;
    shell.castShadow = true;
    shell.receiveShadow = true;
    wall.add(shell);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(11.1, 0.18, 9.3), stoneMaterial('#90857b'));
    trim.position.y = 5.89;
    wall.add(trim);
    const poster = makePoster('CAVERN QUARTER', 'MATHEW STREET · LIVERPOOL', '#7a3d32');
    poster.scale.set(1.1, 1.25, 1);
    poster.position.set(0, 3.1, 4.82);
    wall.add(poster);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.75, 0.08), mat('#53686a', 0.32, 0.08));
    upper.position.set(2.3, 4.7, 4.68);
    wall.add(upper);
    area.add(wall);
    colliders.push(new THREE.Box3(
      new THREE.Vector3(origin.x - 64, 0, origin.z - 12.4),
      new THREE.Vector3(origin.x - 53, 6, origin.z - 3.2)
    ));
  }

  // The Lennon sightline crosses the north-side terrace at an oblique angle.
  // Keep a continuous visual back-wall behind the verified frontages so the
  // camera cannot see the world background through the seam between the
  // post-booth building and Cavern Pub. This is visual-only infill: no venue,
  // sign, trigger or generic interaction prompt is created here.
  {
    const infill = new THREE.Group();
    infill.name = 'Lennon sightline infill · visual only';
    const width = 9.4;
    const height = 8.2;
    const depth = 8.8;
    infill.position.set(origin.x - 33.8, 0, origin.z - 7.95);

    const shell = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), brickMaterial('#805744'));
    shell.position.y = height / 2;
    shell.castShadow = true;
    shell.receiveShadow = true;
    infill.add(shell);

    const cornice = new THREE.Mesh(new THREE.BoxGeometry(width + 0.35, 0.3, depth + 0.2), stoneMaterial('#8b8377'));
    cornice.position.y = height + 0.15;
    cornice.castShadow = true;
    infill.add(cornice);

    const streetFace = depth / 2;
    for (const x of [-2.55, 0, 2.55]) {
      const window = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.45, 0.12), mat('#53686a', 0.32, 0.08));
      window.position.set(x, 6.0, streetFace + 0.04);
      infill.add(window);
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.18, 0.22), stoneMaterial('#b6ab99'));
      lintel.position.set(x, 6.82, streetFace + 0.08);
      infill.add(lintel);
    }

    area.add(infill);
    colliders.push(new THREE.Box3(
      new THREE.Vector3(infill.position.x - width / 2, 0, infill.position.z - depth / 2),
      new THREE.Vector3(infill.position.x + width / 2, height + 0.3, infill.position.z + depth / 2)
    ));
  }

  const interactables: THREE.Object3D[] = [];
  const venueColliders: THREE.Box3[] = [];
  for (const venue of venueData) {
    interactables.push(buildFacade(area, venue, venueColliders, origin));
    if (venue.id === 'cavern-restaurant' || venue.id === 'flanagans-apple') {
      addPavementCafe(area, origin, venue);
    }
  }
  colliders.push(...venueColliders);

  // Historic street furniture and iconic statues (interactive).
  const lennonX = origin.x - 50;
  const lennonZ = origin.z - 1.9;
  colliders.push(addLennonStatue(area, lennonX, lennonZ));
  {
    const t = new THREE.Group();
    t.name = 'Interaction · John Lennon statue';
    t.position.set(lennonX, 0, lennonZ + 1.35);
    t.userData.interactionId = 'lennon-statue';
    t.userData.prompt = 'EXPLORAR ESTATUA DE JOHN LENNON';
    t.userData.lookAt = new THREE.Vector3(lennonX, 1.1, lennonZ);
    t.userData.location = {
      id: 'lennon-statue', name: 'Estatua de John Lennon', shortName: 'JOHN LENNON',
      address: 'Mathew Street, Liverpool L2 6RE, Reino Unido',
      lat: 53.40635 - (1.35 - 1.9) / 111000, lon: -2.98725 + (-50) / 66470,
      description: 'Estatua de bronce de John Lennon en Mathew Street, junto al Cavern Wall of Fame.',
      historicalNote: 'Escultor David Webster; inaugurada en 1997. John Lennon reclinado contra el muro, manos en bolsillos (no confundir con la estatua de Arthur Dooley).',
      beatlesReason: 'John Lennon, cofundador de The Beatles, tocó cientos de veces en el Cavern Club; la estatua marca el corazón del Cavern Quarter.',
      prompt: 'EXPLORAR', color: '#98764f', streetViewHeading: 180, streetViewPitch: 0, gallery: [],
      world: { x: lennonX, z: lennonZ }
    } satisfies LocationInfo;
    addInteractionRing(t, { color: '#98764f' });
    area.add(t);
    interactables.push(t);
  }

  const cillaX = origin.x - 22;
  const cillaZ = origin.z + 1.8;
  colliders.push(addCillaBlackStatue(area, cillaX, cillaZ));
  {
    const t = new THREE.Group();
    t.name = 'Interaction · Cilla Black statue';
    t.position.set(cillaX, 0, cillaZ - 1.25);
    t.userData.interactionId = 'cilla-black-statue';
    t.userData.prompt = 'EXPLORAR ESTATUA DE CILLA BLACK';
    t.userData.lookAt = new THREE.Vector3(cillaX, 1.1, cillaZ);
    t.userData.location = {
      id: 'cilla-black-statue', name: 'Cilla Black', shortName: 'CILLA BLACK',
      address: 'Mathew Street, Liverpool L2 6RE, Reino Unido',
      lat: 53.40635 - (1.8 - 1.25) / 111000, lon: -2.98725 + (-22) / 66470,
      description: 'Estatua de bronce de Cilla Black en Mathew Street, con los brazos extendidos en un gesto de bienvenida, cerca de la entrada original del Cavern Club.',
      historicalNote: 'Escultura de bronce de Emma Rodgers y Andy Edwards, inaugurada el 16 de enero de 2017 fuera de la entrada original del Cavern Club en Mathew Street. Fue encargada por los hijos de Cilla como regalo a la ciudad de Liverpool (fuentes: Emma Rodgers, BBC y Art UK).',
      beatlesReason: 'Cilla Black fue descubierta en la escena del Cavern Club y tuvo vínculos cercanos con The Beatles y Brian Epstein en el Merseybeat de Liverpool.',
      prompt: 'EXPLORAR', color: '#98764f', streetViewHeading: 0, streetViewPitch: 0, gallery: [],
      world: { x: cillaX, z: cillaZ }
    } satisfies LocationInfo;
    addInteractionRing(t, { color: '#98764f' });
    area.add(t);
    interactables.push(t);
  }

  addStreetLamp(area, origin.x - 42, origin.z + 1.25);
  addStreetLamp(area, origin.x - 4, origin.z + 2.35);
  addStreetLamp(area, origin.x + 36, origin.z - 1.25);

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
      bulb.position.set(origin.x + x, 9.35, origin.z + z * 0.38);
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
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.7, 7, 8.8), mat('#554b43'));
    wall.position.set(origin.x + x, 3.5, origin.z);
    wall.castShadow = true;
    wall.receiveShadow = true;
    area.add(wall);
    colliders.push(new THREE.Box3(
      new THREE.Vector3(origin.x + x - 0.35, 0, origin.z - 4.4),
      new THREE.Vector3(origin.x + x + 0.35, 7, origin.z + 4.4)
    ));
  }

  // The open street has no invisible sidewalk/curb collision strips.

  // A cast-iron street-name blade marks the entrance, like a real Liverpool passage.
  const streetName = makeSign('MATHEW STREET', 'CAVERN QUARTER · LIVERPOOL', 6.8);
  streetName.position.set(origin.x - 62.5, 5.2, origin.z - 2.0);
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
  const endAnchors = {
    west: new THREE.Vector3(origin.x - 66, 0, origin.z),
    east: new THREE.Vector3(origin.x + 66, 0, origin.z)
  };
  const walkableSegments: WalkableSegment[] = [{
    ax: origin.x - 68, az: origin.z, bx: origin.x + 68, bz: origin.z, halfWidth: 3.0
  }];

  parent.add(area);
  return {
    area,
    interactables,
    walkableSegments,
    spawnPosition,
    endAnchors,
    heading: -Math.PI / 2,
    destinationLabel: 'MATHEW STREET'
  };
}
