import * as THREE from 'three';

type FacadeSpec = { id: string; width: number; height: number; side: -1 | 1 };

const material = (color: string, roughness = 0.82, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

function panel(parent: THREE.Group, x: number, y: number, z: number, w: number, h: number, d: number, color: string, mat?: THREE.Material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat ?? material(color));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function labelTexture(title: string, subtitle: string, background: string, foreground: string, accent = '#d8b77b') {
  const canvas = document.createElement('canvas');
  canvas.width = 1200; canvas.height = 320;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = background; ctx.fillRect(0, 0, 1200, 320);
  ctx.strokeStyle = accent; ctx.lineWidth = 9; ctx.strokeRect(14, 14, 1172, 292);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = foreground; ctx.font = 'bold 112px Georgia';
  let font = 112;
  while (ctx.measureText(title).width > 1080 && font > 48) { font -= 6; ctx.font = `bold ${font}px Georgia`; }
  ctx.fillText(title, 600, 130, 1080);
  ctx.fillStyle = accent; ctx.font = 'bold 42px Arial';
  ctx.fillText(subtitle, 600, 240, 1080);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: texture, roughness: 0.68, metalness: 0.12 });
}

function faceSign(parent: THREE.Group, title: string, subtitle: string, x: number, y: number, z: number, w: number, h: number, side: number, bg: string, fg: string, accent?: string) {
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(w, h), labelTexture(title, subtitle, bg, fg, accent));
  sign.position.set(x, y, z);
  if (side > 0) sign.rotation.y = Math.PI;
  parent.add(sign);
  return sign;
}

function addWindow(parent: THREE.Group, x: number, y: number, z: number, w: number, h: number, side: number, lit = true) {
  const frame = panel(parent, x, y, z, w + 0.22, h + 0.22, 0.22, '#171d1e');
  const glass = new THREE.MeshStandardMaterial({
    color: lit ? '#a6b4a7' : '#25383b', roughness: 0.18, metalness: 0.22,
    emissive: lit ? '#705a36' : '#17282b', emissiveIntensity: lit ? 0.2 : 0.06,
    transparent: true, opacity: 0.88
  });
  panel(parent, x, y, z - side * 0.14, w, h, 0.08, '#ffffff', glass);
  panel(parent, x, y, z - side * 0.2, 0.07, h, 0.12, '#252c2c');
  panel(parent, x - w * 0.25, y, z - side * 0.2, 0.055, h, 0.12, '#252c2c');
  panel(parent, x + w * 0.25, y, z - side * 0.2, 0.055, h, 0.12, '#252c2c');
  return frame;
}

function addNeon(parent: THREE.Group, text: string, x: number, y: number, z: number, side: number, color = '#ff3c52') {
  const canvas = document.createElement('canvas');
  canvas.width = 1024; canvas.height = 280;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 1024, 280);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 150px Arial';
  ctx.shadowColor = color; ctx.shadowBlur = 35;
  ctx.fillStyle = color; ctx.fillText(text, 512, 140, 960);
  ctx.shadowBlur = 8; ctx.fillText(text, 512, 140, 960);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.15), new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide }));
  sign.position.set(x, y, z);
  if (side > 0) sign.rotation.y = Math.PI;
  parent.add(sign);
}

