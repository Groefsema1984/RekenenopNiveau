// Koppelt de serverlogica aan de echte diensten: Postgres (Supabase), Mollie en Supabase Auth.
// © 2026 S. Groefsema. Alle rechten voorbehouden.
import postgres from 'npm:postgres@3.4.5';
import { mollieClient } from './mollie.js';

function env(naam: string): string {
  const v = Deno.env.get(naam);
  if (!v) throw new Error('Instelling ontbreekt: ' + naam);
  return v;
}

let sql: ReturnType<typeof postgres> | null = null;
function db() {
  sql ??= postgres(env('SUPABASE_DB_URL'), { prepare: false, max: 3, idle_timeout: 20 });
  type Rijen = Promise<Record<string, any>[]>;
  type Q = (tekst: string, params?: unknown[]) => Rijen;
  const q: Q = (tekst, params = []) => sql!.unsafe(tekst, params as never[]) as unknown as Rijen;
  return {
    q,
    tx: <T>(fn: (q: Q) => Promise<T>) => sql!.begin(t => fn((tekst, params = []) => t.unsafe(tekst, params as never[]) as unknown as Rijen)) as Promise<T>,
  };
}

export function maakDeps() {
  const supabaseUrl = env('SUPABASE_URL');
  const site = env('SITE_URL').replace(/\/$/, '');
  return {
    db: db(),
    get mollie() { return mollieClient(env('MOLLIE_API_KEY')); },
    nu: () => new Date(),
    rnd: undefined,
    // controleert het inlogtoken bij Supabase Auth zelf (handtekening, verlopen, uitgelogd)
    async wie(token: string) {
      const r = await fetch(supabaseUrl + '/auth/v1/user', { headers: { Authorization: 'Bearer ' + token, apikey: env('SUPABASE_ANON_KEY') } });
      if (!r.ok) return null;
      const u = await r.json();
      return u && u.id ? { id: u.id as string, email: (u.email || '') as string } : null;
    },
    async verwijderGebruiker(id: string) {
      const sleutel = env('SUPABASE_SERVICE_ROLE_KEY');
      const r = await fetch(supabaseUrl + '/auth/v1/admin/users/' + encodeURIComponent(id), { method: 'DELETE', headers: { Authorization: 'Bearer ' + sleutel, apikey: sleutel } });
      if (!r.ok && r.status !== 404) throw new Error('Account verwijderen lukte niet (' + r.status + ')');
    },
    cfg: {
      site,
      webhookUrl: supabaseUrl + '/functions/v1/mollie-webhook',
      appRekenen: env('APP_REKENEN_URL'),
      appTaal: env('APP_TAAL_URL'),
      origins: env('TOEGESTANE_ORIGINS').split(',').map(s => s.trim()).filter(Boolean),
      emailSleutel: env('EMAIL_HASH_SLEUTEL'),
    },
  };
}
