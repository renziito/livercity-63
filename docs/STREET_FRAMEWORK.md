# LiverCity — StreetModule workframe (calles siguientes)

Objetivo: convertir el módulo **Mathew Street** en un **workframe reutilizable** para cualquier calle, **honesto**, **accesible**, **gratis (€0) no comercial**, **verificable**. No se inventan datos reales; lo no verificado se marca `[UNCERTAIN]`, lo contradictorio `[CONFLICT]`.

## Contrato de salida: `StreetModule`

Cada `build<StreetName>(parent, colliders?)` debe devolver `StreetModule` (`src/world/StreetModule.ts`):

```ts
type StreetModule = {
  group: THREE.Group;            // raíz
  interactables: THREE.Object3D[]; // triggers + anillo glow + userData.location
  colliders: THREE.Box3[];
  walkableSegments: WalkableSegment[];
  spawnPosition: THREE.Vector3;
  heading?: number;
  destinationLabel?: string;
};
```

`City` monta `group`, `interactables.push(...)`, `colliders.push(...)`, navegación, `travelTo`. `makeLandmark` para locales sin custom + `unknownBuildingLocation` para edificios sin datos verificados + `addInteractionRing`. Referencia: `buildMathewStreet`. **Ejemplo segunda calle:** `buildRainfordGardens(parent, origin)→StreetModule` (`src/world/RainfordGardens.ts`; Rainford Gardens `highway=pedestrian` spur; **schematic no medido**; `White Star` **2-4 Rainford Gardens** movido fuera de acera Mathew; no inventar; montado en `City`; OSM `npm run convert:street -- "Rainford Gardens"`).

Las calles que ofrecen puntos de viaje adicionales pueden exponer de forma aditiva `endAnchors` (anclajes de entrada/salida visuales) sin cambiar el contrato base; `City` monta allí affordances de viaje reutilizando el trigger `travel-hub`. Una taquilla de juego no implica que existiera una taquilla histórica en esa coordenada.

## Contrato de datos por local (`LocationInfo`, extendido)

`id,name,shortName,address,lat,lon,description,historicalNote,beatlesReason,prompt,color,streetViewHeading,streetViewPitch,gallery[],world,website,socials,mapsQuery,photos[]`.
En `Venue`/`StreetVenue`: `x,side,width,height,brick,sign,subtitle,kerb` + los campos de arriba.

**Reglas honestas**
- nombre canónico + alias; nombre real; no ficcionalizar **locales** (sí personajes/canciones vía `gameVariables`).
- `beatlesReason` = por qué importa para los beatleros; **no inventar**; si no Beatles → decirlo.
- `[VERIFIED]/[UNCERTAIN]/[CONFLICT]/[INFERRED]`; fuente por hecho.
- no ancho/altura/superficie/acera medidos sin fuente; **schematic** si se simplifica.
- no hotlink fotos sin licencia; atribución `credit/source/license`; **no bloque vacío**; no Google paid; no imágenes generadas como "reales".
- `socials`/`website` solo URLs verificadas.
- `mapsQuery`; `mapsQuery` no es consulta de fotos; `photosQuery` (respaldo fotos; default `name + Liverpool`).
- **Campos additivos** `category, openingHours, wheelchair, floorLocation, status, phone, email, wikipedia, listed, originalName, yearOpened, famousFor, landmarks, iconicPhotos` → `#location-facts` + `#location-landmarks` (oculto si vacío; solo verificado; `Landmark.photo` con atribución).

## Círculo glow + interacción (ya implementado)

`src/world/InteractionRing.ts`: anillo suelo delante de fachada; `MeshBasicMaterial toneMapped=false` + `UnrealBloomPass` + pulso; **solo locales icónicos, pubs, estatuas/puntos verificados** reciben trigger+anillo; **no** prompts genéricos `EXPLORAR EDIFICIO` para edificios no icónicos/no pub; infill genérico es visual sin interacción. `makeLandmark` para locales verificados fuera de calle custom; `unknownBuildingLocation` solo si se necesita ficha mínima honesta explícita (no por defecto). trigger `interactionId,prompt,lookAt,location`; `Game.interactables` + `nearest` + **E**/botón + `lookAtInteraction`; `Player.updateCamera` con panel abierto.

