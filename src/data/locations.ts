import { geoToWorld } from './geography';

export type CuratedPhoto = {
  src: string;
  caption: string;
  credit: string;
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
};

const mathewGeo = (x: number, side: number) => ({
  lat: 53.40635 - (side * 8.6) / 111000,
  lon: -2.98725 + x / 66470
});

const rawLocations = [
  {
    id: 'hard-days-night-shop', name: "Hard Days Night Shop", shortName: "HARD DAYS NIGHT SHOP",
    address: "1 Mathew Street, Liverpool L2 6RR, Reino Unido",
    ...mathewGeo(-51, -1),
    description: "Tienda de recuerdos y productos Beatles junto al acceso desde North John Street.",
    historicalNote: "Está junto al Hard Days Night Hotel, en la esquina de entrada a Mathew Street.",
    prompt: 'EXPLORAR', color: '#8b6048', streetViewHeading: 90, streetViewPitch: 0,
    gallery: []
  },
  {
    id: 'sgt-peppers', name: "Sgt Peppers", shortName: "SGT PEPPERS",
    address: "Mathew Street, Liverpool L2 6RE, Reino Unido",
    ...mathewGeo(-36, -1),
    description: "Bar musical de temática Beatles, situado en el tramo de entrada de Mathew Street.",
    historicalNote: "Sgt Peppers aparece en los mapas de establecimientos del Cavern Quarter.",
    prompt: 'EXPLORAR', color: '#75473b', streetViewHeading: 90, streetViewPitch: 0,
    gallery: []
  },
  {
    id: 'cavern', name: "The Cavern Club", shortName: "CAVERN CLUB",
    address: "10 Mathew Street, Liverpool L2 6RE, Reino Unido",
    ...mathewGeo(-21, -1),
    description: "El legendario club donde The Beatles actuaron cientos de veces durante sus primeros años.",
    historicalNote: "El club actual fue reconstruido cerca del emplazamiento original, demolido en 1973.",
    prompt: 'EXPLORAR', color: '#874b3d', streetViewHeading: 90, streetViewPitch: 0,
    gallery: []
  },
  {
    id: 'beatles-gift-shop-entry', name: "Beatles Gift Shop", shortName: "BEATLES GIFT SHOP",
    address: "Mathew Street, Liverpool L2 6RE, Reino Unido",
    ...mathewGeo(-6, -1),
    description: "Tienda de recuerdos Beatles en el siguiente tramo de la acera.",
    historicalNote: "Representa los comercios de recuerdos del recorrido turístico de Mathew Street.",
    prompt: 'EXPLORAR', color: '#9a684d', streetViewHeading: 90, streetViewPitch: 0,
    gallery: []
  },
  {
    id: 'flares', name: "Flares", shortName: "FLARES",
    address: "Mathew Street, Liverpool L2 6RE, Reino Unido",
    ...mathewGeo(9, -1),
    description: "Pub y local nocturno del Cavern Quarter.",
    historicalNote: "Flares aparece junto al Cavern Club en los mapas de Mathew Street.",
    prompt: 'EXPLORAR', color: '#765047', streetViewHeading: 90, streetViewPitch: 0,
    gallery: []
  },
  {
    id: 'grapes', name: "The Grapes", shortName: "THE GRAPES",
    address: "25 Mathew Street, Liverpool L2 6RE, Reino Unido",
    ...mathewGeo(25, -1),
    description: "Pub histórico frecuentado por The Beatles antes y después de sus actuaciones en el Cavern Club.",
    historicalNote: "The Grapes es uno de los pubs históricos más conocidos de Mathew Street.",
    prompt: 'EXPLORAR', color: '#87523d', streetViewHeading: 90, streetViewPitch: 0,
    gallery: []
  },
  {
    id: 'beatles-gift-shop-corner', name: "Beatles Gift Shop", shortName: "BEATLES GIFT SHOP",
    address: "Mathew Street, Liverpool L2 6RE, Reino Unido",
    ...mathewGeo(-51, 1),
    description: "Tienda de recuerdos en la acera opuesta, frente al comienzo del recorrido.",
    historicalNote: "Punto comercial de referencia para el recorrido peatonal de Mathew Street.",
    prompt: 'EXPLORAR', color: '#9a684d', streetViewHeading: 270, streetViewPitch: 0,
    gallery: []
  },
  {
    id: 'cavern-pub', name: "The Cavern Pub", shortName: "CAVERN PUB",
    address: "5 Mathew Street, Liverpool L2 6RE, Reino Unido",
    ...mathewGeo(-20, 1),
    description: "Pub hermano del Cavern Club, con música en directo y recuerdos de la escena musical de Liverpool.",
    historicalNote: "Está en la misma calle y forma parte del núcleo histórico del Cavern Quarter.",
    prompt: 'EXPLORAR', color: '#8b6048', streetViewHeading: 270, streetViewPitch: 0,
    gallery: []
  },
  {
    id: 'flanagans-apple', name: "Flanagan's Apple", shortName: "FLANAGAN'S APPLE",
    address: "18 Mathew Street, Liverpool L2 6RE, Reino Unido",
    ...mathewGeo(-5, 1),
    description: "Pub irlandés muy conocido del Cavern Quarter.",
    historicalNote: "El local ocupa uno de los números comerciales más reconocibles de Mathew Street.",
    prompt: 'EXPLORAR', color: '#81503d', streetViewHeading: 270, streetViewPitch: 0,
    gallery: []
  },
  {
    id: 'white-star', name: "The White Star", shortName: "WHITE STAR",
    address: "Mathew Street, Liverpool L2 6RE, Reino Unido",
    ...mathewGeo(10, 1),
    description: "Pub histórico del Cavern Quarter, conocido por su relación con la escena musical de Liverpool.",
    historicalNote: "El White Star figura entre los pubs señalados en los mapas históricos de Mathew Street.",
    prompt: 'EXPLORAR', color: '#795044', streetViewHeading: 270, streetViewPitch: 0,
    gallery: []
  },
  {
    id: 'hardys', name: "Hardy's", shortName: "HARDY'S",
    address: "22 Mathew Street, Liverpool L2 6RE, Reino Unido",
    ...mathewGeo(25, 1),
    description: "Pub situado en el tramo central de Mathew Street.",
    historicalNote: "Hardy's aparece identificado como pub en los directorios de Mathew Street.",
    prompt: 'EXPLORAR', color: '#74483d', streetViewHeading: 270, streetViewPitch: 0,
    gallery: []
  },
  {
    id: 'glass-onion', name: "The Glass Onion", shortName: "GLASS ONION",
    address: "Mathew Street, Liverpool L2 6RE, Reino Unido",
    ...mathewGeo(39, 1),
    description: "Pub Beatles-themed del Cavern Quarter.",
    historicalNote: "El Glass Onion aparece en el plano histórico de establecimientos de Mathew Street.",
    prompt: 'EXPLORAR', color: '#315341', streetViewHeading: 270, streetViewPitch: 0,
    gallery: []
  },
  {
    id: 'beatles-gift-shop-end', name: "Beatles Gift Shop", shortName: "BEATLES GIFT SHOP",
    address: "Mathew Street, Liverpool L2 6RE, Reino Unido",
    ...mathewGeo(53, 1),
    description: "Tienda de recuerdos que marca el tramo final del recorrido.",
    historicalNote: "Comercio temático representado en el layout de Mathew Street.",
    prompt: 'EXPLORAR', color: '#9a684d', streetViewHeading: 270, streetViewPitch: 0,
    gallery: []
  },
  {
    id: 'beatles-museum', name: "Liverpool Beatles Museum", shortName: "BEATLES MUSEUM",
    address: "23 Mathew Street, Liverpool L2 6RE, Reino Unido",
    ...mathewGeo(66, 1),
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
