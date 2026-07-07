const AFFILIATION_FETCH_TIMEOUT_MS = 15000;

export async function enrichAffiliations(papers) {
  return Promise.all(papers.map(enrichPaperAffiliations));
}

async function enrichPaperAffiliations(paper) {
  const arxivId = paper.arxivId || findArxivId(paper);
  if (hasAffiliations(paper) || !arxivId) return paper;
  const fromHtml = await findArxivHtmlAffiliations(arxivId);
  if (!fromHtml.affiliations.length) return paper;
  return {
    ...paper,
    arxivId,
    affiliations: fromHtml.affiliations,
    authorAffiliations: fromHtml.authorAffiliations
  };
}

async function findArxivHtmlAffiliations(arxivId) {
  const url = `https://arxiv.org/html/${encodeURIComponent(arxivId)}`;
  const html = await safeText(url);
  if (!html) return { affiliations: [], authorAffiliations: [] };
  return parseArxivHtmlAffiliations(html);
}

export function parseArxivHtmlAffiliations(html) {
  const authorAffiliations = [...html.matchAll(/<span[^>]*class=["'][^"']*\bltx_creator\b[^"']*\bltx_role_author\b[^"']*["'][^>]*>([\s\S]*?)<\/span>\s*(?=<span[^>]*class=["'][^"']*ltx_author_before|<\/div>)/gi)]
    .map((match) => parseAuthorBlock(match[1]))
    .filter((item) => item.author && item.affiliations.length);

  return {
    affiliations: unique(authorAffiliations.flatMap((item) => item.affiliations)),
    authorAffiliations
  };
}

function parseAuthorBlock(block) {
  const author = clean(firstMatch(block, /<span[^>]*class=["'][^"']*\bltx_personname\b[^"']*["'][^>]*>([\s\S]*?)<\/span>/i) || '');
  const affiliations = [...block.matchAll(/<span[^>]*class=["'][^"']*\bltx_contact\b[^"']*\bltx_role_affiliation\b[^"']*["'][^>]*>([\s\S]*?)(?=<span[^>]*class=["'][^"']*\bltx_contact\b[^"']*\bltx_role_email\b|<\/span>\s*<\/span>)/gi)]
    .map((match) => cleanAffiliation(match[1]))
    .filter(Boolean);
  return { author, affiliations };
}

function cleanAffiliation(value) {
  return clean(value.replace(/<\/span>\s*<span/gi, '</span>, <span'))
    .replace(/\s*,\s*/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function safeText(url) {
  try {
    const response = await fetch(url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(AFFILIATION_FETCH_TIMEOUT_MS),
      headers: { 'User-Agent': 'ResearchDaily/0.1' }
    });
    const contentType = response.headers.get('content-type') || '';
    if (!response.ok || !contentType.includes('text/html')) return null;
    return await response.text();
  } catch {
    return null;
  }
}

function hasAffiliations(paper) {
  return Boolean(paper.affiliations?.length || paper.authorAffiliations?.some((item) => item.affiliations?.length));
}

function findArxivId(paper) {
  const urls = [paper.url, paper.pdfUrl, ...(paper.links || [])].filter(Boolean);
  for (const url of urls) {
    const match = String(url).match(/arxiv\.org\/(?:abs|pdf|html)\/([0-9]{4}\.[0-9]{4,5}(?:v\d+)?)/i);
    if (match) return match[1];
  }
  return null;
}

function firstMatch(text, pattern) {
  return text.match(pattern)?.[1];
}

function clean(value) {
  return decodeHtml(value)
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function decodeHtml(value) {
  return value
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&nbsp;', ' ');
}

function unique(values) {
  return Array.from(new Set(values.filter(Boolean)));
}
