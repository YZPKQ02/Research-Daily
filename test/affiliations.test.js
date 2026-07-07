import test from 'node:test';
import assert from 'node:assert/strict';
import { enrichAffiliations, parseArxivHtmlAffiliations } from '../src/affiliations.js';

test('parses author affiliations from arXiv HTML', () => {
  const html = `
    <div class="ltx_authors">
      <span class="ltx_creator ltx_role_author">
        <span class="ltx_personname">Davide Jannussi</span>
        <span class="ltx_author_notes">
          <span class="ltx_contact ltx_role_affiliation">
            <span class="ltx_text ltx_affiliation_institution">Politecnico di Torino</span>
            <span class="ltx_text ltx_affiliation_city">Torino</span>
            <span class="ltx_text ltx_affiliation_country">Italy</span>
          </span>
        </span>
      </span>
      <span class="ltx_author_before">, </span>
      <span class="ltx_creator ltx_role_author">
        <span class="ltx_personname">Stefano Carlo Lambertenghi</span>
        <span class="ltx_author_notes">
          <span class="ltx_contact ltx_role_affiliation">
            <span class="ltx_text ltx_affiliation_institution">TUM, fortiss</span>
            <span class="ltx_text ltx_affiliation_city">Munich</span>
            <span class="ltx_text ltx_affiliation_country">Germany</span>
          </span>
        </span>
      </span>
    </div>
  `;

  const result = parseArxivHtmlAffiliations(html);

  assert.deepEqual(result.affiliations, [
    'Politecnico di Torino, Torino, Italy',
    'TUM, fortiss, Munich, Germany'
  ]);
  assert.deepEqual(result.authorAffiliations, [
    { author: 'Davide Jannussi', affiliations: ['Politecnico di Torino, Torino, Italy'] },
    { author: 'Stefano Carlo Lambertenghi', affiliations: ['TUM, fortiss, Munich, Germany'] }
  ]);
});

test('enriches affiliation metadata from arXiv links', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({
    ok: true,
    headers: { get: () => 'text/html' },
    text: async () => `
      <div class="ltx_authors">
        <span class="ltx_creator ltx_role_author">
          <span class="ltx_personname">Ada Lovelace</span>
          <span class="ltx_author_notes">
            <span class="ltx_contact ltx_role_affiliation">
              <span class="ltx_text ltx_affiliation_institution">Analytical Engine Lab</span>
              <span class="ltx_text ltx_affiliation_city">London</span>
              <span class="ltx_text ltx_affiliation_country">UK</span>
            </span>
          </span>
        </span>
      </div>
    `
  });

  try {
    const [paper] = await enrichAffiliations([{
      title: 'Paper A',
      links: ['https://arxiv.org/abs/2607.01784']
    }]);

    assert.equal(paper.arxivId, '2607.01784');
    assert.deepEqual(paper.affiliations, ['Analytical Engine Lab, London, UK']);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
