# Open-source world-engine integration plan

This document records the technical direction for The Two of Us. It is a plan for selective integration, not a claim that either upstream game has already been merged.

## User-provided references
- https://github.com/StarKnightt/island (MIT code; third-party assets retain individual licences; see upstream CREDITS.md).
- https://github.com/bridge-mind/leonida (MIT code; upstream README describes a non-commercial fan project. Reuse generic engine techniques only; do not copy its franchise setting, characters, names, logos, missions, dialogue or other franchise-specific expression).

Preserve upstream notices and each asset's original licence and attribution. The repository-level MIT licence does not relicense third-party assets.

## Direction
Use Island as the primary visual/technical reference and selective source foundation for outdoor environments: heightfield terrain and LOD; PBR terrain layers and vegetation; sky, atmosphere, clouds, time-of-day and weather; ocean, shoreline, river and waterfall rendering; locomotion, footsteps and ambient audio.

Use Leonida as a gameplay/engineering reference for generic systems: vehicle handling and Rapier integration; road graph, lane/sidewalk queries and A* routing; traffic and pedestrian navigation; spatial hashing, pooling, save/load and debug/test patterns.

Do not transplant either project wholesale into the Next.js app. Island is a standalone Three.js WebGPU/WebGL application with its own renderer, shader-node pipeline, offline-baked world data and a large asset payload (roughly 163 MB under upstream public/assets). Leonida is a standalone Vite/Three.js/Rapier application. A direct copy would introduce competing app shells/render loops and would not automatically integrate with React, Supabase rooms, our avatar/profile system or progression.

## Integration architecture
1. Keep Next.js, React, Supabase Auth/Realtime and the current room/lobby as the platform shell.
2. Build a client-only world runtime behind a stable React mount/unmount boundary. It owns one renderer and disposes GPU resources/listeners on route exit.
3. Port/adapt Island systems behind our interfaces rather than embedding its Vite page or replacing the platform shell. Check Three.js API compatibility; isolate WebGPU-only effects and retain WebGL2 fallback.
4. Bring across only required baked world data and asset groups. Prefer compressed KTX2/meshopt assets, document individual licences and avoid loading the full asset set on every visit.
5. Keep the couple's avatars, room identity, interaction state, unlocks and memories owned by The Two of Us. The environment runtime receives room state through an explicit adapter.
6. Adapt Leonida's generic driving/road-graph concepts into a separate driving simulation. Do not import its non-commercial fan-fiction content into this product.
7. Keep current /road-trip and /city-explore routes recoverable until replacement passes build, load, controls, performance and two-client room tests.

## Product mapping
- Love Island / Dream Home: Island-derived coastal environment with our own locations, props, social spaces and shared interactions.
- Road trips: Leonida-inspired vehicle physics and road graph, with original route landscapes and our own vehicle/content assets.
- City districts: generated original city content and traffic systems; do not copy Leonida's Vice City map or story content.
- Story and couple modes: continue using our original story and multiplayer state rather than importing Leonida missions.

## Acceptance gates
- No upstream iframe as the final integration.
- No Google Maps or paid map API dependency.
- No upstream production-site dependency for runtime assets in the final release; assets are vendored or served from our own project/CDN after licence and size review.
- WebGL2 fallback; WebGPU enhancements are progressive, never a hard requirement.
- Stable 60 FPS target on capable desktop where feasible, adaptive quality on weaker GPUs and documented mobile fallback.
- Test two authenticated room members in separate browsers, including reconnect and late join.
- Run typecheck/build and browser smoke tests before offering a preview.
- Production remains untouched until the user explicitly approves promotion.

## Current status
- Repositories and architecture/licensing reviewed on 2026-12-27.
- No upstream source files or binary assets have yet been copied into this project.
- Previous procedural road-trip renderer is not accepted as final. Screenshot supplied 2026-12-27 shows severe ground/camera composition defects; replace the scene, do not cosmetically tune it.