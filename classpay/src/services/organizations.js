import { supabase } from '../lib/supabaseClient'

export async function createOrganization({ name, ownerName, phone, currency, language }) {
  const { data, error } = await supabase.rpc('create_organization', {
    p_name: name,
    p_owner_name: ownerName,
    p_phone: phone,
    p_currency: currency,
    p_language: language,
  })
  if (error) throw error
  return data
}

export async function updateOrganization(orgId, patch) {
  const { data, error } = await supabase
    .from('organizations')
    .update(patch)
    .eq('id', orgId)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateProfile(userId, patch) {
  const { data, error } = await supabase
    .from('profiles')
    .update(patch)
    .eq('id', userId)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function getProfile(userId) {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single()
  if (error) throw error
  return data
}
