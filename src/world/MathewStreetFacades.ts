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
  // Reference-matched reconstruction of the current Cavern Club entrance:
  // brick surround, recessed black doorway, red/yellow arched neon fascia,
  // and the distinctive black vertical signboards on both jambs.
  const face = front - side * 0.72;
  const brick = material('#8d4031', 0.94);
  const brickDark = material('#60352d', 0.96);
  const black = material('#080b0d', 0.92);
  const red = material('#e43b3e', 0.34, 0.24);
  const yellow = material('#f2c34e', 0.3, 0.3);

  // Brick piers are part of the masonry portal, not floating display panels.
  for (const x of [-2.72, 2.72]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.58, 5.25, 0.72), brick);
    pier.position.set(x, 2.63, face);
    pier.castShadow = true;
    pier.receiveShadow = true;
    parent.add(pier);
    for (let row = 0; row < 9; row++) {
      const course = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.035, 0.74), brickDark);
      course.position.set(x, 0.42 + row * 0.56, face - side * 0.37);
      parent.add(course);
    }
  }

  // Dark arched recess reads as an actual cellar opening.
  const opening = new THREE.Shape();
  opening.moveTo(-2.35, 0); opening.lineTo(-2.35, 2.72);
  opening.quadraticCurveTo(-2.35, 4.72, 0, 4.72);
  opening.quadraticCurveTo(2.35, 4.72, 2.35, 2.72);
  opening.lineTo(2.35, 0); opening.closePath();
  const recess = new THREE.Mesh(new THREE.ShapeGeometry(opening), black);
  recess.position.set(0, 0.28, front - side * 1.08);
  if (side > 0) recess.rotation.y = Math.PI;
  parent.add(recess);

  // Inner red-lit brick passage behind the open entrance doors.
  const innerGlow = new THREE.Mesh(new THREE.PlaneGeometry(3.45, 2.55),
    new THREE.MeshBasicMaterial({ color: '#5b171b', side: THREE.DoubleSide }));
  innerGlow.position.set(0, 1.58, front - side * 0.96);
  if (side > 0) innerGlow.rotation.y = Math.PI;
  parent.add(innerGlow);

  for (const x of [-0.92, 0.92]) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.48, 2.95, 0.14), black);
    door.position.set(x, 1.52, front - side * 1.22);
    door.castShadow = true;
    parent.add(door);
    const inset = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.68, 0.035), material('#171b1d'));
    inset.position.set(x, 1.54, front - side * 1.31);
    parent.add(inset);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.32, 0.045), yellow);
    handle.position.set(x + (x < 0 ? 0.48 : -0.48), 1.42, front - side * 1.36);
    parent.add(handle);
  }

  // Arched signboard: a solid burgundy plaque with a yellow outer trim and
  // bright red lettering, matching the photographed Cavern Club entrance.
  const signShape = new THREE.Shape();
  signShape.moveTo(-2.58, 0); signShape.lineTo(-2.58, 0.52);
  signShape.quadraticCurveTo(-2.58, 2.2, 0, 2.2);
  signShape.quadraticCurveTo(2.58, 2.2, 2.58, 0.52);
  signShape.lineTo(2.58, 0); signShape.closePath();
  const sign = new THREE.Mesh(new THREE.ExtrudeGeometry(signShape, {
    depth: 0.16, bevelEnabled: true, bevelSegments: 2, steps: 1,
    bevelSize: 0.055, bevelThickness: 0.045
  }), material('#351719', 0.72));
  sign.position.set(0, 3.68, front - side * 1.35);
  if (side > 0) sign.rotation.y = Math.PI;
  sign.castShadow = true;
  parent.add(sign);

  const trim = new THREE.Mesh(new THREE.TorusGeometry(2.42, 0.055, 8, 48, Math.PI),
    yellow);
  trim.position.set(0, 4.25, front - side * 1.55);
  trim.rotation.z = Math.PI;
  if (side > 0) trim.rotation.y = Math.PI;
  parent.add(trim);
  faceSign(parent, 'THE CAVERN', 'CLUB', 0, 4.68, front - side * 1.57,
    4.5, 1.05, side, '#351719', '#f5c64d', '#f04443');

  // Tall black enamel side panels with vertical cream lettering.
  for (const x of [-2.62, 2.62]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.48, 3.35, 0.2), black);
    post.position.set(x, 2.28, front - side * 1.48);
    parent.add(post);
    faceSign(parent, 'THE CAVERN', 'CLUB', x, 2.28, front - side * 1.61,
      0.36, 3.05, side, '#080b0d', '#f4ead8', '#080b0d').rotation.z = Math.PI / 2;
  }

  // Red-brown brick header and threshold complete the continuous façade.
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.85, 0.42, 0.72), brick);
  lintel.position.set(0, 5.22, face);
  lintel.castShadow = true;
  parent.add(lintel);
  const threshold = new THREE.Mesh(new THREE.BoxGeometry(4.55, 0.09, 0.3), yellow);
  threshold.position.set(0, 0.06, front - side * 1.46);
  parent.add(threshold);
}