function addArchedCavern(parent: THREE.Group, width: number, front: number, side: number) {
  // Deep red brick surround and the unmistakable tall arched Cavern entrance.
  panel(parent, 0, 3.15, front - side * 0.62, width - 0.2, 6.1, 0.5, '#984b3d');
  const archShape = new THREE.Shape();
  archShape.moveTo(-2.62, 0); archShape.lineTo(-2.62, 3.05);
  archShape.bezierCurveTo(-2.62, 4.55, -1.5, 5.12, 0, 5.12);
  archShape.bezierCurveTo(1.5, 5.12, 2.62, 4.55, 2.62, 3.05);
  archShape.lineTo(2.62, 0); archShape.closePath();
  const arch = new THREE.Mesh(new THREE.ExtrudeGeometry(archShape, { depth: 0.42, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: 0.07, bevelThickness: 0.08 }), material('#b15b49', 0.9));
  arch.position.set(0, 0.55, front - side * 0.92);
  if (side > 0) arch.rotation.y = Math.PI;
  arch.castShadow = true; parent.add(arch);
  const insetShape = new THREE.Shape();
  insetShape.moveTo(-2.22, 0); insetShape.lineTo(-2.22, 2.92);
  insetShape.bezierCurveTo(-2.22, 4.22, -1.25, 4.68, 0, 4.68);
  insetShape.bezierCurveTo(1.25, 4.68, 2.22, 4.22, 2.22, 2.92);
  insetShape.lineTo(2.22, 0); insetShape.closePath();
  const inset = new THREE.Mesh(new THREE.ShapeGeometry(insetShape), material('#381f1d'));
  inset.position.set(0, 0.72, front - side * 1.23);
  if (side > 0) inset.rotation.y = Math.PI;
  parent.add(inset);
  // Black recessed entrance and paired black sign piers.
  panel(parent, 0, 1.75, front - side * 1.31, 3.65, 2.55, 0.16, '#070a0b');
  panel(parent, -2.78, 1.95, front - side * 1.24, 0.52, 3.45, 0.28, '#090c0d');
  panel(parent, 2.78, 1.95, front - side * 1.24, 0.52, 3.45, 0.28, '#090c0d');
  faceSign(parent, 'THE CAVERN', 'CLUB', 0, 3.35, front - side * 1.39, 3.85, 1.22, side, '#5a2020', '#ff6260', '#e7b29b');
  addNeon(parent, 'THE CAVERN', 0, 4.08, front - side * 1.43, side, '#ff3347');
  for (const x of [-2.78, 2.78]) {
    faceSign(parent, 'THE CAVERN', 'CLUB', x, 1.95, front - side * 1.42, 0.39, 2.75, side, '#090c0d', '#f4eee1', '#d8c8aa').rotation.z = Math.PI / 2;
  }
  // Framed upper shop window and the small gig-poster board at the right.
  addWindow(parent, -width * 0.34, 5.15, front - side * 0.96, Math.min(2.5, width * 0.25), 2.05, side, true);
  panel(parent, width * 0.36, 3.35, front - side * 1.08, 1.15, 1.55, 0.12, '#171b19');
  faceSign(parent, 'LIVE MUSIC', 'EVERY NIGHT', width * 0.36, 3.35, front - side * 1.17, 1.02, 1.4, side, '#171b19', '#f2dfb7', '#c4a15c');
}

function addSgtPeppers(parent: THREE.Group, width: number, front: number, side: number) {
  // Wide black fascia with oversized red lettering, as in the supplied street photo.
  panel(parent, 0, 4.78, front - side * 0.82, width - 0.25, 1.42, 0.5, '#080a0b');
  faceSign(parent, 'SGT PEPPERS', '', 0, 4.82, front - side * 1.1, width - 0.55, 1.12, side, '#090b0c', '#e83c43', '#151515');
  // Three deep black shop bays, with dark glazing and a central open doorway.
  for (const x of [-width * 0.34, width * 0.34]) {
    addWindow(parent, x, 2.0, front - side * 1.02, width * 0.27, 2.9, side, false);
    panel(parent, x, 3.58, front - side * 1.18, width * 0.29, 0.16, 1.0, '#111415');
    faceSign(parent, 'Sgt Peppers', '', x, 3.58, front - side * 1.7, width * 0.27, 0.28, side, '#101314', '#f0e9da', '#d4c4a5');
  }
  panel(parent, 0, 1.95, front - side * 1.06, 2.0, 3.0, 0.2, '#080a0b');
  panel(parent, -1.0, 1.95, front - side * 1.22, 0.09, 3.0, 0.16, '#b7a27e');
  panel(parent, 1.0, 1.95, front - side * 1.22, 0.09, 3.0, 0.16, '#b7a27e');
  // Small step and warm threshold lighting.
  panel(parent, 0, 0.18, front - side * 1.28, 3.0, 0.22, 0.75, '#4b4640');
  for (const x of [-3.5, 3.5]) panel(parent, x, 0.13, front - side * 1.2, 0.18, 0.22, 0.3, '#bca77f');
}

