import test from 'node:test';
import assert from 'node:assert/strict';
import { findMainFigure } from '../src/figures.js';

test('skips decorative ar5iv icons and uses real figure image', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({
    ok: true,
    headers: { get: () => 'text/html' },
    text: async () => `
      <html>
        <img src="/static/base/1.0.1/images/icons/smileybones-small.svg">
        <figure>
          <img src="/html/2601.00001/assets/fig1.png">
          <figcaption>Main method overview</figcaption>
        </figure>
      </html>
    `
  });

  try {
    const figure = await findMainFigure({ arxivId: '2601.00001' });
    assert.equal(figure.url, 'https://ar5iv.labs.arxiv.org/html/2601.00001/assets/fig1.png');
    assert.equal(figure.caption, 'Main method overview');
  } finally {
    globalThis.fetch = originalFetch;
  }
});
