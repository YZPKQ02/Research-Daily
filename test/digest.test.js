import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDigest } from '../src/digest.js';

test('builds digest subject and HTML', () => {
  const digest = buildDigest([
    {
      title: 'Paper <A>',
      abstract: 'Useful abstract',
      venue: 'arXiv',
      published: '2026-07-01',
      authors: ['Ada Lovelace'],
      url: 'https://example.com',
      scoring: {
        displayScore: 8.4,
        rationale: 'Matches topic.',
        scores: { topic: 30, method: 15, journal: 9, network: 0, applied: 10, archival: 10 }
      }
    }
  ], {
    email: { subjectPrefix: 'Daily' },
    researchProfile: { field: 'agents' }
  }, { candidateCount: 10 });

  assert.match(digest.subject, /Daily \| agents/);
  assert.match(digest.html, /Paper &lt;A&gt;/);
  assert.match(digest.text, /Candidate pool: 10/);
});
