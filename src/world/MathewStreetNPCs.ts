import * as THREE from 'three';
import { geoToWorld } from '../data/geography';

type Walker = {
  group: THREE.Group;
  arms: THREE.Group[];
  legs: THREE.Group[];
  x: number;
  z: number;
  vx: number;
  vz: number;
  speed: number;
  phase: number;
  turnIn: number;
};

/**
 * Lightweight pedestrian ambience for Mathew Street.
 * Walkers roam freely across the full cobbled carriageway with loose, unscripted paths.
 */
export class MathewStreetNPCs {
  readonly group = new THREE.Group();
  private walkers: Walker[] = [];
  private originX = 0;
  private originZ = 0;

  constructor() {
    this.group.name = 'Mathew Street pedestrian traffic';
    const origin = geoToWorld({ lat: 53.40635, lon: -2.98725 });
    this.originX = origin.x;
    this.originZ = origin.z;
    const palette = ['#6d3430','#334b58','#8b6840','#465c45','#5a435f','#8b4c37','#b1a18a','#354f4b','#52627a','#756047','#41413c','#7d5344'];
    const random = (seed: number) => {
      const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
      return value - Math.floor(value);
    };
    const configs = Array.from({ length: 36 }, (_, index) => ({
      x: -61 + random(index + 1) * 122,
      z: -5.35 + random(index + 71) * 10.7,
      angle: random(index + 141) * Math.PI * 2,
      speed: 0.62 + random(index + 211) * 0.72,
      color: palette[index % palette.length]
    }));

    configs.forEach((config, index) => {
      const walker = this.createWalker(config.color, index);
      walker.x = config.x;
      walker.z = config.z;
      walker.vx = Math.sin(config.angle);
      walker.vz = -Math.cos(config.angle);
      walker.speed = config.speed;
      walker.phase = index * 1.7;
      walker.turnIn = 0.4 + random(index + 301) * 2.8;
      walker.group.position.set(origin.x + walker.x, 0, origin.z + walker.z);
      walker.group.rotation.y = config.angle;
      this.walkers.push(walker);
      this.group.add(walker.group);
    });
  }

  private createWalker(coatColor: string, index: number): Walker {
    const root = new THREE.Group();
    root.name = 'Mathew Street pedestrian ' + (index + 1);
    const coat = new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.92 });
    const trousers = new THREE.MeshStandardMaterial({ color: index % 2 ? '#303b43' : '#45413c', roughness: 0.96 });
    const skin = new THREE.MeshStandardMaterial({ color: index % 3 ? '#c99270' : '#e0b18e', roughness: 0.9 });
    const hair = new THREE.MeshStandardMaterial({ color: index % 2 ? '#342a25' : '#777064', roughness: 1 });

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.56, 4, 7), coat);
    torso.position.y = 1.08;
    torso.castShadow = true;
    root.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 9), skin);
    head.position.y = 1.68;
    head.castShadow = true;
    root.add(head);
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.195, 9, 7), hair);
    hairCap.scale.set(1, 0.56, 1);
    hairCap.position.set(0, 1.78, -0.015);
    root.add(hairCap);

    const arms: THREE.Group[] = [];
    for (const side of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(side * 0.27, 1.34, 0);
      const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.39, 3, 6), coat);
      sleeve.position.y = -0.23;
      sleeve.rotation.z = side * -0.12;
      arm.add(sleeve);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 7, 6), skin);
      hand.position.y = -0.48;
      arm.add(hand);
      arms.push(arm);
      root.add(arm);
    }

    const legs: THREE.Group[] = [];
    for (const side of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(side * 0.12, 0.72, 0);
      const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.42, 3, 6), trousers);
      limb.position.y = -0.25;
      leg.add(limb);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.28), new THREE.MeshStandardMaterial({ color: '#211f1d', roughness: 0.85 }));
      shoe.position.set(0, -0.5, 0.055);
      leg.add(shoe);
      legs.push(leg);
      root.add(leg);
    }

    return { group: root, arms, legs, x: 0, z: 0, vx: 0, vz: -1, speed: 1, phase: 0, turnIn: 1 };
  }

  update(dt: number) {
    for (const walker of this.walkers) {
      walker.turnIn -= dt;
      if (walker.turnIn <= 0) {
        // Frequent small steering changes make the crowd feel unchoreographed.
        const turn = (Math.random() - 0.5) * 1.9;
        const cos = Math.cos(turn), sin = Math.sin(turn);
        const nextX = walker.vx * cos - walker.vz * sin;
        const nextZ = walker.vx * sin + walker.vz * cos;
        walker.vx = nextX;
        walker.vz = nextZ;
        walker.turnIn = 0.8 + Math.random() * 3.4;
        if (Math.random() < 0.16) walker.speed = 0.58 + Math.random() * 0.82;
      }

      // Softly steer back before the building line; there are no sidewalk lanes.
      if (walker.z > 5.45) walker.vz = -Math.abs(walker.vz) - 0.12;
      if (walker.z < -5.45) walker.vz = Math.abs(walker.vz) + 0.12;
      if (walker.x > 63) walker.vx = -Math.abs(walker.vx) - 0.18;
      if (walker.x < -63) walker.vx = Math.abs(walker.vx) + 0.18;
      const magnitude = Math.hypot(walker.vx, walker.vz) || 1;
      walker.vx /= magnitude;
      walker.vz /= magnitude;
      walker.x += walker.vx * walker.speed * dt;
      walker.z += walker.vz * walker.speed * dt;
      walker.group.position.x = this.originX + walker.x;
      walker.group.position.z = this.originZ + walker.z;
      walker.group.rotation.y = Math.atan2(walker.vx, -walker.vz);

      walker.phase += dt * walker.speed * 6.4;
      const stride = Math.sin(walker.phase) * 0.48;
      walker.legs[0].rotation.x = stride;
      walker.legs[1].rotation.x = -stride;
      walker.arms[0].rotation.x = -stride * 0.72;
      walker.arms[1].rotation.x = stride * 0.72;
      walker.group.position.y = Math.abs(Math.sin(walker.phase * 2)) * 0.025;
    }
  }
}
