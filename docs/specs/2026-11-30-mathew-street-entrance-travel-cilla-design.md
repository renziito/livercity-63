# Mathew Street: entrance, travel booths and Cilla Black

## Goal

Make Mathew Street's arrival leg feel complete, let players fast-travel from either street end, and make the Cilla Black statue clearly represent the verified bronze sculpture.

## Scope

### Entrance dressing

- Add visual-only terrace/backdrop elements on the north side between the Mathew Street spawn and the John Lennon statue.
- Preserve the clear pedestrian corridor and Lennon interaction ring.
- Do not create a fictional named venue, location panel or generic `EXPLORAR EDIFICIO` interaction.

### Ticket booths

- Reuse the existing `travel-hub` interaction and travel panel.
- Place a small, collision-safe bus ticket booth at each Mathew Street end, in the existing non-building end space.
- Give each booth its own interaction trigger and glowing ring, while retaining the existing Lime Street booth.
- Travel still offers the existing destinations and returns the player to the chosen zone's spawn point.

### Cilla Black statue

- Model a female bronze figure with a 1960s dress, bob hairstyle, visible legs and arms outstretched in a welcoming pose.
- Expand its collider only enough to cover the revised silhouette without blocking the route.
- Correct the location-panel facts: Emma Rodgers and Andy Edwards; unveiled 16 January 2017; outside the original Cavern Club entrance; commissioned by Cilla's sons as a gift to Liverpool.
- Use the cited public reference pages in source comments and panel prose; do not claim details unsupported by those sources.

## Technical design

- Extract a reusable `createTravelTicketBooth` implementation (or safely generalize the existing creator) so station and Mathew booths share visual construction and interaction semantics.
- Have `buildMathewStreet` return its end anchors or accept a supplied booth factory from `City`; `City` remains the owner of global travel routing and the `travel-hub` action.
- Add focused static street invariants for the entrance dressing, two Mathew travel triggers, and the Cilla source/pose facts.
- Add/extend browser verification for visible entrance coverage, two reachable travel rings, Cilla's raised arms, panel content, keyboard interaction, and console/axe cleanliness.

## Safety and non-goals

- No paid services, generated photos, unlicensed assets or invented venue identities.
- No changes to destination data, ticket purchasing state or navigation mechanics beyond the two additional entry points.
- A booth is a game affordance, not a claim that a historic physical bus booth existed at that exact spot.

## Acceptance criteria

1. The spawn-to-Lennon approach has visible architectural/street dressing and no new generic building interaction.
2. Each Mathew Street end has a reachable, glowing ticket-booth interaction that opens the existing travel panel.
3. Cilla's statue visibly has elevated/outstretched arms and reads as a 1960s female performer.
4. The Cilla panel shows the verified sculptors and unveiling date.
5. `npm run verify:street`, `npm run typecheck`, `npm run build`, and runtime browser/axe checks pass.