function addSgtPeppers(parent: THREE.Group, width: number, front: number, side: number) {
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

function addHardDaysNightShop(parent: THREE.Group, width: number, front: number, side: number) {
  // The reference shows a richly decorated shopfront with three coloured columns,
  // stone plinths/capitals, Beatles display windows and a recessed arched entrance.
  const columnX = [-width * 0.34, 0, width * 0.34];
  const colors = ['#2d7770', '#a52c69', '#4c8ca4'];
  for (let i = 0; i < columnX.length; i++) {
    const x = columnX[i];
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.23, 3.75, 12), material(colors[i], 0.62));
    column.position.set(x, 2.0, front - side * 0.72);
    column.castShadow = true;
    parent.add(column);
    panel(parent, x, 0.18, front - side * 0.76, 0.72, 0.32, 0.72, '#5a5146');
    panel(parent, x, 4.02, front - side * 0.76, 0.72, 0.28, 0.72, '#c6b89d');
    const capital = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.22, 0.9), material('#c8b99b'));
    capital.position.set(x, 4.17, front - side * 0.76);
    parent.add(capital);
  }
  addWindow(parent, -width * 0.34, 2.05, front - side * 1.02, Math.max(1.4, width * 0.22), 2.8, side, true);
  addWindow(parent, width * 0.34, 2.05, front - side * 1.02, Math.max(1.4, width * 0.22), 2.8, side, true);
  // Recessed arched central doorway.
  const arch = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.12, 8, 24, Math.PI), material('#d2c4a8'));
  arch.position.set(0, 2.55, front - side * 1.05);
  arch.rotation.z = Math.PI;
  if (side > 0) arch.rotation.y = Math.PI;
  parent.add(arch);
  panel(parent, 0, 1.18, front - side * 0.92, 1.62, 2.2, 0.16, '#171b1b');
  faceSign(parent, 'HARD DAYS NIGHT', 'THE BEATLES SHOP', 0, 4.78, front - side * 1.0, Math.min(width - 0.5, 7.8), 0.82, side, '#293b3c', '#f0dfbd', '#d2b47c');
}


