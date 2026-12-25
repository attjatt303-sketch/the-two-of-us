-- Incremental production migration for The Midnight Files.
-- Requires the existing room schema, game_action_catalog, game_events, and
-- public.apply_game_action(uuid, uuid, text, jsonb) from the earlier setup.

ALTER TABLE public.game_events DROP CONSTRAINT IF EXISTS game_events_action_type_check;
ALTER TABLE public.game_events ADD CONSTRAINT game_events_action_type_check
CHECK (action_type = ANY (ARRAY[
  'inspect_object','resolve_object','solve_keypad','advance_chapter',
  'dismiss_result','save_discussion','reset_game','activate_coop_switch'
]));

DO $migration$
DECLARE
  v_definition text;
  v_type_before text := $before$IF p_action_type NOT IN ('inspect_object','resolve_object','solve_keypad','advance_chapter','dismiss_result','save_discussion','reset_game') THEN
  RAISE EXCEPTION 'Unsupported game action.';
 END IF;$before$;
  v_type_after text := $after$IF p_action_type NOT IN ('inspect_object','resolve_object','solve_keypad','advance_chapter','dismiss_result','save_discussion','reset_game','activate_coop_switch') THEN
  RAISE EXCEPTION 'Unsupported game action.';
 END IF;$after$;
  v_resolve_before text := $rb$  IF NOT FOUND THEN RAISE EXCEPTION 'Object not in this chapter.'; END IF;
  IF v_chapter=3 AND v_object_id='keypad' THEN
   RAISE EXCEPTION 'The archive keypad must be solved with the four-digit code.';
  END IF;
  v_key:=v_chapter::text||':'||v_object_id;$rb$;
  v_resolve_after text := $ra$  IF NOT FOUND THEN RAISE EXCEPTION 'Object not in this chapter.'; END IF;
  IF v_chapter=3 AND v_object_id='keypad' THEN
   RAISE EXCEPTION 'The archive keypad must be solved with the four-digit code.';
  END IF;
  IF v_chapter=10 AND v_object_id='override'
     AND COALESCE(v_shared#>>'{flags,finalRelayAligned}','false')<>'true' THEN
   RAISE EXCEPTION 'Both investigators must activate the signal relay first.';
  END IF;
  v_key:=v_chapter::text||':'||v_object_id;$ra$;
  v_relay_before text := $before_relay$ WHEN 'advance_chapter' THEN$before_relay$;
  v_relay_after text := $after_relay$ WHEN 'activate_coop_switch' THEN
  IF v_chapter<>10 THEN RAISE EXCEPTION 'The paired signal relay is only available in the signal tower.'; END IF;
  IF p_payload->>'switch_id' NOT IN ('north','south') THEN RAISE EXCEPTION 'Choose a valid signal lever.'; END IF;
  IF COALESCE(v_shared#>>'{flags,finalRelayAligned}','false')<>'true' THEN
   IF jsonb_typeof(v_shared#>'{flags,relaySwitches}') IS DISTINCT FROM 'object' THEN
    v_shared:=jsonb_set(v_shared,'{flags,relaySwitches}','{}'::jsonb,true);
   END IF;
   IF COALESCE(v_shared#>>ARRAY['flags','relaySwitches',p_payload->>'switch_id'],'') NOT IN ('',v_user_id::text) THEN
    RAISE EXCEPTION 'Your partner has already taken this lever. Activate the opposite lever.';
   END IF;
   v_shared:=jsonb_set(
    v_shared,
    ARRAY['flags','relaySwitches',p_payload->>'switch_id'],
    to_jsonb(v_user_id::text),
    true
   );
   IF COALESCE(v_shared#>>'{flags,relaySwitches,north}','')<>'' AND
      COALESCE(v_shared#>>'{flags,relaySwitches,south}','')<>'' AND
      (v_shared#>>'{flags,relaySwitches,north}')<>(v_shared#>>'{flags,relaySwitches,south}') THEN
    v_shared:=jsonb_set(v_shared,'{flags,finalRelayAligned}','true'::jsonb,true);
    v_shared:=jsonb_set(v_shared,'{score}',to_jsonb(COALESCE((v_shared->>'score')::integer,0)+5),true);
    v_clues:=v_clues||jsonb_build_array(jsonb_build_object(
      'id','10:paired-signal-relay',
      'title','Paired signal relay — both levers engaged',
      'detail','The two investigators aligned the north and south signal levers. The hidden train route is now visible in the tower records.',
      'byUser',v_user_id,
      'createdAt',now()
    ));
    v_shared:=jsonb_set(v_shared,'{result}',jsonb_build_object(
      'title','The signal tower responds',
      'reaction','Two levers. Two investigators. The relay locks into place and a concealed route appears on the control map.',
      'chapterIndex',v_chapter,
      'byUser',v_user_id
    ),true);
   END IF;
  END IF;

 WHEN 'advance_chapter' THEN$after_relay$;
BEGIN
  v_definition := pg_get_functiondef('public.apply_game_action(uuid,uuid,text,jsonb)'::regprocedure);
  IF position(v_type_before in v_definition)=0 THEN
    RAISE EXCEPTION 'Action type guard not found; migration cancelled.';
  END IF;
  IF position(v_resolve_before in v_definition)=0 THEN
    RAISE EXCEPTION 'Resolve guard not found; migration cancelled.';
  END IF;
  IF position(v_relay_before in v_definition)=0 THEN
    RAISE EXCEPTION 'Chapter action branch not found; migration cancelled.';
  END IF;
  v_definition := replace(v_definition,v_type_before,v_type_after);
  v_definition := replace(v_definition,v_resolve_before,v_resolve_after);
  v_definition := replace(v_definition,v_relay_before,v_relay_after);
  EXECUTE v_definition;
END;
$migration$;

-- Keep shared progress behind the validated, idempotent RPC.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.game_state FROM anon, authenticated;
GRANT SELECT ON public.game_state TO authenticated;
DROP POLICY IF EXISTS "Room members can update game state" ON public.game_state;

-- Players may change only their own character choice, never their room or slot.
REVOKE UPDATE ON public.room_players FROM anon, authenticated;
GRANT UPDATE (character_choice) ON public.room_players TO authenticated;
DROP POLICY IF EXISTS "Players can update their own character choice" ON public.room_players;
CREATE POLICY "Players can update their own character choice"
ON public.room_players
FOR UPDATE
TO authenticated
USING ((SELECT auth.uid()) = user_id)
WITH CHECK ((SELECT auth.uid()) = user_id);
