import test from 'node:test';
import assert from 'node:assert/strict';
import { dedupePapers, normalizeTitle } from '../src/dedupe.js';

test('normalizes titles for duplicate detection', () => {
  assert.equal(normalizeTitle('A  Study: of LLM-Agents!'), 'a study of llm agents');
});

test('deduplicates by DOI and keeps richer abstract', () => {
  const papers = dedupePapers([
    {
      title: 'Paper A',
      doi: '10.1/ABC',
      abstract: 'short',
      authors: ['A'],
      affiliations: ['Lab A'],
      authorAffiliations: [{ author: 'A', affiliations: ['Lab A'] }],
      links: ['x']
    },
    {
      title: 'Paper A',
      doi: '10.1/abc',
      abstract: 'a much longer abstract',
      authors: ['A', 'B'],
      affiliations: ['Lab B'],
      authorAffiliations: [{ author: 'B', affiliations: ['Lab B'] }],
      links: ['y']
    }
  ]);

  assert.equal(papers.length, 1);
  assert.equal(papers[0].abstract, 'a much longer abstract');
  assert.deepEqual(papers[0].authors, ['A', 'B']);
  assert.deepEqual(papers[0].affiliations.sort(), ['Lab A', 'Lab B']);
  assert.deepEqual(papers[0].authorAffiliations, [
    { author: 'A', affiliations: ['Lab A'] },
    { author: 'B', affiliations: ['Lab B'] }
  ]);
  assert.deepEqual(papers[0].links.sort(), ['x', 'y']);
});
