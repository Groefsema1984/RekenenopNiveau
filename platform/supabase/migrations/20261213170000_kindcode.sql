-- Eén koppelcode per kind voor alle vakken (app = 'alle'). Mag 5 keer gebruikt worden binnen 7 dagen,
-- zodat een mislukte verbinding of een tweede apparaat geen nieuwe code nodig heeft.
alter table prive.koppelcodes drop constraint koppelcodes_app_check;
alter table prive.koppelcodes add constraint koppelcodes_app_check check (app in ('rekenen','taal','woordjes','engels','geschiedenis','topo','verkeer','typen','natuur','burgerschap','lezen','alle'));
alter table prive.koppelcodes add column if not exists keer int not null default 0;
