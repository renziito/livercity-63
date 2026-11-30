import { gameVariables } from '../data/variables';
import { LIVERPOOL_LOCATIONS, type LocationInfo } from '../data/locations';
import { LIVERPOOL_TRAVEL_DESTINATIONS } from '../data/travel';
import { LIVERPOOL_SATELLITE_URL, worldToMapPercent } from '../data/geography';
import type { MissionManager } from '../missions/MissionManager';
import { resolveLocationPhotos } from '../data/venueMedia';
import type { EmbeddedPhoto, SocialLink } from '../data/locations';

type MapTarget = { x: number; z: number; label: string } | null;

export class UI {
  private interaction = document.getElementById('interaction')!;
  private dialogue = document.getElementById('dialogue')!;
  private dialogueText = document.getElementById('dialogue-text')!;
  private speaker = document.getElementById('speaker')!;
  private step = 0;
  private dialogueLines: string[] = [...gameVariables.openingMission.dialogue];
  private dialogueMode: 'offer' | 'none' = 'none';
  private mapZoom = 1;
  private travelBuilt = false;

  constructor(private missions: MissionManager) {
    document.title = gameVariables.game.title;
    const brand = document.querySelector('.brand');
    if (brand) brand.textContent = gameVariables.game.title;
    const startLogo = document.querySelector('.start-logo');
    if (startLogo) startLogo.textContent = gameVariables.game.title;

    document.getElementById('dialogue-next')!.addEventListener('click', () => this.nextDialogue());
    document.getElementById('map-close')!.addEventListener('click', () => this.toggleMap(false));
    document.getElementById('map-button')!.addEventListener('click', () => this.toggleMap());
    document.getElementById('station-button')?.addEventListener('click', () => window.dispatchEvent(new Event('livercity-return-station')));
    document.getElementById('map-zoom-in')?.addEventListener('click', () => this.setMapZoom(0.35));
    document.getElementById('map-zoom-out')?.addEventListener('click', () => this.setMapZoom(-0.35));
    document.getElementById('map-zoom-reset')?.addEventListener('click', () => { this.mapZoom = 1; this.applyMapZoom(); });
    // The minimap is intentionally disabled in the current build.
    // Keep the UI initialization safe when its DOM element is absent.
    document.getElementById('minimap')?.addEventListener('click', () => this.toggleMap(true));
    document.getElementById('location-close')!.addEventListener('click', () => this.closeLocation());
    document.getElementById('travel-close')?.addEventListener('click', () => this.closeTravel());
    this.buildTravelDoors();
    document.querySelector('[data-action="interact"]')?.addEventListener('click', () => {
      window.dispatchEvent(new Event('game-interact'));
    });
    this.buildMaps();
  }

  private buildMaps() {
    document.querySelectorAll<HTMLElement>('[data-map-surface]').forEach((surface) => {
      const content = document.createElement('div');
      content.className = 'map-content';
      content.dataset.mapContent = '';
      content.style.backgroundImage = 'url("' + LIVERPOOL_SATELLITE_URL + '")';
      surface.appendChild(content);
      surface.addEventListener('wheel', (event) => {
        event.preventDefault();
        this.setMapZoom(event.deltaY < 0 ? 0.2 : -0.2);
      }, { passive: false });

      for (const location of LIVERPOOL_LOCATIONS) {
        const marker = document.createElement('button');
        marker.type = 'button';
        marker.className = 'geo-place-pin';
        marker.textContent = '•';
        marker.title = location.name;
        marker.setAttribute('aria-label', `Explorar ${location.name}`);
        const point = worldToMapPercent(location.world);
        marker.style.left = `${point.x}%`;
        marker.style.top = `${point.y}%`;
        marker.addEventListener('click', (event) => {
          event.stopPropagation();
          this.openLocation(location.id);
        });
        content.appendChild(marker);
      }

      const player = document.createElement('span');
      player.className = 'map-player';
      player.dataset.mapPlayer = '';
      content.appendChild(player);

      const objective = document.createElement('span');
      objective.className = 'map-objective';
      objective.dataset.mapObjective = '';
      objective.textContent = '◆';
      objective.hidden = true;
      content.appendChild(objective);

      const mission = document.createElement('span');
      mission.className = 'map-mission';
      mission.dataset.mapMission = '';
      mission.textContent = 'J';
      const jackPlace = LIVERPOOL_LOCATIONS.find((place) => place.id === 'st-peters')!;
      const jackPoint = worldToMapPercent({ x: jackPlace.world.x, z: jackPlace.world.z + 10 });
      mission.style.left = `${jackPoint.x}%`;
      mission.style.top = `${jackPoint.y}%`;
      content.appendChild(mission);
    });
  }