function addCavernPub(parent: THREE.Group, front: number, side: number) {
  // The pub's exterior wall doubles as the Cavern Wall of Fame beside Lennon.
  panel(parent, -2.15, 3.12, front - side * 1.02, 6.1, 5.65, 0.22, '#754b3b');
  panel(parent, -2.15, 5.55, front - side * 1.18, 5.7, 0.68, 0.12, '#242522');
  faceSign(parent, 'CAVERN WALL', 'OF FAME', -2.15, 5.55, front - side * 1.28, 5.45, 0.52, side, '#242522', '#ead9b8', '#b89b68');
  const names = [
    'THE BEATLES', 'THE SEARCHERS', 'THE BIG THREE', 'THE MERSEYBEATS', 'THE UNDERTAKERS',
    'THE ROLLING STONES', 'THE WHO', 'QUEEN', 'THE HOLLIES', 'THE REMO FOUR',
    'THE MOJOS', 'THE DENNISONS', 'THE FABLES', 'THE OUTCASTS', 'THE PACEMAKERS',
    'THE ROADRUNNERS', 'THE MERSEY SOUND', 'ADELE', 'ELTON JOHN', 'CILLA BLACK'
  ];
  names.forEach((name, index) => {
    const col = index % 4;
    const row = Math.floor(index / 4);
    faceSign(parent, name, '', -4.25 + col * 1.42, 4.68 - row * 0.78,
      front - side * 1.30, 1.30, 0.34, side, '#815543', '#ead8b8', '#815543');
  });

  // Pub entrance and fascia sit to the right, leaving the memorial wall visible.
  panel(parent, 2.75, 2.0, front - side * 1.02, 2.75, 3.35, 0.10, '#080b0c');
  panel(parent, 2.75, 4.62, front - side * 1.14, 4.25, 0.9, 0.24, '#171918');
  faceSign(parent, 'CAVERN', 'PUB', 2.75, 4.62, front - side * 1.28, 4.0, 0.68, side, '#171918', '#f1c72e', '#e63b34');
  panel(parent, 2.75, 1.68, front - side * 1.22, 1.25, 2.75, 0.12, '#141918');
  panel(parent, 3.28, 1.68, front - side * 1.34, 0.055, 2.5, 0.06, '#c5a36b');
}

function addFlaresWall(parent: THREE.Group, width: number, front: number, side: number) {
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


function addFlanagansApple(parent: THREE.Group, width: number, front: number, side: number) {
  // Grey painted lower frontage, oversized weathered lettering and black shutters.
  panel(parent, 0, 5.42, front - side * 1.08, width - 0.2, 1.22, 0.22, '#85847c');
  faceSign(parent, "FLANAGAN'S", 'IRISH BAR · MATHEW STREET', 0, 5.42, front - side * 1.22, width - 0.45, 1.02, side, '#85847c', '#484943', '#77756d');
  for (const x of [-width * 0.29, width * 0.29]) {
    addWindow(parent, x, 2.45, front - side * 1.04, width * 0.27, 3.35, side, true);
    panel(parent, x - width * 0.17, 2.5, front - side * 1.28, 0.72, 3.75, 0.16, '#171a19');
    panel(parent, x + width * 0.17, 2.5, front - side * 1.28, 0.72, 3.75, 0.16, '#171a19');
    panel(parent, x, 4.2, front - side * 1.31, width * 0.29, 0.12, 0.2, '#c1b7a5');
    panel(parent, x, 0.7, front - side * 1.31, width * 0.29, 0.18, 0.22, '#a59c8b');
  }
  panel(parent, 0, 1.72, front - side * 1.24, 1.45, 2.85, 0.18, '#111514');
  panel(parent, -0.83, 1.75, front - side * 1.34, 0.12, 3.05, 0.24, '#c9c3b5');
  panel(parent, 0.83, 1.75, front - side * 1.34, 0.12, 3.05, 0.24, '#c9c3b5');
  panel(parent, 0, 0.24, front - side * 1.38, 1.8, 0.22, 0.48, '#4b4943');
  // Commemorative bust in a small recessed niche, matching the supplied photo.
  panel(parent, width * 0.39, 3.9, front - side * 1.22, 1.15, 2.0, 0.18, '#555954');
  const bust = new THREE.Group();
  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.43, 18, 14), material('#aaa99a', 0.95));
  shoulders.scale.set(1.35, 0.82, 0.62); shoulders.position.y = -0.28; bust.add(shoulders);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 14), material('#c0b9a7', 0.94));
  head.scale.set(0.82, 1.18, 0.78); head.position.y = 0.25; bust.add(head);
  bust.position.set(width * 0.39, 4.0, front - side * 1.36); parent.add(bust);
  faceSign(parent, 'LIVERPOOL', 'WALL OF FAME', width * 0.39, 3.15, front - side * 1.35, 0.98, 0.42, side, '#777873', '#d3c7a7', '#9a8b6c');
  // The floor above the pub is painted off-white, with tall divided sash windows.
  panel(parent, 0, 9.15, front - side * 0.72, width - 0.25, 3.15, 0.42, '#e3dfd2');
  for (const x of [-width * 0.25, width * 0.25]) {
    addWindow(parent, x, 9.12, front - side * 1.0, 2.05, 2.55, side, false);
    panel(parent, x, 10.52, front - side * 1.14, 2.25, 0.18, 0.24, '#d0c8b7');
    panel(parent, x, 7.72, front - side * 1.14, 2.28, 0.18, 0.24, '#c6bca9');
  }
  for (const x of [-width * 0.43, width * 0.43]) {
    const lamp = panel(parent, x, 6.35, front - side * 1.05, 0.18, 0.12, 0.65, '#242827');
    lamp.rotation.x = -0.22;
  }
}

