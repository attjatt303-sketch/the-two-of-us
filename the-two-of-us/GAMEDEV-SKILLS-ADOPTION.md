# GameDev Agent Skills — Adoption Roadmap

Reference: https://github.com/gamedev-skills/awesome-gamedev-agent-skills
Reference version inspected: main (2026-12-27)
Reference licence: Apache-2.0

This project uses Next.js 16, React 19, React Three Fiber 9, Drei, Three.js 0.188, Rapier and Supabase. The upstream skill catalogue's plain three.js examples target r187 and are not a drop-in replacement for React Three Fiber. Apply its principles using the APIs already installed; do not migrate engines or renderer architecture without a measured reason.

## Adopted working method

Use a focused version of the upstream router and Game Loop workflow:

1. Identify the task and load only the relevant specialist guidance.
2. Inspect current project implementation and pinned dependency versions before changing code.
3. Build a representative playable slice rather than spreading unfinished work across every district.
4. Validate new assets and runtime behaviour in the game, not only in source code.
5. Play through ordinary player controls; capture desktop and touch evidence.
6. Measure performance before optimising or adding expensive visual effects.
7. Keep the best working build and replay it after changes.
8. Report verified results separately from untested assumptions.

## Skill-to-project mapping

| Area | Upstream skill | Project application | Priority |
|---|---|---|---|
| Scene visuals | game-visuals | Coherent premium stylised-realistic direction; atmosphere, reflections, particles, weather and lighting | P0 |
| GLB import | threejs-gltf-loading | Asset inspection, bounds, material/clip checks, decoder support, skeleton-safe clones, cross-fades | P0 |
| Materials and lighting | threejs-materials-lighting | PBR material audit, environment lighting, fitted shadows, tone mapping and colour-space checks | P0 |
| Browser QA | web-game-playtest | Playwright desktop/touch playthroughs, screenshots, console/page errors and key interaction assertions | P0 |
| Performance | performance-optimization | CPU/GPU profiling, draw-call budgets, instancing, culling, LOD and sustained-session checks | P0 |
| Art pipeline | create-game-assets | Art-direction brief, asset manifest, in-context review and source/licence provenance | P0 |
| Characters and NPCs | game-ai | NPC state/utility behaviour, steering, avoidance, navigation and activity variation | P1 |
| Camera and movement feel | camera-systems, game-feel | Smooth third-person follow, orbit, look-ahead, camera transitions and responsive movement feedback | P1 |
| Controls | input-systems | Named keyboard, mouse and touch actions; buffered input and remapping | P1 |
| UI and accessibility | game-ui-ux | Responsive HUD, touch-safe targets, readable prompts, focus management and contrast | P1 |
| Story | dialogue-systems | Branching dialogue, player decisions, conditions and story variables | P1 |
| Persistence | save-systems | Versioned player/world/story state, safe writes and migrations | P1 |
| Audio | audio-design | Ambience zones, spatial effects, adaptive music and consistent volume controls | P1 |
| Shaders | shader-programming | Carefully budgeted water, glass, fresnel, dissolve and post effects | P2 |
| Design docs | game-docs | Keep game design and implementation/testing notes consistent with shipped code | P2 |

## P0 engineering gates

### 1. Asset intake
- Inspect GLB geometry, nodes, bounds, materials, textures, extensions and animation clips.
- Record creator, exact source URL, licence, local path, file size and approval state.
- Check scale/orientation, normals, UVs, pivots, skeleton compatibility and mobile suitability.
- Compress only after checking whether gameplay needs named nodes or independent transforms.
- Keep collision meshes simple and decorative meshes non-physical.
- Stream district content on demand rather than loading the whole world up front.

### 2. Rendering and art direction
- Approve a representative target environment before scaling the asset batch.
- Establish palette, material families, architecture language, vegetation, lighting direction, camera scale and detail density.
- Use a consistent key/fill/environment lighting setup appropriate to React Three Fiber and the installed Three.js version.
- Avoid numerous shadow-casting point lights; measure shadow cost.
- Check texture colour-space handling and reflections in a real browser capture.
- Add expensive effects only when their visual gain justifies their device cost.

### 3. Browser playtesting
- Run a clean build and launch the target route.
- Capture browser console errors, page errors and failed network requests.
- Assert that the WebGL canvas renders and frames continue advancing.
- Exercise movement, camera, interaction, location transitions and return navigation using ordinary inputs.
- Test responsive layout and touch controls.
- Validate multiplayer with two actual sessions when relevant; a single browser session is not proof of multiplayer synchronisation.
- Save screenshots and test output as evidence. Do not mark an unrun test as passed.

### 4. Performance
- Record baseline frame time/FPS, renderer draw calls, triangles, model/texture transfer size and memory where measurable.
- Distinguish CPU-bound from GPU-bound work before choosing an optimisation.
- Prioritise shared materials, instancing, visibility culling, model reuse, LOD and on-demand loading.
- Check performance after a sustained session, not only the first minute.
- Keep quality adaptive but avoid oscillating between profiles.

## Proposed milestone order

1. **Foundation audit:** inspect the scene, all referenced GLBs and animations; establish asset/performance baselines; create browser playtest coverage.
2. **Hero district vertical slice:** upgrade one representative district to the target art direction with production-ready props, architecture, lighting, NPC activity and interactions.
3. **World production pipeline:** apply approved modular assets and streaming/compression/LOD patterns to the remaining districts.
4. **Character and gameplay layer:** improve player controller, camera, NPC behaviours, animations, interaction feel and audio.
5. **Couples systems:** improve persistent story choices, dialogue, cooperative activities and multiplayer verification.
6. **Release hardening:** cross-device playthrough, performance budgets, accessibility, asset provenance and deployment checks.

## Compatibility and safeguards

- Keep React Three Fiber's Canvas and render-loop ownership. Do not paste plain three.js renderer-loop setup code into R3F components.
- Keep the installed Three.js 0.188 version unless a separate upgrade is planned and validated.
- Verify package APIs and compression decoder compatibility against the actual lockfile/version before adding decoders.
- Do not bulk-install all 82 skills. Many are for engines we do not use.
- Do not add unlicensed/ripped game assets or assets with unclear redistribution rights.
- Do not call generated or sourced models production-ready until they pass technical and in-context visual QA.
- Do not claim AAA/photorealism without representative visual evidence and target-device performance checks.

## Reference skills read

- router/SKILL.md
- skills/web-engines/threejs-scene-setup/SKILL.md
- skills/web-engines/threejs-gltf-loading/SKILL.md
- skills/web-engines/threejs-materials-lighting/SKILL.md
- skills/web-engines/web-game-playtest/SKILL.md
- skills/disciplines/game-visuals/SKILL.md
- skills/disciplines/create-game-assets/SKILL.md
- skills/disciplines/performance-optimization/SKILL.md
- skills/disciplines/game-ai/SKILL.md
- skills/disciplines/dialogue-systems/SKILL.md
- skills/disciplines/save-systems/SKILL.md
- skills/disciplines/audio-design/SKILL.md
- skills/disciplines/shader-programming/SKILL.md
- skills/disciplines/camera-systems/SKILL.md
- skills/disciplines/game-feel/SKILL.md
- skills/disciplines/game-ui-ux/SKILL.md
- skills/workflows/game-loop/SKILL.md
- skills/workflows/game-docs/SKILL.md

This is a project-specific adoption plan, not a claim that every upstream skill has been installed or executed.
