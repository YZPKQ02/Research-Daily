import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCvfPapers } from '../src/sources/cvf.js';
import { mapOpenReviewNote } from '../src/sources/openreview.js';

test('parses CVF Open Access paper blocks', () => {
  const html = `
    <dt>
      <div class="ptitle">Text-to-3D Generation with Gaussian Splatting</div>
      <div class="authors">Ada Lovelace, Alan Turing</div>
      <a href="content/CVPR2026/html/example.html">paper</a>
      <a href="content/CVPR2026/papers/example.pdf">pdf</a>
    </dt>
  `;
  const papers = parseCvfPapers(html, { venue: 'CVPR', year: 2026, url: 'https://openaccess.thecvf.com/CVPR2026?day=all' });

  assert.equal(papers.length, 1);
  assert.equal(papers[0].venue, 'CVPR 2026');
  assert.deepEqual(papers[0].authors, ['Ada Lovelace', 'Alan Turing']);
  assert.match(papers[0].url, /example\.html$/);
});

test('maps OpenReview note metadata', () => {
  const paper = mapOpenReviewNote({
    id: 'abc123',
    forum: 'forum123',
    cdate: Date.UTC(2026, 0, 2),
    pdf: '/pdf?id=abc123',
    content: {
      title: { value: 'A multimodal large language model benchmark' },
      authors: { value: ['Ada Lovelace'] },
      affiliations: { value: ['Analytical Engine Lab'] },
      abstract: { value: 'A benchmark for multimodal large language model evaluation.' },
      keywords: { value: ['VLM', 'benchmark'] }
    }
  }, { venue: 'ICLR', year: 2026 });

  assert.equal(paper.venue, 'ICLR 2026');
  assert.equal(paper.url, 'https://openreview.net/forum?id=forum123');
  assert.equal(paper.pdfUrl, 'https://openreview.net/pdf?id=abc123');
  assert.deepEqual(paper.authors, ['Ada Lovelace']);
  assert.deepEqual(paper.affiliations, ['Analytical Engine Lab']);
  assert.deepEqual(paper.authorAffiliations, [{ author: 'Ada Lovelace', affiliations: ['Analytical Engine Lab'] }]);
});
