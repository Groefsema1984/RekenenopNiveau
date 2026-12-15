// Instellingen voor postgres.js, gedeeld door de server (deps.ts) en de servertest (tests/pgjs/pgjstest.mjs).
// Let op: postgres.js zet een jsonb-parameter standaard nog eens door JSON.stringify. De code geeft al JSON-tekst mee
// (JSON.stringify), dus dan kwam er een jsonb-TEKST in de database in plaats van een object (voortgang kwam niet terug,
// portaal zag geen niveau). Tekst laten we daarom zoals hij is; alleen objecten maken we hier JSON.
export const PG_OPTIES = {
  prepare: false, max: 3, idle_timeout: 20,
  types: { json: { to: 114, from: [114, 3802], serialize: x => typeof x === 'string' ? x : JSON.stringify(x), parse: x => JSON.parse(x) } },
};
