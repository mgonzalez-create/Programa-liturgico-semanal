import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://recefwfnlvbchapcwvrj.supabase.co';
const supabaseKey = 'sb_publishable_Bf7BcbeGvdjHHml1xeyDSA_fu0I4MtT';

export const supabase = createClient(supabaseUrl, supabaseKey);

export async function loadCloudData<T>(key = 'ordo_main'): Promise<T | null> {
  const { data, error } = await supabase
    .from('app_state')
    .select('data')
    .eq('id', key)
    .single();
  if (error || !data) return null;
  return data.data as T;
}

export async function saveCloudData<T>(payload: T, key = 'ordo_main'): Promise<void> {
  await supabase
    .from('app_state')
    .upsert({ id: key, data: payload, updated_at: new Date().toISOString() });
}