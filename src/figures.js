export async function enrichMainFigures(papers) {
  return Promise.all(papers.map(async (paper) => ({ ...paper, mainFigure: await findMainFigure(paper) })));
}

export async function findMainFigure(paper) {
  if (paper.arxivId) {
    const figure = await findAr5ivFigure(paper.arxivId);
    if (figure) return figure;
  }
  const landing = paper.url || paper.links?.[0];
  if (landing) {
    const figure = await findOpenGraphImage(landing);
    if (figure) return figure;
  }
  return null;
}

async function findAr5ivFigure(arxivId) {
  const url = `https://ar5iv.labs.arxiv.org/html/${encodeURIComponent(arxivId)}`;
  const html = await safeText(url);
  if (!html) return null;
  const img = firstMatch(html, /<img[^>]+src=["']([^"']+)["'][^>]*>/i);
  if (!img) return null;
  return {
    url: new URL(img, url).toString(),
    caption: stripTags(firstMatch(html, /<figcaption[^>]*>([\s\S]*?)<\/figcaption>/i) || 'First figure from ar5iv HTML')
  };
}

async function findOpenGraphImage(url) {
  const html = await safeText(url);
  if (!html) return null;
  const image = firstMatch(html, /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["'][^>]*>/i)
    || firstMatch(html, /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["'][^>]*>/i);
  return image ? { url: new URL(image, url).toString(), caption: 'Open Graph image from landing page' } : null;
}

async function safeText(url) {
  try {
    const response = await fetch(url, { redirect: 'follow', headers: { 'User-Agent': 'ResearchDaily/0.1' } });
    const contentType = response.headers.get('content-type') || '';
    if (!response.ok || !contentType.includes('text/html')) return null;
    return await response.text();
  } catch {
    return null;
  }
}

function firstMatch(text, pattern) {
  return text.match(pattern)?.[1];
}

function stripTags(value) {
  return value.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}
