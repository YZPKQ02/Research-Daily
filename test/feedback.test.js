import test from 'node:test';
import assert from 'node:assert/strict';
import { applyFeedback, scoreAdjustment, sortByAdjustedScore } from '../src/feedback.js';

test('computes preference adjustments from keywords and paper actions', () => {
  const paper = {
    title: 'Video generation with Gaussian splatting',
    abstract: 'A model for video generation.',
    scoring: { total: 70 }
  };
  const feedback = {
    likedKeywords: ['video generation'],
    skippedKeywords: [],
    trackedAuthorsOrOrgs: [],
    papers: {
      'video generation with gaussian splatting': { action: 'like' }
    }
  };

  assert.equal(scoreAdjustment(paper, feedback), 12);
});

test('sorts papers by adjusted score without mutating rubric dimensions', () => {
  const papers = applyFeedback([
    { title: 'A', abstract: 'skip topic', scoring: { total: 80, scores: { topic: 30 } } },
    { title: 'B', abstract: 'liked topic', scoring: { total: 76, scores: { topic: 28 } } }
  ], {
    likedKeywords: ['liked'],
    skippedKeywords: ['skip'],
    trackedAuthorsOrOrgs: [],
    papers: {}
  });

  const sorted = sortByAdjustedScore(papers);
  assert.equal(sorted[0].title, 'B');
  assert.equal(sorted[0].scoring.scores.topic, 28);
});
