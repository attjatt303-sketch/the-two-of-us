-- Supporting indexes for room membership and event lookups.
CREATE INDEX IF NOT EXISTS game_events_user_id_idx
  ON public.game_events(user_id);
CREATE INDEX IF NOT EXISTS game_rooms_host_user_id_idx
  ON public.game_rooms(host_user_id);
