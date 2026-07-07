import test from 'node:test';
import assert from 'node:assert/strict';
import { findMainFigure } from '../src/figures.js';

test('skips decorative icons and uses real figure image from arXiv HTML', async () => {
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
    assert.equal(figure.url, 'https://arxiv.org/html/2601.00001/assets/fig1.png');
    assert.equal(figure.caption, 'Main method overview');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('prefers framework figure over earlier result figure', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({
    ok: true,
    headers: { get: () => 'text/html' },
    text: async () => `
      <html>
        <figure>
          <img src="/html/2601.00002/assets/results.png">
          <figcaption>Qualitative comparison on benchmark scenes</figcaption>
        </figure>
        <figure>
          <img src="/html/2601.00002/assets/framework.png">
          <figcaption>Figure 1: Overview of the proposed framework and workflow</figcaption>
        </figure>
      </html>
    `
  });

  try {
    const figure = await findMainFigure({ arxivId: '2601.00002' });
    assert.equal(figure.url, 'https://arxiv.org/html/2601.00002/assets/framework.png');
    assert.equal(figure.caption, 'Figure 1: Overview of the proposed framework and workflow');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('falls back to ar5iv when arXiv HTML has no paper figures', async () => {
  const originalFetch = globalThis.fetch;
  const requested = [];
  globalThis.fetch = async (url) => {
    requested.push(url);
    return {
      ok: true,
      headers: { get: () => 'text/html' },
      text: async () => String(url).startsWith('https://arxiv.org/html')
        ? '<html><img src="/static/base/1.0.1/images/arxiv-logo-primary-light.svg"></html>'
        : `
          <html>
            <figure>
              <img src="/html/2601.00003/assets/overview.png">
              <figcaption>System architecture overview</figcaption>
            </figure>
          </html>
        `
    };
  };

  try {
    const figure = await findMainFigure({ arxivId: '2601.00003' });
    assert.deepEqual(requested, [
      'https://arxiv.org/html/2601.00003',
      'https://ar5iv.labs.arxiv.org/html/2601.00003'
    ]);
    assert.equal(figure.url, 'https://ar5iv.labs.arxiv.org/html/2601.00003/assets/overview.png');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('returns null when no real paper figure is available', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({
    ok: true,
    headers: { get: () => 'text/html' },
    text: async () => '<html><img src="/static/base/1.0.1/images/arxiv-logo-primary-light.svg"></html>'
  });

  try {
    const figure = await findMainFigure({ arxivId: '2601.00004' });
    assert.equal(figure, null);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('does not use decorative Open Graph images as paper figures', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => ({
    ok: true,
    headers: { get: () => 'text/html' },
    text: async () => String(url).startsWith('https://example.com')
      ? '<html><meta property="og:image" content="/static/browse/0.3.4/images/arxiv-logo-fb.png"></html>'
      : '<html><img src="/static/base/1.0.1/images/arxiv-logo-primary-light.svg"></html>'
  });

  try {
    const figure = await findMainFigure({ arxivId: '2601.00005', url: 'https://example.com/paper' });
    assert.equal(figure, null);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
