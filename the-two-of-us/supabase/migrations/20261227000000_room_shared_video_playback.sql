create table if not exists public.room_media_state (
  room_id uuid primary key references public.game_rooms(id) on delete cascade,
  object_name text,
  current_time_seconds double precision not null default 0,
  is_playing boolean not null default false,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  constraint room_media_state_time_nonnegative check (current_time_seconds >= 0)
);

alter table public.room_media_state enable row level security;

drop policy if exists room_media_state_select_members on public.room_media_state;
create policy room_media_state_select_members on public.room_media_state
for select to authenticated
using (
  exists (
    select 1 from public.room_players rp
    where rp.room_id = room_media_state.room_id
      and rp.user_id = (select auth.uid())
  )
);

drop policy if exists room_media_state_insert_members on public.room_media_state;
create policy room_media_state_insert_members on public.room_media_state
for insert to authenticated
with check (
  exists (
    select 1 from public.room_players rp
    where rp.room_id = room_media_state.room_id
      and rp.user_id = (select auth.uid())
  )
);

drop policy if exists room_media_state_update_members on public.room_media_state;
create policy room_media_state_update_members on public.room_media_state
for update to authenticated
using (
  exists (
    select 1 from public.room_players rp
    where rp.room_id = room_media_state.room_id
      and rp.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1 from public.room_players rp
    where rp.room_id = room_media_state.room_id
      and rp.user_id = (select auth.uid())
  )
);

grant select, insert, update on public.room_media_state to authenticated;

drop policy if exists couple_video_library_authenticated_read on storage.objects;
create policy couple_video_library_room_members_read on storage.objects
for select to authenticated
using (
  bucket_id = 'couple-video-library'
  and exists (
    select 1 from public.room_players rp
    where rp.user_id = (select auth.uid())
  )
);

drop policy if exists couple_video_library_authenticated_upload on storage.objects;
