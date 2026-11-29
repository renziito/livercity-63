import * as THREE from 'three';
import type { LocationInfo } from '../data/locations';

const mat = (color: string, roughness = 0.9, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading: true });

function box(parent: THREE.Group, x: number, y: number, z: number, w: number, h: number, d: number, color: string, roughness = 0.9) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, roughness));
  mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}
function cylinder(parent: THREE.Group, x: number, y: number, z: number, rt: number, rb: number, h: number, color: string, sides = 10) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, sides), mat(color));
  mesh.position.set(x,y,z); mesh.castShadow = true; parent.add(mesh); return mesh;
}
function windowBox(parent: THREE.Group, x: number, y: number, z: number, w: number, h: number, color = '#263c40') {
  box(parent,x,y,z,w+0.18,h+0.18,0.18,'#d0c1a5');
  box(parent,x,y,z-0.105,w,h,0.035,color);
  box(parent,x,y,z-0.14,0.055,h,0.06,'#d0c1a5');
  box(parent,x,y,z-0.14,w,0.055,0.06,'#d0c1a5');
  box(parent,x,y,z-0.14,0.045,h,0.06,'#d0c1a5');
}
function plaque(parent: THREE.Group, text: string, x: number, y: number, z: number, width = 2.4) {
  box(parent,x,y,z,width,0.42,0.1,'#203c38');
  const canvas=document.createElement('canvas'); canvas.width=800; canvas.height=140;
  const ctx=canvas.getContext('2d')!; ctx.fillStyle='#203c38'; ctx.fillRect(0,0,800,140);
  ctx.strokeStyle='#c7a76a'; ctx.lineWidth=7; ctx.strokeRect(8,8,784,124);
  ctx.fillStyle='#f2e7ce'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.font='bold 54px Georgia';
  ctx.fillText(text.toUpperCase(),400,70,750);
  const texture=new THREE.CanvasTexture(canvas); texture.colorSpace=THREE.SRGBColorSpace;
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(width-0.12,0.34),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}));
  sign.position.set(x,y,z-0.061); parent.add(sign);
}
function addTerrace(parent: THREE.Group, width: number, color: string, doorColor = '#263c3b') {
  box(parent,0,2.9,0,width,5.8,7.4,color);
  box(parent,0,5.85,0,width+0.12,0.22,7.55,'#413b34');
  box(parent,0,0.22,-3.78,width+0.2,0.36,0.22,'#b9a88c');
  for(const x of [-width*0.28,width*0.28]) windowBox(parent,x,3.7,-3.79,1.0,1.35);
  box(parent,0,1.35,-3.82,0.95,2.45,0.14,doorColor);
  box(parent,0,2.62,-3.9,1.16,0.14,0.18,'#d1c2a4');
  for(let y=0.65;y<5.2;y+=0.48) box(parent,0,y,-3.91,0.88,0.025,0.025,'#59463a');
}
function addGarden(parent: THREE.Group,x:number,z:number,r:number,color:string) {
  const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(r,1),mat(color));
  crown.position.set(x,1.5,z); crown.castShadow=true; parent.add(crown);
  cylinder(parent,x,0.65,z,0.13,0.2,1.3,'#5a4736',7);
}
function addChurch(parent: THREE.Group) {
  const stone='#a34e3e', trim='#d1bda0';
  box(parent,0,4.2,0,17,8.4,11,stone);
  // Nave roof, transept and projecting chancel.
  const roof=new THREE.Mesh(new THREE.ConeGeometry(8.7,4.0,4),mat('#51463e'));
  roof.rotation.y=Math.PI/4; roof.scale.set(1,0.55,0.72); roof.position.set(0,9.4,0); parent.add(roof);
  box(parent,0,3.1,-6.1,7.2,6.2,4.4,stone);
  // Gothic lancet-like window bays and stone buttresses.
  for(const x of [-6.2,-3.1,3.1,6.2]) {
    box(parent,x,4.8,-5.62,1.15,2.7,0.2,'#d1bda0');
    box(parent,x,4.8,-5.76,0.83,2.35,0.08,'#354b50');
    box(parent,x-0.7,3.0,-5.3,0.42,6.0,0.72,trim);
    box(parent,x+0.7,3.0,-5.3,0.42,6.0,0.72,trim);
  }
  // South-east square tower with battlements.
  box(parent,7.1,8.0,3.1,3.4,16,3.8,stone);
  box(parent,7.1,16.2,3.1,4.0,0.55,4.4,trim);
  for(let i=0;i<4;i++) box(parent,5.7+i*0.92,16.8,3.1,0.48,0.8,0.5,stone);
  for(const x of [6.35,7.85]) {
    box(parent,x,12.0,1.12,0.62,1.8,0.12,'#293d43');
    box(parent,x,12.0,1.02,0.12,2.0,0.15,trim);
  }
  box(parent,0,0.55,-6.2,3.3,1.1,1.4,'#d0bda0');
  // Lych gate: timber frame and pitched roof at the approach.
  box(parent,0,1.5,-10.0,4.8,0.25,0.35,'#554638');
  for(const x of [-2.2,2.2]) box(parent,x,1.55,-10,0.2,3.1,0.25,'#554638');
  const gateRoof=new THREE.Mesh(new THREE.ConeGeometry(3.2,1.25,4),mat('#665346'));
  gateRoof.rotation.y=Math.PI/4; gateRoof.scale.set(1,0.45,0.6); gateRoof.position.set(0,3.2,-10); parent.add(gateRoof);
}
function addStrawberry(parent: THREE.Group) {
  // Victorian Salvation Army institution set back behind its famous red gates.
  box(parent,0,4.2,-9,16,8.4,8,'#b5a18c');
  box(parent,0,8.5,-9,16.4,0.35,8.4,'#54483f');
  for(const x of [-5.4,-1.8,1.8,5.4]) windowBox(parent,x,5.0,-13.08,1.25,1.55,'#35484a');
  box(parent,0,1.45,-13.1,1.5,2.8,0.16,'#4c4239');
  // Entrance gate piers and two wrought-iron red leaves.
  for(const x of [-5.2,5.2]) {
    box(parent,x,1.7,0,0.72,3.4,0.72,'#c4b69b');
    box(parent,x,3.5,0,0.95,0.28,0.95,'#c4b69b');
    cylinder(parent,x,3.85,0,0.12,0.12,0.42,'#a83a32',8);
  }
  for(const side of [-1,1]) {
    const gate=box(parent,side*2.55,1.55,0,2.45,2.9,0.12,'#9c2827');
    for(let i=0;i<9;i++) box(parent,side*2.55-1.08+i*0.27,1.55,-0.1,0.055,2.75,0.07,'#d2a34e');
    box(parent,side*2.55,2.98,-0.1,2.45,0.12,0.16,'#d2a34e');
  }
  box(parent,0,0.08,0,13,0.12,8,'#73805a');
  for(const [x,z] of [[-7,-5],[7,-5],[-7,5],[7,5],[-8,-11],[8,-11]] as number[][]) addGarden(parent,x,z,1.6,'#52684c');
  plaque(parent,'Strawberry Field',0,4.8,-13.2,5.6);
}
function addWaterfront(parent: THREE.Group) {
  // Open plaza and Mersey water plane; Three Graces form the skyline.
  const water=new THREE.Mesh(new THREE.PlaneGeometry(92,56),new THREE.MeshStandardMaterial({color:'#477b88',roughness:0.28,metalness:0.22}));
  water.rotation.x=-Math.PI/2; water.position.set(0,-0.08,-32); parent.add(water);
  box(parent,0,0.08,-2,68,0.16,25,'#b8b5a7');
  // Royal Liver Building: tall central mass, corner towers and Liver Bird silhouettes.
  box(parent,-20,24,-42,17,48,12,'#b6aa96');
  for(const x of [-27,-13]) {
    box(parent,x,27,-42,2.4,54,14,'#c3b59e');
    const dome=new THREE.Mesh(new THREE.ConeGeometry(2.2,4,4),mat('#4c514c')); dome.position.set(x,56,-42); parent.add(dome);
    const bird=new THREE.Mesh(new THREE.IcosahedronGeometry(1.0,1),mat('#7b806f')); bird.position.set(x,59,-42); parent.add(bird);
  }
  // Cunard Building and Port of Liverpool Building are distinct, shorter civic blocks.
  box(parent,0,14,-42,14,28,11,'#b8aa92');
  box(parent,18,18,-42,16,36,12,'#c1b39b');
  for(const x of [-5,0,5]) cylinder(parent,x,29,-42,1.5,1.5,1.1,'#a28e72',12);
  const plaza=new THREE.Mesh(new THREE.PlaneGeometry(68,28),mat('#9a998f'));
  plaza.rotation.x=-Math.PI/2; plaza.position.set(0,0.03,-3); parent.add(plaza);
  // Fab Four sculpture: four distinct bronze figures, human scale.
  for(let i=0;i<4;i++) {
    const x=-2.25+i*1.5;
    cylinder(parent,x,0.85,3,0.23,0.28,1.45,'#756044',10);
    const head=new THREE.Mesh(new THREE.SphereGeometry(0.22,10,8),mat('#756044'));
    head.position.set(x,1.8,3); parent.add(head);
    const coat=new THREE.Mesh(new THREE.CapsuleGeometry(0.24,0.48,4,8),mat('#756044'));
    coat.position.set(x,1.05,3); parent.add(coat);
  }
}
function addDock(parent: THREE.Group) {
  // Five-storey fireproof warehouses: brick, stone and cast-iron colonnades.
  const brick='#934c39', stone='#c4b69d';
  box(parent,0,8.2,0,34,16.4,22,brick);
  box(parent,0,16.5,0,34.6,0.5,22.6,stone);
  for(let floor=0;floor<5;floor++) for(let x=-14;x<=14;x+=3.5) {
    windowBox(parent,x,2.2+floor*3.0,-11.12,1.15,1.55,'#34464a');
    box(parent,x,1.28+floor*3.0,-11.25,1.48,0.16,0.18,stone);
  }
  for(let x=-15;x<=15;x+=3) {
    cylinder(parent,x,2.8,11.5,0.2,0.24,5.6,'#4d514b',12);
    box(parent,x,5.65,11.5,0.55,0.18,0.55,stone);
  }
  for(const x of [-16,16]) box(parent,x,8.2,0,0.55,16.4,22.2,stone);
  // Open courtyard and dock basin.
  const basin=new THREE.Mesh(new THREE.PlaneGeometry(24,12),new THREE.MeshStandardMaterial({color:'#477b88',roughness:0.25,metalness:0.25}));
  basin.rotation.x=-Math.PI/2; basin.position.set(0,0.01,23); parent.add(basin);
  box(parent,0,0.1,16,36,0.2,1.0,'#b8aa92');
}
function addJacaranda(parent: THREE.Group) {
  box(parent,0,5,0,10,10,7,'#4b4037');
  box(parent,0,1.0,-3.62,9.7,1.9,0.18,'#262321');
  plaque(parent,'The Jacaranda',0,2.05,-3.76,6.4);
  // Ground-floor bar windows and upper record-store display.
  for(const x of [-3,0,3]) windowBox(parent,x,6.3,-3.62,1.65,2.0,'#263d40');
  box(parent,0,0.12,-4.2,4.4,0.18,1.3,'#6b6256');
  // Visible basement stairwell descending below pavement.
  box(parent,0,-0.25,-1.6,3.0,0.18,3.6,'#202020');
  for(let i=0;i<6;i++) box(parent,0,-0.32-i*0.18,-0.4-i*0.42,3.0,0.12,0.42,'#655b4d');
}
function addBeatlesStory(parent: THREE.Group) {
  box(parent,0,5.0,0,22,10,9,'#8c4937');
  box(parent,0,10.1,0,22.5,0.35,9.5,'#403b36');
  for(const x of [-8,-4,4,8]) windowBox(parent,x,5.9,-4.62,2.1,3.3,'#202d30');
  // Industrial central arched portal and circular museum identity.
  box(parent,0,2.1,-4.72,3.4,4.2,0.4,'#282b2b');
  const arch=new THREE.Mesh(new THREE.TorusGeometry(1.65,0.16,8,24,Math.PI),mat('#c2a36b'));
  arch.position.set(0,3.8,-4.95); parent.add(arch);
  const disk=new THREE.Mesh(new THREE.CircleGeometry(1.4,32),mat('#d5c6a8'));
  disk.position.set(0,8.1,-4.8); parent.add(disk);
  plaque(parent,'The Beatles Story',0,6.2,-4.9,8.2);
  for(const x of [-6.5,6.5]) {
    cylinder(parent,x,1.8,-5.0,0.16,0.16,3.6,'#f0d46c',10);
    cylinder(parent,x,3.72,-5.0,0.28,0.28,0.28,'#e5c34f',12);
  }
}
function addCasbah(parent: THREE.Group) {
  // The club was a cellar inside the Best family house, not a freestanding pub.
  addTerrace(parent,11,'#b4a38d','#343b3a');
  box(parent,0,0.8,-4.05,2.2,1.5,0.12,'#171b1c');
  plaque(parent,'Casbah Coffee Club',0,2.75,-3.92,5.5);
  box(parent,0,0.08,0,14,0.12,13,'#7a7769');
  for(const x of [-5.5,5.5]) addGarden(parent,x,2,1.1,'#5b704f');
}
function addStreetHouse(parent: THREE.Group, id: string) {
  const color=id==='mendips'?'#c5b9a4':id==='ringo-home'?'#a65e4a':'#a9795d';
  const width=id==='mendips'?10:7.2;
  addTerrace(parent,width,color);
  if(id==='mendips') {
    // 1930s semi-detached house, roughcast walls and hipped red tile roof.
    const roof=new THREE.Mesh(new THREE.ConeGeometry(7.8,3.2,4),mat('#8e4938'));
    roof.rotation.y=Math.PI/4; roof.scale.set(1,0.7,0.72); roof.position.set(0,7.25,0); parent.add(roof);
    box(parent,width/2+0.08,2.9,0,4.2,5.8,7.4,'#b6aa95');
    box(parent,width/2+0.1,5.9,0,4.3,0.25,7.5,'#8e4938');
    plaque(parent,'Mendips',0,2.85,-3.9,2.2);
  } else {
    // Narrow post-war terraced houses, shared party walls and slate roofs.
    box(parent,0,5.85,0,width+0.15,0.22,7.5,'#49433d');
    plaque(parent,id==='ringo-home'?'Ringo Starr':'George Harrison',0,2.72,-3.92,3.3);
  }
}
function addPennyLane(parent: THREE.Group) {
  // A lived-in suburban junction rather than a standalone landmark block.
  const road=new THREE.Mesh(new THREE.PlaneGeometry(30,18),mat('#424544'));
  road.rotation.x=-Math.PI/2; road.position.set(0,0.01,0); parent.add(road);
  box(parent,-6,0.09,0,0.22,0.18,18,'#d5d0c1');
  box(parent,6,0.09,0,0.22,0.18,18,'#d5d0c1');
  // Distinctive green street-name signs.
  for(const x of [-10,10]) {
    cylinder(parent,x,1.7,-5,0.07,0.07,3.4,'#303a36',8);
    box(parent,x,3.0,-5,2.5,0.48,0.12,'#315c48');
    plaque(parent,'Penny Lane',x,3.0,-5.09,2.3);
  }
  // Famous former bus shelter at the junction.
  box(parent,-9,1.25,-1,4.0,0.18,2.1,'#9a9688');
  for(const x of [-10.8,-7.2]) box(parent,x,1.4,-1,0.12,2.8,0.12,'#4c5551');
  box(parent,-9,2.8,-1,4.2,0.18,2.3,'#4c5551');
  // Barber shop on the corner with traditional striped pole.
  box(parent,10,3.2,-1,8,6.4,7,'#a88d70');
  windowBox(parent,10,3.3,-4.62,2.0,2.0);
  plaque(parent,'Barber Shop',10,5.5,-4.75,3.8);
  cylinder(parent,13.2,1.7,-4.8,0.18,0.18,1.2,'#c3c0b5',12);
  for(let y=1.2;y<2.3;y+=0.28) box(parent,13.2,y,-4.92,0.38,0.08,0.08,y%0.5?'#b53b35':'#e5e1d5');
}
function addRecordShop(parent: THREE.Group) {
  box(parent,0,4.0,0,9,8,7,'#53645d');
  plaque(parent,'Needle & Groove',0,5.5,-3.62,5.8);
  for(const x of [-2.5,0,2.5]) windowBox(parent,x,2.5,-3.62,1.6,2.3);
  box(parent,0,1.4,-3.78,1.3,2.6,0.14,'#202a2a');
}
export function buildLiverpoolLandmark(parent: THREE.Group, location: LocationInfo, colliders: THREE.Box3[]) {
  const {x,z}=location.world;
  const root=new THREE.Group(); root.name='Authentic landmark · '+location.name;
  root.position.set(x,0,z); parent.add(root);
  switch(location.id) {
    case 'jacaranda': addJacaranda(root); break;
    case 'pier-head': addWaterfront(root); break;
    case 'albert-dock': addDock(root); break;
    case 'beatles-story': addBeatlesStory(root); break;
    case 'recordshop': addRecordShop(root); break;
    case 'penny-lane': addPennyLane(root); break;
    case 'st-peters': addChurch(root); break;
    case 'strawberry-field': addStrawberry(root); break;
    case 'mendips': case 'forthlin-road': case 'ringo-home': case 'george-home': addStreetHouse(root,location.id); break;
    case 'casbah': addCasbah(root); break;
    default: addTerrace(root,10,location.color);
  }
  const bounds: Record<string,[number,number]> = {
    'pier-head':[72,65], 'albert-dock':[36,40], 'st-peters':[24,26], 'strawberry-field':[22,28],
    'penny-lane':[24,22], 'jacaranda':[12,12], 'beatles-story':[24,14], 'casbah':[16,16],
    'mendips':[16,15], 'forthlin-road':[10,12], 'ringo-home':[10,12], 'george-home':[10,12], 'recordshop':[11,10]
  };
  const [w,d]=bounds[location.id]??[12,10];
  colliders.push(new THREE.Box3(new THREE.Vector3(x-w/2-0.6,0,z-d/2-0.6),new THREE.Vector3(x+w/2+0.6,18,z+d/2+0.6)));
  return root;
}
