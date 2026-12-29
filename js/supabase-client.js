import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

export const supabase = createClient(
  'https://kyrpdhxpuxnkuaableea.supabase.co',
  'sb_publishable_HRR96tHmBDJWFaSAdvUnig_qdZXuJqZ',
  {
    auth: {
      storageKey: 'sb-kyrpdhxpuxnkuaableea-auth-token',
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  }
);

export async function getAuthorizedUser() {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return null;

  const { data, error: accessError } = await supabase
    .from('approved_users')
    .select('role')
    .eq('user_id', user.id)
    .maybeSingle();

  if (accessError || !data) {
    await supabase.auth.signOut();
    return null;
  }
  return { user, role: data.role };
}
