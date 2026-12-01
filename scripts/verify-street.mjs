#!/usr/bin/env node
// Repeatable, no-babysitting verification of a LiverCity street module.
// Static invariants on source + data. Pair with `npm run typecheck` + `npm run build`
// + Playwright/axe runtime checks (see docs/STREET_FRAMEWORK.md). No network needed.
// Usage: node scripts/verify-street.mjs [street]   (default: mathew-street)
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

const street = process.argv[2] ?? 'mathew-street';
let failures = 0;
let checks = 0;
const ok = (name, cond, detail = '') => {
  checks++;
  if (!cond) failures++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`);
};
const has = (hay, needle) => hay.includes(needle);
const notHas = (hay, needle) => !hay.includes(needle);

const indexHtml = read('index.html');
const ms = read('src/world/MathewStreet.ts');
const locations = read('src/data/locations.ts');
const city = read('src/world/City.ts');
const ui = read('src/ui/UI.ts');
const ring = read('src/world/InteractionRing.ts');
const venueMedia = read('src/data/venueMedia.ts');
const allSrc = ms + locations + city + ui + ring + venueMedia + indexHtml;

if (street === 'mathew-street') {
  // ---- accessibility regressions (axe-clean baseline) ----
  ok('no meta-viewport scaling lock', notHas(indexHtml, 'user-scalable=no') && notHas(indexHtml, 'maximum-scale=1.0'));
  ok('no label-content-name-mismatch on close', notHas(indexHtml, 'aria-label="Cerrar ficha"') && notHas(indexHtml, 'aria-label="Cerrar puertas de viaje"'));
  ok('main landmark present', has(indexHtml, 'role="main"'));
  ok('no nested duplicate <header>', notHas(indexHtml, '<header class="location-header"') && notHas(indexHtml, '<header class="travel-header"'));

  // ---- street identity ----
  ok('Mathew Street spelling', has(ms, 'MATHEW STREET') && notHas(ms, 'MATTHEW STREET'));
  ok('Cavern Quarter', has(ms, 'CAVERN QUARTER'));

  // ---- kerb truth (Cavern Club / Hard Days Night SAME kerb; Cavern Pub OPPOSITE) ----
  const sideOf = (id) => {
    const re = new RegExp(`id: '${id}'[\\s\\S]*?side: (-?1)`);
    const m = ms.match(re);
    return m ? Number(m[1]) : null;
  };
  const cavernSide = sideOf('cavern');
  const cavernPubSide = sideOf('cavern-pub');
  const hardSide = sideOf('hard-days-night-shop');
  ok('Cavern Club + Hard Days Night same kerb', cavernSide === hardSide, `cavern=${cavernSide} hard=${hardSide}`);
  ok('Cavern Pub opposite kerb', cavernPubSide === -cavernSide, `cavern=${cavernSide} cavernPub=${cavernPubSide}`);

  // ---- verified addresses / facts (no contradictions) ----
  ok('Cavern Club 8-10 (not 10-only, not 18)', has(allSrc, '8-10 Mathew Street') && notHas(ms, "id: 'cavern', name: 'The Cavern Club', shortName: 'CAVERN CLUB',\n    address: '10 Mathew Street"));
  ok('Cavern Pub 5', has(ms, "id: 'cavern-pub'") && has(ms, '5 Mathew Street'));
  ok('Cavern Restaurant 7', has(ms, '7 Mathew Street'));
  ok('Eric’s 9', has(ms, "id: 'erics'") && has(ms, '9 Mathew Street'));
  ok('Eric’s opened 1976 (not 1979)', has(ms, '1976') && notHas(allSrc, '1979'));
  ok('Sgt Peppers 4-6', has(ms, '4-6 Mathew Street'));
  ok('Flanagan’s Apple 18', has(ms, "id: 'flanagans-apple'") && has(ms, '18 Mathew Street'));
  ok('Beatles Museum 23', has(ms, '23 Mathew Street'));
  ok('The Grapes 25', has(ms, '25 Mathew Street'));
  ok('Hard Days Night Shop 1', has(ms, '1 Mathew Street'));
  ok('White Star 2-4 Rainford Gardens (not Mathew kerb claim)', has(ms, '2-4 Rainford Gardens'));
  ok('Eleanor Rigby Stanley Street', has(ms, 'Eleanor Rigby (en Stanley Street)') || has(ms, 'Eleanor Rigby (Stanley Street)') || has(allSrc, 'Eleanor Rigby (en Stanley Street)'));
  ok('no "acera opuesta al Cavern Club" contradiction', notHas(allSrc, 'acera opuesta al Cavern Club'));
  ok('no "Cavern Walks/Club" kerb contradiction', notHas(allSrc, 'Cavern Walks/Club'));
  ok('no "White Star sits off the street" vs on-kerb contradiction', has(ms, 'really sits off-street'));

  // ---- interaction circle + panel + photos ----
  ok('InteractionRing glow component', has(ring, 'toneMapped') && has(ring, 'RingGeometry'));
  ok('ring added for iconic venues/statues', has(ms, 'addInteractionRing(trigger') && has(ms, "Interaction · John Lennon statue") && has(ms, "Interaction · Cilla Black statue"));
  ok('no generic EXPLORAR EDIFICIO prompts', notHas(ms, 'EXPLORAR EDIFICIO') && notHas(read('src/world/RainfordGardens.ts'), 'EXPLORAR EDIFICIO'));
  ok('north wall infill starts later (no dead basic frontage)', has(ms, 'side === -1 ? -46 : -69.55'));
  ok('Lennon statue interactive and toward start', has(ms, "id: 'lennon-statue'") && has(ms, 'origin.x - 50'));
  ok('Cilla Black statue interactive', has(ms, "id: 'cilla-black-statue'") && has(ms, 'addCillaBlackStatue'));
  ok('entrance dressing is visual only', has(ms, 'entrance dressing') && has(ms, 'visual only'));
  ok('Lennon sightline gap has bounded visual-only infill',
    has(ms, 'Lennon sightline infill') && has(ms, 'visual only') &&
    has(ms, 'const width = 9.4') && has(ms, 'origin.x - 33.8') &&
    has(ms, 'const depth = 8.8') && has(ms, 'colliders.push(new THREE.Box3('));
  ok('Mathew void is painted black behind both frontages',
    has(ms, 'Mathew Street void backdrop') && has(ms, "color: '#050505'") &&
    has(ms, 'origin.z + side * 13'));
  ok('Lennon rear opening has a black front mask',
    has(ms, 'Lennon rear void mask') && has(ms, 'origin.x - 55.5') &&
    has(ms, 'new THREE.BoxGeometry(19, 16, 0.12)'));
  ok('external void aprons are black',
    has(ms, 'Mathew Street void apron · black') &&
    has(ms, 'new THREE.PlaneGeometry(140, 20)'));
  ok('Mathew void floor covers the whole module',
    has(ms, 'Mathew Street void floor · black') &&
    has(ms, 'new THREE.PlaneGeometry(140, 40)'));
  ok('frontage shell backs are opaque black',
    has(ms, "const hiddenStreetFace = new THREE.MeshBasicMaterial({ color: '#050505' })"));
  ok('Mathew Street exposes travel ends', has(ms, 'endAnchors') && has(city, 'mathewStreet.endAnchors'));
  ok('two Mathew travel booths', (city.match(/createTicketBooth\(/g) ?? []).length >= 3 && has(city, 'mathewStreet.endAnchors'));
  ok('Cilla raised-arm reference facts', has(ms, 'Emma Rodgers') && has(ms, 'Andy Edwards') && has(ms, '16 de enero de 2017') && has(ms, 'brazos extendidos'));
  ok('ring added for makeLandmark', has(city, 'addInteractionRing(marker'));
  ok('no in-street makeLandmark boxes (flares/gift-shop excluded)', has(city, "'flares', 'hard-days-night-shop'") && has(city, "'beatles-gift-shop-entry', 'beatles-gift-shop-corner', 'beatles-gift-shop-end', 'beatles-gift-shop-wall'"));
  ok('beatlesReason top message', has(ui, 'location-beatles') && has(indexHtml, 'location-beatles'));
  ok('photos priority own→curated→commons', has(venueMedia, 'own approved') || has(venueMedia, 'own') && has(venueMedia, 'searchCommonsPhotos'));
  ok('no empty photo block', has(ui, 'section.hidden = true') && notHas(indexHtml, 'gallery-empty'));
  ok('Google Maps embed (key + keyless)', has(ui, 'google-maps-embed-key') && has(ui, 'output=embed'));
  ok('Wikimedia Commons free-license + attribution', has(venueMedia, 'commons.wikimedia.org') && has(venueMedia, 'LicenseShortName'));
  ok('socials + website', has(ui, 'location-socials') && has(ui, 'location-website'));
  ok('unknown building minimal honest', has(read('src/world/StreetModule.ts'), 'unknownBuildingLocation'));
  ok('StreetModule contract', has(read('src/world/StreetModule.ts'), 'export type StreetModule'));
}

console.log(`\n${street}: ${checks - failures}/${checks} checks passed, ${failures} failed.`);
process.exit(failures ? 1 : 0);
