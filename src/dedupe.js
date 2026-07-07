export function normalizeTitle(title = '') {
  return title
    .toLowerCase()
    .replace(/<[^>]*>/g, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

export function dedupePapers(papers) {
  const seen = new Map();
  for (const paper of papers) {
    const keys = [
      paper.doi && `doi:${paper.doi.toLowerCase()}`,
      paper.arxivId && `arxiv:${paper.arxivId.toLowerCase()}`,
      paper.openAlexId && `openalex:${paper.openAlexId}`,
      `title:${normalizeTitle(paper.title)}`
    ].filter(Boolean);

    const existingKey = keys.find((key) => seen.has(key));
    if (!existingKey) {
      keys.forEach((key) => seen.set(key, paper));
      continue;
    }

    const merged = mergePaper(seen.get(existingKey), paper);
    keys.forEach((key) => seen.set(key, merged));
  }

  return Array.from(new Set(seen.values()));
}

function mergePaper(a, b) {
  return {
    ...a,
    ...Object.fromEntries(Object.entries(b).filter(([, value]) => value !== undefined && value !== null && value !== '')),
    abstract: longest(a.abstract, b.abstract),
    authors: a.authors?.length >= b.authors?.length ? a.authors : b.authors,
    links: Array.from(new Set([...(a.links || []), ...(b.links || [])]))
  };
}

function longest(a = '', b = '') {
  return b.length > a.length ? b : a;
}
