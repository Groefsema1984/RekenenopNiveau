// Koppelt de serverlogica aan de echte diensten: Postgres (Supabase), Mollie en Supabase Auth.
// © 2026 Op Niveau. Alle rechten voorbehouden.
import postgres from 'npm:postgres@3.4.5';
import { mollieClient } from './mollie.js';
import { PG_OPTIES } from './pgopties.js';
import Anthropic from 'npm:@anthropic-ai/sdk@1.16.0';
import { SCHEMA, vraag } from './lezen.js';
import { GESPREK, GESPREK_SCHEMA } from './gesprek.js';

function env(naam: string): string {
  const v = Deno.env.get(naam);
  if (!v) throw new Error('Instelling ontbreekt: ' + naam);
  return v;
}

let sql: ReturnType<typeof postgres> | null = null;
function db() {
  sql ??= postgres(env('SUPABASE_DB_URL'), PG_OPTIES as never);   // zie pgopties.js (jsonb niet dubbel als tekst)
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
      if (!u || !u.id) return null;
      // tweestapsverificatie (aal2) staat in het token zelf; Supabase heeft het token hierboven al gecontroleerd
      let aal = 'aal1';
      try { aal = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).aal || 'aal1'; } catch (_) { /* geen geldig JWT */ }
      return { id: u.id as string, email: (u.email || '') as string, aal };
    },
    // ouderaccount zonder e-mailadres: inlogadres en wachtwoord komen uit de accountcode (regels.js, accountInlog)
    async maakGebruiker({ email, password }: { email: string; password: string }) {
      const sleutel = env('SUPABASE_SERVICE_ROLE_KEY');
      const r = await fetch(supabaseUrl + '/auth/v1/admin/users', { method: 'POST', headers: { Authorization: 'Bearer ' + sleutel, apikey: sleutel, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, email_confirm: true }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.id) throw new Error('Account maken lukte niet (' + r.status + ')');
      return j.id as string;
    },
    async zetInlog(id: string, { email, password }: { email: string; password: string }) {
      const sleutel = env('SUPABASE_SERVICE_ROLE_KEY');
      const r = await fetch(supabaseUrl + '/auth/v1/admin/users/' + encodeURIComponent(id), { method: 'PUT', headers: { Authorization: 'Bearer ' + sleutel, apikey: sleutel, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, email_confirm: true }) });
      if (!r.ok) throw new Error('Nieuwe accountcode maken lukte niet (' + r.status + ')');
    },
    async verwijderGebruiker(id: string) {
      const sleutel = env('SUPABASE_SERVICE_ROLE_KEY');
      const r = await fetch(supabaseUrl + '/auth/v1/admin/users/' + encodeURIComponent(id), { method: 'DELETE', headers: { Authorization: 'Bearer ' + sleutel, apikey: sleutel } });
      if (!r.ok && r.status !== 404) throw new Error('Account verwijderen lukte niet (' + r.status + ')');
    },
    // Woordjes op Niveau: foto van een woordenlijst lezen met Claude. Model aan te passen met WOORDJES_MODEL.
    async leesFoto({ base64, type, taal }: { base64: string; type: string; taal: string }) {
      const client = new Anthropic({ apiKey: env('ANTHROPIC_API_KEY'), timeout: 55_000, maxRetries: 1 });
      const r = await client.beta.messages.create({
        model: Deno.env.get('WOORDJES_MODEL') || 'claude-opus-5-5',
        max_tokens: 16000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
        messages: [{ role: 'user', content: [
          { type: 'image', source: { type: 'base64', media_type: type as 'image/jpeg', data: base64 } },
          { type: 'text', text: vraag(taal) },
        ] }],
      } as never) as any;
      if (r.stop_reason === 'refusal') throw new Error('Het lezen van de foto werd geweigerd');
      const tekst = (r.content || []).filter((b: any) => b.type === 'text').map((b: any) => b.text).join('');
      return JSON.parse(tekst || '{}');
    },
    // oefengesprek (proef Engels, 2-1-2027): Claude speelt de ander in een kort rollenspel. Model aan te passen met
    // GESPREK_MODEL. Niets bewaren: de tekst gaat alleen naar Anthropic voor dit ene antwoord.
    async praat({ system, messages }: { system: string; messages: { role: string; content: string }[] }) {
      const client = new Anthropic({ apiKey: env('ANTHROPIC_API_KEY'), timeout: 25_000, maxRetries: 1 });
      const r = await client.messages.create({
        model: Deno.env.get('GESPREK_MODEL') || 'claude-haiku-5-5',
        max_tokens: GESPREK.MAX_TOKENS,
        thinking: { type: 'disabled' },   // kort antwoord; Haiku 5.5 staat dit toe bij effort low
        output_config: { effort: 'low', format: { type: 'json_schema', schema: GESPREK_SCHEMA } },
        system,
        messages,
      } as never) as any;
      if (r.stop_reason === 'refusal' || r.stop_reason === 'schema_enforcement_failed') return { antwoord: "Let's practise our conversation again.", klaar: true, hulp: [], tips: [] };
      const tekst = (r.content || []).filter((b: any) => b.type === 'text').map((b: any) => b.text).join('');
      return JSON.parse(tekst || '{}');
    },
    // voorleesstem Aoede (Google Cloud Text-to-Speech, Chirp 3 HD). Alleen de tekst gaat naar Google.
    async spreek({ t, taal, stem }: { t: string; taal: string; stem: string }) {
      const r = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize', { method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': env('GOOGLE_TTS_KEY') },
        body: JSON.stringify({ input: { text: t }, voice: { languageCode: taal === 'en' ? 'en-GB' : 'nl-NL', name: stem }, audioConfig: { audioEncoding: 'MP3', sampleRateHertz: 24000 } }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.audioContent) throw new Error('Google-stem ' + r.status + ': ' + ((j.error && j.error.message) || ''));
      return Uint8Array.from(atob(j.audioContent), c => c.charCodeAt(0));
    },
    async bewaarStem(pad: string, mp3: Uint8Array) {
      const sleutel = env('SUPABASE_SERVICE_ROLE_KEY');
      const r = await fetch(supabaseUrl + '/storage/v1/object/stem/' + pad, { method: 'POST',
        headers: { Authorization: 'Bearer ' + sleutel, apikey: sleutel, 'Content-Type': 'audio/mpeg', 'x-upsert': 'true', 'Cache-Control': 'max-age=31536000' }, body: mp3 });
      if (!r.ok) throw new Error('Stem bewaren lukte niet (' + r.status + ')');
    },
    stemUrl: (pad: string) => supabaseUrl + '/storage/v1/object/public/stem/' + pad,
    // weekoverzicht voor ouders via Postmark (stroom 'broadcast', met afmeldknop in Gmail/Outlook)
    async stuurMail({ naar, onderwerp, html, tekst, uitLink }: { naar: string; onderwerp: string; html: string; tekst: string; uitLink: string }) {
      const r = await fetch('https://api.postmarkapp.com/email', {
        method: 'POST',
        headers: { 'Accept': 'application/json', 'Content-Type': 'application/json', 'X-Postmark-Server-Token': env('POSTMARK_TOKEN') },
        body: JSON.stringify({
          From: Deno.env.get('WEEKMAIL_AFZENDER') || 'Op Niveau <info@op-niveau.nl>',
          ReplyTo: 'info@op-niveau.nl',
          To: naar, Subject: onderwerp, HtmlBody: html, TextBody: tekst,
          MessageStream: Deno.env.get('WEEKMAIL_STROOM') || 'broadcast', TrackOpens: false, TrackLinks: 'None',
          Headers: [{ Name: 'List-Unsubscribe', Value: '<' + uitLink + '>' }, { Name: 'List-Unsubscribe-Post', Value: 'List-Unsubscribe=One-Click' }],
        }),
      });
      if (!r.ok) throw new Error('Postmark ' + r.status);
    },
    // gewone mail (stroom 'outbound'), bijv. een aanvraag voor een kennismaking naar info@op-niveau.nl
    async stuurBericht({ naar, onderwerp, tekst, antwoordAan }: { naar: string; onderwerp: string; tekst: string; antwoordAan?: string }) {
      const r = await fetch('https://api.postmarkapp.com/email', {
        method: 'POST',
        headers: { 'Accept': 'application/json', 'Content-Type': 'application/json', 'X-Postmark-Server-Token': env('POSTMARK_TOKEN') },
        body: JSON.stringify({ From: 'Op Niveau <info@op-niveau.nl>', ReplyTo: antwoordAan || 'info@op-niveau.nl', To: naar, Subject: onderwerp, TextBody: tekst, MessageStream: 'outbound', TrackOpens: false, TrackLinks: 'None' }),
      });
      if (!r.ok) throw new Error('Postmark ' + r.status);
    },
    cfg: {
      site,
      functiesUrl: supabaseUrl + '/functions/v1',
      webhookUrl: supabaseUrl + '/functions/v1/mollie-webhook',
      appRekenen: env('APP_REKENEN_URL'),
      appTaal: env('APP_TAAL_URL'),
      stemPerDag: +(Deno.env.get('STEM_TEKENS_PER_DAG') || 0),   // 0 = gratis grens uit handlers.js
      stemPerUur: +(Deno.env.get('STEM_ZINNEN_PER_UUR') || 0),
      appWoordjes: Deno.env.get('APP_WOORDJES_URL') || 'https://groefsema1984.github.io/WoordjesopNiveau/',
      appEngels: Deno.env.get('APP_ENGELS_URL') || 'https://engelsopniveau.nl',
      appGeschiedenis: Deno.env.get('APP_GESCHIEDENIS_URL') || 'https://geschiedenisopniveau.nl',
      appTopo: Deno.env.get('APP_TOPO_URL') || 'https://topoopniveau.nl',
      appVerkeer: Deno.env.get('APP_VERKEER_URL') || 'https://op-niveau.nl/verkeer/',   // verhuisd 31-12
      appTypen: Deno.env.get('APP_TYPEN_URL') || 'https://typenopniveau.nl',   // domein nog niet geregistreerd
      appNatuur: Deno.env.get('APP_NATUUR_URL') || 'https://op-niveau.nl/natuur-en-techniek/',   // verhuisd 30-12
      appBurgerschap: Deno.env.get('APP_BURGERSCHAP_URL') || 'https://burgerschapopniveau.nl',   // domein nog niet geregistreerd
      appLezen: Deno.env.get('APP_LEZEN_URL') || 'https://op-niveau.nl/begrijpend-lezen/',
      // Digitaal op Niveau: leeg = nog dicht. koppelalles en vakkenbij slaan een vak zonder adres over, dus geen sleutels of
      // apparaatplekken tot de livegang. Live zetten = variabele APP_DIGITAAL_URL op https://op-niveau.nl/digitaal/ zetten (geen eigen domein; origin is op-niveau.nl).
      appDigitaal: Deno.env.get('APP_DIGITAAL_URL') || '',
      origins: env('TOEGESTANE_ORIGINS').split(',').map(s => s.trim()).filter(Boolean),
      emailSleutel: env('EMAIL_HASH_SLEUTEL'),
      // oefengesprek (proef Engels): zonder sleutel geeft de functie {ok:false, fout:'geen sleutel'}
      anthropicSleutel: !!Deno.env.get('ANTHROPIC_API_KEY'),
    },
  };
}
