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
  const archShape = new THREE.Shape();
  archShape.moveTo(-2.55, 0); archShape.lineTo(-2.55, 2.8);
  archShape.quadraticCurveTo(-2.55, 5.0, 0, 5.0);
  archShape.quadraticCurveTo(2.55, 5.0, 2.55, 2.8);
  archShape.lineTo(2.55, 0); archShape.closePath();
  const arch = new THREE.Mesh(new THREE.ExtrudeGeometry(archShape, { depth: 0.34, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: 0.08, bevelThickness: 0.08 }), material('#9b4637'));
  arch.position.set(0, 0.45, front - side * 0.55);
  if (side > 0) arch.rotation.y = Math.PI;
  arch.castShadow = true; parent.add(arch);
  const insetShape = new THREE.Shape();
  insetShape.moveTo(-2.12, 0); insetShape.lineTo(-2.12, 2.55);
  insetShape.quadraticCurveTo(-2.12, 4.52, 0, 4.52);
  insetShape.quadraticCurveTo(2.12, 4.52, 2.12, 2.55);
  insetShape.lineTo(2.12, 0); insetShape.closePath();
  const inset = new THREE.Mesh(new THREE.ShapeGeometry(insetShape), material('#311d1d'));
  inset.position.set(0, 0.63, front - side * 0.94);
  if (side > 0) inset.rotation.y = Math.PI;
  parent.add(inset);
  panel(parent, 0, 1.65, front - side * 1.02, 3.55, 2.5, 0.12, '#090d0e');
  faceSign(parent, 'THE CAVERN', 'CLUB', 0, 3.25, front - side * 1.11, 3.7, 1.35, side, '#501b1c', '#ff4b54', '#f1b8a0');
  addNeon(parent, 'THE CAVERN', 0, 4.0, front - side * 1.18, side, '#ff3548');
  for (const x of [-2.75, 2.75]) {
    panel(parent, x, 1.95, front - side * 1.04, 0.42, 3.25, 0.24, '#090b0c');
    faceSign(parent, 'THE CAVERN', 'CLUB', x, 1.95, front - side * 1.19, 0.35, 2.75, side, '#080b0c', '#f1e7d4', '#f1e7d4').rotation.z = Math.PI / 2;
  }
  addWindow(parent, -width * 0.34, 2.1, front - side * 0.72, Math.max(1.2, width * 0.22), 3.0, side, true);
}

function addSgtPeppers(parent: THREE.Group, width: number, front: number, side: number) {
  panel(parent, 0, 2.05, front - side * 0.72, width - 0.55, 3.65, 0.42, '#080a0b');
  addWindow(parent, -width * 0.34, 2.1, front - side * 0.98, 1.45, 2.8, side, false);
  addWindow(parent, width * 0.34, 2.1, front - side * 0.98, 1.45, 2.8, side, false);
  panel(parent, 0, 4.35, front - side * 1.02, width - 0.3, 0.17, 0.34, '#101213');
  faceSign(parent, 'SGT PEPPERS', 'LIVE MUSIC', 0, 4.92, front - side * 1.14, width - 0.6, 1.15, side, '#080a0b', '#e52e3d', '#d8c5a1');
  const awningMat = material('#f1e9d7');
  for (const x of [-width * 0.29, 0, width * 0.29]) {
    panel(parent, x, 3.58, front - side * 1.16, width * 0.29, 0.16, 1.05, '#f0e7d6', awningMat);
    faceSign(parent, 'SGT PEPPERS', '', x, 3.58, front - side * 1.7, width * 0.27, 0.32, side, '#f0e7d6', '#171717', '#f0e7d6');
  }
  panel(parent, 0, 1.7, front - side * 1.05, 1.1, 2.65, 0.18, '#151515');
  panel(parent, 0.48, 1.45, front - side * 1.18, 0.055, 2.0, 0.06, '#bda77e');
}

