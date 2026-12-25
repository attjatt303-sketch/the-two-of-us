# The Two of Us — The Midnight Files

A browser-based, two-player cooperative railway mystery set at Riverdale Junction.

## Game content

- 12 linked investigation chapters across eight districts: Riverdale Junction, Old Ticket Office, Carriage 47, Underground Archive, Station Master's Office, Outer Railway Yard, Maintenance Shed, Signal Tower and Riverside Platform.
- Separate player accounts and a private room invitation code.
- Live player movement using Supabase Realtime Broadcast and Presence.
- Shared, persistent evidence, score, puzzle flags, discussion notes and chapter progression.
- Idempotent server-side game actions and a three-object evidence gate in every chapter.
- Archive keypad puzzle (11:47).
- Final two-player signal relay: the north and south levers must be activated by different room members.
- Keyboard and touch movement, orbit camera, character choice and a cinematic opening sequence.

## Local development

1. Install Node.js 22 or newer.
2. Copy `.env.example` to `.env.local`.
3. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to the values for the connected Supabase project.
4. Run `npm ci`.
5. Run `npm run dev` and open `http://localhost:3000`.

## Validation

- `npx tsc --noEmit`
- `npx eslint app/page.tsx hooks/useSharedGameState.ts hooks/useRoomMultiplayer.ts`
- `npm run build` (requires the platform-specific Next.js SWC package installed by `npm ci`).

## Supabase

The connected production backend is project `the-two-of-us` (`kkwroibowottgfzhcrxk`, eu-west-1). It already contains the room tables, membership policies, game-state RPC, 36 chapter-object rules, private Realtime policies and state broadcast trigger. The incremental migration in `supabase/migrations/` contains the final paired-relay and write-permission hardening changes.

The frontend must use the project's publishable key only. Never put a Supabase service-role or secret key in a `NEXT_PUBLIC_` variable or browser code.

## Important production note

The browser-generated caller voice is a clearly labelled synthesised preview. It is not a recorded voice performance. No professional voice recording was supplied with the project, so this source does not claim to include one.
