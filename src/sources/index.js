import { searchArxiv } from './arxiv.js';
import { searchCrossref } from './crossref.js';
import { searchCvf } from './cvf.js';
import { searchOpenAlex } from './openalex.js';
import { searchOpenReview } from './openreview.js';

const SEARCHERS = {
  arxiv: searchArxiv,
  openalex: searchOpenAlex,
  crossref: searchCrossref,
  cvf: searchCvf,
  openreview: searchOpenReview
};

export async function searchAllSources(config) {
  const sources = config.search.sources || Object.keys(SEARCHERS);
  const batches = await Promise.allSettled(
    sources
      .filter((source) => SEARCHERS[source])
      .map(async (source) => ({ source, papers: await SEARCHERS[source](config) }))
  );

  const errors = [];
  const papers = [];
  for (const batch of batches) {
    if (batch.status === 'fulfilled') {
      papers.push(...batch.value.papers);
    } else {
      errors.push(batch.reason.message);
    }
  }
  return { papers, errors };
}
