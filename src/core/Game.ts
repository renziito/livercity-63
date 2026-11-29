import { gameVariables } from '../data/variables';
import * as THREE from 'three';
import { buildCity } from '../world/City';
import { Player } from '../player/Player';
import { MissionManager } from '../missions/MissionManager';
import { UI } from '../ui/UI';
import { LIVERPOOL_LOCATIONS } from '../data/locations';
import { MathewStreetNPCs } from '../world/MathewStreetNPCs';

export class Game {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 1000);
  renderer: THREE.WebGLRenderer;
  player: Player;
  missions: MissionManager;
  ui: UI;
  clock = new THREE.Clock();
  interactables: THREE.Object3D[] = [];
  started = false;
  private city: ReturnType<typeof buildCity>;
  private pedestrians: MathewStreetNPCs;

  private resize = () => {
    const width = window.visualViewport?.width ?? window.innerWidth;
    const height = window.visualViewport?.height ?? window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth <= 700 ? 1.25 : 1.7));
  };

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: window.innerWidth > 700,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth <= 700 ? 1.25 : 1.7));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = window.innerWidth > 700;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;

    this.scene.background = new THREE.Color('#aab8b5');
    this.scene.fog = new THREE.Fog('#aab8b5', 145, 430);
    this.camera.position.set(0, 5, 9);
    this.scene.add(new THREE.HemisphereLight('#e6e9df', '#4c4a43', 1.45));

    const sun = new THREE.DirectionalLight('#f7d9ad', 2.45);
    sun.position.set(-18, 30, 14);
    sun.castShadow = window.innerWidth > 700;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -35;
    sun.shadow.camera.right = 35;
    sun.shadow.camera.top = 35;
    sun.shadow.camera.bottom = -35;
    this.scene.add(sun);

    const city = buildCity();
    this.city = city;
    this.scene.add(city.group);
    this.pedestrians = new MathewStreetNPCs();
    this.scene.add(this.pedestrians.group);
    this.interactables = city.interactables;
    const startButton = document.getElementById('start-button') as HTMLButtonElement | null;
    if (startButton) startButton.disabled = true;
    city.ready.then(() => {
      this.player.setSpawnPosition(city.spawnPosition);
      if (startButton) {
        startButton.disabled = false;
        startButton.innerHTML = 'ENTRAR A LIVERCITY <span>→</span>';
      }
    }).catch(error => {
      console.error('LiverCity world data unavailable:', error);
      window.dispatchEvent(new CustomEvent('livercity-world-error', { detail: String(error) }));
    });
    this.player = new Player(this.scene, this.camera, city.colliders, city.walkableSegments);
    this.missions = new MissionManager();
    this.ui = new UI(this.missions);

    this.ui.bindStart(() => {
      this.started = true;
      this.player.setEnabled(true);
    });
    this.ui.bindInteract(() => this.interact());
    this.ui.bindMap(() => this.ui.toggleMap());
    window.addEventListener('livercity-location-open', () => this.player.setEnabled(false));
    window.addEventListener('livercity-location-close', () => this.player.setEnabled(this.started));
    window.addEventListener('livercity-travel-selected', (event) => {
      const destinationId = (event as CustomEvent<{ id: string }>).detail?.id;
      if (!destinationId) return;
      const journey = this.city.travelTo(destinationId);
      if (!journey) {
        this.ui.notify('No se encontró una calle peatonal para este destino.');
        return;
      }
      this.player.setWalkableSegments(journey.walkableSegments);
      this.pedestrians.moveToZone(journey.position, destinationId === 'cavern' ? 18 : 15);
      this.player.setSpawnPosition(journey.position, journey.heading ?? 0);
      this.ui.closeTravel();
      this.ui.notify('LLEGASTE A ' + journey.destination.label.toUpperCase() + ' · EXPLORA ESTA ZONA');
    });
    window.addEventListener('livercity-return-station', () => {
      this.player.setWalkableSegments(this.city.walkableSegments);
      this.pedestrians.moveToZone(this.city.spawnPosition, 14);
      this.player.setSpawnPosition(this.city.spawnPosition);
      this.ui.closeTravel();
      this.ui.notify('LIME STREET STATION · TAQUILLA');
    });
    window.addEventListener('resize', this.resize);
    window.visualViewport?.addEventListener('resize', this.resize);
    this.player.setEnabled(false);
    this.animate();
  }

  private interact() {
    const target = this.player.nearest(this.interactables, 4.8);
    if (!target) return;

    const id = target.userData.interactionId as string;
    const lookAt = target.userData.lookAt as THREE.Vector3 | undefined;
    const targetPosition = lookAt ?? target.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 2, 0));
    this.player.lookAtInteraction(targetPosition);

    if (id === 'travel-hub') {
      this.ui.openTravel();
      return;
    }

    if (id === gameVariables.characters.john.id) {
      this.ui.openProtagonistDialogue();
      return;
    }

    if (this.missions.stage === 'to-shop' && id === this.missions.currentMission?.targetId) {
      this.missions.findInstrument();
      this.ui.notify('¡OBJETIVO CUMPLIDO! · REGRESA CON JACK');
    }

    const location = target.userData.location ?? LIVERPOOL_LOCATIONS.find((place) => place.id === id);
    if (location) {
      this.ui.openLocation(location);
    }
  }

  private animate = () => {
    requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.pedestrians.update(dt);
    if (this.started) {
      this.player.update(dt, this.pedestrians.getCollisionCircles());
      const target = this.player.nearest(this.interactables, 4.8);
      this.ui.setInteraction(target ? (target.userData.prompt as string || 'INTERACT') : '');
      this.ui.updateMap(this.player.getPosition(), this.missions.target, this.missions.stage);
      this.ui.refresh();
    }
    this.renderer.render(this.scene, this.camera);
  };
}
