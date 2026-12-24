-- Klastoegang (Topo): een klascode die een klas zonder account alleen deze overhoring laat oefenen, tot en met de toetsdag.
-- Alleen een vlag erbij; nog steeds geen namen of andere persoonsgegevens.
alter table prive.klaslijsten add column if not exists toegang boolean not null default false;