  private setMapZoom(delta: number) {
    this.mapZoom = Math.max(1, Math.min(4.5, this.mapZoom + delta));
    this.applyMapZoom();
  }

  private applyMapZoom() {
    document.querySelectorAll<HTMLElement>('[data-map-content]').forEach((content) => {
      content.style.transform = 'scale(' + this.mapZoom + ')';
    });
    document.querySelectorAll<HTMLElement>('[data-map-zoom-level]').forEach((label) => {
      label.textContent = Math.round(this.mapZoom * 100) + '%';
    });
  }

  bindStart(callback: () => void) {
    document.getElementById('start-button')!.addEventListener('click', () => {
      document.getElementById('start-screen')!.classList.add('hidden');
      window.setTimeout(() => document.getElementById('start-screen')?.remove(), 750);
      callback();
    });
  }

  bindInteract(callback: () => void) {
    window.addEventListener('game-interact', callback);
    window.addEventListener('keydown', (event) => {
      if (event.key.toLowerCase() === 'e' && !this.dialogueVisible() && !this.locationVisible()) callback();
    });
  }

  bindMap(callback: () => void) {
    window.addEventListener('keydown', (event) => {
      if (event.key.toLowerCase() === 'm' && !this.dialogueVisible() && !this.locationVisible()) callback();
    });
  }

  toggleMap(force?: boolean) {
    const panel = document.getElementById('map-panel')!;
    const open = force === undefined ? panel.hidden : force;
    panel.hidden = !open;
    document.getElementById('minimap')?.classList.toggle('map-expanded', open);
  }

  updateMap(position: { x: number; z: number }, target: MapTarget, missionStage: string) {
    const playerPoint = worldToMapPercent(position);
    document.querySelectorAll<HTMLElement>('[data-map-player]').forEach((marker) => {
      marker.style.left = `${playerPoint.x}%`;
      marker.style.top = `${playerPoint.y}%`;
    });

    document.querySelectorAll<HTMLElement>('[data-map-objective]').forEach((marker) => {
      if (!target) {
        marker.hidden = true;
        return;
      }
      const point = worldToMapPercent(target);
      marker.hidden = false;
      marker.style.left = `${point.x}%`;
      marker.style.top = `${point.y}%`;
      marker.title = target.label;
    });

    document.querySelectorAll<HTMLElement>('[data-map-mission]').forEach((marker) => {
      marker.hidden = missionStage !== 'available';
    });

    document.querySelectorAll<HTMLElement>('[data-map-status]').forEach((element) => {
      element.textContent = missionStage === 'available'
        ? 'MISIÓN DISPONIBLE · BUSCA A JACK'
        : missionStage === 'to-shop'
          ? 'MISIÓN · VE AL LUGAR INDICADO'
          : missionStage === 'return-to-jack'
            ? 'MISIÓN · REGRESA CON JACK'
            : 'MISIÓN DEL NIVEL COMPLETADA';
    });
  }

