const FIGURE_FETCH_TIMEOUT_MS = 8000;

export async function enrichMainFigures(papers) {
  return Promise.all(papers.map(async (paper) => ({ ...paper, mainFigure: await findMainFigure(paper) })));
}

export async function findMainFigure(paper) {
  if (paper.arxivId) {
    const figure = await findArxivHtmlFigure(paper.arxivId) || await findAr5ivFigure(paper.arxivId);
    if (figure) return figure;
  }
  const landing = paper.url || paper.links?.[0];
  if (landing) {
    const figure = await findOpenGraphImage(landing);
    if (figure) return figure;
  }
  return null;
}

async function findArxivHtmlFigure(arxivId) {
  return findHtmlFigure(`https://arxiv.org/html/${encodeURIComponent(arxivId)}`, 'arXiv HTML');
}

async function findAr5ivFigure(arxivId) {
  return findHtmlFigure(`https://ar5iv.labs.arxiv.org/html/${encodeURIComponent(arxivId)}`, 'ar5iv HTML');
}

async function findHtmlFigure(url, sourceLabel) {
  const html = await safeText(url);
  if (!html) return null;
  const figure = findBestFigure(html);
  if (!figure?.src) return null;
  return {
    url: new URL(figure.src, url).toString(),
    caption: figure.caption || `Representative figure from ${sourceLabel}`,
    type: 'image'
  };
}

async function findOpenGraphImage(url) {
  const html = await safeText(url);
  if (!html) return null;
  const image = firstMatch(html, /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["'][^>]*>/i)
    || firstMatch(html, /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["'][^>]*>/i);
  if (!image || isDecorativeImage(image)) return null;
  return { url: new URL(image, url).toString(), caption: 'Open Graph image from landing page', type: 'image' };
}

async function safeText(url) {
  try {
    const response = await fetch(url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(FIGURE_FETCH_TIMEOUT_MS),
      headers: { 'User-Agent': 'ResearchDaily/0.1' }
    });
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

function findBestFigure(html) {
  const figureCandidates = [...html.matchAll(/<figure[^>]*>([\s\S]*?)<\/figure>/gi)]
    .map((match, index) => buildFigureCandidate(match[1], index))
    .filter((candidate) => candidate.src);
  const candidates = figureCandidates.length
    ? figureCandidates
    : findImageCandidates(html);
  return candidates
    .sort((a, b) => b.score - a.score || a.index - b.index)[0];
}

function buildFigureCandidate(figureHtml, index) {
  const image = findImageCandidates(figureHtml, index)[0];
  const caption = stripTags(firstMatch(figureHtml, /<figcaption[^>]*>([\s\S]*?)<\/figcaption>/i) || '');
  if (!image) return { index, caption, score: scoreFigure({ caption, index }) };
  return {
    ...image,
    caption,
    score: image.score + scoreFigure({ caption, index })
  };
}

function findImageCandidates(html, baseIndex = 0) {
  return [...html.matchAll(/<img\b([^>]*)>/gi)]
    .map((match, index) => {
      const attrs = match[1];
      const src = firstMatch(attrs, /\bsrc=["']([^"']+)["']/i);
      const alt = firstMatch(attrs, /\balt=["']([^"']*)["']/i) || '';
      return {
        src,
        alt: stripTags(alt),
        index: baseIndex + index,
        score: scoreFigure({ src, alt, index: baseIndex + index })
      };
    })
    .filter((candidate) => candidate.src && !isDecorativeImage(candidate.src));
}

function scoreFigure({ caption = '', alt = '', src = '', index = 0 }) {
  const text = `${caption} ${alt} ${src}`.toLowerCase();
  let score = Math.max(0, 20 - index);
  if (/\b(framework|overview|architecture|pipeline|workflow|schematic|method|approach|model|system|teaser)\b/.test(text)) score += 100;
  if (/\b(figure|fig\.?)\s*1\b/.test(text)) score += 30;
  if (/\b(result|experiment|comparison|ablation|qualitative|benchmark)\b/.test(text)) score -= 20;
  if (/\btable\b/.test(text)) score -= 40;
  return score;
}

function isDecorativeImage(src) {
  return /icon|logo|spinner|smiley|favicon|placeholder|blank|license|funder|social|arxiv-logo|base\/.*images/i.test(src);
}

function stripTags(value) {
  return value.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}
