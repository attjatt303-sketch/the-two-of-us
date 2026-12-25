-- Supabase Advisor currently flags public.game_action_catalog because RLS is disabled.
-- Direct anon/authenticated SELECT and INSERT privileges were verified as false,
-- and the SECURITY DEFINER gameplay RPC reads this catalog on behalf of a room member.
-- If you want the additional RLS guard, run this statement. With no client policies,
-- direct Data API access remains denied while the table owner/RPC can still read it.
ALTER TABLE public.game_action_catalog ENABLE ROW LEVEL SECURITY;
