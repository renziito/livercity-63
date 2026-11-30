#!/usr/bin/env node
// Per-street OSM -> LiverCity street data. Free + no key (Overpass API, ODbL).
// No Osmium needed. Repeatable. No invented width/surface/kerb: missing => [UNCERTAIN].
// Usage: node scripts/convert-street-osm.mjs "Mathew Street" [south,west,north,east] [outDir]
import { mkdir, writeFile } from 'node:fs/promises';

const streetName = process.argv[2] ?? 'Mathew Street';
const bboxArg = process.argv[3] ?? '53.398,-2.996,53.414,-2.978'; // south,west,north,east
const outDir = process.argv[4] ?? 'public/data/streets';
const [south, west, north, east] = bboxArg.split(',').map(Number);

const slug = streetName.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const OVERPASS = 'https://overpass-api.de/api/interpreter';

const esc = (s) => s.replace(/["\\]/g, '');
const query = `[out:json][timeout:30];
(
  way["name"="${esc(streetName)}"](${south},${west},${north},${east});
  way["highway"]["name"="${esc(streetName)}"](${south},${west},${north},${east});
);
out geom tags;
(
  way["building"](${south},${west},${north},${east});
  node["amenity"](${south},${west},${north},${east});
  node["shop"](${south},${west},${north},${east});
  node["tourism"](${south},${west},${north},${east});
  node["historic"](${south},${west},${north},${east});
);
out geom tags;`;

async function overpass(query, attempts = 4) {
  let lastErr;
  for (let i = 0; i < attempts; i++) {
    try {
      const r = await fetch(OVERPASS, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'LiverCity/0.1 (non-commercial; OSM ODbL)' },
        body: 'data=' + encodeURIComponent(query)
      });
      if (r.ok) return await r.json();
      lastErr = new Error(`Overpass ${r.status}: ${(await r.text()).slice(0, 200)}`);
    } catch (e) { lastErr = e; }
    await new Promise((res) => setTimeout(res, 1500 * 2 ** i)); // exponential backoff
  }
  throw lastErr;
}
const data = await overpass(query);
const elements = data.elements ?? [];

const roads = [];
const buildings = [];
const poi = [];
for (const el of elements) {
  const tags = el.tags ?? {};
  if (el.type === 'way' && el.geometry && (tags.highway || tags.name === streetName)) {
    roads.push({
      id: el.id, name: tags.name ?? null, highway: tags.highway ?? null,
      surface: tags.surface ?? null, width: tags.width ?? null, lanes: tags.lanes ?? null,
      oneway: tags.oneway ?? null, kerb: tags.kerb ?? null, motor_vehicle: tags.motor_vehicle ?? null,
      foot: tags.foot ?? null, access: tags.access ?? null, lit: tags.lit ?? null,
      sidewalk: tags.sidewalk ?? null, parking: tags.parking ?? null,
      coordinates: el.geometry.map((g) => [g.lon, g.lat])
    });
  } else if (el.type === 'way' && tags.building && el.geometry) {
    buildings.push({
      id: el.id, name: tags.name ?? null, building: tags.building,
      levels: tags['building:levels'] ?? null, height: tags.height ?? null,
      historic: tags.historic ?? null, listed: tags.listed ?? tags['listed_status'] ?? null,
      amenity: tags.amenity ?? null, shop: tags.shop ?? null,
      address: {
        number: tags['addr:housenumber'] ?? null, street: tags['addr:street'] ?? null,
        postcode: tags['addr:postcode'] ?? null, housename: tags['addr:housename'] ?? null
      },
      coordinates: el.geometry.map((g) => [g.lon, g.lat])
    });
  } else if (el.type === 'node') {
    poi.push({ id: el.id, lat: el.lat, lon: el.lon, name: tags.name ?? null, amenity: tags.amenity ?? null, shop: tags.shop ?? null, tourism: tags.tourism ?? null, historic: tags.historic ?? null, tags });
  }
}

// Keep buildings + POI near the named street only (no invention).
const streetPts = roads.flatMap((r) => r.coordinates);
const near = (lon, lat, meters = 60) => streetPts.some(([a, b]) => Math.hypot((a - lon) * 76000, (b - lat) * 111000) <= meters);
const streetBuildings = streetPts.length ? buildings.filter((b) => b.coordinates.some(([lon, lat]) => near(lon, lat))) : buildings;
const streetPoi = streetPts.length ? poi.filter((p) => near(p.lon, p.lat, 80)) : poi;

const out = {
  source: 'OpenStreetMap contributors via Overpass API',
  license: 'ODbL-1.0',
  retrievedAt: new Date().toISOString(),
  streetName, slug, bounds: { south, west, north, east },
  roads, buildings: streetBuildings, poi: streetPoi,
  notes: {
    width: roads.some((r) => r.width) ? 'partial' : '[UNCERTAIN]',
    surface: roads.some((r) => r.surface) ? 'partial' : '[UNCERTAIN]',
    kerb: roads.some((r) => r.kerb) ? 'partial' : '[UNCERTAIN]',
    listed: streetBuildings.some((b) => b.listed) ? 'partial' : '[UNCERTAIN]',
    verifyWith: 'Google Maps + Historic England + venue site + docs/STREET_FRAMEWORK.md; no invented data'
  }
};

await mkdir(outDir, { recursive: true });
const file = `${outDir}/${slug}.json`;
await writeFile(file, JSON.stringify(out, null, 0));
console.log(`${streetName}: ${roads.length} road(s), ${streetBuildings.length} building(s), ${streetPoi.length} poi -> ${file}`);
