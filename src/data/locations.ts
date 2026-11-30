import { geoToWorld } from './geography';

export type CuratedPhoto = {
  src: string;
  caption: string;
  credit: string;
};

export type SocialLink = {
  label: string;
  url: string;
  network?: string;
};

// Photo embedded from the internet (not uploaded by the user).
// `credit` + `source` + `license` are required for honest attribution;
// we never hotlink without verifying free/non-commercial reuse rights.
export type EmbeddedPhoto = CuratedPhoto & {
  origin?: 'curated' | 'commons' | 'google' | 'web';
  source?: string;
  license?: string;
  licenseUrl?: string;
};

/** A nearby landmark / point of interest attached to a venue (verified, sourced). */
export type Landmark = {
  name: string;
  note?: string;
  /** e.g. statue, listed building, shopping arcade, wall, museum... */
  kind?: string;
  source?: string;
  /** Optional iconic photo (free-licensed + attribution). */
  photo?: EmbeddedPhoto;
};

export type LocationInfo = {
  id: string;
  name: string;
  shortName: string;
  address: string;
  lat: number;
  lon: number;
  description: string;
  historicalNote: string;
  prompt: string;
  color: string;
  streetViewHeading: number;
  streetViewPitch: number;
  gallery: readonly CuratedPhoto[];
  world: { x: number; z: number };
  website?: string;
  /** Short line at the top of the panel: why this venue matters to Beatles fans. */
  beatlesReason?: string;
  /** Curated internet photos with verified free/non-commercial reuse + attribution. */
  photos?: readonly EmbeddedPhoto[];
  /** Official social profiles, shown as links when there are no embeddable photos. */
  socials?: readonly SocialLink[];
  /** Override query for the Google Maps embed when name+address are ambiguous. */
  mapsQuery?: string;
  /** Override query for free-licensed photo search (default `name + Liverpool`). */
  photosQuery?: string;
  /** Short category, e.g. 'Live music venue', 'Irish bar', 'Beatles shop'. */
  category?: string;
  /** Verified current opening hours text; event-dependent venues say so. */
  openingHours?: string;
  /** Accessibility, e.g. 'Wheelchair accessible entrance' / 'No wheelchair accessible entrance'. */
  wheelchair?: string;
  /** Inside/at, e.g. 'Floor 0 · Cavern Walks - Shopping Centre'. */
  floorLocation?: string;
  /** Current status note, e.g. 'Open', 'Reopened', 'Closed', 'Renovated 2024'. */
  status?: string;
  /** Phone number (verified). */
  phone?: string;
  /** Email (verified). */
  email?: string;
  /** Wikipedia article URL. */
  wikipedia?: string;
  /** Listed/heritage status, e.g. 'Grade II listed', 'Cavern original site'. */
  listed?: string;
  /** Original/historic name. */
  originalName?: string;
  /** Year opened / historical range. */
  yearOpened?: string;
  /** What it's famous for (songs, albums, events, people). */
  famousFor?: string;
  /** Nearby landmarks / iconic points (verified). */
  landmarks?: readonly Landmark[];
  /** Extra iconic internet photos (free-licensed + attribution); shown with photos. */
  iconicPhotos?: readonly EmbeddedPhoto[];
};

// Same convention as venueLocation(): geoToWorld maps decreasing latitude to
// increasing world z, so the sign is negative and the offset matches the 4.35 m
// used by the 3D shopfronts.
const mathewGeo = (x: number, side: number) => ({
  lat: 53.40635 - (side * 4.35) / 111000,
  lon: -2.98725 + x / 66470
});

