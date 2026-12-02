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
const stripComments = (source) => {
  let out = '';
  let quote = '';
  let escaped = false;
  let lineComment = false;
  let blockComment = false;
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    const next = source[i + 1];
    if (lineComment) {
      if (c === '\n') { lineComment = false; out += c; }
      else out += ' ';
      continue;
    }
    if (blockComment) {
      if (c === '*' && next === '/') { out += '  '; i++; blockComment = false; }
      else out += c === '\n' ? '\n' : ' ';
      continue;
    }
    if (quote) {
      out += c;
      if (escaped) escaped = false;
      else if (c === '\\') escaped = true;
      else if (c === quote) quote = '';
      continue;
    }
    if (c === '/' && next === '/') { out += '  '; i++; lineComment = true; continue; }
    if (c === '/' && next === '*') { out += '  '; i++; blockComment = true; continue; }
    out += c;
    if (c === '"' || c === "'" || c === '`') quote = c;
  }
  return out;
};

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
  ok('external void aprons are black',
    has(ms, 'Mathew Street void apron · black') &&
    has(ms, 'new THREE.PlaneGeometry(140, 20)'));
  ok('Mathew void floor covers the whole module',
    has(ms, 'Mathew Street void floor · black') &&
    has(ms, 'new THREE.PlaneGeometry(140, 40)'));
  // ---- approved Victorian entrance facade + hero statue detail markers ----
  const msCode = stripComments(ms);
  const functionSource = (name) => {
    const declaration = new RegExp(`\\bfunction\\s+${name}\\s*\\(`).exec(msCode);
    if (!declaration) return null;
    const start = declaration.index;
    const open = msCode.indexOf('{', start + declaration[0].length);
    if (open < 0) return null;
    let depth = 0;
    let quote = '';
    let escaped = false;
    let lineComment = false;
    let blockComment = false;
    for (let i = open; i < msCode.length; i++) {
      const c = msCode[i];
      const next = msCode[i + 1];
      if (lineComment) { if (c === '\n') lineComment = false; continue; }
      if (blockComment) { if (c === '*' && next === '/') { blockComment = false; i++; } continue; }
      if (quote) {
        if (escaped) escaped = false;
        else if (c === '\\') escaped = true;
        else if (c === quote) quote = '';
        continue;
      }
      if (c === '/' && next === '/') { lineComment = true; i++; continue; }
      if (c === '/' && next === '*') { blockComment = true; i++; continue; }
      if (c === '"' || c === "'" || c === '`') { quote = c; continue; }
      if (c === '{') depth++;
      if (c === '}' && --depth === 0) return { source: msCode.slice(start, i + 1), start, end: i + 1 };
    }
    return null;
  };
  const facade = functionSource('addVictorianEntranceFacade')?.source ?? '';
  const masonryReturns = functionSource('addContinuousMasonryReturns')?.source ?? '';
  ok('Lennon rear opening is closed by the Victorian facade',
     has(facade, 'Mathew Street Victorian entrance facade') &&
     has(facade, 'const facadeWidth = 19') &&
       has(facade, 'const facadeFrontZ = -(facadeCorridorHalfWidth + facadeClearanceMargin + facadeMaxChildForwardOffset + 0.03)') &&
    has(facade, 'const facadeDepth = 1.45') &&
    has(facade, 'facade.position.set(origin.x - 55.5, 0, origin.z)') &&
    has(facade, 'box(facade, 0, 5.15, facadeFrontZ - facadeDepth / 2, facadeWidth, 10.3, facadeDepth') &&
     has(facade, 'parent.add(facade)') &&
    has(ms, 'new THREE.BoxGeometry(w, h, d)') &&
    notHas(ms, 'Lennon rear void mask'));
  ok('Victorian facade does not add colliders or interactions',
    !has(facade, 'colliders.push') && !has(facade, 'interactionId') && !has(facade, 'prompt'));
  ok('old Lennon black blocker geometry is absent',
    notHas(ms, 'new THREE.BoxGeometry(19, 16, 0.12)'));
  ok('Victorian facade is behind the street and preserves paving level',
    has(facade, 'const facadeFrontZ = -(facadeCorridorHalfWidth + facadeClearanceMargin + facadeMaxChildForwardOffset + 0.03)') &&
    has(facade, 'facade.position.set(origin.x - 55.5, 0, origin.z)') &&
    has(ms, 'paving.position.set(origin.x, 0, origin.z)'));
  const facadeNumber = (name) => {
    const match = facade.match(new RegExp(`const ${name} = (-?\\d+(?:\\.\\d+)?)`));
    return match ? Number(match[1]) : null;
  };
  const corridorHalfWidth = facadeNumber('facadeCorridorHalfWidth');
  const clearanceMargin = facadeNumber('facadeClearanceMargin');
  const maxChildForwardOffset = facadeNumber('facadeMaxChildForwardOffset');
  const facadeFrontZ = has(facade, 'const facadeFrontZ = -(facadeCorridorHalfWidth + facadeClearanceMargin + facadeMaxChildForwardOffset + 0.03)')
    ? -(corridorHalfWidth + clearanceMargin + maxChildForwardOffset + 0.03)
    : facadeNumber('facadeFrontZ');
  ok('Victorian facade declares corridor clearance constants',
    corridorHalfWidth !== null && clearanceMargin !== null && maxChildForwardOffset !== null);
  ok('Victorian facade front clears pedestrian corridor',
    facadeFrontZ !== null && corridorHalfWidth !== null && clearanceMargin !== null &&
    facadeFrontZ <= -(corridorHalfWidth + clearanceMargin),
    `front=${facadeFrontZ} corridor=${corridorHalfWidth} margin=${clearanceMargin}`);
  ok('Victorian facade child extents clear pedestrian corridor',
    facadeFrontZ !== null && corridorHalfWidth !== null && clearanceMargin !== null &&
    maxChildForwardOffset !== null &&
    facadeFrontZ + maxChildForwardOffset <= -(corridorHalfWidth + clearanceMargin),
    `outer=${facadeFrontZ + (maxChildForwardOffset ?? 0)} corridor=${corridorHalfWidth} margin=${clearanceMargin}`);
  ok('continuous masonry returns close both street edges without gameplay',
    has(masonryReturns, 'const corridorHalfWidth = 3.0') &&
    has(masonryReturns, 'const returnDepth = 0.24') &&
    has(masonryReturns, 'side * (corridorHalfWidth + returnDepth / 2)') &&
    has(masonryReturns, 'continuous brick return') &&
    !has(masonryReturns, 'colliders.push') && !has(masonryReturns, 'interactionId'));
  ok('named Mathew Street Victorian entrance facade', has(facade, 'Mathew Street Victorian entrance facade'));
  ok('Victorian facade has brick geometry', has(facade, 'addVictorianFacadeBrickwork'));
  ok('Victorian facade has cornice', has(facade, 'addVictorianCornice'));
  ok('Victorian facade has upper windows', has(facade, 'addVictorianUpperWindows'));
  ok('Victorian facade has window frames', has(facade, 'addVictorianWindowFrames'));
  ok('Victorian facade has historical sign', has(facade, 'addVictorianHistoricalSign'));
  const statueDetailMarkers = [
    'addStatueFacialDetail',
    'addStatueLayeredHair',
    'addStatueFingersHands',
    'addStatueShoeSole',
    'addStatueClothingLayers',
    'applyStatuePatina',
  ];
  const statueMesh = functionSource('statueMesh')?.source ?? '';
  const cillaStatue = functionSource('addCillaBlackStatue');
  const lennonStatue = functionSource('addLennonStatue');
  const isTopLevel = (source, end) => {
    let depth = 0;
    let quote = '';
    let escaped = false;
    for (let i = 0; i < end; i++) {
      const c = source[i];
      if (quote) {
        if (escaped) escaped = false;
        else if (c === '\\') escaped = true;
        else if (c === quote) quote = '';
        continue;
      }
      if (c === '"' || c === "'" || c === '`') { quote = c; continue; }
      if (c === '{') depth++;
      else if (c === '}') depth--;
    }
    return depth === 0;
  };
  ok('both statues retain high-detail markers',
    cillaStatue !== null && lennonStatue !== null &&
    has(statueMesh, 'mesh.castShadow = true') &&
    has(statueMesh, 'mesh.receiveShadow = true') &&
    statueDetailMarkers.every((marker) => has(cillaStatue.source, marker)) &&
     statueDetailMarkers.every((marker) => has(lennonStatue.source, marker)));
  ok('statue fronts face the Mathew Street corridor',
    cillaStatue !== null && lennonStatue !== null &&
    has(cillaStatue.source, 'statue.rotation.y = Math.PI') &&
    has(lennonStatue.source, 'statue.rotation.y = 0'));
  const sharedBronzeDeclarations = [...msCode.matchAll(/^const sharedBronzeMaterial\s*=\s*new THREE\.MeshStandardMaterial/gm)];
  const sharedBronzeDeclaration = sharedBronzeDeclarations.length === 1 &&
    isTopLevel(msCode, sharedBronzeDeclarations[0]?.index ?? -1) &&
    cillaStatue !== null && lennonStatue !== null &&
    ![cillaStatue, lennonStatue].some(({ start, end }) =>
      sharedBronzeDeclarations[0]?.index >= start && sharedBronzeDeclarations[0]?.index < end);
  ok('statues use a shared bronze material',
    sharedBronzeDeclaration && has(cillaStatue?.source ?? '', 'sharedBronzeMaterial') &&
    has(lennonStatue?.source ?? '', 'sharedBronzeMaterial'));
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
