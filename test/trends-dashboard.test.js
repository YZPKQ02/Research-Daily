import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDashboardHtml } from '../src/dashboard.js';
import { summarizeHistory, summarizeRun } from '../src/trends.js';

test('summarizes trend runs across tasks and priorities', () => {
  const run = summarizeRun([
    {
      title: 'Paper A',
      source: 'arxiv',
      venue: 'CVPR 2026',
      scoring: { displayScore: 8.8, taskTags: ['3D generation'] },
      readingAssessment: { priority: 'Read today' }
    }
  ], { candidateCount: 10 });
  const history = summarizeHistory([run]);

  assert.equal(run.tasks['3D generation'], 1);
  assert.equal(history.recentPriorities['Read today'], 1);
});

test('builds dashboard HTML with latest papers', () => {
  const html = buildDashboardHtml({
    researchProfile: { field: 'computer vision' }
  }, [
    {
      title: 'Paper A',
      venue: 'CVPR 2026',
      url: 'https://example.com',
      affiliations: ['Vision Lab'],
      scoring: { displayScore: 8.8, taskTags: ['3D generation'] },
      readingAssessment: { priority: 'Read today' },
      fineRead: { contribution: 'A useful 3D generation paper.' }
    }
  ], { summary: { runCount: 1, recentTasks: { '3D generation': 1 } } });

  assert.match(html, /Research Daily Dashboard/);
  assert.match(html, /Paper A/);
  assert.match(html, /3D generation/);
  assert.match(html, /class="venue-badge"/);
  assert.match(html, /Affiliations/);
  assert.match(html, /class="affiliation-line">Vision Lab/);
});

test('builds Chinese dashboard labels', () => {
  const html = buildDashboardHtml({
    researchProfile: { field: 'computer vision' },
    digest: { language: 'zh' }
  }, [
    {
      title: 'Paper A',
      venue: 'CVPR 2026',
      url: 'https://example.com',
      scoring: { displayScore: 8.8, taskTags: [] },
      readingAssessment: { priority: 'Read today' }
    }
  ], { summary: { runCount: 1 } });

  assert.match(html, /文献日报看板/);
  assert.match(html, /精选文献/);
  assert.match(html, /最新文献/);
});
