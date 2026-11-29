import * as THREE from 'three';
import { geoToWorld } from '../data/geography';

type Walker = {
  group: THREE.Group;
  arms: THREE.Group[];
  legs: THREE.Group[];
  x: number;
  direction: 1 | -1;
  lane: number;
  speed: number;
  phase: number;
};

/**
 * Lightweight pedestrian ambience for Mathew Street.
 * Walkers stay on the two narrow pavements and reverse direction at the street ends.
 */
export class MathewStreetNPCs {
  readonly group = new THREE.Group();
  private walkers: Walker[] = [];

  constructor() {
    this.group.name = 'Mathew Street pedestrian traffic';
    const origin = geoToWorld({ lat: 53.40635, lon: -2.98725 });
    const configs = [
      { x: -58.0, lane: -1, direction: 1, speed: 0.72, color: '#6d3430' },
      { x: -53.7, lane: 1, direction: 1, speed: 1.10, color: '#334b58' },
      { x: -49.4, lane: -1, direction: -1, speed: 0.99, color: '#8b6840' },
      { x: -45.1, lane: 1, direction: -1, speed: 0.89, color: '#465c45' },
      { x: -40.8, lane: -1, direction: 1, speed: 0.78, color: '#5a435f' },
      { x: -36.5, lane: 1, direction: 1, speed: 1.16, color: '#8b4c37' },
      { x: -32.2, lane: -1, direction: -1, speed: 1.05, color: '#b1a18a' },
      { x: -27.9, lane: 1, direction: -1, speed: 0.94, color: '#354f4b' },
      { x: -23.6, lane: -1, direction: 1, speed: 0.83, color: '#8a3f35' },
      { x: -19.3, lane: 1, direction: 1, speed: 0.72, color: '#52627a' },
      { x: -15.0, lane: -1, direction: -1, speed: 1.10, color: '#756047' },
      { x: -10.7, lane: 1, direction: -1, speed: 0.99, color: '#41413c' },
      { x: -6.4, lane: -1, direction: 1, speed: 0.89, color: '#7d5344' },
      { x: -2.1, lane: 1, direction: 1, speed: 0.78, color: '#3f5a68' },
      { x: 2.1, lane: -1, direction: -1, speed: 1.16, color: '#6d3430' },
      { x: 6.4, lane: 1, direction: -1, speed: 1.05, color: '#334b58' },
      { x: 10.7, lane: -1, direction: 1, speed: 0.94, color: '#8b6840' },
      { x: 15.0, lane: 1, direction: 1, speed: 0.83, color: '#465c45' },
      { x: 19.3, lane: -1, direction: -1, speed: 0.72, color: '#5a435f' },
      { x: 23.6, lane: 1, direction: -1, speed: 1.10, color: '#8b4c37' },
      { x: 27.9, lane: -1, direction: 1, speed: 0.99, color: '#b1a18a' },
      { x: 32.2, lane: 1, direction: 1, speed: 0.89, color: '#354f4b' },
      { x: 36.5, lane: -1, direction: -1, speed: 0.78, color: '#8a3f35' },
      { x: 40.8, lane: 1, direction: -1, speed: 1.16, color: '#52627a' },
      { x: 45.1, lane: -1, direction: 1, speed: 1.05, color: '#756047' },
      { x: 49.4, lane: 1, direction: 1, speed: 0.94, color: '#41413c' },
      { x: 53.7, lane: -1, direction: -1, speed: 0.83, color: '#7d5344' },
      { x: 58.0, lane: 1, direction: -1, speed: 0.72, color: '#3f5a68' }
    ] as const;

    configs.forEach((config, index) => {
      const walker = this.createWalker(config.color, index);
      walker.x = config.x;
      walker.lane = config.lane;
      walker.direction = config.direction;
      walker.speed = config.speed;
      walker.phase = index * 1.7;
      walker.group.position.set(origin.x + config.x, 0, origin.z + config.lane * 4.12);
      walker.group.rotation.y = config.direction > 0 ? -Math.PI / 2 : Math.PI / 2;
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

    return { group: root, arms, legs, x: 0, direction: 1, lane: 1, speed: 1, phase: 0 };
  }

  update(dt: number) {
    for (const walker of this.walkers) {
      walker.x += walker.direction * walker.speed * dt;
      if (walker.x > 61) {
        walker.x = 61;
        walker.direction = -1;
      } else if (walker.x < -61) {
        walker.x = -61;
        walker.direction = 1;
      }
      walker.group.position.x += walker.direction * walker.speed * dt;
      walker.group.rotation.y = walker.direction > 0 ? -Math.PI / 2 : Math.PI / 2;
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
