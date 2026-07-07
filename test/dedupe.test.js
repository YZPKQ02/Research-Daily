import test from 'node:test';
import assert from 'node:assert/strict';
import { dedupePapers, normalizeTitle } from '../src/dedupe.js';

test('normalizes titles for duplicate detection', () => {
  assert.equal(normalizeTitle('A  Study: of LLM-Agents!'), 'a study of llm agents');
});

test('deduplicates by DOI and keeps richer abstract', () => {
  const papers = dedupePapers([
    { title: 'Paper A', doi: '10.1/ABC', abstract: 'short', authors: ['A'], links: ['x'] },
    { title: 'Paper A', doi: '10.1/abc', abstract: 'a much longer abstract', authors: ['A', 'B'], links: ['y'] }
  ]);

  assert.equal(papers.length, 1);
  assert.equal(papers[0].abstract, 'a much longer abstract');
  assert.deepEqual(papers[0].authors, ['A', 'B']);
  assert.deepEqual(papers[0].links.sort(), ['x', 'y']);
});
