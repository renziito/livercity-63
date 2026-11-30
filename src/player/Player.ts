import * as THREE from 'three';
import { isWalkableAt, type WalkableSegment } from '../world/navigation';
import { addCharacterDetails } from '../world/characterDetails';

type MoveKey = 'forward' | 'back' | 'left' | 'right';

export class Player {
  group = new THREE.Group();
  private body: THREE.Mesh;
  private arms: THREE.Group[] = [];
  private legs: THREE.Group[] = [];
  private walkPhase = 0;
  private keys = new Set<string>();
  private enabled = false;
  private cameraYaw = 0;
  private cameraPitch = 0.58;
  private pointerLockRequested = false;
  private running = false;
  private moveTouch = new Set<MoveKey>();
  private lookPointer: number | null = null;
  private lastX = 0;
  private lastY = 0;
  private interactionLook: THREE.Vector3 | null = null;
  private interactionLookUntil = 0;
  private readonly radius = 0.42;
  private readonly cameraRaycaster = new THREE.Raycaster();
  private pedestrianCollisions: Array<{ x: number; z: number; radius: number }> = [];
  private readonly cameraDesiredDistance = 6.2;
  private readonly cameraClearance = 0.38;
  private readonly cameraFloorHeight = 0.72;
  private cameraCurrentDistance = 6.2;

