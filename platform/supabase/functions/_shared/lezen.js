// Woordjes op Niveau · foto van een woordenlijst laten lezen door Claude (vraag en controle van het antwoord)
// © 2026 Op Niveau. Alle rechten voorbehouden.
// Gewone JavaScript: de echte aanroep zit in deps.ts, de tests bootsen hem na.

export const TALEN = { en: 'Engels', de: 'Duits', fr: 'Frans', es: 'Spaans' };
export const FOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_FOTO_TEKENS = 2_000_000;         // base64, ruim genoeg voor een foto van 1600 pixels
export const MAX_PAREN = 300;

export const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['titel', 'paren'],
  properties: {
    titel: { type: 'string', description: 'Kop van de lijst als die op de foto staat (bijv. "Kapitel 3"), anders leeg.' },
    paren: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['vreemd', 'nl', 'twijfel'],
        properties: {
          vreemd: { type: 'string', description: 'Het woord of de uitdrukking in de vreemde taal, precies zoals op de foto, met lidwoord en meervoudsuitgang.' },
          nl: { type: 'string', description: 'De Nederlandse vertaling zoals op de foto.' },
          twijfel: { type: 'boolean', description: 'true als een deel slecht leesbaar was of je moest raden.' },
        },
      },
    },
  },
};

export function vraag(taal) {
  const t = TALEN[taal] || 'de vreemde taal';
  return `Dit is een foto van een woordenlijst ${t}–Nederlands van een leerling op de middelbare school.
Schrijf elk woordpaar over, in de volgorde van de lijst.
- "vreemd" is het ${t}e deel, "nl" het Nederlandse deel. Staat het Nederlands links, draai het dan om.
- Neem lidwoorden, meervoudsuitgangen (bijv. "der Hund, -e"), accenten, umlauten, ß en hoofdletters precies over.
- Meerdere vertalingen: scheid ze met " / ". Woorden tussen haakjes laat je tussen haakjes staan.
- Sla koppen, paginanummers, voorbeeldzinnen en uitleg over. Alleen echte woordparen.
- Verzin niets. Is iets slecht leesbaar, schrijf je beste lezing en zet twijfel op true.
- Staat er geen woordenlijst op de foto, geef dan een lege lijst.`;
}

// Maakt het antwoord van het model veilig en netjes voor de app
export function schoonAntwoord(j) {
  const kort = (t, n = 120) => String(t ?? '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
  const paren = (Array.isArray(j && j.paren) ? j.paren : [])
    .map(p => ({ vreemd: kort(p && p.vreemd), nl: kort(p && p.nl), twijfel: !!(p && p.twijfel) }))
    .filter(p => p.vreemd && p.nl)
    .slice(0, MAX_PAREN);
  return { titel: kort(j && j.titel, 40), paren };
}

export function controleerFoto(d) {
  const foto = typeof d.foto === 'string' ? d.foto : '';
  if (!foto || foto.length > MAX_FOTO_TEKENS || !/^[A-Za-z0-9+/]+={0,2}$/.test(foto)) return 'Deze foto kan ik niet lezen. Maak een nieuwe foto.';
  if (!FOTO_TYPES.includes(d.type)) return 'Alleen JPG-, PNG- of WebP-foto’s.';
  if (!Object.prototype.hasOwnProperty.call(TALEN, d.taal)) return 'Kies Engels, Duits, Frans of Spaans.';
  return '';
}
