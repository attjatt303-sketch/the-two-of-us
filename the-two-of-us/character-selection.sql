-- Run this in Supabase SQL Editor for the current room/player schema.
-- Safe to run more than once.

alter table public.room_players
  add column if not exists character_choice text;

alter table public.room_players
  drop constraint if exists room_players_character_choice_check;

alter table public.room_players
  add constraint room_players_character_choice_check
  check (character_choice is null or character_choice in ('man', 'woman'));

-- The browser game uses Supabase Realtime Broadcast + Presence on the
-- game-room-<room UUID> channel. No additional database publication is needed
-- for those ephemeral channel messages.
