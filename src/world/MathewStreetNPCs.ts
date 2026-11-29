import * as THREE from 'three';
import { geoToWorld } from '../data/geography';

type Activity = 'walking' | 'photo' | 'approaching' | 'inside' | 'leaving';

type CrowdGroup = {
  x: number;
  z: number;
  vx: number;
  vz: number;
  speed: number;
  turnIn: number;
  members: Walker[];
};

type Walker = {
  group: THREE.Group;
  arms: THREE.Group[];
  legs: THREE.Group[];
  phone: THREE.Group;
  x: number;
  z: number;
  vx: number;
  vz: number;
  phase: number;
  groupOffsetX: number;
  groupOffsetZ: number;
  activity: Activity;
  activityTimer: number;
  targetX: number;
  targetZ: number;
  venueSide: number;
  cooldown: number;
  photoDone: boolean;
  isFemale: boolean;
};

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const randomBetween = (min: number, max: number) => min + Math.random() * (max - min);

/**
 * A compact but busy pedestrian crowd for Mathew Street.
 * Crowd groups flow from North John Street toward the far end, weave naturally
 * across the pedestrian street, stop for photographs and occasionally visit pubs.
 */
export class MathewStreetNPCs {
  readonly group = new THREE.Group();
  private walkers: Walker[] = [];
  private crowds: CrowdGroup[] = [];
  private originX = 0;
  private originZ = 0;
  private streetMinX = -64;
  private streetMaxX = 64;
  private streetHalfWidth = 3.0;
  private readonly pedestrianRadius = 0.38;
  private readonly pubStops = [
    { x: -29, side: -1 },
    { x: -13, side: 1 },
    { x: 22, side: 1 },
    { x: 40, side: -1 },
    { x: 57, side: 1 }
  ];

  constructor() {
    this.group.name = 'Mathew Street · busy pedestrian crowd';
    const origin = geoToWorld({ lat: 53.40635, lon: -2.98725 });
    this.originX = origin.x;
    this.originZ = origin.z;

    const palette = [
      '#6d3430', '#334b58', '#8b6840', '#465c45', '#5a435f', '#8b4c37',
      '#b1a18a', '#354f4b', '#52627a', '#756047', '#41413c', '#7d5344',
      '#a6a09a', '#263a48', '#8b6b59', '#58635b'
    ];
    const groupCount = 7;
    const groupSizes = Array.from({ length: groupCount }, (_, i) => i < 4 ? 4 : 3);
    let walkerIndex = 0;

    groupSizes.forEach((size, groupIndex) => {
      const crowd: CrowdGroup = {
        x: randomBetween(-61, 54),
        z: randomBetween(-1.65, 1.65),
        // Everyone has a gentle overall destination toward the far end of Mathew Street.
        vx: randomBetween(0.72, 1.0),
        vz: randomBetween(-0.24, 0.24),
        speed: randomBetween(0.72, 1.18),
        turnIn: randomBetween(1.2, 3.5),
        members: []
      };
      for (let member = 0; member < size; member++) {
        const index = walkerIndex++;
        const walker = this.createWalker(palette[index % palette.length], index);
        walker.groupOffsetX = (member - (size - 1) / 2) * randomBetween(0.65, 1.05);
        walker.groupOffsetZ = randomBetween(-0.72, 0.72);
        walker.x = crowd.x + walker.groupOffsetX;
        walker.z = crowd.z + walker.groupOffsetZ;
        walker.group.position.set(this.originX + walker.x, 0, this.originZ + walker.z);
        this.walkers.push(walker);
        crowd.members.push(walker);
        this.group.add(walker.group);
      }
      this.crowds.push(crowd);
    });

    // A few independent walkers add counter-flow and avoid a perfectly choreographed crowd.
    for (let i = 0; i < 5; i++) {
      const walker = this.createWalker(palette[(walkerIndex + i) % palette.length], walkerIndex + i);
      walker.groupOffsetX = 0;
      walker.groupOffsetZ = 0;
      walker.x = randomBetween(-48, 58);
      walker.z = randomBetween(-2.0, 2.0);
      walker.vx = Math.random() < 0.2 ? -0.25 : 0.8;
      walker.vz = randomBetween(-0.3, 0.3);
      walker.group.position.set(this.originX + walker.x, 0, this.originZ + walker.z);
      this.walkers.push(walker);
      this.group.add(walker.group);
    }
  }

