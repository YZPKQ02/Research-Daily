import test from 'node:test';
import assert from 'node:assert/strict';
import { buildFineRead } from '../src/fine-read.js';

test('builds structured fine-read fields from paper metadata', () => {
  const fineRead = buildFineRead({
    title: 'Text-to-Video Generation with Diffusion Transformers',
    abstract: 'We introduce a diffusion transformer benchmark with evaluation and open source code.',
    artifactSummary: 'project page, code',
    scoring: {
      taskTags: ['Video generation'],
      venueTier: 'Top CS/CV conference'
    },
    readingAssessment: { priority: 'Read today' }
  }, { field: 'video generation' });

  assert.equal(fineRead.task, 'Video generation');
  assert.match(fineRead.method, /diffusion|transformer/);
  assert.match(fineRead.evidence, /benchmark/);
  assert.match(fineRead.relevance, /video generation/);
});
