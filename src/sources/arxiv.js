const ARXIV_API = 'https://export.arxiv.org/api/query';

export async function searchArxiv(config) {
  const query = config.researchProfile.keywords
    .map((keyword) => `all:"${keyword.replaceAll('"', '')}"`)
    .join('+OR+');
  const maxResults = config.search.candidatePoolSize;
  const url = `${ARXIV_API}?search_query=${query}&sortBy=submittedDate&sortOrder=descending&max_results=${maxResults}`;
  const xml = await fetchText(url);
  return parseArxiv(xml, config.search.lookbackDays);
}

async function fetchText(url) {
  const response = await fetch(url, { headers: { 'User-Agent': 'ResearchDaily/0.1' } });
  if (!response.ok) throw new Error(`arXiv request failed: ${response.status}`);
  return response.text();
}

function parseArxiv(xml, lookbackDays) {
  const cutoff = Date.now() - lookbackDays * 24 * 60 * 60 * 1000;
  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) || [];
  return entries.map(parseEntry).filter((paper) => new Date(paper.published).getTime() >= cutoff);
}

function parseEntry(entry) {
  const id = text(entry, 'id');
  const arxivId = id.split('/abs/')[1];
  return {
    source: 'arxiv',
    title: clean(text(entry, 'title')),
    abstract: clean(text(entry, 'summary')),
    published: text(entry, 'published'),
    updated: text(entry, 'updated'),
    authors: [...entry.matchAll(/<author>\s*<name>([\s\S]*?)<\/name>\s*<\/author>/g)].map((match) => decode(match[1])),
    venue: 'arXiv',
    arxivId,
    links: [id],
    url: id
  };
}

function text(xml, tag) {
  const match = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`));
  return match ? decode(match[1]) : '';
}

function clean(value) {
  return decode(value).replace(/\s+/g, ' ').trim();
}

function decode(value) {
  return value
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'");
}
