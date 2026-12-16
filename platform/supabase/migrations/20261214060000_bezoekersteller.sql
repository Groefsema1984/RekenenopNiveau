-- Bezoekersteller voor op-niveau.nl (Sander 14-12-2026): zien hoeveel bezoekers er komen en via welke site of welk kanaal.
-- Anoniem door ontwerp: geen cookie, geen IP-adres, geen browsergegevens, geen tijdstip. Per dag alleen een teller per
-- pagina en per bron (een kanaal uit ?van= of alleen de domeinnaam van de vorige site). Na 400 dagen wordt alles gewist.
create table if not exists prive.bezoeken (
  dag    date not null,
  pad    text not null check (pad ~ '^/[a-z0-9/._-]{0,80}$'),
  bron   text not null check (bron ~ '^(direct|van:[a-z]{2,12}|site:[a-z0-9.-]{3,80})$'),
  aantal integer not null default 0 check (aantal >= 0),
  primary key (dag, pad, bron)
);
alter table prive.bezoeken enable row level security;
revoke all on prive.bezoeken from anon, authenticated;
