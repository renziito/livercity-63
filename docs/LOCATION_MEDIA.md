# LiverCity — contenido de lugares

## Círculo de interacción

Cada edificio de Mathew Street (locales del `venueData` + edificios de relleno) recibe un **círculo con glow** delante de la fachada (`src/world/InteractionRing.ts`). Ese círculo es el punto de interacción: el jugador se acerca y pulsa **E** (o el botón `E` en móvil) o usa la tecla/clic. Al interactuar:

- Se mantiene el **modelo 3D** a la vista (panel lateral derecho, no pantalla completa; la cámara se orienta hacia el edificio).
- Se abre la ficha del local con su información.
- **Mensaje breve arriba** (`location-beatles`, campo `beatlesReason`, respaldo `historicalNote`): por qué el comercio es importante para los **beatleros**. No se inventa relevancia Beatles; si no la hay, se dice honestamente.
- Bloque de **fotos embebidas** (ver abajo); **nunca se muestra un bloque vacío**.
- Enlaces: **sitio oficial** (`website`) + **redes sociales** (`socials`), solo con URLs verificadas.

## Street View / Google Maps

El explorador de lugares muestra una vista de Google Maps dentro de la ficha del lugar.

1. Crea una clave en Google Cloud para **Maps Embed API**.
2. Restringe la clave por HTTP referrer a `https://renziito.github.io/*` (y agrega localhost solo para pruebas).
3. Habilita únicamente Maps Embed API para esa clave.
4. Pega la clave en el atributo `content` de `<meta name="google-maps-embed-key" ...>` en `index.html`.

La clave se usa en el navegador y debe estar restringida por dominio y API. Maps Embed API requiere una clave válida y una cuenta de facturación, aunque las solicitudes de Embed están disponibles sin cargo según la documentación de Google. La existencia de Street View interior depende de que haya una panorámica publicada para el local; si no existe, el enlace permite abrir Google Maps y comprobar la cobertura.

**Sin clave**, se usa el embed oficial **sin clave** de Google Maps (`https://www.google.com/maps?q=...&output=embed`), que muestra el local y sus fotos alojadas por Google dentro del widget de Google. La consulta se toma de `mapsQuery` o de `name + address`. El proyecto sigue **no copiando** fotografías ni logotipos protegidos al repositorio.

## Fotos embebidas (orden de prioridad)

Bloque `FOTOS`. Resolución en `src/data/venueMedia.ts` (`resolveLocationPhotos`):

1. **Fotos propias / ya aprobadas por el usuario** en `gallery` (`public/gallery/<id-del-lugar>/`). Si hay, se usan estas y se priorizan sobre todo lo demás.
2. **Fotos curadas de internet con derechos verificados** en `photos` (`EmbeddedPhoto`: `src`, `caption`, `credit`, `source`, `license`, `licenseUrl`). No se hotlinkea sin verificar reutilización libre y no comercial.
3. **Fotos libres de Wikimedia Commons** (`searchCommonsPhotos`, API pública sin clave, `origin=*`): se filtran por licencia (CC0 / dominio público / CC-BY / CC-BY-SA / GFDL / FAL / uso libre), se excluye material no libre, y se muestra **atribución completa** (autor + licencia + enlace `Fuente`). No requiere clave ni pago; proyecto no comercial. (Google Maps sigue embebido en su propio widget.)

**Si no hay fotos propias aprobadas y no hay ninguna foto libre embebible, el bloque de fotos se oculta** (`hidden`); no se muestra un bloque vacío ni se inventan fotografías. Igual si una imagen falla al cargar.

### Galerías propias y curadas

Las galerías se administran en `src/data/locations.ts`, dentro del array `gallery` de cada lugar.

- Guarda fotos propias o seleccionadas con permiso/licencia compatible en `public/gallery/<id-del-lugar>/`.
- Usa nombres descriptivos y formatos optimizados WebP/JPEG.
- Agrega cada imagen al array correspondiente:

```ts
gallery: [
  {
    src: 'gallery/cavern/escenario-principal.webp',
    caption: 'Vista del escenario principal',
    credit: 'Fotografía propia de LiverCity'
  }
]
```

- Para material curado, registra siempre autor/fuente y licencia o permiso en `credit` (y `license`/`source` en `photos`).
- No uses imágenes encontradas en buscadores sin verificar sus derechos.
- Si todavía no hay material aprobado, deja `gallery: []`; se intentará el respaldo embebido (Google Maps / fotos libres) y, si no hay nada, se oculta el bloque.

Las imágenes propias de la galería son contenido editorial del proyecto. El respaldo **sí** carga fotos alojadas por terceros (Google Maps, Wikimedia Commons) **en el navegador del usuario** con atribución; nada se descarga ni se re-publica al repositorio. LiverCity es un proyecto no comercial; aun así no se asume que «no monetizar» elimina obligaciones de copyright/licencia. Consulta `CREDITS.md`.
