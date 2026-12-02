-- Woordjes op Niveau: derde app, los pakket of extra module bij een ander pakket. © 2026 Op Niveau
alter table public.abonnementen drop constraint abonnementen_pakket_check;
alter table public.abonnementen add constraint abonnementen_pakket_check check (pakket in ('rekenen','taal','combi','woordjes'));
alter table public.betalingen drop constraint betalingen_pakket_check;
alter table public.betalingen add constraint betalingen_pakket_check check (pakket in ('rekenen','taal','combi','woordjes'));

-- extra modules bovenop het pakket (nu alleen 'woordjes')
alter table public.abonnementen add column extra text[] not null default '{}'
  check (extra <@ array['woordjes']::text[]);

alter table public.voortgang drop constraint voortgang_app_check;
alter table public.voortgang add constraint voortgang_app_check check (app in ('rekenen','taal','woordjes'));
alter table public.leer_events drop constraint leer_events_app_check;
alter table public.leer_events add constraint leer_events_app_check check (app in ('rekenen','taal','woordjes'));
alter table prive.koppelcodes drop constraint koppelcodes_app_check;
alter table prive.koppelcodes add constraint koppelcodes_app_check check (app in ('rekenen','taal','woordjes'));