function addBeatlesShop(parent: THREE.Group, width: number, front: number, side: number) {
  panel(parent, 0, 2.05, front - side * 0.74, width - 0.35, 3.9, 0.48, '#b7a78c');
  panel(parent, 0, 2.0, front - side * 1.02, width - 0.8, 3.5, 0.08, '#eee4d2');
  addWindow(parent, -width * 0.34, 2.05, front - side * 1.12, 1.55, 3.15, side, true);
  addWindow(parent, width * 0.34, 2.05, front - side * 1.12, 1.55, 3.15, side, true);
  panel(parent, 0, 1.85, front - side * 1.28, 1.9, 2.9, 0.16, '#172020');
  faceSign(parent, 'THE BEATLES SHOP', 'MATHEW STREET · LIVERPOOL', 0, 4.12, front - side * 1.28, Math.min(width - 0.8, 5.6), 1.05, side, '#777664', '#fff5df', '#d9c9a9');
  // Four small sculpted busts above the shop sign, echoing the reference sculpture.
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.68;
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), material('#8c897e', 0.9));
    torso.scale.set(0.9, 1.1, 0.55); torso.position.set(x, 5.05, front - side * 1.25); parent.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), material('#b6ad9b', 0.88));
    head.position.set(x, 5.55 + (i % 2) * 0.08, front - side * 1.29); parent.add(head);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), material('#403b34'));
    hair.scale.y = 0.55; hair.position.set(x, 5.68 + (i % 2) * 0.08, front - side * 1.31); parent.add(hair);
  }
}

function addCavernPub(parent: THREE.Group, front: number, side: number) {
  panel(parent, 0, 2.0, front - side * 0.75, 8.8, 3.8, 0.42, '#101314');
  panel(parent, 0, 2.0, front - side * 1.02, 3.0, 3.2, 0.08, '#070a0a');
  faceSign(parent, 'Cavern', 'PUB', 0, 4.35, front - side * 1.15, 7.6, 1.25, side, '#111313', '#f1c72e', '#e63b34');
  for (const x of [-4.1, 4.1]) {
    panel(parent, x, 2.0, front - side * 1.12, 0.48, 3.3, 0.18, '#090c0d');
    faceSign(parent, 'CAVERN', 'PUB', x, 2.0, front - side * 1.25, 0.42, 2.9, side, '#090c0d', '#f0c72e', '#e83d31').rotation.z = Math.PI / 2;
  }
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.2), labelTexture('LIVE MUSIC', 'DOWNSTAIRS', '#202426', '#f3dfad', '#c63a32'));
  poster.position.set(-3.4, 2.25, front - side * 1.22); if (side > 0) poster.rotation.y = Math.PI; parent.add(poster);
}

function addFlaresWall(parent: THREE.Group, width: number, front: number, side: number) {
  panel(parent, 0, 3.15, front - side * 0.72, width - 0.3, 6.2, 0.4, '#171c1d');
  addWindow(parent, -width * 0.34, 3.0, front - side * 0.99, 3.0, 5.25, side, true);
  addWindow(parent, width * 0.34, 3.0, front - side * 0.99, 3.0, 5.25, side, true);
  panel(parent, 0, 3.25, front - side * 1.02, 2.35, 6.0, 0.24, '#111516');
  faceSign(parent, "LIVERPOOL'S", 'WALL OF FAME', 0, 5.65, front - side * 1.18, 2.15, 0.85, side, '#182022', '#e5d1a0', '#a9894e');
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 3; col++) {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.07, 28), new THREE.MeshStandardMaterial({ color: '#b99a5e', metalness: 0.82, roughness: 0.28 }));
      disc.rotation.x = Math.PI / 2;
      disc.position.set((col - 1) * 0.66, 4.85 - row * 0.66, front - side * 1.25);
      parent.add(disc);
      const center = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.075, 18), material('#e0c17c', 0.35, 0.7));
      center.rotation.x = Math.PI / 2; center.position.copy(disc.position); center.position.z -= side * 0.05; parent.add(center);
    }
  }
  panel(parent, 0, 1.45, front - side * 1.18, 1.85, 1.45, 0.14, '#8e3b2e');
  faceSign(parent, 'MENU', 'FOOD & DRINK', 0, 1.45, front - side * 1.28, 1.72, 1.3, side, '#1c4c3d', '#f4e8d0', '#c8a35d');
  faceSign(parent, 'FESTIVAL', 'FOOD & DRINK', -width * 0.34, 6.15, front - side * 1.18, 3.5, 0.9, side, '#e9e5dc', '#b52c3a', '#222222');
  addNeon(parent, 'OPEN', width * 0.34, 3.95, front - side * 1.2, side, '#ff3154');
  // Tall black timber cross-bracing and climbing greenery.
  for (const x of [-width * 0.48, width * 0.48]) {
    const beam = panel(parent, x, 6.2, front - side * 0.9, 0.16, 7.0, 0.2, '#111718');
    beam.rotation.z = x < 0 ? 0.55 : -0.55;
  }
  for (let i = 0; i < 14; i++) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.18 + (i % 3) * 0.04, 8, 6), material('#315b38', 0.95));
    leaf.scale.set(1.3, 0.55, 0.8);
    leaf.position.set(-width * 0.48 + i * (width * 0.96 / 13), 7.35 + Math.sin(i * 1.7) * 0.2, front - side * 1.15);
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