function addBeatlesShop(parent: THREE.Group, width: number, front: number, side: number) {
  // Pale, weathered stone surround with the two broad display windows.
  panel(parent, 0, 2.45, front - side * 0.72, width - 0.2, 4.7, 0.55, '#a99a82');
  panel(parent, 0, 2.42, front - side * 1.02, width - 0.55, 4.35, 0.12, '#e7dfcf');
  for (const x of [-width * 0.34, width * 0.34]) {
    addWindow(parent, x, 2.45, front - side * 1.15, width * 0.27, 3.55, side, true);
    // Thick pale stone lintels and sills frame each display.
    panel(parent, x, 4.34, front - side * 1.24, width * 0.29, 0.18, 0.2, '#f0e8d9');
    panel(parent, x, 0.62, front - side * 1.24, width * 0.29, 0.2, 0.22, '#f0e8d9');
  }
  // Recessed central doorway and the aged grey-green shop sign.
  panel(parent, 0, 1.78, front - side * 1.28, 2.0, 2.9, 0.2, '#111b1b');
  panel(parent, 0, 4.45, front - side * 1.32, Math.min(width - 0.8, 5.9), 1.0, 0.24, '#77796c');
  faceSign(parent, 'THE BEATLES SHOP', 'MATHEW STREET · LIVERPOOL', 0, 4.45, front - side * 1.47, Math.min(width - 0.95, 5.65), 0.82, side, '#77796c', '#fff4df', '#c8b99e');
  // Four busts sit on the sign canopy, not floating across the upper wall.
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.72;
    const bust = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), material('#8b877d', 0.94));
    torso.scale.set(1.0, 1.35, 0.68); torso.position.y = 0.28; bust.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.235, 16, 12), material('#b6aa96', 0.9));
    head.position.y = 0.78; bust.add(head);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 10), material('#413b34', 0.98));
    hair.scale.set(1.08, 0.58, 0.95); hair.position.set(0, 0.94, 0.015); bust.add(hair);
    bust.position.set(x, 5.05 + (i % 2) * 0.04, front - side * 1.5);
    parent.add(bust);
  }
  // White-painted downpipes and rough masonry quoins at the edges.
  for (const x of [-width * 0.48, width * 0.48]) {
    panel(parent, x, 2.6, front - side * 1.18, 0.16, 5.0, 0.18, '#eee8db');
    panel(parent, x, 0.25, front - side * 1.23, 0.42, 0.5, 0.24, '#d8d0c0');
  }
}

function addCavernPub(parent: THREE.Group, front: number, side: number) {
  // Dark charcoal brick frame, almost black recessed doorway and broad lintel.
  panel(parent, 0, 2.65, front - side * 0.72, 9.2, 5.0, 0.55, '#343533');
  panel(parent, 0, 1.9, front - side * 1.04, 3.65, 3.45, 0.18, '#080b0b');
  panel(parent, 0, 3.75, front - side * 1.14, 7.6, 1.2, 0.34, '#101213');
  faceSign(parent, 'Cavern', 'PUB', 0, 3.8, front - side * 1.34, 7.25, 1.05, side, '#111313', '#f4cb36', '#e63831');
  // Tall narrow vertical blade signs on either side of the doorway.
  for (const x of [-4.05, 4.05]) {
    panel(parent, x, 2.25, front - side * 1.22, 0.55, 3.45, 0.22, '#080b0b');
    faceSign(parent, 'CAVERN', 'PUB', x, 2.25, front - side * 1.36, 0.42, 2.95, side, '#090c0d', '#f2c52f', '#e53c31').rotation.z = Math.PI / 2;
  }
  // The small upstairs/downstairs live-music poster is mounted above the lintel.
  panel(parent, 0, 5.7, front - side * 1.06, 3.1, 1.25, 0.12, '#171a19');
  faceSign(parent, 'THE CAVERN PUB', 'DOWNSTAIRS', 0, 5.7, front - side * 1.18, 2.85, 1.02, side, '#171a19', '#f2e4c5', '#bb8e51');
  // Scuffed brick courses and red stone footings.
  for (const x of [-4.55, 4.55]) panel(parent, x, 0.22, front - side * 1.0, 0.9, 0.38, 0.48, '#6b3933');
}

