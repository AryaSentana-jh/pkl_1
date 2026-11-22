import { createClient } from "@supabase/supabase-js";

export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://hqqqdrbrarobyytearvk.supabase.co";
export const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_utq4PZWsYuRmnNd6bVnSgQ_Hln9P8l6";

// Client Supabase untuk browser & client components
export const supabase = createClient(supabaseUrl, supabaseAnonKey);
