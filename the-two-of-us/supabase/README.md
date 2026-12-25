# Supabase backend

The existing live project is `the-two-of-us` (`kkwroibowottgfzhcrxk`). The base room schema and game action catalog were provisioned there before the incremental migration in this folder was applied.

The game client reads `game_state` and `room_players`; all shared gameplay writes go through `public.apply_game_action`. Private Realtime topics are `game-room:<room-uuid>` and `game-state:<room-uuid>`, authorised against `room_players`.

The migration in `migrations/` is an incremental migration for the existing schema, not a blank-project bootstrap. Do not run it against a blank Supabase project without first creating the room tables, room RPCs, event/catalog tables and original `apply_game_action` function.
