-- Pakket Compleet (Rekenen, Taal, Topo en Typen; alleen per jaar)
alter table public.abonnementen drop constraint abonnementen_pakket_check;
alter table public.abonnementen add constraint abonnementen_pakket_check check (pakket in ('rekenen','taal','combi','woordjes','engels','geschiedenis','topo','verkeer','typen','natuur','burgerschap','compleet'));
alter table public.betalingen drop constraint betalingen_pakket_check;
alter table public.betalingen add constraint betalingen_pakket_check check (pakket in ('rekenen','taal','combi','woordjes','engels','geschiedenis','topo','verkeer','typen','natuur','burgerschap','compleet'));