## Ficha de local (`UI.openLocation`)

Panel **lateral** `role=dialog aria-labelledby`; **modelo 3D visible** + encuadre; **mensaje arriba** `beatlesReason ?? historicalNote`; descripción + historia; **Google Maps** (key `google-maps-embed-key` → `embed/v1/streetview`; sin key `output=embed`); **fotos** orden `gallery own→curated→Commons→Google→website/socials→ocultar`; **website + socials**; **a11y**. Ver `docs/LOCATION_MEDIA.md`.

## Fotos (`src/data/venueMedia.ts`)

1. `gallery` propias/curadas **ya aprobadas** (`public/gallery/<id>/`).
2. `photos` curadas internet con `source/license/licenseUrl` (solo libre no comercial).
3. **Wikimedia Commons** sin key; filtra CC0/PD/CC-BY/CC-BY-SA/GFDL/FAL/uso libre; excluye no-libre; atribución + Fuente; no se descarga/re-publica.
4. **Google Maps** embed; **Openverse** opcional; **no** Places Photos sin clave+términos.
5. si no hay nada → `hidden`.

## Pipeline por calle (checklist)

1. canonicalizar nombre real.
2. **OSM** `npm run convert:osm` (city; `scripts/convert-liverpool-osm.mjs`, needs Osmium+Geofabrik) **o** `npm run convert:street -- "<Nombre>" [south,west,north,east]` (**per-street** `scripts/convert-street-osm.mjs`, **Overpass API no key**, retry backoff, near-filter, no invented; `[UNCERTAIN]`) → `public/data/streets/<slug>.json`; kerb/surface/width/`motor_vehicle`/`oneway`/spur; ODbL.
3. verificar **kerb-order + direcciones + local actual** Google Maps + OSM + web oficial.
4. **Historic England** listed/Grade + LCC open data.
5. **research sourced** (subagente + `websearch/webfetch`; `[CONFLICT]`).
6. poblar `LocationInfo` + `beatlesReason` + `photos` + `socials` + `mapsQuery`.
7. fachadas reutilizables + **CC0** (`MathewStreetFacades`, `pbrTextures`, `addMasonryWallWithOpenings`, `lowerFacadeOpenings`, `applyReferenceFacade`, `addPavementCafe`, `addStreetLamp`, `makeSign`, `pavingMaterial`, `brickMaterial`, `roofMaterial`, `plasterMaterial`, `stoneMaterial`, infill, `streetSlug`); geometría propia; no copiar protegido.
8. `StreetModule` + `addInteractionRing` + `unknownBuildingLocation`.
9. verificar `npm run verify:street` (= `typecheck` + `build` + `scripts/verify-street.mjs` invariantes) + **Playwright + axe `[]`** + **Google Maps** real + internet + no errores + no bloque vacío + keyboard/Esc + live + reduced-motion + contraste + screenshots; **repetir multi-pase hasta estable**; `[CONFLICT]/[UNCERTAIN]` honesto, no prometer "perfecto" si fuentes chocan.
10. docs + `CREDITS.md` + `CONFLICT/UNCERTAIN` + no commitear sin pedir.

## Fuentes

OSM/Overpass (ODbL), Google Maps Embed (key restringida; no copiar; no paid), Wikimedia Commons, Openverse, Wikipedia (CC-BY-SA), Historic England, LCC open data, web oficial (solo verificación/links), Poly Haven CC0, three.js MIT. No IA generativa como "foto real". No fair-use. No hotlink sin derechos.

## Anti-bugs aprendidos (LiverCity)

- **PowerShell no toca UTF-8**: usar `edit`, no `Get/Set-Content`; restaurar `git checkout`.
- no `aria-label` ≠ texto visible; no `user-scalable=no`; `role=main`; `<header>` no anidado duplicado; `section[hidden]`.
- `LocationInfo` no importar dos veces; `Player.updateCamera` pausado; `AbortController` fotos; no hook `__game`; `satisfies LocationInfo`.
- no excluir `makeLandmark` sin renderizar; no `header`↔`div` sin cerrar; no `CONFLICT` silenciar; no "scope" dejar bugs conocidos si se piden arreglar.
