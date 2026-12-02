# Mathew Victorian Facade and Statue Detail Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development (recommended) or executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the black Mathew Street blocker with a Victorian frontage and upgrade John Lennon and Cilla Black into highly detailed bronze figures.

**Architecture:** Keep the implementation local to the Mathew Street world builder. Add a dedicated visual-only Victorian entrance facade, retain only the minimum black occlusion needed behind it, and refactor statue construction around shared bronze-detail helpers while preserving existing colliders and interaction groups.

**Tech Stack:** TypeScript, Three.js, Vite, Node static verification script.

---

## Files and responsibilities

- Modify `src/world/MathewStreet.ts`: Victorian entrance facade, reusable statue-detail helpers, Lennon/Cilla geometry and materials.
- Modify `scripts/verify-street.mjs`: static invariants for the facade and statue-detail markers.
- Modify `docs/specs/2026-12-02-mathew-victorian-facade-statues-design.md` only if implementation discoveries require a clarified constraint.

### Task 1: Extend regression checks first

**Files:** Modify `scripts/verify-street.mjs` near the existing void checks.

- [ ] Add checks requiring a named `Mathew Street Victorian entrance facade`, brick facade geometry, cornice, upper windows, frames and historical sign.
- [ ] Add checks requiring named high-detail statue parts/material features for both statues: facial detail, layered hair, fingers/hands, clothing layers, patina and shared bronze material.
- [ ] Run `npm run typecheck` and `node scripts/verify-street.mjs`; expected result is failure only on the new checks.

### Task 2: Replace the black blocker with the facade

**Files:** Modify `src/world/MathewStreet.ts` in `buildMathewStreet`, immediately before venue facades.

- [ ] Replace the 19-unit Lennon mask with a visual-only entrance building spanning the same north-side gap from approximately `origin.x - 65` to `origin.x - 46`, positioned behind the 6 m street corridor.
- [ ] Build a brick `BoxGeometry` shell, stone plinth, cornice, three upper windows with lintels/frames, and a restrained sign reading `MATHEW STREET`.
- [ ] Name the root `Mathew Street Victorian entrance facade · visual only`; do not add an interaction prompt or collider for it.
- [ ] Keep the existing black floor/backdrop only as rear occlusion where the facade does not cover the sightline; do not cover the paving at `y = 0`.
- [ ] Run `npm run typecheck` and the focused street verifier.

### Task 3: Add shared realistic bronze-detail helpers

**Files:** Modify `src/world/MathewStreet.ts` beside the existing statue functions.

- [ ] Define one shared bronze material set: base bronze plus darker patina and lighter edge material, reused by both figures.
- [ ] Add small local helpers for a facial plane/feature group, layered hair, articulated hand/fingers, shoe/sole, and clothing seam/edge detail.
- [ ] Ensure every helper sets `castShadow` and `receiveShadow` consistently and uses moderate segment counts suitable for the existing scene.
- [ ] Keep helpers private to this module; no new dependency or external asset.

### Task 4: Upgrade Cilla Black

**Files:** Modify `addCillaBlackStatue` in `src/world/MathewStreet.ts`.

- [ ] Preserve the existing arms-outstretched pose, height, base position and collider bounds.
- [ ] Replace the primitive head/hair with the shared facial feature and layered hairstyle helpers.
- [ ] Split torso/skirt into readable dress layers with neckline, waist seam, hem and folds; replace spherical hands with palms and short fingers aligned to the welcoming pose.
- [ ] Use bronze/patina variation and contact shadows without changing the historical metadata or interaction id.
- [ ] Run typecheck and verify the Cilla-specific static checks.

### Task 5: Upgrade John Lennon

**Files:** Modify `addLennonStatue` in `src/world/MathewStreet.ts`.

- [ ] Preserve the leaning pose, crossed leg, hands-in-pockets silhouette, position and collider bounds.
- [ ] Add layered swept hair, facial planes/features, jacket lapels, shirt opening, trouser seam and defined shoes/soles.
- [ ] Keep hands visibly entering the pockets rather than adding an unrelated gesture; use patina variation to separate clothing planes.
- [ ] Run typecheck and verify the Lennon-specific static checks.

### Task 6: Browser verification and final quality gate

**Files:** No new production files; inspect the modified world in the running app.

- [ ] Start Vite on an available local port and inspect arrival, the former blocker sightline, both statues and the facade from multiple angles.
- [ ] Confirm the 6 m pedestrian corridor remains open, statue prompts still appear, and no console errors occur.
- [ ] Run `npm run verify:street` and `git diff --check`.
- [ ] Review the diff for accidental metadata, collider or interaction changes before commit.

### Task 7: Commit the completed change

- [ ] Commit only the facade, statue, verifier and required plan/spec changes with message `feat: detail Mathew Street facade and statues`.
- [ ] Push the authorized commit to `origin/main` and confirm `git status --short --branch` is clean and synchronized.

### Task 8: Visual polish checkpoint discovered during browser review

**Files:** Modify `src/world/MathewStreet.ts`; update `scripts/verify-street.mjs` only for stable visual invariants.

- [ ] Remove visible black strips around the entrance facade; rear occlusion may remain only where it cannot be seen from the playable corridor.
- [ ] Increase statue geometry resolution and bronze contrast so Lennon and Cilla visibly read as landmark sculptures rather than NPC capsules, while preserving pose, bounds and interactions.
- [ ] Re-run browser screenshots from the Mathew entrance and statue interaction positions, then run typecheck, build, `npm run verify:street` and `git diff --check`.
