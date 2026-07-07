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
      mainFigure: {
        url: 'https://example.com/figure.png',
        caption: 'Main figure',
        type: 'image'
      },
      projectPage: 'https://example.com/project',
      githubRepo: 'https://github.com/org/paper',
      artifactSummary: 'project page, code',
      readingAssessment: {
        priority: 'Read today',
        reason: 'High topic score with strong venue or usable artifacts.',
        depth: 'Abstract + links checked'
      },
      fineRead: {
        problem: 'Improving video generation.',
        method: 'diffusion / denoising model',
        evidence: 'benchmark evaluation',
        limitation: 'Check full text for ablations.',
        relevance: 'Aligned with agents.'
      },
      scoring: {
        displayScore: 8.4,
        feedbackAdjustment: 4,
        taskTags: ['Video generation'],
        rationale: 'Matches topic.',
        scores: { topic: 30, method: 15, journal: 9, network: 0, applied: 10, archival: 10 }
      }
    }
  ], {
    email: { subjectPrefix: 'Daily' },
    researchProfile: { field: 'agents' }
  }, {
    candidateCount: 10,
    trends: { summary: { runCount: 1, lastRunDate: '2026-07-07', recentTasks: { 'Video generation': 1 }, recentPriorities: { 'Read today': 1 } } },
    dashboardPath: 'data/dashboard/index.html'
  });

  assert.match(digest.subject, /Daily \| agents/);
  assert.match(digest.html, /Paper &lt;A&gt;/);
  assert.match(digest.html, /class="tag"/);
  assert.match(digest.html, /Open image if it does not load/);
  assert.match(digest.text, /Candidates: 10/);
  assert.match(digest.text, /Problem/);
  assert.match(digest.text, /Recent Trend Snapshot/);
});