  /**
   * Re-seed the same pedestrian crowd around the currently selected Liverpool zone.
   * Collision circles are world-space, so the player keeps physical interaction in every district.
   */
  moveToZone(center: THREE.Vector3, radius = 18) {
    this.originX = center.x;
    this.originZ = center.z;
    this.streetMinX = -radius;
    this.streetMaxX = radius;
    this.streetHalfWidth = Math.max(5.5, Math.min(10, radius * 0.42));
    this.pubStops.splice(0, this.pubStops.length,
      { x: -radius * 0.65, side: -1 },
      { x: -radius * 0.15, side: 1 },
      { x: radius * 0.35, side: 1 },
      { x: radius * 0.72, side: -1 }
    );
    for (const crowd of this.crowds) {
      crowd.x = randomBetween(-radius * 0.82, radius * 0.82);
      crowd.z = randomBetween(-this.streetHalfWidth * 0.58, this.streetHalfWidth * 0.58);
      crowd.vx = randomBetween(0.65, 1.0);
      crowd.vz = randomBetween(-0.22, 0.22);
      crowd.turnIn = randomBetween(1.2, 3.5);
      for (const walker of crowd.members) {
        walker.x = crowd.x + walker.groupOffsetX;
        walker.z = crowd.z + walker.groupOffsetZ;
        walker.vx = crowd.vx;
        walker.vz = crowd.vz;
        walker.activity = 'walking';
        walker.activityTimer = 0;
        walker.group.position.set(this.originX + walker.x, 0, this.originZ + walker.z);
      }
    }
    for (const walker of this.walkers.filter(item => !this.crowds.some(group => group.members.includes(item)))) {
      walker.x = randomBetween(-radius * 0.8, radius * 0.8);
      walker.z = randomBetween(-this.streetHalfWidth * 0.7, this.streetHalfWidth * 0.7);
      walker.vx = Math.random() < 0.18 ? -0.35 : 0.78;
      walker.vz = randomBetween(-0.2, 0.2);
      walker.activity = 'walking';
      walker.activityTimer = 0;
      walker.group.position.set(this.originX + walker.x, 0, this.originZ + walker.z);
    }
  }

