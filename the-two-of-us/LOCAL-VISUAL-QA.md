# Local visual upgrade and browser test

This branch contains a visual pass across the city, themed districts, arcade, Observatory puzzle, Velvet Lounge, road trip and dream-home planner.

## Start locally

Run these commands from the repository's `the-two-of-us` folder in PowerShell:

```powershell
git fetch origin
git checkout development/world-foundation
git pull origin development/world-foundation
npm install
npm run dev
```

Keep the existing `.env.local` file in place. Run the lint and production build checks before starting the dev server. If the build reports missing Supabase environment variables, confirm the existing local environment file is in the app folder. Open the local URL printed by Next.js (normally `http://localhost:3000`).

## Visual test route checklist

1. `/city-explore` — walk around the plaza and approach each landmark. Check streamed GLB loading, foliage, façade detail, shadows, player idle/walk/run transitions and the FPS/quality display.
2. `/district?district=romance` — inspect the trellis, planters, flowers and portal.
3. `/district?district=bollywood` — inspect the stage, gold lighting towers and portal.
4. `/district?district=marvel` — inspect the reactor platform and energy pylons.
5. `/district?district=knowledge` — inspect bookcases, books and study furniture.
6. `/district?district=movies` — inspect the screen, film reels and ticket counter.
7. `/district?district=spicy` — inspect the lounge seating, velvet lighting and portal.
8. `/district?district=mystery` — inspect the evidence wall, desk and interactive portal.
9. `/district?district=competitive` — inspect the arcade cabinets and scoreboard.
10. `/arcade` — switch between Romantic, Bollywood, Marvel, Knowledge, Movies, Velvet, Date Night and Competitive. Confirm the animated background palette changes.
11. `/puzzle` — orbit the Observatory, click the central signal core, telescope and three console panels. The inspected-object label should update.
12. `/velvet` — check the animated lounge backdrop and verify all consent/skip controls still work.
13. `/dream-home` — add/remove rooms and inspect the room-specific furniture.
14. `/road-trip` — drive each route and look for terrain texture artifacts.

For multiplayer-only checks, open a private room and use the room links so both accounts join the same room. The plain district URLs above are visual smoke-test routes; the district itself requires a valid room membership.

## Performance checks

- Keep the browser FPS display visible in City Explorer.
- Test first with the gaming laptop on the High/Auto profile, then with the office laptop on Auto.
- Check that nearby models load as you approach, and that distant models are removed from the rendered scene.
- Watch for sustained frame rates below 30 FPS, long stalls while assets load, missing textures, flickering shadows or console errors.
- Do not force Ultra on a machine that cannot sustain the target frame rate.

## Optional GLB optimization

Install the official glTF Transform CLI:

```powershell
npm install --global @gltf-transform/cli
```

Inspect the current assets first:

```powershell
Get-ChildItem public/models -Filter *.glb -Recurse | ForEach-Object { gltf-transform inspect $_.FullName }
```

After the visual test, run the non-destructive batch optimizer:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\optimize-models.ps1
```

It writes optimized GLBs to `public/models-optimized`, using Meshopt geometry compression and WebP texture compression. It never overwrites the originals or silently changes runtime model paths. Compare the optimized assets in the browser first; only then should we switch selected models to the optimized versions.
