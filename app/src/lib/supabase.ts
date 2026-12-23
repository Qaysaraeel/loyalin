import { createClient } from '@supabase/supabase-js'

// Read one by one: using import.meta.env as a whole would copy every VITE_ value into the public bundle.
const url = import.meta.env.VITE_SUPABASE_URL, key = import.meta.env.VITE_SUPABASE_ANON_KEY
if (!url || !key) throw new Error('Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di app/.env.local.')

export const supabase = createClient(url, key)
