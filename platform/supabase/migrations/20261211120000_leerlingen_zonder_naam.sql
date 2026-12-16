-- Anoniem door ontwerp: van een leerling staat op de server alleen een nummer binnen de klas.
-- De optionele kolom naam werd nergens meer gevuld en gaat nu weg, zodat "geen namen op de server" ook technisch klopt.
alter table public.leerlingen drop column if exists naam;