function addFlaresWall(parent: THREE.Group, width: number, front: number, side: number) {
  // The supplied photo shows Festival Food & Drink beside a narrow Wall of Fame pier.
  // Left bay: large restaurant glazing and the long white fascia.
  panel(parent, -width * 0.31, 3.0, front - side * 0.72, width * 0.62, 5.6, 0.48, '#171c1d');
  addWindow(parent, -width * 0.31, 2.75, front - side * 1.02, width * 0.58, 4.45, side, true);
  panel(parent, -width * 0.31, 5.9, front - side * 1.18, width * 0.72, 1.05, 0.3, '#e9e7df');
  faceSign(parent, 'FESTIVAL', 'FOOD & DRINK', -width * 0.31, 5.9, front - side * 1.35, width * 0.68, 0.84, side, '#e9e7df', '#a52d3a', '#222222');
  // Central dark masonry pier carries the actual Liverpool's Wall of Fame.
  panel(parent, width * 0.22, 3.55, front - side * 0.82, width * 0.17, 7.0, 0.62, '#202526');
  panel(parent, width * 0.17, 5.8, front - side * 1.18, width * 0.2, 2.0, 0.12, '#182022');
  faceSign(parent, "LIVERPOOL'S", 'WALL OF FAME', width * 0.22, 6.05, front - side * 1.3, width * 0.19, 1.05, side, '#182022', '#e5d1a0', '#a9894e');
  // Gold commemorative discs in four narrow columns, individually mounted on the pier.
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 4; col++) {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.075, 28), new THREE.MeshStandardMaterial({ color: '#b99a5e', metalness: 0.82, roughness: 0.28 }));
      disc.rotation.x = Math.PI / 2;
      disc.position.set(width * 0.085 + (col - 1.5) * 0.38, 5.0 - row * 0.57, front - side * 1.3);
      parent.add(disc);
      const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.08, 16), material('#e2c27c', 0.35, 0.72));
      boss.rotation.x = Math.PI / 2; boss.position.copy(disc.position); boss.position.z -= side * 0.055; parent.add(boss);
    }
  }
  // Right bay: glass entrance with a red OPEN neon and a projecting grey canopy.
  panel(parent, width * 0.34, 2.75, front - side * 0.72, width * 0.26, 5.0, 0.42, '#1d2425');
  addWindow(parent, width * 0.34, 2.45, front - side * 1.02, width * 0.24, 4.35, side, true);
  panel(parent, width * 0.34, 5.35, front - side * 1.28, width * 0.28, 0.85, 1.05, '#77817d');
  addNeon(parent, 'OPEN', width * 0.34, 4.0, front - side * 1.36, side, '#ff3154');
  // Restaurant menu board and rope queue details at pedestrian level.
  panel(parent, -width * 0.31, 1.35, front - side * 1.24, 1.55, 1.55, 0.12, '#8d3d31');
  faceSign(parent, 'MENU', 'FOOD & DRINK', -width * 0.31, 1.35, front - side * 1.34, 1.38, 1.35, side, '#1c4c3d', '#f4e8d0', '#c8a35d');
  for (const x of [-width * 0.43, -width * 0.18, width * 0.48, width * 0.65]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.95, 12), material('#c4c7c4', 0.28, 0.82));
    post.position.set(x, 0.48, front - side * 1.55); parent.add(post);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.08, 20), material('#aeb3b0', 0.3, 0.8));
    base.position.set(x, 0.06, front - side * 1.55); parent.add(base);
  }
  // Black timber cross-bracing and climbing greenery visible over the restaurant.
  for (const x of [-width * 0.47, width * 0.47]) {
    const beam = panel(parent, x, 7.0, front - side * 0.94, 0.16, 6.0, 0.2, '#111718');
    beam.rotation.z = x < 0 ? 0.55 : -0.55;
  }
  for (let i = 0; i < 18; i++) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.16 + (i % 3) * 0.035, 8, 6), material('#315b38', 0.95));
    leaf.scale.set(1.3, 0.55, 0.8);
    leaf.position.set(-width * 0.48 + i * (width * 0.96 / 17), 7.45 + Math.sin(i * 1.7) * 0.2, front - side * 1.22);
    parent.add(leaf);
  }
}

export function applyReferenceFacade(parent: THREE.Group, spec: FacadeSpec, front: number) {
  switch (spec.id) {
    case 'cavern': addArchedCavern(parent, spec.width, front, spec.side); break;
    case 'sgt-peppers': addSgtPeppers(parent, spec.width, front, spec.side); break;
    case 'beatles-gift-shop-entry':
    case 'beatles-gift-shop-corner':
    case 'beatles-gift-shop-end': addBeatlesShop(parent, spec.width, front, spec.side); break;
    case 'cavern-pub': addCavernPub(parent, front, spec.side); break;
    case 'flares': addFlaresWall(parent, spec.width, front, spec.side); break;
    default: return false;
  }
  return true;
}
