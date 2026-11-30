import * as THREE from 'three';

// Glowing floor circle in front of an interactable building.
// It marks the spot the player must reach to open the venue panel.
// MeshBasicMaterial + toneMapped=false so UnrealBloomPass makes it glow.
const RING_COLOR = '#ffd27a';
const RING_CORE = '#fff3d6';

export type InteractionRingOptions = {
  color?: string;
  radius?: number;
  y?: number;
};

export function addInteractionRing(parent: THREE.Object3D, options: InteractionRingOptions = {}): THREE.Group {
  const color = options.color ?? RING_COLOR;
  const radius = options.radius ?? 1.05;
  const y = options.y ?? 0.07;

  const marker = new THREE.Group();
  marker.name = 'Interaction ring · glow';
  marker.userData.interactionRing = true;

  // Inner solid disc: soft additive fill so the circle reads on dark cobbles.
  const fill = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.82, 48),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })
  );
  fill.rotation.x = -Math.PI / 2;
  fill.position.y = y - 0.01;
  marker.add(fill);

  // Bright core ring.
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.78, radius, 48),
    new THREE.MeshBasicMaterial({ color: RING_CORE, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = y;
  marker.add(ring);

  // Outer glow halo; bloom amplifies this, pulse animates it.
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(radius, radius * 1.55, 48),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.42, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = y + 0.005;
  marker.add(halo);

  // Pulse without needing a per-frame hook in the scene graph.
  const startedAt = typeof performance !== 'undefined' ? performance.now() : 0;
  const haloMaterial = halo.material as THREE.MeshBasicMaterial;
  halo.onBeforeRender = () => {
    const t = ((typeof performance !== 'undefined' ? performance.now() : 0) - startedAt) / 1000;
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.4);
    haloMaterial.opacity = 0.22 + 0.28 * pulse;
    const s = 1 + 0.08 * pulse;
    halo.scale.set(s, s, s);
  };

  parent.add(marker);
  return marker;
}
