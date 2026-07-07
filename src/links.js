export async function enrichPaperLinks(papers) {
  return Promise.all(papers.map(enrichPaperLink));
}

export async function enrichPaperLink(paper) {
  const candidateUrls = [paper.url, ...(paper.links || [])].filter(Boolean);
  const pages = [];
  for (const url of candidateUrls.slice(0, 3)) {
    const html = await safeHtml(url);
    if (html) pages.push({ url, html });
  }

  const discovered = pages.flatMap(({ url, html }) => extractResearchLinks(html, url));
  const projectPage = firstByType(discovered, 'project');
  const githubRepo = firstByType(discovered, 'github');
  const codeLinks = discovered.filter((link) => link.type === 'code');
  const demoLinks = discovered.filter((link) => link.type === 'demo');
  const datasetLinks = discovered.filter((link) => link.type === 'dataset');

  return {
    ...paper,
    projectPage: projectPage?.url || paper.projectPage,
    githubRepo: githubRepo?.url || paper.githubRepo,
    codeLinks: uniqueUrls([...(paper.codeLinks || []), ...codeLinks.map((link) => link.url), githubRepo?.url].filter(Boolean)),
    demoLinks: uniqueUrls([...(paper.demoLinks || []), ...demoLinks.map((link) => link.url)]),
    datasetLinks: uniqueUrls([...(paper.datasetLinks || []), ...datasetLinks.map((link) => link.url)]),
    artifactSummary: buildArtifactSummary({ projectPage, githubRepo, codeLinks, demoLinks, datasetLinks })
  };
}

export function extractResearchLinks(html, baseUrl) {
  const links = [...html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)]
    .map((match) => ({
      url: absolutize(match[1], baseUrl),
      label: stripTags(match[2])
    }))
    .filter((link) => link.url);

  const metaLinks = [
    metaContent(html, 'citation_pdf_url'),
    metaContent(html, 'og:url')
  ].filter(Boolean).map((url) => ({ url: absolutize(url, baseUrl), label: '' }));

  return [...links, ...metaLinks]
    .map((link) => ({ ...link, type: classifyLink(link) }))
    .filter((link) => link.type !== 'other');
}

function classifyLink(link) {
  const text = `${link.url} ${link.label}`.toLowerCase();
  if (/github\.com\/[^/\s]+\/[^/\s#?]+/.test(text)) return 'github';
  if (/\b(code|source|implementation|repository|repo)\b/.test(text)) return 'code';
  if (/\b(project|homepage|website|page)\b/.test(text) && !/doi\.org|arxiv\.org/.test(text)) return 'project';
  if (/\b(demo|huggingface\.co\/spaces|replicate\.com|gradio|demo page)\b/.test(text)) return 'demo';
  if (/\b(dataset|data|benchmark|huggingface\.co\/datasets|kaggle\.com)\b/.test(text)) return 'dataset';
  return 'other';
}

function buildArtifactSummary({ projectPage, githubRepo, codeLinks, demoLinks, datasetLinks }) {
  const parts = [];
  if (projectPage) parts.push('project page');
  if (githubRepo || codeLinks.length > 0) parts.push('code');
  if (demoLinks.length > 0) parts.push('demo');
  if (datasetLinks.length > 0) parts.push('dataset');
  return parts.length ? parts.join(', ') : 'no open artifacts found';
}

async function safeHtml(url) {
  try {
    const response = await fetch(url, { redirect: 'follow', headers: { 'User-Agent': 'ResearchDaily/0.2' } });
    const contentType = response.headers.get('content-type') || '';
    if (!response.ok || !contentType.includes('text/html')) return null;
    return await response.text();
  } catch {
    return null;
  }
}

function firstByType(links, type) {
  return links.find((link) => link.type === type);
}

function metaContent(html, name) {
  return html.match(new RegExp(`<meta[^>]+(?:name|property)=["']${name}["'][^>]+content=["']([^"']+)["'][^>]*>`, 'i'))?.[1]
    || html.match(new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:name|property)=["']${name}["'][^>]*>`, 'i'))?.[1];
}

function absolutize(url, baseUrl) {
  try {
    return new URL(url, baseUrl).toString();
  } catch {
    return null;
  }
}

function stripTags(value) {
  return value.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function uniqueUrls(urls) {
  return Array.from(new Set(urls.filter(Boolean)));
}
