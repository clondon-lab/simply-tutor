import { supabase } from '../lib/supabase';

export async function checkAndIncrementUsage(userId) {
  const today = new Date().toISOString().split('T')[0];

  // Ensure a row exists for today (insert if missing, ignore conflict)
  await supabase
    .from('daily_usage')
    .upsert(
      { user_id: userId, usage_date: today, analysis_count: 0 },
      { onConflict: 'user_id,usage_date', ignoreDuplicates: true }
    );

  // Read current count
  const { data: usage, error } = await supabase
    .from('daily_usage')
    .select('analysis_count')
    .eq('user_id', userId)
    .eq('usage_date', today)
    .single();

  if (error) throw new Error('Couldn\'t connect to the server. Check your internet connection.');

  if (usage.analysis_count >= 10) {
    return { allowed: false, remaining: 0 };
  }

  // Increment atomically
  await supabase
    .from('daily_usage')
    .update({ analysis_count: usage.analysis_count + 1 })
    .eq('user_id', userId)
    .eq('usage_date', today);

  return { allowed: true, remaining: 10 - (usage.analysis_count + 1) };
}

export async function fetchRemainingUsage(userId) {
  const today = new Date().toISOString().split('T')[0];

  const { data } = await supabase
    .from('daily_usage')
    .select('analysis_count')
    .eq('user_id', userId)
    .eq('usage_date', today)
    .maybeSingle();

  const used = data?.analysis_count ?? 0;
  return Math.max(0, 10 - used);
}
