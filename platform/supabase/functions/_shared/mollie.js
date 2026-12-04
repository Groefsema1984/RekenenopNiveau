// Kleine Mollie-client (API v2) zonder afhankelijkheden. Alleen wat het ouderabonnement nodig heeft.
// © 2026 Op Niveau. Alle rechten voorbehouden.
export function mollieClient(sleutel, fetchFn = fetch) {
  if (!/^(test|live)_[A-Za-z0-9]{20,}$/.test(sleutel || '')) throw new Error('MOLLIE_API_KEY ontbreekt of is ongeldig');
  const basis = 'https://api.mollie.com/v2';
  async function vraag(methode, pad, body, idempotentie) {
    const r = await fetchFn(basis + pad, {
      method: methode,
      headers: Object.assign({ Authorization: 'Bearer ' + sleutel }, body ? { 'Content-Type': 'application/json' } : {}, idempotentie ? { 'Idempotency-Key': idempotentie } : {}),
      body: body ? JSON.stringify(body) : undefined,
    });
    if (r.status === 204) return null;
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error('Mollie ' + r.status + ': ' + (j.detail || j.title || 'fout')); e.status = r.status; throw e; }
    return j;
  }
  return {
    testmodus: sleutel.startsWith('test_'),
    maakKlant: (metadata) => vraag('POST', '/customers', { metadata }),
    maakBetaling: (b) => vraag('POST', '/payments', b),
    betaling: (id) => vraag('GET', '/payments/' + encodeURIComponent(id)),
    // sleutel: bij een herhaalde webhook (na een fout) maakt Mollie geen tweede abonnement
    maakAbonnement: (klant, a, sleutel) => vraag('POST', '/customers/' + encodeURIComponent(klant) + '/subscriptions', a, sleutel),
    wijzigAbonnement: (klant, id, w) => vraag('PATCH', '/customers/' + encodeURIComponent(klant) + '/subscriptions/' + encodeURIComponent(id), w),
    stopAbonnement: (klant, id) => vraag('DELETE', '/customers/' + encodeURIComponent(klant) + '/subscriptions/' + encodeURIComponent(id)),
    // terugbetalen (deels of helemaal); met sleutel maakt Mollie bij een herhaalde aanroep geen tweede terugbetaling
    terugbetalen: (betaling, bedrag, omschrijving, sleutel) => vraag('POST', '/payments/' + encodeURIComponent(betaling) + '/refunds', { amount: { currency: 'EUR', value: bedrag }, description: omschrijving }, sleutel),
    // openstaande betalingen van een klant (bijvoorbeeld een incasso die al onderweg is) en zo'n betaling annuleren
    betalingenVanKlant: (klant) => vraag('GET', '/customers/' + encodeURIComponent(klant) + '/payments?limit=50'),
    annuleerBetaling: (id) => vraag('DELETE', '/payments/' + encodeURIComponent(id)),
    trekMandaatIn: (klant, id) => vraag('DELETE', '/customers/' + encodeURIComponent(klant) + '/mandates/' + encodeURIComponent(id)),
  };
}
