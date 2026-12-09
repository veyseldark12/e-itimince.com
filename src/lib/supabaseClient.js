// src/lib/supabaseClient.js

import { createClient } from '@supabase/supabase-js';

// Ortam değişkenleri (Vercel/.env) tanımlıysa onlar kullanılır; tanımlı değilse
// sitenin beyaz ekranla açılmaması için yayımlanabilir (public) varsayılan değerlere düşülür.
const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL || 'https://mvxorpbfimlipmmccjoa.supabase.co';
const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im12eG9ycGJmaW1saXBtbWNjam9hIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODUzNDMzNjcsImV4cCI6MjEwMDkxOTM2N30.32ZP0eh2lbPlgRGnTGUKV_vEFAO6eDPqXB6sKqSCsR8';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Test bağlantısı
supabase.auth.getSession().then(({ error }) => {
  if (error) console.error('Supabase bağlantı hatası:', error.message);
});
