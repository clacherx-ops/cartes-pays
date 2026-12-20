import { createClient } from '@supabase/supabase-js'

const URL = 'https://vxnztoflyimhzbkgnust.supabase.co'
const CLE = 'sb_publishable_LROONW9xxLBRpAAMwlIX5A_omUY9xIt'

export const supabase = createClient(URL, CLE)