  private createWalker(coatColor: string, index: number): Walker {
    const root = new THREE.Group();
    root.name = 'Mathew Street pedestrian ' + (index + 1);
    const coat = new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.92 });
    const trousers = new THREE.MeshStandardMaterial({ color: index % 2 ? '#303b43' : '#45413c', roughness: 0.96 });
    const skin = new THREE.MeshStandardMaterial({ color: index % 3 ? '#c99270' : '#e0b18e', roughness: 0.9 });
    const hair = new THREE.MeshStandardMaterial({ color: index % 2 ? '#342a25' : '#777064', roughness: 1 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: '#211f1d', roughness: 0.85 });
    const isFemale = index % 2 === 1;
    const feminineHair = new THREE.MeshStandardMaterial({ color: index % 4 === 1 ? '#5b3829' : index % 4 === 3 ? '#302522' : '#8a6245', roughness: 1 });

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.56, 4, 7), coat);
    torso.position.y = 1.08;
    torso.scale.set(isFemale ? 0.92 : 1, 1, 0.94);
    torso.castShadow = true;
    root.add(torso);
    if (isFemale) {
      const skirt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.225, 0.27, 0.46, 10),
        new THREE.MeshStandardMaterial({ color: index % 4 === 1 ? '#51404a' : '#414b50', roughness: 0.94 })
      );
      skirt.position.y = 0.78;
      skirt.castShadow = true;
      root.add(skirt);
    }

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), skin);
    head.position.y = 1.68;
    head.castShadow = true;
    root.add(head);
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.195, 12, 9), hair);
    hairCap.scale.set(1, 0.56, 1);
    hairCap.position.set(0, 1.78, 0.015);
    root.add(hairCap);
    if (isFemale) {
      // Shoulder-length hair gives the crowd varied feminine silhouettes.
      for (const side of [-1, 1]) {
        const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.27, 4, 7), feminineHair);
        lock.position.set(side * 0.145, 1.58, 0.025);
        lock.rotation.z = side * -0.08;
        root.add(lock);
      }
      const backHair = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.23, 4, 8), feminineHair);
      backHair.position.set(0, 1.55, 0.105);
      root.add(backHair);
    }
    // A small nose establishes the character's forward-facing direction (-Z).
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), skin);
    nose.scale.set(0.72, 0.72, 1.3);
    nose.position.set(0, 1.66, -0.177);
    root.add(nose);

    const arms: THREE.Group[] = [];
    for (const side of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(side * 0.205, 1.32, 0);
      const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.39, 3, 7), coat);
      sleeve.position.y = -0.20;
      sleeve.rotation.z = side * -0.12;
      arm.add(sleeve);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), skin);
      hand.position.y = -0.48;
      arm.add(hand);
      arms.push(arm);
      root.add(arm);
    }

    const legs: THREE.Group[] = [];
    for (const side of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(side * 0.12, 0.72, 0);
      const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.42, 3, 7), trousers);
      limb.position.y = -0.25;
      leg.add(limb);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.28), shoeMat);
      shoe.position.set(0, -0.5, -0.055);
      leg.add(shoe);
      legs.push(leg);
      root.add(leg);
    }

    const phone = new THREE.Group();
    const phoneBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.13, 0.22, 0.035),
      new THREE.MeshStandardMaterial({ color: '#15191c', metalness: 0.35, roughness: 0.32 })
    );
    phoneBody.position.set(0.34, 1.02, -0.12);
    phone.add(phoneBody);
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.095, 0.17),
      new THREE.MeshBasicMaterial({ color: '#9bc8d8' })
    );
    screen.position.set(0.34, 1.02, -0.141);
    phone.add(screen);
    phone.visible = false;
    root.add(phone);

    return {
      group: root, arms, legs, phone, x: 0, z: 0, vx: 1, vz: 0,
      phase: index * 1.7, groupOffsetX: 0, groupOffsetZ: 0,
      activity: 'walking', activityTimer: 0, targetX: 0, targetZ: 0,
      venueSide: 1, cooldown: randomBetween(2, 12), photoDone: false, isFemale
    };
  }

  private beginVisit(walker: Walker) {
    const stop = this.pubStops[Math.floor(Math.random() * this.pubStops.length)];
    walker.activity = 'approaching';
    walker.targetX = stop.x + randomBetween(-0.45, 0.45);
    walker.targetZ = stop.side * randomBetween(2.05, 2.35);
    walker.venueSide = stop.side;
    walker.activityTimer = 0;
    walker.photoDone = false;
  }

  private updateWalkerActivity(walker: Walker, dt: number) {
    walker.cooldown = Math.max(0, walker.cooldown - dt);

    if (walker.activity === 'walking') {
      // Visitors occasionally stop around the Lennon statue / Wall of Fame for a photo.
      if (!walker.photoDone && walker.cooldown <= 0 && Math.abs(walker.x + 49) < 5 && Math.random() < 0.0015) {
        walker.activity = 'photo';
        walker.activityTimer = randomBetween(2.2, 4.8);
        walker.targetX = walker.x;
        walker.targetZ = walker.z > 0 ? -1.8 : 1.8;
        walker.phone.visible = true;
      } else if (walker.cooldown <= 0 && Math.random() < 0.00005) {
        this.beginVisit(walker);
      }
    } else if (walker.activity === 'photo') {
      walker.activityTimer -= dt;
      const dx = walker.targetX - walker.x;
      const dz = walker.targetZ - walker.z;
      const length = Math.hypot(dx, dz);
      if (length > 0.35) {
        walker.vx = dx / length;
        walker.vz = dz / length;
      } else {
        walker.vx *= 0.78;
        walker.vz *= 0.78;
      }
      if (walker.activityTimer <= 0) {
        walker.activity = 'walking';
        walker.photoDone = true;
        walker.phone.visible = false;
        walker.cooldown = randomBetween(18, 35);
      }
    } else if (walker.activity === 'approaching') {
      const dx = walker.targetX - walker.x;
      const dz = walker.targetZ - walker.z;
      const length = Math.hypot(dx, dz);
      if (length < 0.5) {
        walker.activity = 'inside';
        walker.activityTimer = randomBetween(7, 16);
        walker.group.visible = false;
      } else {
        walker.vx = dx / Math.max(length, 0.001);
        walker.vz = dz / Math.max(length, 0.001);
      }
    } else if (walker.activity === 'inside') {
      walker.activityTimer -= dt;
      if (walker.activityTimer <= 0) {
        walker.group.visible = true;
        walker.activity = 'leaving';
        walker.targetX = walker.x + randomBetween(-1.0, 1.0);
        walker.targetZ = -walker.venueSide * randomBetween(1.8, 2.15);
      }
    } else if (walker.activity === 'leaving') {
      const dx = walker.targetX - walker.x;
      const dz = walker.targetZ - walker.z;
      const length = Math.hypot(dx, dz);
      if (length < 0.55) {
        walker.activity = 'walking';
        walker.vx = 0.8;
        walker.vz = randomBetween(-0.3, 0.3);
        walker.cooldown = randomBetween(25, 55);
      } else {
        walker.vx = dx / Math.max(length, 0.001);
        walker.vz = dz / Math.max(length, 0.001);
      }
    }
  }

  update(dt: number) {
    for (const crowd of this.crowds) {
      crowd.turnIn -= dt;
      if (crowd.turnIn <= 0) {
        // Long shallow turns, rather than abrupt random spins, keep the group moving down the street.
        crowd.vz = clamp(crowd.vz + randomBetween(-0.28, 0.28), -0.5, 0.5);
        crowd.vx = clamp(crowd.vx + randomBetween(-0.12, 0.12), 0.58, 1.0);
        const length = Math.hypot(crowd.vx, crowd.vz) || 1;
        crowd.vx /= length;
        crowd.vz /= length;
        crowd.turnIn = randomBetween(1.8, 4.8);
      }

      crowd.x += crowd.vx * crowd.speed * dt;
      crowd.z = clamp(crowd.z + crowd.vz * crowd.speed * dt, -1.65, 1.65);
      // Wrap crowds at the far end to keep the street populated from end to end.
      if (crowd.x > this.streetMaxX + 4) {
        crowd.x = this.streetMinX - randomBetween(3, 14);
        crowd.z = randomBetween(-1.8, 1.8);
      }

      for (const walker of crowd.members) {
        this.updateWalkerActivity(walker, dt);
        if (walker.activity === 'walking') {
          const desiredX = crowd.x + walker.groupOffsetX;
          const desiredZ = crowd.z + walker.groupOffsetZ + Math.sin(crowd.x * 0.18 + walker.phase) * 0.34;
          const dx = desiredX - walker.x;
          const dz = desiredZ - walker.z;
          walker.vx = crowd.vx * crowd.speed + dx * 0.65;
          walker.vz = crowd.vz * crowd.speed + dz * 0.75 + Math.sin(crowd.x * 0.11 + walker.phase) * 0.12;
        }
        this.moveWalker(walker, dt);
      }
    }

    for (const walker of this.walkers.slice(this.crowds.reduce((sum, crowd) => sum + crowd.members.length, 0))) {
      this.updateWalkerActivity(walker, dt);
      if (walker.activity === 'walking') {
        walker.vx += 0.18 * dt;
        walker.vz += Math.sin(performance.now() * 0.00045 + walker.phase) * 0.12 * dt;
      }
      this.moveWalker(walker, dt);
    }

    // Pedestrians have physical personal space: resolve pairwise overlaps after
    // movement, then keep every body inside the six-unit carriageway.
    this.resolvePedestrianCollisions();
  }

  getCollisionCircles() {
    return this.walkers
      .filter(walker => walker.activity !== 'inside')
      .map(walker => ({ x: this.originX + walker.x, z: this.originZ + walker.z, radius: this.pedestrianRadius }));
  }

  private resolvePedestrianCollisions() {
    const minimumDistance = this.pedestrianRadius * 2;
    for (let i = 0; i < this.walkers.length; i++) {
      const a = this.walkers[i];
      if (a.activity === 'inside') continue;
      for (let j = i + 1; j < this.walkers.length; j++) {
        const b = this.walkers[j];
        if (b.activity === 'inside') continue;
        let dx = b.x - a.x;
        let dz = b.z - a.z;
        const distance = Math.hypot(dx, dz);
        if (distance < 0.001 || distance >= minimumDistance) continue;
        const push = (minimumDistance - distance) * 0.5;
        dx /= distance;
        dz /= distance;
        a.x -= dx * push;
        a.z -= dz * push;
        b.x += dx * push;
        b.z += dz * push;
      }
    }
    const edge = this.streetHalfWidth - this.pedestrianRadius;
    for (const walker of this.walkers) {
      walker.z = clamp(walker.z, -edge, edge);
      walker.group.position.set(this.originX + walker.x, 0, this.originZ + walker.z);
    }
  }

  private moveWalker(walker: Walker, dt: number) {
    const speed = walker.activity === 'photo' ? 0.75
      : walker.activity === 'approaching' || walker.activity === 'leaving' ? 1.0
      : walker.activity === 'inside' ? 0 : 1.0;
    const magnitude = Math.hypot(walker.vx, walker.vz);
    if (magnitude > 0.001 && speed > 0) {
      walker.vx /= magnitude;
      walker.vz /= magnitude;
      walker.x += walker.vx * speed * dt;
      walker.z += walker.vz * speed * dt;
    }

    // Keep pedestrians on the shared street surface while allowing them to cross it.
    if (walker.z > this.streetHalfWidth - this.pedestrianRadius) {
      walker.z = this.streetHalfWidth - this.pedestrianRadius;
      walker.vz = -Math.abs(walker.vz);
    }
    if (walker.z < -this.streetHalfWidth + this.pedestrianRadius) {
      walker.z = -this.streetHalfWidth + this.pedestrianRadius;
      walker.vz = Math.abs(walker.vz);
    }
    if (walker.x > this.streetMaxX + 5) walker.x = this.streetMinX - randomBetween(3, 14);
    if (walker.x < this.streetMinX - 16) walker.x = this.streetMaxX + 2;

    walker.group.position.set(this.originX + walker.x, 0, this.originZ + walker.z);
    const moving = Math.hypot(walker.vx, walker.vz) > 0.08 && walker.activity !== 'inside';
    if (moving) {
      // Three.js character forward is local -Z. This rotation aligns the face with velocity.
      walker.group.rotation.y = Math.atan2(-walker.vx, -walker.vz);
    }

    walker.arms[0].rotation.z = 0;
    walker.arms[1].rotation.z = 0;
    if (walker.activity === 'photo') {
      walker.phone.visible = true;
      walker.arms[1].rotation.x = -1.25;
      walker.arms[1].rotation.z = -0.42;
      walker.arms[0].rotation.x = -0.72;
      walker.legs[0].rotation.x = 0;
      walker.legs[1].rotation.x = 0;
    } else {
      walker.phone.visible = false;
      const isMoving = walker.activity === 'walking' || walker.activity === 'approaching' || walker.activity === 'leaving';
      walker.phase += dt * (isMoving ? 6.0 : 2.8);
      const stride = isMoving ? Math.sin(walker.phase) * 0.42 : 0;
      walker.legs[0].rotation.x = stride;
      walker.legs[1].rotation.x = -stride;
      walker.arms[0].rotation.x = -stride * 0.72;
      walker.arms[1].rotation.x = stride * 0.72;
    }
    const walkingBob = walker.activity === 'walking' || walker.activity === 'approaching' || walker.activity === 'leaving';
    walker.group.position.y = walkingBob ? Math.abs(Math.sin(walker.phase * 2)) * 0.025 : 0;
  }
}
