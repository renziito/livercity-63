# Mathew Street: fachada victoriana y estatuas de alto detalle

## Objetivo

Reemplazar el bloque negro visible detrás de John Lennon por una fachada
victoriana integrada en Mathew Street y elevar el detalle visual de las
estatuas de John Lennon y Cilla Black por encima del nivel de los NPCs.

## Alcance aprobado

- Convertir el volumen negro de entrada norte en un edificio/fachada victoriana
  visualmente coherente con las fachadas existentes.
- Mantener libre el corredor peatonal de 6 m, las colisiones de los locales y
  las interacciones de ambas estatuas.
- Conservar el edificio como elemento visual, sin prompt genérico de explorar.
- Mejorar ambas estatuas con el enfoque **C · Figura heroica realista**:
  - proporciones y silueta anatómica más precisas;
  - rostro, nariz, pómulos, ojos y boca legibles;
  - peinado reconocible por capas;
  - manos/dedos y zapatos definidos;
  - ropa por capas, solapas, costuras y pliegues principales;
  - bronce con variación de pátina, metalness y roughness;
  - sombras de contacto y materiales compartidos para conservar rendimiento.

## Diseño espacial

- La fachada ocupa únicamente el tramo de entrada norte que actualmente se
  protege con la máscara negra.
- Su frente mira hacia la calle y su profundidad queda detrás de la línea de
  fachada; no añade geometría caminable al corredor.
- El suelo negro auxiliar permanece únicamente como respaldo fuera de la
  fachada, sin tapar el adoquinado.
- La fachada incluye volumen de ladrillo, zócalo, cornisa, ventanas altas,
  marcos y un cartel histórico discreto; no se inventa un negocio real.

## Implementación

- Extraer helpers locales reutilizables para detalles de rostro, pelo, manos,
  ropa y pátina, evitando duplicación entre Lennon y Cilla.
- Reemplazar la máscara negra frontal por la fachada victoriana y conservar un
  respaldo negro solo donde siga siendo necesario para evitar fugas visuales.
- Mantener los colliders existentes de las estatuas y los `interactionId` sin
  cambios.

## Verificación

- `npm run verify:street` debe pasar todas las invariantes.
- `git diff --check` debe pasar.
- Verificación en navegador de entrada, vista detrás de Lennon, fachada,
  estatuas y prompts/interacciones.
- No deben aparecer errores de consola.

## Fuera de alcance

- No se añaden modelos externos, imágenes generadas ni dependencias nuevas.
- No se cambian datos históricos, direcciones ni textos de las fichas.
- No se rediseñan los NPCs ni otras calles.
