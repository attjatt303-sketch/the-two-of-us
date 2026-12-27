# The Two of Us — World Foundation Architecture

Status: architecture baseline for the development branch.  
Decision: one shared social hub plus independently streamed destination worlds.

## Product decision

The Two of Us owns the game world and its identity. Open-source projects are sources of reusable assets, algorithms and isolated systems; they do not replace the platform or dictate its map, player model, progression, UI or multiplayer architecture.

The persistent world is **The Plaza**, a social hub where both players meet, walk, emote and enter destinations. Each of the ten major experiences is a separately loaded destination. The platform shell, account, room identity, character selection, progression and Supabase presence remain available across world transitions.

## World topology

- Persistent hub: The Plaza.
- Instanced destinations: Love Island, Bollywood Boulevard, Hero Academy, Knowledge Quarter, Cinema City, Velvet Lounge, Mystery District, Arcade Central, Our Dream Home and Couple Lab.
- Destination transitions preserve room identity and player identity.
- Only the active destination's heavy environment assets and destination-specific systems should be resident.
- The hub remains the recovery location if a destination fails to load.

## Runtime boundaries

1. **Platform shell (Next.js):** routes, authentication, room membership, menus, accessibility and account state.
2. **World runtime (Three.js / React Three Fiber):** scene graph, camera, render loop, environment, collision and asset lifecycle.
3. **Character runtime:** local controller, animation state, cosmetics and remote player representations.
4. **Multiplayer adapter (Supabase):** presence, room events and rate-limited transform replication. Rendering code must not own database access.
5. **Destination modules:** local interactions and mini-game entry points. A destination cannot create a second global player identity or a competing room session.

A runtime mount must return a deterministic dispose handle. Every listener, animation loop, observer, GPU resource, audio node and physics body created by a destination must be released when it unloads.

## Open-source reuse policy

### Island (StarKnightt/island)

Candidate systems and assets:
- Heightfield and terrain construction.
- Terrain material/shader techniques.
- Vegetation geometry, instancing and canopy systems.
- Rock kits and environment props.
- Ocean, river, spray and shoreline techniques.
- Sky, weather, lighting and atmospheric effects.
- Environmental audio and ambience where licensing permits.

Do not import Island's monolithic main.ts boot path or its standalone renderer into the platform. Its current engine has global input/resize listeners and lacks a complete deterministic unmount contract. Port or adapt individual modules into our existing Three.js 0.188 runtime, or isolate a module behind an explicit adapter. The standalone Island build is a visual/reference source, not the production world runtime.

### Leonida (bridge-mind/leonida)

Candidate systems:
- Vehicle handling and suspension concepts.
- Road graph and route construction.
- Traffic simulation architecture.
- Spatial partitioning, pooling and generic physics helpers.

Do not reuse franchise names, characters, logos, maps, dialogue or protected visual expression. Reuse only code and assets whose licences are verified. Preserve MIT notices and all third-party asset attribution/usage terms.

### Compatibility rules

- Main platform uses its installed Three.js version. Do not introduce a second Three.js renderer/context for shared world scenes.
- Reconcile dependency versions before porting code; do not blindly copy package manifests.
- Reuse source algorithms selectively and rewrite APIs to match our lifecycle and coordinate conventions.
- All runtime assets must be self-hosted and referenced through a versioned local asset manifest. No production dependency on upstream GitHub raw URLs.
- Preserve each upstream LICENSE, CREDITS and third-party licence file when copying code/assets.

## Runtime contracts added in this milestone

- lib/world/types.ts: world, player-transform and runtime contracts.
- lib/world/destinations.ts: typed registry for the hub and all ten destinations.
- lib/world/quality.ts: quality profiles and a conservative FPS-based recommendation helper.

These are contracts and configuration, not yet a replacement renderer. They deliberately do not alter existing routes or Supabase behaviour.

## Performance principles

- Start at Balanced quality and adapt only after stable FPS sampling.
- Cap pixel ratio independently of device DPR.
- Prefer instanced vegetation and repeated props.
- Use distance-based visibility and low-cost impostors for distant scenery.
- Keep dynamic shadow casters close to the player; use baked/static lighting for distant architecture where possible.
- Load environment bundles on demand and dispose of them on exit.
- Use simpler water and post-processing on low/balanced profiles.
- Avoid multiple full-screen post-processing passes.
- Keep physics simulation independent of render frame rate.
- Replicate player transforms at a controlled rate; interpolate remote players locally.

The quality helper uses hysteresis-style thresholds to avoid changing quality every frame. Runtime integration must add a sampling window and a cooldown before applying a new profile.

## Delivery sequence

1. **World contracts and destination topology** — this milestone.
2. **Asset intake and licensing** — curate a small, optimised set of assets; record source, licence, dimensions and compression.
3. **World runtime adapter** — mount/unmount lifecycle, renderer reuse, quality controls and telemetry.
4. **Central hub blockout** — navigation, collision, portals and local/remote player avatars.
5. **Destination streaming** — loading states, transitions, failure recovery and asset disposal.
6. **Island environment port** — terrain, foliage, water and atmosphere in selected destinations.
7. **Leonida driving module** — road trip and vehicle physics as a destination/gameplay mode.
8. **Two-client acceptance** — verify room join, movement, interpolation, transitions, disconnect/reconnect and cleanup.

## Acceptance gates

- Existing authentication, room membership, character selection and road-trip radio remain intact.
- A destination can be entered and exited repeatedly without duplicate render loops, listeners or steadily increasing GPU memory.
- Two clients see each other's correct character and interpolated movement.
- A failed destination load returns both players to The Plaza without losing the room.
- Balanced quality is usable on the target RTX 3050 laptop; low quality remains available for weaker devices.
- No production deployment until explicitly approved.
