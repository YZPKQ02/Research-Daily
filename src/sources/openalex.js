import { buildSearchTerms } from '../venues.js';

export async function searchOpenAlex(config) {
  const search = encodeURIComponent(buildSearchTerms(config.researchProfile).join(' OR '));
  const fromDate = isoDaysAgo(config.search.lookbackDays);
  const perPage = config.search.candidatePoolSize;
  const url = `https://api.openalex.org/works?search=${search}&filter=from_publication_date:${fromDate}&sort=publication_date:desc&per-page=${perPage}`;
  const response = await fetch(url, { headers: { 'User-Agent': 'ResearchDaily/0.1 (mailto:research@example.com)' } });
  if (!response.ok) throw new Error(`OpenAlex request failed: ${response.status}`);
  const json = await response.json();
  return (json.results || []).map(mapWork);
}

function mapWork(work) {
  const authorAffiliations = (work.authorships || []).map((item) => ({
    author: item.author?.display_name,
    affiliations: (item.institutions || []).map((institution) => institution.display_name).filter(Boolean)
  })).filter((item) => item.author);
  return {
    source: 'openalex',
    title: work.title || work.display_name || '',
    abstract: invertedIndexToText(work.abstract_inverted_index),
    published: work.publication_date,
    authors: authorAffiliations.map((item) => item.author),
    affiliations: unique(authorAffiliations.flatMap((item) => item.affiliations)),
    authorAffiliations: authorAffiliations.filter((item) => item.affiliations.length),
    venue: work.primary_location?.source?.display_name || work.host_venue?.display_name || '',
    doi: work.doi?.replace(/^https:\/\/doi.org\//, ''),
    openAlexId: work.id,
    links: [work.doi, work.primary_location?.landing_page_url, work.primary_location?.pdf_url].filter(Boolean),
    url: work.doi || work.primary_location?.landing_page_url || work.id
  };
}

function invertedIndexToText(index) {
  if (!index) return '';
  const words = [];
  for (const [word, positions] of Object.entries(index)) {
    positions.forEach((position) => {
      words[position] = word;
    });
  }
  return words.join(' ');
}

function isoDaysAgo(days) {
  const date = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  return date.toISOString().slice(0, 10);
}

function unique(values) {
  return Array.from(new Set(values.filter(Boolean)));
}
