// Instellingen van de ouderomgeving. Deze waarden zijn openbaar (de anon-sleutel mag in de browser staan;
// de beveiliging zit in Row Level Security en in de serverfuncties). Leeg = de omgeving is nog niet live.
window.OPNIVEAU = {
  supabaseUrl: 'https://pgdnappzbdlukhtjpkhk.supabase.co',   // project Op Niveau (EU, Ierland)
  supabaseAnonKey: 'sb_publishable_YJh51gvIeYXdC2mkO5r-sA_Py5yhB4I',   // openbare publishable key
  // Programma's die de site laat zien (aanmelden, prijzen, portaal). Nog niet gelanceerde apps staan er niet in.
  toon: ['rekenen', 'taal', 'topo', 'engels', 'lezen', 'natuur', 'burgerschap', 'geschiedenis', 'verkeer', 'compleet'],
  // Vakken die gelanceerd zijn: alleen deze staan in het portaal en in de koppellink.
  vakken: ['rekenen', 'taal', 'topo', 'typen', 'engels', 'lezen', 'natuur', 'burgerschap', 'geschiedenis', 'verkeer'],
  // cadeau-abonnement + agenda-herinnering in het portaal (op op-niveau.nl pas aan na akkoord Sander)
  cadeau: true,
  apps: {
    rekenen: 'https://rekenenopniveau.nl/',
    taal: 'https://taal-op-niveau.nl/',
  },
};
// Het portaal draait op één adres: PORTAAL. De server (TOEGESTANE_ORIGINS) accepteert dat adres.
// Verhuizen naar op-niveau.nl: hier 'op-niveau.nl' invullen (zie platform/VERHUIZEN.md).
// Komt iemand binnen via http://, www. of het oude adres, dan sturen we hem meteen door.
const PORTAAL = 'op-niveau.nl';
(function () {
  const l = location, oud = /(^|\.)(taalenrekenenopniveau\.nl|op-niveau\.nl)$/;
  if (oud.test(l.hostname) && (l.protocol !== 'https:' || l.hostname !== PORTAAL))
    l.replace('https://' + PORTAAL + l.pathname + l.search + l.hash);
})();
