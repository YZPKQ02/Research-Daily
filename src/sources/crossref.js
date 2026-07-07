import { buildSearchTerms } from '../venues.js';

export async function searchCrossref(config) {
  const query = encodeURIComponent(buildSearchTerms(config.researchProfile).join(' '));
  const fromDate = isoDaysAgo(config.search.lookbackDays);
  const rows = config.search.candidatePoolSize;
  const url = `https://api.crossref.org/works?query=${query}&filter=from-pub-date:${fromDate}&sort=published&order=desc&rows=${rows}`;
  const response = await fetch(url, { headers: { 'User-Agent': 'ResearchDaily/0.1 (mailto:research@example.com)' } });
  if (!response.ok) throw new Error(`Crossref request failed: ${response.status}`);
  const json = await response.json();
  return (json.message?.items || []).map(mapWork);
}

function mapWork(work) {
  const authorAffiliations = (work.author || []).map((author) => ({
    author: [author.given, author.family].filter(Boolean).join(' '),
    affiliations: (author.affiliation || []).map((affiliation) => affiliation.name).filter(Boolean)
  })).filter((item) => item.author);
  return {
    source: 'crossref',
    title: Array.isArray(work.title) ? work.title[0] : work.title || '',
    abstract: stripTags(work.abstract || ''),
    published: datePartsToIso(work.published?.['date-parts'] || work.created?.['date-parts']),
    authors: authorAffiliations.map((item) => item.author),
    affiliations: unique(authorAffiliations.flatMap((item) => item.affiliations)),
    authorAffiliations: authorAffiliations.filter((item) => item.affiliations.length),
    venue: Array.isArray(work['container-title']) ? work['container-title'][0] : '',
    doi: work.DOI,
    links: [`https://doi.org/${work.DOI}`],
    url: `https://doi.org/${work.DOI}`
  };
}

function stripTags(value) {
  return value.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function datePartsToIso(parts) {
  const [year, month = 1, day = 1] = parts?.[0] || [];
  return year ? `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}` : '';
}

function isoDaysAgo(days) {
  const date = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  return date.toISOString().slice(0, 10);
}

function unique(values) {
  return Array.from(new Set(values.filter(Boolean)));
}
