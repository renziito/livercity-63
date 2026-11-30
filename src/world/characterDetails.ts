import * as THREE from 'three';

type DetailOptions = {
  skin: THREE.Material;
  coat: THREE.Material;
  hair: THREE.Material;
  flatCap?: boolean;
};

/**
 * Small, cheap silhouette details shared by the player and the pedestrians.
 * No external models: just a few extra meshes on the existing rig.
 */
export function addCharacterDetails(root: THREE.Group, options: DetailOptions) {
  const eyeMaterial = new THREE.MeshStandardMaterial({ color: '#241d1a', roughness: 0.55 });
  const shirtMaterial = new THREE.MeshStandardMaterial({ color: '#d8cdb6', roughness: 0.9 });

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), eyeMaterial);
    eye.position.set(side * 0.072, 1.70, -0.178);
    root.add(eye);

    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.045, 7, 6), options.skin);
    ear.position.set(side * 0.188, 1.66, 0.01);
    root.add(ear);

    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.22, 0.035), options.coat);
    lapel.position.set(side * 0.09, 1.40, -0.20);
    lapel.rotation.z = side * 0.32;
    root.add(lapel);
  }

  const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.20, 0.03), shirtMaterial);
  shirt.position.set(0, 1.39, -0.215);
  root.add(shirt);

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