  constructor(
    private scene: THREE.Scene,
    private camera: THREE.PerspectiveCamera,
    private colliders: THREE.Box3[],
    private walkableSegments: WalkableSegment[]
  ) {
    // Match the street NPC proportions, materials and silhouette so the player
    // belongs to the same crowd instead of looking like a different game character.
    const jacket = new THREE.MeshStandardMaterial({ color: '#6d3430', roughness: 0.92 });
    const skin = new THREE.MeshStandardMaterial({ color: '#c99270', roughness: 0.9 });
    const trousers = new THREE.MeshStandardMaterial({ color: '#303b43', roughness: 0.96 });
    const hair = new THREE.MeshStandardMaterial({ color: '#342a25', roughness: 1 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: '#211f1d', roughness: 0.85 });

    // Keep the avatar's silhouette compact and human-sized. The previous wide
    // capsule torso and oversized spherical head made the player look like a toy.
    this.body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.56, 4, 7), jacket);
    this.body.position.y = 1.08;
    this.body.castShadow = true;
    this.group.add(this.body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), skin);
    head.position.y = 1.68;
    head.castShadow = true;
    this.group.add(head);

    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.195, 12, 9), hair);
    hairCap.scale.set(1, 0.56, 1);
    hairCap.position.set(0, 1.78, 0.015);
    this.group.add(hairCap);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), skin);
    nose.scale.set(0.72, 0.72, 1.25);
    nose.position.set(0, 1.66, -0.177);
    this.group.add(nose);

    for (const side of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(side * 0.205, 1.32, 0);
      const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.39, 3, 7), jacket);
      sleeve.position.y = -0.20;
      sleeve.rotation.z = side * -0.12;
      sleeve.castShadow = true;
      arm.add(sleeve);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), skin);
      hand.position.y = -0.48;
      hand.castShadow = true;
      arm.add(hand);
      this.arms.push(arm);
      this.group.add(arm);
    }

    for (const side of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(side * 0.12, 0.72, 0);
      const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.42, 3, 7), trousers);
      limb.position.y = -0.25;
      limb.castShadow = true;
      leg.add(limb);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.28), shoeMat);
      shoe.position.set(0, -0.5, -0.055);
      shoe.castShadow = true;
      leg.add(shoe);
      this.legs.push(leg);
      this.group.add(leg);
    }

    addCharacterDetails(this.group, { skin, coat: jacket, hair, flatCap: true, scarf: true });

    this.group.position.set(0, 0, 0);
    this.group.rotation.y = 0;
    scene.add(this.group);

    const movementKeys: Record<string, string> = {
      KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd',
      ArrowUp: 'arrowup', ArrowDown: 'arrowdown',
      ArrowLeft: 'arrowleft', ArrowRight: 'arrowright',
      ShiftLeft: 'shift', ShiftRight: 'shift'
    };
    const movementKeySet = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift']);
    const normalizeKey = (event: KeyboardEvent) => {
      const byCode = movementKeys[event.code];
      if (byCode) return byCode;
      const byKey = event.key.toLowerCase();
      return movementKeySet.has(byKey) ? byKey : '';
    };

    // Listen on window in capture phase: this works regardless of canvas focus,
    // pointer lock state, or which element currently owns keyboard focus.
    const onKeyDown = (event: KeyboardEvent) => {
      const key = normalizeKey(event);
      if (!key) return;
      event.preventDefault();
      this.keys.add(key);
    };
    const onKeyUp = (event: KeyboardEvent) => {
      const key = normalizeKey(event);
      if (key) {
        event.preventDefault();
        this.keys.delete(key);
      }
    };
    window.addEventListener('keydown', onKeyDown, { capture: true, passive: false });
    window.addEventListener('keyup', onKeyUp, { capture: true, passive: false });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.moveTouch.clear();
      this.running = false;
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.keys.clear();
        this.moveTouch.clear();
        this.running = false;
      }
    });

    const canvas = document.getElementById('game') as HTMLCanvasElement;
    // Desktop: click the game area once to capture the mouse, then move horizontally to orbit.
    canvas.addEventListener('click', () => {
      if (!this.enabled || window.innerWidth <= 700 || document.pointerLockElement === canvas) return;
      canvas.requestPointerLock?.();
    });
    document.addEventListener('pointerlockchange', () => {
      this.pointerLockRequested = document.pointerLockElement === canvas;
    });
    document.addEventListener('mousemove', (event) => {
      if (this.enabled && document.pointerLockElement === canvas) {
        this.cameraYaw -= event.movementX * 0.003;
        this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + event.movementY * 0.003, -0.42, 1.12);
      }
    });

    this.bindMobile();
  }

  private bindMobile() {
    document.querySelectorAll<HTMLButtonElement>('[data-move]').forEach((button) => {
      const key = button.dataset.move as MoveKey;
      const down = (event: PointerEvent) => {
        event.preventDefault();
        this.moveTouch.add(key);
        button.classList.add('active');
        try { button.setPointerCapture(event.pointerId); } catch { /* Pointer capture may be unavailable. */ }
      };
      const up = (event: PointerEvent) => {
        event.preventDefault();
        this.moveTouch.delete(key);
        button.classList.remove('active');
      };
      button.addEventListener('pointerdown', down);
      button.addEventListener('pointerup', up);
      button.addEventListener('pointercancel', up);
      button.addEventListener('lostpointercapture', up);
    });

    document.querySelectorAll<HTMLButtonElement>('[data-action="run"]').forEach((button) => {
      const down = (event: PointerEvent) => {
        event.preventDefault();
        this.running = true;
        button.classList.add('active');
        try { button.setPointerCapture(event.pointerId); } catch { /* Ignore unsupported capture. */ }
      };
      const up = () => {
        this.running = false;
        button.classList.remove('active');
      };
      button.addEventListener('pointerdown', down);
      button.addEventListener('pointerup', up);
      button.addEventListener('pointercancel', up);
      button.addEventListener('lostpointercapture', up);
    });

    const zone = document.getElementById('look-zone');
    if (!zone) return;
    zone.addEventListener('pointerdown', (event: PointerEvent) => {
      event.preventDefault();
      this.lookPointer = event.pointerId;
      this.lastX = event.clientX;
      this.lastY = event.clientY;
      try { zone.setPointerCapture(event.pointerId); } catch { /* Ignore unsupported capture. */ }
    });
    zone.addEventListener('pointermove', (event: PointerEvent) => {
      if (this.lookPointer !== event.pointerId) return;
      event.preventDefault();
      this.cameraYaw -= (event.clientX - this.lastX) * 0.008;
      this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + (event.clientY - this.lastY) * 0.008, -0.42, 1.12);
      this.lastX = event.clientX;
      this.lastY = event.clientY;
    });
    const endLook = (event: PointerEvent) => {
      if (this.lookPointer === event.pointerId) this.lookPointer = null;
    };
    zone.addEventListener('pointerup', endLook);
    zone.addEventListener('pointercancel', endLook);
    zone.addEventListener('lostpointercapture', endLook);
  }

  setEnabled(value: boolean) {
    this.enabled = value;

    if (!value) {
      // Release the captured mouse whenever a modal/menu opens.
      // This restores the normal cursor so travel destinations and UI buttons
      // can be clicked immediately without pressing Escape first.
      this.keys.clear();
      this.moveTouch.clear();
      this.running = false;
      const canvas = document.getElementById('game') as HTMLCanvasElement | null;
      if (canvas && document.pointerLockElement === canvas) {
        document.exitPointerLock?.();
      }
    }
  }

  setWalkableSegments(segments: WalkableSegment[]) {
    this.walkableSegments = segments;
  }

  setSpawnPosition(position: THREE.Vector3, heading = 0) {
    this.group.position.copy(position);
    this.group.rotation.y = heading;
    this.cameraYaw = heading;
    this.cameraPitch = 0.58;
    this.cameraCurrentDistance = this.cameraDesiredDistance;
    this.keys.clear();
    this.moveTouch.clear();
    this.interactionLook = null;
    const target = position.clone().add(new THREE.Vector3(0, 1.35, 0));
    this.camera.position.copy(target).add(new THREE.Vector3(Math.sin(heading) * this.cameraDesiredDistance, 2.7, Math.cos(heading) * this.cameraDesiredDistance));
    this.camera.lookAt(target);
  }

  update(dt: number, pedestrianCollisions: Array<{ x: number; z: number; radius: number }> = []) {
    this.pedestrianCollisions = pedestrianCollisions;
    if (!this.enabled) {
      // Keep framing the interacted model while a panel is open; no movement.
      this.updateCamera(dt);
      return;
    }

    const forward = this.keys.has('w') || this.keys.has('arrowup') || this.moveTouch.has('forward');
    const back = this.keys.has('s') || this.keys.has('arrowdown') || this.moveTouch.has('back');
    const left = this.keys.has('a') || this.keys.has('arrowleft') || this.moveTouch.has('left');
    const right = this.keys.has('d') || this.keys.has('arrowright') || this.moveTouch.has('right');
    const isRunning = this.keys.has('shift') || this.running;

    // Movement is camera-relative: W/S move along the view direction and A/D strafe.
    // Keep cameraYaw independent from the character's facing so held keys cannot add
    // another 90 degrees every frame (the previous source of spinning/incorrect movement).
    const localX = Number(right) - Number(left);
    const localZ = Number(back) - Number(forward);
    const movement = new THREE.Vector3(localX, 0, localZ);

    if (movement.lengthSq() > 0) {
      movement.normalize();
      const sin = Math.sin(this.cameraYaw);
      const cos = Math.cos(this.cameraYaw);
      const worldX = movement.x * cos + movement.z * sin;
      const worldZ = -movement.x * sin + movement.z * cos;
      const distance = (isRunning ? 7.2 : 4.2) * dt;
      this.moveWithCollisions(worldX * distance, worldZ * distance);

      // Face the direction of travel while the camera remains independently controllable.
      const heading = Math.atan2(-worldX, -worldZ);
      this.group.rotation.y = heading;
      this.walkPhase += dt * (isRunning ? 11.5 : 7.2);
      const stride = Math.sin(this.walkPhase) * (isRunning ? 0.62 : 0.42);
      this.legs[0].rotation.x = stride;
      this.legs[1].rotation.x = -stride;
      this.arms[0].rotation.x = -stride * 0.72;
      this.arms[1].rotation.x = stride * 0.72;
      this.body.position.y = 1.08 + Math.abs(Math.sin(this.walkPhase * 2)) * (isRunning ? 0.035 : 0.016);
    } else {
      this.legs[0].rotation.x *= 0.78;
      this.legs[1].rotation.x *= 0.78;
      this.arms[0].rotation.x *= 0.78;
      this.arms[1].rotation.x *= 0.78;
    }

    this.group.position.x = THREE.MathUtils.clamp(this.group.position.x, -5650, 5650);
    this.group.position.z = THREE.MathUtils.clamp(this.group.position.z, -5000, 5000);
    this.updateCamera(dt);
  }

  private moveWithCollisions(deltaX: number, deltaZ: number) {
    const currentX = this.group.position.x;
    const currentZ = this.group.position.z;
    const nextX = THREE.MathUtils.clamp(currentX + deltaX, -5650, 5650);
    const nextZ = THREE.MathUtils.clamp(currentZ + deltaZ, -5000, 5000);

    // OSM pedestrian segments are a navigation aid, not a hard movement lock.
    // Some mapped ways have incomplete widths or disconnected centre-lines; never
    // let that data freeze the player. Building collision boxes remain authoritative.
    // OSM walkability is used for route planning only. It must never veto
    // real-time player input; only actual building colliders can stop movement.
    if (!this.collides(nextX, nextZ)) {
      this.group.position.set(nextX, this.group.position.y, nextZ);
      return;
    }

    // Axis-separated collision response lets the player slide along walls.
    if (!this.collides(nextX, currentZ)) this.group.position.x = nextX;
    if (!this.collides(this.group.position.x, nextZ)) this.group.position.z = nextZ;
  }

  private collides(x: number, z: number) {
    const hitsBuilding = this.colliders.some((box) =>
      x > box.min.x - this.radius &&
      x < box.max.x + this.radius &&
      z > box.min.z - this.radius &&
      z < box.max.z + this.radius
    );
    if (hitsBuilding) return true;
    return this.pedestrianCollisions.some((pedestrian) => {
      const minimumDistance = this.radius + pedestrian.radius + 0.035;
      const dx = x - pedestrian.x;
      const dz = z - pedestrian.z;
      return dx * dx + dz * dz < minimumDistance * minimumDistance;
    });
  }

  lookAtInteraction(target: THREE.Vector3) {
    const direction = target.clone().sub(this.group.position);
    direction.y = 0;
    if (direction.lengthSq() > 0.001) {
      direction.normalize();
      this.cameraYaw = Math.atan2(-direction.x, -direction.z);
      this.interactionLook = target.clone();
      this.interactionLookUntil = performance.now() + 1800;
    }
  }

  private updateCamera(dt: number) {
    // Orbit camera with collision: walls/buildings pull the camera toward the player.
    // Horizontal floor surfaces are handled as a vertical height limit instead of
    // shortening the orbit, so looking down never lets the camera pass below ground.
    const horizontalDistance = Math.cos(this.cameraPitch) * this.cameraDesiredDistance;
    const offset = new THREE.Vector3(
      Math.sin(this.cameraYaw) * horizontalDistance,
      Math.sin(this.cameraPitch) * this.cameraDesiredDistance,
      Math.cos(this.cameraYaw) * horizontalDistance
    );
    const target = this.group.position.clone().add(new THREE.Vector3(0, 1.35, 0));
    const direction = offset.clone().normalize();
    const desired = target.clone().add(offset);
    let allowedDistance = this.cameraDesiredDistance;

    this.cameraRaycaster.set(target, direction);
    this.cameraRaycaster.far = this.cameraDesiredDistance;
    const intersections = this.cameraRaycaster.intersectObjects(this.scene.children, true);

    for (const hit of intersections) {
      // Never collide with the player model itself.
      let ancestor: THREE.Object3D | null = hit.object;
      let belongsToPlayer = false;
      while (ancestor) {
        if (ancestor === this.group) {
          belongsToPlayer = true;
          break;
        }
        ancestor = ancestor.parent;
      }
      if (belongsToPlayer || !hit.face) continue;

      const normalMatrix = new THREE.Matrix3().getNormalMatrix(hit.object.matrixWorld);
      const worldNormal = hit.face.normal.clone().applyMatrix3(normalMatrix).normalize();

      // Floors: keep the camera above the ground. Roofs/ceilings: do not pass
      // through the underside; stop just before the horizontal surface.
      if (Math.abs(worldNormal.y) >= 0.72) {
        if (worldNormal.y < -0.72 && direction.y > 0.001) {
          allowedDistance = Math.min(allowedDistance, Math.max(0.15, hit.distance - this.cameraClearance));
        }
        continue;
      }

      // Walls, facades, pillars, props and other non-horizontal geometry.
      allowedDistance = Math.min(allowedDistance, Math.max(0.15, hit.distance - this.cameraClearance));
      break;
    }

    // Do not let the camera dip through the ground plane, even when the ray
    // does not hit a horizontal surface (for example at the edge of a map).
    if (direction.y < -0.001) {
      const floorDistance = (target.y - this.cameraFloorHeight) / -direction.y;
      if (floorDistance > 0) allowedDistance = Math.min(allowedDistance, floorDistance);
    }

    this.cameraRaycaster.far = allowedDistance;
    const distanceRate = allowedDistance < this.cameraCurrentDistance ? 18 : 5;
    this.cameraCurrentDistance += (allowedDistance - this.cameraCurrentDistance) * (1 - Math.exp(-distanceRate * dt));
    const finalDistance = Math.min(this.cameraCurrentDistance, allowedDistance + 0.02);
    const cameraPosition = target.clone().addScaledVector(direction, finalDistance);
    cameraPosition.y = Math.max(this.cameraFloorHeight, cameraPosition.y);
    this.camera.position.copy(cameraPosition);

    const focus = this.interactionLook && performance.now() < this.interactionLookUntil ? this.interactionLook : target;
    if (focus === target) this.interactionLook = null;
    this.camera.lookAt(focus);
  }

  nearest(objects: THREE.Object3D[], range: number) {
    let best: THREE.Object3D | null = null;
    let distance = range;
    for (const object of objects) {
      const current = this.group.position.distanceTo(object.getWorldPosition(new THREE.Vector3()));
      if (current < distance) {
        best = object;
        distance = current;
      }
    }
    return best;
  }

  getPosition() {
    return this.group.position;
  }
}
