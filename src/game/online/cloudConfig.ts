/**
 * Where accounts live: a Supabase project with `supabase/accounts.sql` in it. Both values are public by
 * design; the secret key never comes here. Empty means no accounts, and saves stay on the device.
 */
export const CLOUD_URL: string = import.meta.env?.VITE_CLOUD_URL ?? "https://unpehgaopgtqxtfaxqke.supabase.co";
export const CLOUD_KEY: string = import.meta.env?.VITE_CLOUD_KEY ?? "sb_publishable_L4fVdfefxcbMmQ5yrVuL8g_TCt7PIoz";
