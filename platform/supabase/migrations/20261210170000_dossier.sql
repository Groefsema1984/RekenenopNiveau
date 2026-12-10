-- Leerlingdossier over alle vakken (10-12-2026).
-- Per vak een kleine samenvatting die de app zelf uitrekent: niveau (1-12), procent op weg in dat niveau, procent per
-- onderdeel, hoeveel er klaarstaat om te herhalen en het aantal oefendagen. Alleen getallen: geen naam, geen antwoorden.
-- Gezin: public.voortgang.vak (de ouder ziet het in het portaal via de bestaande leesregel "eigen").
-- School: public.leerling_voortgang.vak (de leerkracht ziet het in het overzicht van alle vakken).
alter table public.voortgang add column if not exists vak jsonb;
alter table public.leerling_voortgang add column if not exists vak jsonb;
