import test from 'node:test';
import assert from 'node:assert/strict';
import { rankPapers, scorePaper } from '../src/scoring.js';

const profile = {
  keywords: ['LLM agent', 'tool use'],
  subtopics: ['agent evaluation'],
  excludeKeywords: ['robot navigation'],
  importantAuthorsOrOrgs: ['OpenAI']
};

test('scores stay within rubric caps', () => {
  const result = scorePaper({
    title: 'LLM agent tool use benchmark by OpenAI',
    abstract: 'A method and benchmark for agent evaluation with code and dataset.',
    venue: 'arXiv',
    arxivId: '2601.12345'
  }, profile);

  assert.equal(result.total, Object.values(result.scores).reduce((sum, value) => sum + value, 0));
  assert.ok(result.scores.topic <= 35);
  assert.ok(result.scores.method <= 20);
  assert.ok(result.scores.journal <= 15);
  assert.ok(result.scores.network <= 10);
});

test('filters papers below topic gate', () => {
  const ranked = rankPapers([
    { title: 'Unrelated robot navigation', abstract: 'A robot navigation system.' },
    { title: 'LLM agent tool use benchmark', abstract: 'A method for tool use language model evaluation.', arxivId: '1' }
  ], profile, 5);

  assert.equal(ranked.length, 1);
  assert.match(ranked[0].title, /LLM agent/);
});

test('boosts computer vision top venues and detects generation tasks', () => {
  const result = scorePaper({
    title: 'Text-to-3D generation with Gaussian splatting',
    abstract: 'A diffusion model for 3D generation with benchmark evaluation and open source code.',
    venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition',
    doi: '10.1109/example'
  }, {
    keywords: ['3D generation', 'Gaussian splatting', 'diffusion model'],
    subtopics: ['text-to-3D generation'],
    excludeKeywords: [],
    importantAuthorsOrOrgs: []
  });

  assert.equal(result.scores.journal, 15);
  assert.equal(result.venueTier, 'Top CS/CV conference');
  assert.ok(result.taskTags.includes('3D generation'));
});
