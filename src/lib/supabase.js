import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://ioavkrgchsnkqpvjcaie.supabase.co'
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_qbDTHrITmdMlbW3p9B1fOA_wOiWBxPR'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)