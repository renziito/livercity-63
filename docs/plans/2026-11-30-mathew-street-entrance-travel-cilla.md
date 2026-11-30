# Mathew Street Entrance, Travel and Cilla Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use executing-plans to implement this plan task-by-task.

**Goal:** Complete Mathew Street's spawn approach, add fast-travel booths at both ends, and update Cilla Black's statue and verified panel facts.

**Architecture:** Keep global travel routing in `City.ts`, generalize its existing ticket-booth builder to support multiple mounted booths, and have `buildMathewStreet` expose end anchors. Keep entrance dressing and statue geometry local to `MathewStreet.ts`; visual-only dressing has no interaction or fictional venue identity.

**Tech Stack:** TypeScript, Three.js, Vite, existing `InteractionRing`, static street invariants, Chrome DevTools runtime checks and axe.

---

## File map

- Modify `src/world/MathewStreet.ts`: entrance dressing, Cilla pose/facts, end anchors, module return type.
- Modify `src/world/City.ts`: reusable booth mounting and two Mathew booth instances.
- Modify `scripts/verify-street.mjs`: static invariants for the new layout and interactions.
- Modify `docs/STREET_FRAMEWORK.md`: document end anchors and non-historic travel affordances.
- Create `docs/specs/2026-11-30-mathew-street-entrance-travel-cilla-design.md`: approved design already recorded.

## Task 1: Establish failing invariants

**Files:** Modify `scripts/verify-street.mjs`.

- [ ] Add assertions for entrance dressing, two Mathew travel-booth mounts, `travel-hub` reuse, Cilla's outstretched-arm marker, and the verified sculptor/date facts.
- [ ] Run `npm run verify:street` and confirm the new assertions fail because implementation is not present.

## Task 2: Update Cilla and fill the spawn approach

**Files:** Modify `src/world/MathewStreet.ts`.

- [ ] Replace the simplistic Cilla geometry with a bronze female silhouette: bob hair, 1960s dress, visible legs, raised/outstretched arms, widened collider.
- [ ] Update panel prose with Emma Rodgers, Andy Edwards, 16 January 2017, original Cavern entrance, and sons' gift to Liverpool; retain cited source URLs in comments.
- [ ] Add visual-only north-side entrance dressing between `origin.x - 65` and Lennon at `origin.x - 50`; do not add an interaction trigger or generic building prompt.
- [ ] Return explicit `endAnchors` for the two street ends while preserving the existing `StreetModule` fields and walkable segment.
- [ ] Run `npm run verify:street` and `npm run typecheck`.

## Task 3: Mount reusable ticket booths at both ends

**Files:** Modify `src/world/City.ts`, `src/world/MathewStreet.ts`.

- [ ] Generalize `createTicketBooth` to accept a label/booth-facing configuration while preserving the existing Lime Street booth and `travel-hub` behavior.
- [ ] Mount one booth near each Mathew end anchor in open end space, offset outside the walking corridor, and add its trigger to `interactables`.
- [ ] Add `addInteractionRing` to each booth trigger and add booth colliders only where they do not block the route.
- [ ] Ensure travel selection still calls the existing `travelTo` flow and closes the panel through the existing event handlers.
- [ ] Run `npm run verify:street`, `npm run typecheck`, and `npm run build`.

## Task 4: Runtime visual and accessibility verification

**Files:** No source changes unless verification exposes a defect.

- [ ] Start the local Vite app using the repository's existing script.
- [ ] In Chrome DevTools, inspect the Mathew approach, both end booths, Cilla's raised arms, interaction rings, and travel panel.
- [ ] Verify the console has no new errors/warnings, travel triggers are reachable, and the panel remains keyboard-accessible.
- [ ] Run axe/runtime checks and record any pre-existing warning separately from regressions.

## Task 5: Final verification and save point

**Files:** Modify `docs/STREET_FRAMEWORK.md` only if the end-anchor contract is not already documented.

- [ ] Run `npm run verify:street`, `npm run typecheck`, and `npm run build` from a clean command sequence.
- [ ] Review `git diff`, confirm no secrets or unrelated files changed, and confirm the design acceptance criteria.
- [ ] Commit one atomic change with `feat: complete Mathew Street travel and entrance dressing` only after verification passes. Do not push unless explicitly requested in the current turn.