function addRemeniss(parent: THREE.Group, width: number, front: number, side: number) {
  // Victorian brick frontage, dark glazed bays and a central timber entrance.
  for (const x of [-width * 0.34, width * 0.34]) {
    addWindow(parent, x, 2.45, front - side * 1.04, width * 0.28, 3.35, side, false);
    panel(parent, x, 4.2, front - side * 1.18, width * 0.3, 0.18, 0.3, '#242827');
    panel(parent, x, 0.72, front - side * 1.18, width * 0.3, 0.2, 0.32, '#292b28');
  }
  panel(parent, 0, 1.82, front - side * 0.96, 2.55, 3.45, 0.34, '#b39b78');
  panel(parent, 0, 1.82, front - side * 1.16, 1.82, 3.05, 0.16, '#111514');
  panel(parent, -1.08, 1.82, front - side * 1.24, 0.16, 3.35, 0.24, '#d1b994');
  panel(parent, 1.08, 1.82, front - side * 1.24, 0.16, 3.35, 0.24, '#d1b994');
  panel(parent, -0.95, 1.85, front - side * 1.22, 0.16, 3.3, 0.3, '#b18c61');
  panel(parent, 0.95, 1.85, front - side * 1.22, 0.16, 3.3, 0.3, '#b18c61');
  panel(parent, 0, 3.98, front - side * 1.2, Math.min(width - 1.2, 7.8), 1.0, 0.28, '#242522');
  faceSign(parent, 'REMENISS', "90'S BAR", 0, 3.98, front - side * 1.36, Math.min(width - 1.5, 7.4), 0.78, side, '#242522', '#d8c5a0', '#a88b5c');
  panel(parent, 0, 0.2, front - side * 1.28, 2.0, 0.2, 0.58, '#b58b58');
  for (const x of [-width * 0.46, width * 0.46]) panel(parent, x, 2.7, front - side * 0.98, 0.13, 5.2, 0.2, '#302e29');
}


function addBeatlesMuseum(parent: THREE.Group, width: number, front: number, side: number) {
  // Current street reference: red portal, white museum lettering, dark recessed
  // stair entrance and vertical red panels carrying the Beatles' first names.
  const portalWidth = Math.min(width - 0.4, 7.2);
  panel(parent, 0, 2.18, front - side * 0.98, portalWidth, 4.15, 0.28, '#a82024');
  panel(parent, 0, 4.18, front - side * 1.18, portalWidth - 0.25, 0.88, 0.12, '#f0e6d5');
  faceSign(parent, 'BEATLES MUSEUM', 'A UNIQUE AND AUTHENTIC COLLECTION', 0, 4.18, front - side * 1.29, portalWidth - 0.48, 0.64, side, '#f1e7d7', '#a82024', '#a82024');
  panel(parent, 0, 1.76, front - side * 1.22, 3.1, 3.45, 0.13, '#090b0c');
  for (let step = 0; step < 4; step++) {
    panel(parent, 0, 0.18 + step * 0.28, front - side * (1.31 + step * 0.025), 2.7, 0.10, 0.20, '#aaa49a');
  }
  for (const x of [-width * 0.30, -width * 0.12]) {
    addWindow(parent, x, 4.45, front - side * 0.94, 1.5, 2.9, side, false);
  }
  const names = ['PETE', 'JOHN', 'PAUL', 'GEORGE'];
  names.forEach((name, index) => {
    const x = width * 0.36 + (index - 1.5) * 0.52;
    const y = 2.15;
    const z = front - side * (1.23 + index * 0.015);
    panel(parent, x, y, z, 0.48, 3.45, 0.14, '#b51f27');
    faceSign(parent, name, '', x, y, z - side * 0.09, 0.42, 3.2, side, '#b51f27', '#f4e7d7', '#b51f27').rotation.z = Math.PI / 2;
  });
  panel(parent, 0, 6.15, front - side * 0.82, width + 0.2, 0.22, 0.3, '#c2b59d');
}


