# The Two of Us — Development Programme

This document is the working delivery checklist for the shared-universe game. Development stays on feature branches until a complete milestone is reviewed and tested. Do not deploy to Vercel as part of routine development.

## Product target

A persistent, browser-based multiplayer world for two players. The visual target is premium, cinematic, and highly polished. The project should pursue the strongest quality practical for WebGL and the available asset budget; it must not describe procedural placeholder geometry as AAA-quality character art.

## Release 1 — World foundation

- [x] Main 3D world map contains ten destinations, including Our Dream Home and Couple Lab.
- [x] Main-map destination selection opens the matching content shelf.
- [x] Home Builder and Couple Lab have dedicated routes.
- [x] Correct left/right movement mapping in the shared exploration scene.
- [ ] Rework the exploration island into a composed environment with authored architecture, varied foliage, landmarks, paths, lighting layers, atmospheric effects, and readable destination signage.
- [x] Replace district primitive player stand-ins with externally hosted, rigged MIT-licensed male/female GLB characters (initial integration; browser validation and shared-world integration remain).
- [ ] Validate idle/walk animation playback against the downloaded GLB clips; add run, turn, and interaction animation states.
- [ ] Add touch/mobile movement and accessible interaction controls.
- [ ] Add scene loading states, asset fallbacks, and quality settings for low/mid/high-end devices.

**Acceptance:** all ten map destinations are selectable; the two players can enter the same room, move independently, see each other update smoothly, and use each gateway; keyboard directions are intuitive; the scene remains usable on a typical laptop and a modern phone.

## Release 2 — Character and multiplayer

- [ ] Persistent character profile: name, body type, skin tone, hair, face, outfit, accessories, and colour palette.
- [ ] Use the same character profile in lobby, world, districts, and shared activities.
- [ ] Synchronise character appearance and animation state across both clients.
- [ ] Add reconnect handling, stale-presence cleanup, room leave/return, and clear connection status.
- [ ] Add emotes and contextual interaction animations.

**Acceptance:** both players see the same saved appearance and believable movement; reconnecting does not corrupt room state or duplicate players.

## Release 3 — District experiences

- [ ] Love Island: explorable date spaces, photo/memory moments, stargazing, and cooperative activities.
- [ ] Bollywood Boulevard: song/dialogue/Antakshari modes with original prompts and licensed-safe presentation.
- [ ] Hero Academy: clearly separated MCU and comics canon, difficulty tiers, and explanations.
- [ ] Knowledge Quarter: themed question sets and adaptive difficulty.
- [ ] Cinema City: film, soundtrack, actor, and scene challenges.
- [ ] Velvet Lounge: adults-only access gate, explicit opt-in, skip/stop controls, and non-graphic fade-to-black presentation.
- [ ] Mystery District: multi-chapter investigations with private evidence and shared deduction.
- [ ] Arcade Central: real-time competitive and cooperative mini-games.

**Acceptance:** every district has a distinct environment, a complete playable activity loop, room-aware multiplayer behaviour, clear onboarding, and a return route to the shared world.

## Release 4 — Game library

- [ ] Expand each major trivia category into substantial, reviewed question banks.
- [ ] Add four difficulty tiers and session-length controls.
- [ ] Add alternating turns, simultaneous answers, cooperative rounds, and best-of series.
- [ ] Add question provenance/review metadata and a repeat-avoidance strategy.
- [ ] Build a real playable catalogue; do not label placeholder concepts as live modes.

**Acceptance:** sessions support short play and longer campaigns, scores/turns synchronise, and answer explanations are available after each round.

## Release 5 — Shared home and relationship progression

- [ ] Make Home Builder a shared 3D space with furniture placement, room layouts, materials, lighting, and saved versions.
- [ ] Persist home layouts and revisions to the room/account.
- [ ] Add shared memories, journal entries, milestones, achievements, collectibles, and unlocks.
- [ ] Add privacy controls for memories and player profile data.

**Acceptance:** both players can edit/revisit the same saved home and shared collection from separate devices.

## Release 6 — Quality, safety, and launch

- [ ] Add automated type, lint, and production-build checks.
- [ ] Test two independent browser sessions and reconnect/error scenarios.
- [ ] Test keyboard, mouse, touch, reduced-motion, and responsive layouts.
- [ ] Profile draw calls, texture sizes, model sizes, memory use, and frame rate.
- [ ] Verify licences and attribution for every shipped third-party asset.
- [ ] Add robust empty/error/loading states and safe database policies.
- [ ] Run a full regression pass before the user approves deployment.

**Acceptance:** no known blocking defects, critical flows verified in two sessions, assets have documented rights, and performance is measured rather than assumed.

## Current implementation notes

- Existing stack: Next.js 16.5.3, React 19, Three.js, React Three Fiber, Rapier, Supabase.
- Existing foundations include room presence/broadcast, shared investigation state, the Midnight Files investigation, a trivia bank, character profile preview, Home Builder route, Couple Lab route, and a procedural 3D exploration scene.
- District player avatars now use CodeLove Models Male Adult 01 and Female Adult 01 rigged GLBs from public MIT-licensed endpoints. The current implementation selects idle/walk clips when available. The model files are externally hosted rather than bundled locally, and still require browser validation for CORS, scale/orientation, clip names, loading fallback, and remote-player animation. The profile preview remains a separate model system; a unified persistent character pipeline is still outstanding.
- The current Couple Lab question flow is a local single-client experience and still needs room-synchronised two-player turns/answers.
- The current Home Builder is a concept configurator; shared persistence and a walkable furnished 3D home are still outstanding.
- Railway GLB props already exist in `public/models`; their attribution is in `public/models/ASSET-CREDITS.md`. Do not assume those props are suitable for every district.
