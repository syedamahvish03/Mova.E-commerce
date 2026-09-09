import { supabase } from './supabase'

export async function testSupabaseConnection() {
  const { data, error } = await supabase
    .from('categories')
    .select('id, name')
    .limit(1)

  if (error) {
    console.error('Supabase connection failed:', error)
    return false
  }

  console.log('Supabase connection successful:', data)
  return true
}