function addWallOfFame(parent: THREE.Group, width: number, front: number, side: number) {
  // The Liverpool Wall of Fame commemorates 54 Liverpool artists with UK No. 1 hits.
  // Keep it distinct from the Cavern Wall of Fame beside the Lennon statue.
  panel(parent, 0, 3.35, front - side * 0.94, width - 0.35, 5.8, 0.18, '#754b3b');
  panel(parent, 0, 6.12, front - side * 1.08, width - 0.7, 0.62, 0.12, '#272725');
  faceSign(parent, 'LIVERPOOL', 'WALL OF FAME · 54 NUMBER ONE HITS', 0, 6.12,
    front - side * 1.17, width - 0.9, 0.48, side, '#242522', '#e7d6b5', '#b89b68');
  const names = [
    'THE BEATLES','JOHN LENNON','PAUL McCARTNEY','GEORGE HARRISON','RINGO STARR',
    'CILLA BLACK','GERRY & PACEMAKERS','THE SEARCHERS','BILLY FURY','FRANKIE VAUGHAN',
    'THE SWINGING BLUE JEANS','THE MERSEYBEATS','THE FOURMOST','THE HOLLIES','ELVIS COSTELLO',
    'THE REAL THING','ECHO & THE BUNNYMEN','FRANKIE GOES TO HOLLYWOOD','DEACON BLUE','SONIA',
    'ATOMIC KITTEN','MEL C','LIVERPOOL EXPRESS','THE FARM','THE LA’S',
    'THE TEARDROP EXPLODES','ORIGINAL MIRRORS','THE MOJOS','THE BIG THREE','THE DENNISONS',
    'THE REMO FOUR','THE UNDERTAKERS','THE FABLES','THE ROADRUNNERS','THE MERSEY SOUND',
    'THE CHANTS','THE HIDEAWAYS','THE RIGOR MORTIS','THE KIRKBYS','THE BREAKAWAYS',
    'THE KOOBAS','THE RAVENS','THE TONY JACKSON GROUP','THE TONY SHERIDAN BAND',
    'BILLY J KRAMER','MICHAEL HOLLIDAY','LITA ROZA','ELTON JOHN','ADELE',
    'THE CRESCENDOS','THE VERNONS GIRLS','THE FOURMOST','THE SPENCER DAVIS GROUP','THE DOMINOES'
  ];
  const plaqueMaterial = material('#9b8059', 0.58, 0.52);
  names.forEach((name, index) => {
    const col = index % 6;
    const row = Math.floor(index / 6);
    const x = (col - 2.5) * 1.28;
    const y = 5.32 - row * 0.52;
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.34, 0.055), plaqueMaterial);
    plaque.position.set(x, y, front - side * 1.20);
    parent.add(plaque);
    const engraving = faceSign(parent, name, '', x, y, front - side * 1.24,
      1.08, 0.22, side, '#9b8059', '#30281e', '#9b8059');
    engraving.material.roughness = 0.95;
  });
  panel(parent, 0, 0.18, front - side * 0.98, width - 0.2, 0.32, 0.34, '#4a4038');
}

