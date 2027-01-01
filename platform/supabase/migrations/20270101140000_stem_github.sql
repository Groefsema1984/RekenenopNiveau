-- Voorleesopnames op GitHub Pages (Sander 31-12-2026, 1-1-2027): onthouden of een opname al naar stem.op-niveau.nl of
-- stem2.op-niveau.nl gekopieerd is. Alleen een ja/nee per opname; er komt niets over kinderen of apparaten bij.
alter table prive.stem add column if not exists gh boolean not null default false;
