import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSearchTerms, matchVenueTier } from '../src/venues.js';

test('matches configured computer vision conference aliases', () => {
  const tier = matchVenueTier({
    venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition',
    title: 'A text-to-video generation model'
  });

  assert.equal(tier.tier, 'Top CS/CV conference');
  assert.match(tier.match, /Computer Vision and Pattern Recognition|CVPR/);
});

test('adds venue terms to scholarly search terms', () => {
  const terms = buildSearchTerms({
    keywords: ['video generation'],
    subtopics: ['3D generation'],
    venueSources: {
      flagshipConferences: ['CVPR'],
      flagshipJournals: ['TPAMI'],
      aliases: {
        CVPR: ['Computer Vision and Pattern Recognition'],
        TPAMI: ['IEEE Transactions on Pattern Analysis and Machine Intelligence']
      }
    }
  });

  assert.ok(terms.includes('video generation'));
  assert.ok(terms.includes('CVPR'));
  assert.ok(terms.includes('IEEE Transactions on Pattern Analysis and Machine Intelligence'));
});