function addGrapes(parent: THREE.Group, width: number, front: number, side: number) {
  // The Grapes is a compact traditional pub: dark green fascia, timber framing,
  // small-paned windows and a recessed central doorway.
  panel(parent, 0, 4.18, front - side * 1.02, width - 0.45, 0.92, 0.42, '#233f32');
  panel(parent, 0, 3.62, front - side * 1.18, width - 0.65, 0.16, 0.95, '#183629');
  faceSign(parent, 'THE GRAPES', 'A LIVERPOOL PUB', 0, 4.18, front - side * 1.18, width - 0.62, 0.68, side, '#254532', '#efe3c8', '#c8a86d');
  for (const x of [-width * 0.31, width * 0.31]) {
    addWindow(parent, x, 2.0, front - side * 1.02, width * 0.25, 2.7, side, true);
    panel(parent, x, 2.0, front - side * 1.24, 0.10, 2.8, 0.16, '#302820');
    panel(parent, x - width * 0.125, 2.0, front - side * 1.24, 0.08, 2.8, 0.16, '#302820');
    panel(parent, x + width * 0.125, 2.0, front - side * 1.24, 0.08, 2.8, 0.16, '#302820');
  }
  panel(parent, 0, 1.7, front - side * 1.28, 1.45, 2.65, 0.16, '#171b19');
  panel(parent, 0.57, 1.7, front - side * 1.38, 0.055, 2.4, 0.06, '#c5a36b');
  for (const x of [-width * 0.34, 0, width * 0.34]) {
    const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.38, 0.22), material('#d0a45f', 0.42, 0.62));
    lantern.position.set(x, 3.45, front - side * 1.34);
    parent.add(lantern);
  }
  for (const x of [-width * 0.46, width * 0.46]) {
    panel(parent, x, 2.35, front - side * 0.96, 0.16, 4.3, 0.2, '#302820');
  }
}

function addCavernRestaurant(parent: THREE.Group, width: number, front: number, side: number) {
  // Restaurant frontage: broad dark glazed bays, stone surrounds and a restrained sign.
  for (const x of [-width * 0.3, width * 0.3]) {
    addWindow(parent, x, 2.25, front - side * 1.0, width * 0.28, 3.2, side, true);
  }
  panel(parent, 0, 4.42, front - side * 1.05, width - 0.5, 0.72, 0.25, '#5a2824');
  faceSign(parent, 'CAVERN', 'RESTAURANT', 0, 4.42, front - side * 1.18, width - 0.7, 0.52, side, '#5a2824', '#f0dfbd', '#d0b27a');
  panel(parent, 0, 1.65, front - side * 1.22, 1.35, 2.55, 0.16, '#171b1b');
}

export function applyReferenceFacade(parent: THREE.Group, spec: FacadeSpec, front: number) {
  switch (spec.id) {
    case 'cavern': addArchedCavern(parent, spec.width, front, spec.side); break;
    case 'hard-days-night-shop': addHardDaysNightShop(parent, spec.width, front, spec.side); break;
    case 'wall-of-fame': addWallOfFame(parent, spec.width, front, spec.side); break;
    case 'grapes': addGrapes(parent, spec.width, front, spec.side); break;
    case 'cavern-restaurant': addCavernRestaurant(parent, spec.width, front, spec.side); break;
    case 'sgt-peppers': addSgtPeppers(parent, spec.width, front, spec.side); break;
    case 'beatles-gift-shop-entry':
    case 'beatles-gift-shop-corner':
    case 'beatles-gift-shop-end': addBeatlesShop(parent, spec.width, front, spec.side); break;
    case 'cavern-pub': addCavernPub(parent, front, spec.side); break;
    case 'flares': addFlaresWall(parent, spec.width, front, spec.side); break;
    case 'flanagans-apple': addFlanagansApple(parent, spec.width, front, spec.side); break;
    case 'remeniss': addRemeniss(parent, spec.width, front, spec.side); break;
    case 'beatles-museum': addBeatlesMuseum(parent, spec.width, front, spec.side); break;
    default: return false;
  }
  return true;
}
