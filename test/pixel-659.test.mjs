// Besluit 659, voorwaarde V16 (Review, 29 nov 2026): het vangnet van de OpenAI-pixel op websitegesprek.nl rust op twee namen uit dit project:
// het venster heet #wg-vraag-venster en staat rechtstreeks in document.body (geen iframe, geen shadow DOM), de knop heet #wg-vraag-knop.
// Het script site/footer/openai-pixel-659.js (repository evereone-bv/websitegesprek) zet de OpenAI-meting uit zodra een van die twee verschijnt.
// Verandert een van die namen of de plek, dan faalt deze test, zodat het vangnet niet stil uitvalt. Pas dan ook dat script en de fixture daar aan.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const bron = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');

// Minimale nagebouwde pagina: onthoudt de attributen en wie in wie is gezet, zodat te zien is waar #wg-vraag-venster terechtkomt.
function laadVensterMetPagina() {
  const gemaakt = [];
  const el = (tag) => {
    const e = {
      tag, attrs: {}, children: [], parent: null, style: {},
      setAttribute(k, v) { this.attrs[k] = String(v); },
      getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
      appendChild(c) { c.parent = this; this.children.push(c); return c; },
      querySelectorAll: () => [], focus() {}, set textContent(v) {}, get textContent() { return ''; },
    };
    gemaakt.push(e);
    return e;
  };
  const body = el('body');
  // Zoals op de echte site (CC1, Review 29 nov): het WhatsApp-blok details.wg-zweef met daarin #wg-vraag-blok staat in body en is
  // te vinden met querySelector en getElementById. Zo valt een 'zoek een element, anders body' niet ongemerkt terug op body.
  const zweef = el('details'); zweef.attrs.class = 'wg-zweef';
  const blok = el('div'); blok.attrs.id = 'wg-vraag-blok';
  zweef.appendChild(blok); body.appendChild(zweef);
  const ctx = {
    window: {}, navigator: { language: 'nl-NL' }, location: { href: 'https://websitegesprek.nl/', search: '' },
    document: {
      createElement: el, createTextNode: () => ({}), head: el('head'), body,
      querySelector: (s) => (s === 'details.wg-zweef' ? zweef : null),
      getElementById: (i) => (i === 'wg-vraag-blok' ? blok : null),
    },
    sessionStorage: { getItem: () => null, setItem() {} },
    fetch: () => Promise.reject(new Error('geen netwerk in de test')), AbortController, setTimeout, clearTimeout,
    encodeURIComponent, unescape, Math, JSON, URL, String, Array, Promise,
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(bron('../venster/venster.js'), ctx);
  return { body, gemaakt };
}

test('V16: venster.js zet het venster als #wg-vraag-venster rechtstreeks in document.body', () => {
  const { body } = laadVensterMetPagina();
  const venster = body.children.filter((c) => c.attrs.id === 'wg-vraag-venster');
  assert.equal(venster.length, 1, 'precies één element #wg-vraag-venster rechtstreeks in document.body');
  assert.equal(venster[0].parent, body);
});

test('V16: het venster staat niet in een iframe en niet in een shadow DOM', () => {
  const { gemaakt } = laadVensterMetPagina();
  assert.ok(!gemaakt.some((e) => e.tag === 'iframe'), 'venster.js maakt geen iframe');
  assert.ok(!/attachShadow/.test(bron('../venster/venster.js')), 'venster.js gebruikt geen shadow DOM');
});

test('V16: de knop in het blok op de site heet #wg-vraag-knop (en het blok #wg-vraag-blok)', () => {
  const html = bron('../venster/zweef-kaart.html');
  assert.match(html, /<button[^>]*\bid="wg-vraag-knop"/);
  assert.match(html, /\bid="wg-vraag-blok"/);
});
