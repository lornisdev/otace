import { createClient } from '@supabase/supabase-js';

// Public client configuration. Environment variables override these values.
const fallbackUrl = 'https://pclntvdmqotqjhiwjpnm.supabase.co';
const fallbackKey = 'sb_publishable_rTSKnFdQyC1l9uHcFW_BrQ_oyI7qt6C';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || fallbackUrl;
const supabaseKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  fallbackKey;

export { supabaseUrl, supabaseKey };

export const supabase =
  supabaseUrl && supabaseKey
    ? createClient(supabaseUrl, supabaseKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
          flowType: 'pkce',
        },
      })
    : null;
