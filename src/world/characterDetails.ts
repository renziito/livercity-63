import * as THREE from 'three';

type DetailOptions = {
  skin: THREE.Material;
  coat: THREE.Material;
  hair: THREE.Material;
  flatCap?: boolean;
  scarf?: boolean;
  bag?: boolean;
};

/**
 * Small, cheap silhouette details shared by the player and the pedestrians.
 * No external models: just a few extra meshes on the existing rig.
 */
export function addCharacterDetails(root: THREE.Group, options: DetailOptions) {
  const eyeMaterial = new THREE.MeshStandardMaterial({ color: '#241d1a', roughness: 0.55 });
  const shirtMaterial = new THREE.MeshStandardMaterial({ color: '#d8cdb6', roughness: 0.9 });
  const brassMaterial = new THREE.MeshStandardMaterial({ color: '#b99b61', roughness: 0.45, metalness: 0.6 });
  const leatherMaterial = new THREE.MeshStandardMaterial({ color: '#4b3a30', roughness: 0.78 });

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), eyeMaterial);
    eye.position.set(side * 0.072, 1.70, -0.178);
    root.add(eye);

    const eyebrow = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.012, 0.015), options.hair);
    eyebrow.position.set(side * 0.072, 1.735, -0.185);
    root.add(eyebrow);

    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.045, 7, 6), options.skin);
    ear.position.set(side * 0.188, 1.66, 0.01);
    root.add(ear);

    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.22, 0.035), options.coat);
    lapel.position.set(side * 0.09, 1.40, -0.20);
    lapel.rotation.z = side * 0.32;
    root.add(lapel);

    const button = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 5), brassMaterial);
    button.position.set(side * 0.045, 1.22, -0.225);
    root.add(button);
  }

  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.012, 0.015), eyeMaterial);
  mouth.position.set(0, 1.62, -0.188);
  root.add(mouth);

  const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.20, 0.03), shirtMaterial);
  shirt.position.set(0, 1.39, -0.215);
  root.add(shirt);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.055, 12), leatherMaterial);
  belt.scale.z = 0.94;
  belt.position.set(0, 0.86, 0);
  root.add(belt);

  if (options.scarf) {
    const scarfMaterial = new THREE.MeshStandardMaterial({ color: '#8a3d32', roughness: 0.94 });
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 6, 12), scarfMaterial);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.set(0, 1.5, 0);
    root.add(scarf);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.03), scarfMaterial);
    tail.position.set(0.1, 1.32, -0.2);
    root.add(tail);
  }

  if (options.bag) {
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 0.12), leatherMaterial);
    bag.position.set(0.3, 0.95, 0);
    bag.castShadow = true;
    root.add(bag);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 6, 10, Math.PI), leatherMaterial);
    handle.position.set(0.3, 1.12, 0);
    root.add(handle);
  }

  if (options.flatCap) {
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.205, 12, 8), options.hair);
    crown.scale.set(1.05, 0.52, 1.05);
    crown.position.set(0, 1.84, 0.01);
    crown.castShadow = true;
    root.add(crown);

    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.035, 12), options.hair);
    brim.scale.set(1.05, 1, 0.55);
    brim.position.set(0, 1.79, -0.16);
    brim.castShadow = true;
    root.add(brim);
  }
}
