import { createClient } from '@supabase/supabase-js';

// ATENÇÃO: Substitua pelos dados do seu projeto Supabase
// Você encontra isso em Settings > API no painel do Supabase
const SUPABASE_URL = 'https://wpxhowrsgfbxvsrschvn.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndweGhvd3JzZ2ZieHZzcnNjaHZuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzAwNjA3NzcsImV4cCI6MjA4NTYzNjc3N30.IR1mEqOHQtrs4dTypdo28rSGxMpRXyE0YvWm_XL2kO8';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);