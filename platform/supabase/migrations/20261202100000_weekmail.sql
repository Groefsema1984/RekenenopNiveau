-- Wekelijkse voortgangsmail: ouders kunnen hem uitzetten; weekmail_laatst voorkomt dubbel versturen.
alter table public.ouders
  add column if not exists weekmail        boolean not null default true,
  add column if not exists weekmail_laatst timestamptz;