  private buildTravelDoors() {
    if (this.travelBuilt) return;
    const grid = document.getElementById('travel-destinations');
    if (!grid) return;
    for (const destination of LIVERPOOL_TRAVEL_DESTINATIONS) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'travel-door ticket-option';
      button.dataset.travelId = destination.id;
      button.style.setProperty('--door-color', destination.color);
      const category = document.createElement('span');
      category.className = 'travel-door-category';
      category.textContent = destination.category;
      const title = document.createElement('strong');
      title.textContent = destination.label;
      const subtitle = document.createElement('small');
      subtitle.textContent = destination.subtitle;
      const action = document.createElement('span');
      action.className = 'travel-door-action';
      action.textContent = 'COMPRAR TICKET →';
      button.append(category, title, subtitle, action);
      button.addEventListener('click', () => {
        window.dispatchEvent(new CustomEvent('livercity-travel-selected', { detail: { id: destination.id } }));
      });
      grid.appendChild(button);
    }
    this.travelBuilt = true;
  }

  openTravel() {
    this.toggleMap(false);
    const panel = document.getElementById('travel-panel');
    if (!panel) return;
    panel.hidden = false;
    window.dispatchEvent(new Event('livercity-location-open'));
    this.setInteraction('');
  }

  closeTravel() {
    const panel = document.getElementById('travel-panel');
    if (!panel || panel.hidden) return;
    panel.hidden = true;
    window.dispatchEvent(new Event('livercity-location-close'));
  }

  private photoRequest = 0;
  private photoAbort: AbortController | null = null;

  openLocation(locationOrId: string | LocationInfo) {
    const base = typeof locationOrId === 'string'
      ? LIVERPOOL_LOCATIONS.find((place) => place.id === locationOrId)
      : locationOrId;
    if (!base) return;

    // Merge curated data (e.g. approved photos, socials) with scene-built data.
    const curated = LIVERPOOL_LOCATIONS.find((place) => place.id === base.id);
    const location: LocationInfo = {
      ...(curated ?? {} as LocationInfo),
      ...base,
      gallery: base.gallery?.length ? base.gallery : (curated?.gallery ?? []),
      photos: base.photos ?? curated?.photos,
      socials: base.socials ?? curated?.socials,
      website: base.website ?? curated?.website,
      beatlesReason: base.beatlesReason ?? curated?.beatlesReason,
      mapsQuery: base.mapsQuery ?? curated?.mapsQuery,
      photosQuery: base.photosQuery ?? curated?.photosQuery
    };

    this.toggleMap(false);
    const panel = document.getElementById('location-panel')!;
    document.getElementById('location-name')!.textContent = location.name;
    document.getElementById('location-address')!.textContent = location.address;
    document.getElementById('location-description')!.textContent = location.description;
    document.getElementById('location-history')!.textContent = location.historicalNote;

    // Small top message: why this venue matters to Beatles fans.
    const beatles = document.getElementById('location-beatles')!;
    const beatlesText = (location.beatlesReason ?? '').trim() || (location.historicalNote ?? '').trim();
    beatles.textContent = beatlesText;
    beatles.hidden = !beatlesText;

    // Street View / Google Maps embed.
    const mapsKey = document.querySelector<HTMLMetaElement>('meta[name="google-maps-embed-key"]')?.content.trim() ?? '';
    const streetView = document.getElementById('street-view-frame') as HTMLIFrameElement;
    const streetViewPlaceholder = document.getElementById('street-view-placeholder');
    const streetViewLink = document.getElementById('street-view-link') as HTMLAnchorElement;
    const googleMapsUrl = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${location.lat},${location.lon}`;
    streetViewLink.href = googleMapsUrl;

    const mapsQuery = (location.mapsQuery ?? `${location.name}, ${location.address}`).trim();
    if (mapsKey && !mapsKey.includes('%VITE_')) {
      const embedUrl = new URL('https://www.google.com/maps/embed/v1/streetview');
      embedUrl.searchParams.set('key', mapsKey);
      embedUrl.searchParams.set('location', `${location.lat},${location.lon}`);
      embedUrl.searchParams.set('heading', String(location.streetViewHeading));
      embedUrl.searchParams.set('pitch', String(location.streetViewPitch));
      embedUrl.searchParams.set('fov', '80');
      streetView.src = embedUrl.toString();
    } else {
      // Official keyless Google Maps embed; Google-hosted photos stay inside Google's widget.
      streetView.src = `https://www.google.com/maps?q=${encodeURIComponent(mapsQuery)}&output=embed`;
    }
    streetView.hidden = false;
    if (streetViewPlaceholder) streetViewPlaceholder.hidden = true;

    this.renderFacts(location);
    this.renderLandmarks(location);
    this.renderPhotos(location);
    this.renderLinks(location);

    panel.hidden = false;
    window.dispatchEvent(new Event('livercity-location-open'));
    this.setInteraction('');
  }

  // Verified facts about the venue. Only renders fields that exist; no empty block.
  private renderFacts(location: LocationInfo) {
    const container = document.getElementById('location-facts')!;
    container.replaceChildren();
    const facts: Array<[string, string]> = [];
    if (location.category) facts.push(['Tipo', location.category]);
    if (location.status) facts.push(['Estado', location.status]);
    if (location.openingHours) facts.push(['Horario', location.openingHours]);
    if (location.wheelchair) facts.push(['Acceso', location.wheelchair]);
    if (location.floorLocation) facts.push(['Ubicación', location.floorLocation]);
    if (location.listed) facts.push(['Protección', location.listed]);
    if (location.originalName) facts.push(['Nombre original', location.originalName]);
    if (location.yearOpened) facts.push(['Año', location.yearOpened]);
    if (location.famousFor) facts.push(['Por qué es icónico', location.famousFor]);
    if (location.phone) facts.push(['Teléfono', location.phone]);
    if (location.email) facts.push(['Email', location.email]);
    for (const [label, value] of facts) {
      const row = document.createElement('div');
      row.className = 'location-fact';
      const key = document.createElement('span');
      key.className = 'location-fact-label';
      key.textContent = label;
      const val = document.createElement('span');
      val.className = 'location-fact-value';
      val.textContent = value;
      row.append(key, val);
      container.appendChild(row);
    }
    if (location.wikipedia) {
      const link = document.createElement('a');
      link.className = 'location-wikipedia';
      link.href = location.wikipedia;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = 'Leer en Wikipedia ↗';
      container.appendChild(link);
    }
    container.hidden = !container.children.length;
  }

  // Nearby landmarks / iconic points. Optional iconic photo with attribution.
  private renderLandmarks(location: LocationInfo) {
    const section = document.getElementById('location-landmarks-section')!;
    const list = document.getElementById('location-landmarks')!;
    list.replaceChildren();
    const landmarks = location.landmarks ?? [];
    for (const landmark of landmarks) {
      const item = document.createElement('figure');
      item.className = 'location-landmark';
      if (landmark.photo?.src) {
        const image = document.createElement('img');
        image.src = /^https?:\/\//i.test(landmark.photo.src) ? landmark.photo.src : new URL(landmark.photo.src, document.baseURI).toString();
        image.alt = landmark.photo.caption || landmark.name;
        image.loading = 'lazy';
        image.referrerPolicy = 'no-referrer';
        image.addEventListener('error', () => image.remove());
        item.appendChild(image);
      }
      const caption = document.createElement('figcaption');
      const name = document.createElement('strong');
      name.textContent = landmark.kind ? `${landmark.name} · ${landmark.kind}` : landmark.name;
      caption.appendChild(name);
      if (landmark.note) {
        const note = document.createElement('span');
        note.textContent = landmark.note;
        caption.appendChild(note);
      }
      if (landmark.photo?.credit || landmark.source) {
        const credit = document.createElement('small');
        if (landmark.photo?.credit) credit.textContent = landmark.photo.credit;
        if (landmark.source) {
          const src = document.createElement('a');
          src.href = landmark.source;
          src.target = '_blank';
          src.rel = 'noopener noreferrer';
          src.textContent = 'Fuente';
          if (landmark.photo?.credit) credit.append(' · ');
          credit.appendChild(src);
        }
        caption.appendChild(credit);
      }
      item.appendChild(caption);
      list.appendChild(item);
    }
    section.hidden = !landmarks.length;
  }

  // Embedded photos. Priority: user-approved own photos -> curated internet
  // photos -> free-licensed Wikimedia Commons. Never renders an empty block.
  private renderPhotos(location: LocationInfo) {
    const section = document.getElementById('location-gallery-section')!;
    const gallery = document.getElementById('location-gallery')!;
    const requestId = ++this.photoRequest;
    this.photoAbort?.abort();
    const controller = new AbortController();
    this.photoAbort = controller;

    gallery.replaceChildren();
    section.hidden = true; // stay hidden until we actually have photos

    void (async () => {
      let photos: EmbeddedPhoto[] = [];
      try {
        photos = await resolveLocationPhotos(location, controller.signal);
      } catch {
        photos = [];
      }
      if (requestId !== this.photoRequest || controller.signal.aborted) return;
      gallery.replaceChildren();
      if (!photos.length) {
        section.hidden = true; // no empty photo block
        return;
      }
      for (const photo of photos) this.appendPhoto(gallery, photo, location);
      section.hidden = false;
    })();
  }

  private appendPhoto(gallery: HTMLElement, photo: EmbeddedPhoto, location: LocationInfo) {
    const figure = document.createElement('figure');
    const image = document.createElement('img');
    const rawSrc = photo.src;
    image.src = /^https?:\/\//i.test(rawSrc) ? rawSrc : new URL(rawSrc, document.baseURI).toString();
    image.alt = photo.caption || location.name;
    image.loading = 'lazy';
    image.referrerPolicy = 'no-referrer';
    image.addEventListener('error', () => { figure.remove(); this.maybeHideGallery(gallery); });
    const caption = document.createElement('figcaption');
    caption.textContent = photo.caption || '';
    const credit = document.createElement('small');
    const parts: string[] = [];
    if (photo.credit) parts.push(photo.credit);
    if (photo.license) parts.push(photo.license);
    credit.textContent = parts.join(' · ');
    if (photo.source) {
      const source = document.createElement('a');
      source.href = photo.source;
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      source.textContent = 'Fuente';
      source.className = 'photo-source';
      credit.append(' · ', source);
    }
    figure.append(image, caption, credit);
    gallery.appendChild(figure);
  }

  private maybeHideGallery(gallery: HTMLElement) {
    const section = document.getElementById('location-gallery-section');
    if (section && !gallery.querySelector('figure')) section.hidden = true;
  }

  private renderLinks(location: LocationInfo) {
    const website = document.getElementById('location-website') as HTMLAnchorElement;
    const socials = document.getElementById('location-socials')!;
    socials.replaceChildren();

    if (location.website) {
      website.href = location.website;
      website.hidden = false;
    } else {
      website.hidden = true;
    }

    const links: SocialLink[] = [...(location.socials ?? [])];
    for (const social of links) {
      const anchor = document.createElement('a');
      anchor.href = social.url;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      anchor.className = 'location-social';
      anchor.textContent = social.label;
      socials.appendChild(anchor);
    }
    socials.hidden = !links.length;
  }

  closeLocation() {
    const panel = document.getElementById('location-panel')!;
    panel.hidden = true;
    const frame = document.getElementById('street-view-frame') as HTMLIFrameElement;
    frame.removeAttribute('src');
    this.photoAbort?.abort();
    this.photoRequest++;
    const gallerySection = document.getElementById('location-gallery-section');
    if (gallerySection) gallerySection.hidden = true;
    window.dispatchEvent(new Event('livercity-location-close'));
  }

  private locationVisible() {
    return !document.getElementById('location-panel')!.hidden;
  }

  setInteraction(text: string) {
    this.interaction.hidden = !text || this.dialogueVisible() || this.locationVisible();
    document.getElementById('interaction-copy')!.textContent = text;
  }

  openProtagonistDialogue() {
    if (this.missions.stage === 'available') {
      const mission = this.missions.currentMission;
      if (!mission) {
        this.notify('¡Ya completaste todas las misiones de este nivel!');
        return;
      }
      this.dialogueMode = 'offer';
      this.step = 0;
      const character = gameVariables.characters[mission.characterId as keyof typeof gameVariables.characters];
      this.dialogueLines = mission.id.endsWith('-meet')
        ? [...gameVariables.openingMission.dialogue]
        : [mission.title, mission.objective, `Este capítulo transcurre entre ${mission.historicalDate}. ¡Sigamos con la historia!`];
      this.speaker.textContent = character.displayName.toUpperCase();
      this.dialogueText.textContent = this.dialogueLines[0];
      document.getElementById('dialogue-next')!.textContent = 'CONTINUAR →';
      this.dialogue.hidden = false;
      this.setInteraction('');
      return;
    }

    if (this.missions.stage === 'return-to-jack') {
      this.missions.completeFirstMission();
      this.notify(this.missions.currentMission
        ? '¡Misión completada! Tienes un nuevo encargo.'
        : '¡Nivel completado! Terminaste todas las misiones.');
      this.refresh();
      return;
    }

    if (this.missions.stage === 'to-shop') {
      this.notify('Primero tienes que cumplir el objetivo. ¡No te distraigas!');
      return;
    }
    this.notify('¡Qué bueno verte de nuevo!');
  }

  acceptMission() {
    this.missions.acceptFirstMission();
    this.dialogue.hidden = true;
    this.dialogueMode = 'none';
    const target = this.missions.target;
    this.notify(`MISIÓN ACEPTADA · VE A ${target?.label.toUpperCase() ?? 'TU OBJETIVO'}`);
    this.refresh();
  }

  private nextDialogue() {
    this.step++;
    if (this.step < this.dialogueLines.length) {
      this.dialogueText.textContent = this.dialogueLines[this.step];
      if (this.step === this.dialogueLines.length - 1) {
        document.getElementById('dialogue-next')!.textContent = 'ACEPTAR MISIÓN →';
      }
      return;
    }
    this.acceptMission();
  }

  private dialogueVisible() {
    return !this.dialogue.hidden;
  }

  notify(message: string) {
    const element = document.getElementById('toast')!;
    element.textContent = message;
    element.classList.add('show');
    window.setTimeout(() => element.classList.remove('show'), 2600);
  }

  refresh() {
    document.getElementById('cash')!.textContent = String(this.missions.cash);
    document.getElementById('rep')!.textContent = String(this.missions.reputation);
  }
}