const rawLocations = [
  {
    id: 'hard-days-night-shop', name: "Hard Days Night Shop", shortName: "HARD DAYS NIGHT SHOP",
    address: "1 Mathew Street, Liverpool L2 6RR, Reino Unido",
    ...mathewGeo(-58, 1),
    description: "Tienda de recuerdos y productos Beatles junto al acceso desde North John Street.",
    historicalNote: "Está junto al Hard Days Night Hotel, en la esquina de entrada a Mathew Street.",
    prompt: 'EXPLORAR', color: '#8b6048', streetViewHeading: 90, streetViewPitch: 0,
    gallery: []
  },
  {
    id: 'sgt-peppers', name: "Sgt Peppers", shortName: "SGT PEPPERS",
    address: "4-6 Mathew Street, Liverpool L2 6RE, Reino Unido",
    ...mathewGeo(-46, 1),
    description: "Bar musical de temática Beatles, situado en el tramo de entrada de Mathew Street.",
    historicalNote: "Sgt Peppers aparece en los mapas de establecimientos del Cavern Quarter.",
    prompt: 'EXPLORAR', color: '#75473b', streetViewHeading: 90, streetViewPitch: 0,
    gallery: []
  },
  {
    id: 'cavern', name: "The Cavern Club", shortName: "CAVERN CLUB",
    address: "8-10 Mathew Street, Liverpool L2 6RE, Reino Unido",
    ...mathewGeo(-31, 1),
    description: "El legendario club donde The Beatles actuaron cientos de veces durante sus primeros años.",
    historicalNote: "El club actual fue reconstruido cerca del emplazamiento original, demolido en 1973.",
    prompt: 'EXPLORAR', color: '#874b3d', streetViewHeading: 90, streetViewPitch: 0,
    gallery: [],
    category: "Live music venue",
    openingHours: "Abierto 7 días; música en directo desde 11:15; dom-due→00:00; jue→01:00; vie/sáb→02:00; sin efectivo (verificar evento)",
    wheelchair: "Wheelchair accessible entrance (ascensor)",
    floorLocation: "Dentro de Cavern Walks - Shopping Centre",
    status: "Open; reconstruido 1984",
    yearOpened: "1957",
    famousFor: "The Beatles (cientos de actuaciones en sus primeros años); Merseybeat; música en directo",
    wikipedia: "https://en.wikipedia.org/wiki/The_Cavern_Club",
    landmarks: [
      { name: "Cavern original · sótano del almacén", kind: "Cavern original", note: "Sótano del almacén de frutas original, 1957; demolido 1973; reconstruido 1984 (David Backhouse). No afirmar 7 plantas sin fuente verificada.", source: "https://www.cavernclub.com/history/1950s" },
      { name: "Estatua de John Lennon", kind: "statua", note: "Reclinada contra el muro, manos en bolsillos; escultor David Webster; unveiling 1997; no Arthur Dooley, que es una estatua distinta.", source: "https://www.openstreetmap.org/node/5612243074" },
      { name: "Estatua de Cilla Black", kind: "statua", note: "Cerca del acceso original del Cavern; año no afirmado.", source: "https://www.openstreetmap.org/node/5612243076" },
      { name: "Cavern Walks", kind: "galería comercial", note: "Centro comercial peatonal; el Cavern Club está dentro; dirección hotel no verificada.", source: "https://www.openstreetmap.org/way/208576098" }
    ]
  },
  {
    id: 'beatles-gift-shop-entry', name: "Beatles Gift Shop", shortName: "BEATLES GIFT SHOP",
    address: "Mathew Street, Liverpool L2 6RE, Reino Unido [UNCERTAIN]",
    ...mathewGeo(-8, 1),
    description: "Tienda de recuerdos Beatles (referencia esquemática; no renderizada como landmark 3D por incertidumbre de ubicación/kerb).",
    historicalNote: "[UNCERTAIN] Comercio de recuerdos genérico en Mathew Street; dirección/número exacto y ubicación canónica no verificados. No se renderiza como caja 3D para evitar invasión de acera/calle.",
    prompt: 'EXPLORAR', color: '#9a684d', streetViewHeading: 90, streetViewPitch: 0,
    gallery: []
  },
  {
    id: 'flares', name: "Flares", shortName: "FLARES",
    address: "6 Mathew Street, Liverpool L2 6RE, Reino Unido [kerb/placement UNCERTAIN]",
    ...mathewGeo(-2, 1),
    description: "Local nocturno retro del Cavern Quarter. Datos verificados; no renderizado como landmark 3D por riesgo de invasión de acera/calle.",
    historicalNote: "Flares Liverpool opera en Mathew Street (L2 6RE; UK postcode/address sources indican 6 Mathew Street). [UNCERTAIN] Posición/kerb 3D exactos no verificados para render seguro; excluido de makeLandmark hasta verificación.",
    category: 'Nightclub',
    website: 'https://www.flaresbars.co.uk/liverpool/',
    famousFor: 'Nightclub retro en Mathew Street, Cavern Quarter',
    photosQuery: 'Flares Liverpool Mathew Street',
    prompt: 'EXPLORAR', color: '#765047', streetViewHeading: 90, streetViewPitch: 0,
    gallery: []
  },

  {
    id: 'beatles-gift-shop-corner', name: "Beatles Gift Shop", shortName: "BEATLES GIFT SHOP",
    address: "Mathew Street, Liverpool L2 6RE, Reino Unido [UNCERTAIN]",
    ...mathewGeo(-51, 1),
    description: "Tienda de recuerdos Beatles (referencia esquemática; no renderizada como landmark 3D por incertidumbre de ubicación/kerb).",
    historicalNote: "[UNCERTAIN] Comercio de recuerdos genérico en Mathew Street; dirección/número exacto y ubicación canónica no verificados. No se renderiza como caja 3D para evitar invasión de acera/calle.",
    prompt: 'EXPLORAR', color: '#9a684d', streetViewHeading: 270, streetViewPitch: 0,
    gallery: []
  },
  {
    id: 'cavern-pub', name: "The Cavern Pub", shortName: "CAVERN PUB",
    address: "5 Mathew Street, Liverpool L2 6RE, Reino Unido",
    ...mathewGeo(-29, -1),
    description: "Pub hermano del Cavern Club, con música en directo y recuerdos de la escena musical de Liverpool.",
    historicalNote: "Está en la misma calle y forma parte del núcleo histórico del Cavern Quarter.",
    prompt: 'EXPLORAR', color: '#8b6048', streetViewHeading: 270, streetViewPitch: 0,
    gallery: [], website: "https://www.cavernclub.org/"
  },
  {
    id: 'erics', name: "Eric's", shortName: "ERIC'S",
    address: "9 Mathew Street, Liverpool L2 6RE, Reino Unido",
    ...mathewGeo(-5, -1),
    description: "Club nocturno vinculado al nacimiento del punk en Liverpool.",
    historicalNote: "Ocupaba el número 9, entre el Cavern Restaurant y el Beatles Museum.",
    prompt: 'EXPLORAR', color: '#4a4a48', streetViewHeading: 90, streetViewPitch: 0,
    gallery: []
  },
  {
    id: 'flanagans-apple', name: "Flanagan's Apple", shortName: "FLANAGAN'S APPLE",
    address: "18 Mathew Street, Liverpool L2 6RE, Reino Unido",
    ...mathewGeo(20, 1),
    description: "Pub irlandés muy conocido del Cavern Quarter.",
    historicalNote: "El local ocupa uno de los números comerciales más reconocibles de Mathew Street.",
    prompt: 'EXPLORAR', color: '#81503d', streetViewHeading: 270, streetViewPitch: 0,
    gallery: []
  },



  {
    id: 'grapes', name: "The Grapes", shortName: "THE GRAPES",
    address: "25 Mathew Street, Liverpool L2 6RE, Reino Unido",
    ...mathewGeo(24, -1),
    description: "Pub histórico frecuentado por The Beatles antes y después de sus actuaciones en el Cavern Club.",
    historicalNote: "The Grapes es uno de los pubs históricos más conocidos de Mathew Street.",
    prompt: 'EXPLORAR', color: '#87523d', streetViewHeading: 90, streetViewPitch: 0,
    gallery: []
  },
  {
    id: 'remeniss', name: "Remeniss 90's Bar", shortName: "REMENISS 90'S",
    address: "Mathew Street, Liverpool L2 6RE, Reino Unido",
    ...mathewGeo(36, -1),
    description: "Pub de música y ambiente nocturno en Mathew Street.",
    historicalNote: "Remeniss 90's Bar aparece en el plano de establecimientos de Mathew Street.",
    prompt: 'EXPLORAR', color: '#315341', streetViewHeading: 270, streetViewPitch: 0,
    gallery: []
  },
  {
    id: 'beatles-gift-shop-end', name: "Beatles Gift Shop", shortName: "BEATLES GIFT SHOP",
    address: "Mathew Street, Liverpool L2 6RE, Reino Unido [UNCERTAIN]",
    ...mathewGeo(42, 1),
    description: "Tienda de recuerdos Beatles cerca del tramo final del recorrido (ubicación/negocio canónico [UNCERTAIN]).",
    historicalNote: "[UNCERTAIN] Comercio de recuerdos temático representado en el layout de Mathew Street; nombre comercial/dirección exacta no verificados. Renderizado solo como fachada integrada en MathewStreet (no makeLandmark).",
    prompt: 'EXPLORAR', color: '#9a684d', streetViewHeading: 270, streetViewPitch: 0,
    gallery: []
  },
  {
    id: 'beatles-museum', name: "Liverpool Beatles Museum", shortName: "BEATLES MUSEUM",
    address: "23 Mathew Street, Liverpool L2 6RE, Reino Unido",
    ...mathewGeo(10, -1),
    description: "Museo con la colección de memorabilia de The Beatles reunida por Roag Best, medio hermano de Pete Best.",
    historicalNote: "El museo se encuentra en el número 23 de Mathew Street y presenta instrumentos, fotografías y objetos de distintas etapas de la banda.",
    prompt: 'EXPLORAR', color: '#795044', streetViewHeading: 270, streetViewPitch: 0,
    gallery: []
  },
  {
    id: 'jacaranda', name: 'The Jacaranda', shortName: 'JACARANDA',
    address: '21–23 Slater Street, Liverpool L1 4BW, Reino Unido',
    lat: 53.40243, lon: -2.97958,
    description: 'Café y local musical donde los jóvenes Beatles ensayaron y pintaron murales en el sótano.',
    historicalNote: 'Allan Williams abrió el local en 1958. Su sótano forma parte de los primeros capítulos de la escena musical de Liverpool.',
    prompt: 'EXPLORAR', color: '#98744f', streetViewHeading: 150, streetViewPitch: 0,
    website: 'https://www.jacarandarecords.com/thejacclub/',
    gallery: []
  },
  {
    id: 'pier-head', name: 'Pier Head y la estatua de The Beatles', shortName: 'PIER HEAD',
    address: 'Pier Head, Liverpool Waterfront, Reino Unido',
    lat: 53.40590, lon: -2.99550,
    description: 'El paseo marítimo junto al río Mersey, con la conocida escultura de los cuatro músicos.',
    historicalNote: 'El waterfront recuerda la relación de Liverpool con el puerto y con las rutas que conectaron la ciudad con el mundo.',
    prompt: 'CONOCER', color: '#b6a58a', streetViewHeading: 210, streetViewPitch: 0,
    gallery: []
  },
  {
    id: 'albert-dock', name: 'Royal Albert Dock', shortName: 'ALBERT DOCK',
    address: 'Royal Albert Dock, Liverpool L3 4AD, Reino Unido',
    lat: 53.39950, lon: -2.99150,
    description: 'Complejo histórico de muelles, almacenes de ladrillo y espacios culturales junto al Mersey.',
    historicalNote: 'El conjunto abrió en 1846 y hoy es uno de los espacios patrimoniales más reconocibles de Liverpool.',
    prompt: 'EXPLORAR', color: '#9b6b52', streetViewHeading: 25, streetViewPitch: 0,
    gallery: []
  },
  {
    id: 'beatles-story', name: 'The Beatles Story', shortName: 'BEATLES STORY',
    address: 'Britannia Vaults, Royal Albert Dock, Liverpool L3 4AD, Reino Unido',
    lat: 53.39920, lon: -2.99110,
    description: 'Museo dedicado a la historia del grupo, desde sus inicios en Liverpool hasta su impacto mundial.',
    historicalNote: 'Su exposición reúne objetos, recreaciones y relatos sobre distintas etapas de la trayectoria de The Beatles.',
    prompt: 'EXPLORAR', color: '#7d8c84', streetViewHeading: 80, streetViewPitch: 0,
    website: 'https://www.beatlesstory.com/',
    gallery: []
  },
  {
    id: 'recordshop', name: 'Needle & Groove', shortName: 'TIENDA',
    address: 'Liverpool City Centre, Liverpool, Reino Unido',
    lat: 53.40420, lon: -2.98200,
    description: 'Una tienda ficticia de discos creada para la aventura. Aquí empieza la búsqueda de instrumentos y música.',
    historicalNote: 'Este punto pertenece al mundo narrativo de LiverCity; no representa un comercio histórico real.',
    prompt: 'EXPLORAR', color: '#71877d', streetViewHeading: 90, streetViewPitch: 0,
    gallery: []
  },
  {
    id: 'penny-lane', name: 'Penny Lane', shortName: 'PENNY LANE',
    address: 'Penny Lane, Mossley Hill, Liverpool L18, Reino Unido',
    lat: 53.38694, lon: -2.91944,
    description: 'Una calle del sur de Liverpool que quedó inmortalizada en la canción publicada en 1967.',
    historicalNote: 'La letra recoge comercios, personajes y escenas cotidianas del barrio. No es un museo: es una calle viva de la ciudad.',
    prompt: 'EXPLORAR', color: '#b58a60', streetViewHeading: 100, streetViewPitch: 0,
    gallery: []
  },
  {
    id: 'st-peters', name: "St Peter's Church, Woolton", shortName: 'ST PETER’S',
    address: 'Church Road, Woolton, Liverpool L25 5JF, Reino Unido',
    lat: 53.37597, lon: -2.86948,
    description: 'La iglesia de Woolton donde John Lennon y Paul McCartney se conocieron durante la fiesta parroquial del 6 de julio de 1957.',
    historicalNote: 'Este lugar es el punto de partida de la historia de LiverCity. La fecha del encuentro está documentada.',
    prompt: 'EXPLORAR', color: '#9a9b89', streetViewHeading: 20, streetViewPitch: 0,
    website: 'https://www.stpeters-woolton.org.uk/',
    gallery: []
  },
  {
    id: 'strawberry-field', name: 'Strawberry Field', shortName: 'STRAWBERRY FIELD',
    address: 'Beaconsfield Road, Woolton, Liverpool, Reino Unido',
    lat: 53.38007, lon: -2.88537,
    description: 'El antiguo hogar infantil de The Salvation Army, cerca de la casa donde creció John Lennon.',
    historicalNote: 'El lugar inspiró la canción Strawberry Fields Forever. Hoy cuenta con exposición y espacios para visitantes.',
    prompt: 'EXPLORAR', color: '#a65b4b', streetViewHeading: 40, streetViewPitch: 0,
    website: 'https://www.strawberryfieldliverpool.com/',
    gallery: []
  },
  {
    id: 'mendips', name: 'Mendips · Casa de John Lennon', shortName: 'MENDIPS',
    address: '251 Menlove Avenue, Liverpool L25 7SA, Reino Unido',
    lat: 53.377262, lon: -2.881363,
    description: 'La casa de la infancia de John Lennon, donde vivió con su tía Mimi y su tío George.',
    historicalNote: 'La vivienda está protegida y es administrada por National Trust. Las visitas interiores requieren reserva y disponibilidad.',
    prompt: 'EXPLORAR', color: '#c0aa86', streetViewHeading: 180, streetViewPitch: 0,
    website: 'https://www.nationaltrust.org.uk/visit/liverpool-lancashire/beatles-childhood-homes',
    gallery: []
  },
  {
    id: 'forthlin-road', name: '20 Forthlin Road · Casa de Paul McCartney', shortName: 'FORTHLIN ROAD',
    address: '20 Forthlin Road, Liverpool L18 9TN, Reino Unido',
    lat: 53.369715, lon: -2.897915,
    description: 'La casa donde creció Paul McCartney y donde el grupo ensayó durante sus primeros años.',
    historicalNote: 'La vivienda forma parte de las visitas de National Trust junto con Mendips. El acceso interior es mediante visita reservada.',
    prompt: 'EXPLORAR', color: '#b88c67', streetViewHeading: 180, streetViewPitch: 0,
    website: 'https://www.nationaltrust.org.uk/visit/liverpool-lancashire/beatles-childhood-homes',
    gallery: []
  },
  {
    id: 'ringo-home', name: '9 Madryn Street · Casa natal de Ringo Starr', shortName: 'MADRYN STREET',
    address: '9 Madryn Street, Toxteth, Liverpool L8 3TT, Reino Unido',
    lat: 53.38872, lon: -2.95966,
    description: 'La casa adosada donde nació Ringo Starr el 7 de julio de 1940, en el barrio de Toxteth.',
    historicalNote: 'La vivienda forma parte de las Welsh Streets y fue conservada y restaurada. Es una residencia privada: se explora desde la vía pública y se debe respetar a sus ocupantes.',
    prompt: 'EXPLORAR', color: '#8da18e', streetViewHeading: 180, streetViewPitch: 0,
    gallery: []
  },
  {
    id: 'george-home', name: '12 Arnold Grove · Casa natal de George Harrison', shortName: 'ARNOLD GROVE',
    address: '12 Arnold Grove, Wavertree, Liverpool L15 8HP, Reino Unido',
    lat: 53.39897, lon: -2.916643,
    description: 'La pequeña casa adosada donde nació George Harrison y vivió durante sus primeros años.',
    historicalNote: 'La vivienda está en un tranquilo callejón sin salida de Wavertree y cuenta con una placa azul de Historic England. Es una residencia privada: se visita desde la calle.',
    prompt: 'EXPLORAR', color: '#b98c65', streetViewHeading: 180, streetViewPitch: 0,
    gallery: []
  },
  {
    id: 'casbah', name: 'Casbah Coffee Club', shortName: 'CASBAH',
    address: "8 Hayman's Green, West Derby, Liverpool L12 7JG, Reino Unido",
    lat: 53.432425, lon: -2.911977,
    description: 'El club que Mona Best abrió en el sótano de su casa. The Quarrymen tocaron la noche de su inauguración.',
    historicalNote: 'El Casbah abrió en 1959 y conserva espacios y elementos de su historia musical. El acceso se realiza mediante visitas concertadas.',
    prompt: 'EXPLORAR', color: '#947a65', streetViewHeading: 210, streetViewPitch: 0,
    gallery: []
  },

] as const;

export const LIVERPOOL_LOCATIONS: LocationInfo[] = rawLocations.map((location) => ({
  ...location,
  world: geoToWorld({ lat: location.lat, lon: location.lon })
}));
