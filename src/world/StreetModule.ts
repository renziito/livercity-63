import * as THREE from 'three';
import type { WalkableSegment } from './navigation';
import type { LocationInfo } from '../data/locations';

// Reusable "street module" contract. Every street builder returns this shape so
// City can mount it, add interactables, push colliders and route the player,
// exactly like buildMathewStreet. Simplified schematics are allowed ONLY when
// honest; real width/height/kerb are not invented. See docs/STREET_FRAMEWORK.md.

export type StreetSide = -1 | 1;

export type StreetModule = {
  /** Root group added to the city (scene graph). */
  group: THREE.Group;
  /** Interaction triggers (glowing ring + userData.location). */
  interactables: THREE.Object3D[];
  /** Solid colliders appended to city colliders. */
  colliders: THREE.Box3[];
  /** Pedestrian navigation segments. */
  walkableSegments: WalkableSegment[];
  /** Where the player enters. */
  spawnPosition: THREE.Vector3;
  /** Initial heading (radians). */
  heading?: number;
  /** Label for travel UI. */
  destinationLabel?: string;
};

/** Convert a street name to a stable id slug. */
export function streetSlug(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function emptyStreetModule(name: string, origin: THREE.Vector3): StreetModule {
  const group = new THREE.Group();
  group.name = name;
  group.position.set(0, 0, 0);
  return {
    group,
    interactables: [],
    colliders: [],
    walkableSegments: [],
    spawnPosition: origin.clone(),
    heading: 0,
    destinationLabel: name.toUpperCase()
  };
}

/** Minimal honest location for buildings without verified venue data. */
export function unknownBuildingLocation(args: {
  streetName: string;
  address?: string;
  lat: number;
  lon: number;
  world: { x: number; z: number };
  color?: string;
  side?: StreetSide;
}): LocationInfo {
  const slug = streetSlug(args.streetName);
  return {
    id: `${slug}-building`,
    name: args.streetName,
    shortName: args.streetName.toUpperCase(),
    address: args.address ?? `${args.streetName}, Liverpool`,
    lat: args.lat,
    lon: args.lon,
    description: `Edificio en ${args.streetName}. No tiene un local verificado asociado; no se inventan datos ni fotos.`,
    historicalNote: `${args.streetName}; edificio no catalogado individualmente.`,
    prompt: 'EXPLORAR',
    color: args.color ?? '#805744',
    streetViewHeading: args.side === -1 ? 90 : 270,
    streetViewPitch: 0,
    gallery: [],
    world: args.world
  };
}

// Re-export shared interaction component for street builders.
export { addInteractionRing } from './InteractionRing';
