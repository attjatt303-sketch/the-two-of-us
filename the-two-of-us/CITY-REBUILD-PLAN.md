# City Explorer Rebuild — Technical Plan

**Approved direction:** Hybrid art direction, medium-sized city, realistic human NPCs.

## Design goals
- Architecture, vehicles and streets should read as believable modern-city assets.
- Characters should use realistic human GLB models and skeletal animations.
- Districts must be legible from street level with physical signage and a clear route.
- The city should feel like a medium open-world neighbourhood, not a repeated grid maze.
- Preserve browser performance; use instancing, shared materials, simple collision volumes and streamed hero assets.

## Technical architecture

### 1. World layout and city identity
- Replace uniform block repetition with a road hierarchy: a central boulevard, secondary streets, pedestrian plazas and distinct destination precincts.
- Give each precinct a visual language, unique landmark silhouette, street furniture and colour palette.
- Keep named game destinations at stable world coordinates so minimap, signage and game routing share one source of truth.
- Add intersection direction signs and readable facade/roofline destination signs.

### 2. Player controller and collision
- Use a fixed-step-friendly kinematic character controller in the existing R3F loop.
- Start with simple AABB collision for static building footprints and circular/box obstacles for vehicles.
- Keep collision meshes separate from decorative geometry.
- Add third-person orbit camera yaw/pitch, clamp pitch, and shorten camera boom using ray/AABB tests to avoid camera clipping.
- Preserve keyboard controls and add mouse-look; avoid a renderer or engine migration.

### 3. Vehicles
- Standardise parked and moving vehicle dimensions in world units.
- Remove mismatched tiny parked-car GLBs until each asset has been inspected and scaled.
- Give moving traffic a lane path and a player safety buffer; do not allow vehicles to pass through the player.
- Keep traffic count low and update transforms without React state.

### 4. Human NPCs
- Replace primitive capsule/sphere NPC construction with the existing realistic male/female GLB rigs.
- Reuse cached GLBs and animation clips; use skeleton-safe clones and per-instance animation mixers/actions.
- Keep crowd count modest, animate idle/walk states, and keep pedestrians on sidewalks/plazas rather than inside buildings or roads.

### 5. Materials and environment
- Replace noisy procedural road appearance with clean asphalt base, restrained roughness variation, lane paint and distinct concrete/curb materials.
- Ground trees and planters with explicit base elevations; remove floating/pop-out vegetation.
- Resolve z-fighting by avoiding coplanar surfaces, using consistent ground heights and removing duplicate road/pavement layers.

### 6. Destination UX and persistence
- Physical signs identify every named destination and its activity.
- Intersection signs communicate left/right/straight destinations.
- Keep the player-relative minimap and selected waypoint.
- On district entry, store room, district, building ID, world position and facing direction in URL/session navigation state.
- Every game page gets a prominent Back to City action; returning restores the saved entrance position and facing direction.

## Implementation milestones

### Foundation slice (this change)
- Introduce varied architectural silhouettes and visible destination signage.
- Add static building collision and camera mouse-look/collision.
- Replace primitive NPCs with realistic GLB avatars.
- Remove incorrectly scaled parked-car assets and prevent moving traffic from entering the player safety radius.
- Improve ground/road material layering and tree grounding.

### Next vertical-slice pass
- Rebuild a representative boulevard and one destination precinct with authored modular storefronts, street signs, sidewalks, crosswalks and public-space props.
- Implement exact return-to-entrance navigation across district pages.
- Add interaction cards for building details and destination descriptions.

### Production pass
- Replace temporary/procedural landmark shells with approved, licensed, optimised assets.
- Add pedestrian pathing, traffic lanes, vehicle avoidance, audio zones and weather.
- Profile draw calls, triangles, texture memory and sustained frame time on desktop and lower-power hardware.

## Performance and acceptance gates
- Do not increase NPC count until GLB reuse and animation costs are profiled.
- Keep decorative meshes non-physical; collision uses simple boxes/capsules.
- Use shared materials and instancing for repeated props.
- Validate clean lint/build, no console errors, collision tests, mouse-look, two-player sync and return-to-entrance behaviour.
- Treat FPS as measured only on the actual test device; target 60 FPS desktop and adaptive fallback, not as an unverified guarantee.

## Current limitations
- Existing source only contains one primitive city block layout and a few externally hosted character GLBs; full art replacement and complete traffic simulation require asset QA and iterative browser playtesting.
- This foundation is a controlled vertical slice, not a claim that the entire city is production-ready.
