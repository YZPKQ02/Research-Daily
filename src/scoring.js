import { normalizeTitle } from './dedupe.js';

const WEIGHTS = {
  topic: 35,
  method: 20,
  journal: 15,
  network: 10,
  applied: 10,
  archival: 10
};

export function scorePaper(paper, profile) {
  const text = normalizeTitle([
    paper.title,
    paper.abstract,
    paper.venue,
    paper.authors?.join(' ')
  ].filter(Boolean).join(' '));
  const keywordHits = countHits(text, profile.keywords || []);
  const subtopicHits = countHits(text, profile.subtopics || []);
  const excludeHits = countHits(text, profile.excludeKeywords || []);
  const networkHits = countHits(text, profile.importantAuthorsOrOrgs || []);

  const topic = clamp(keywordHits * 8 + subtopicHits * 5 - excludeHits * 12, 0, WEIGHTS.topic);
  const method = clamp(hasMethodSignal(text) ? 15 + Math.min(keywordHits, 2) * 2 : 6 + keywordHits * 2, 0, WEIGHTS.method);
  const journal = scoreVenue(paper);
  const network = clamp(networkHits * 5, 0, WEIGHTS.network);
  const applied = clamp(hasAppliedSignal(text) ? 8 : keywordHits > 1 ? 6 : 3, 0, WEIGHTS.applied);
  const archival = clamp((paper.doi || paper.arxivId ? 5 : 2) + (paper.abstract?.length > 500 ? 3 : 0) + (journal > 10 ? 2 : 0), 0, WEIGHTS.archival);

  const scores = { topic, method, journal, network, applied, archival };
  const total = Object.values(scores).reduce((sum, value) => sum + value, 0);
  return {
    scores,
    total,
    displayScore: Number((total / 10).toFixed(1)),
    rejected: topic < 10,
    rationale: buildRationale(keywordHits, networkHits, excludeHits)
  };
}

export function rankPapers(papers, profile, limit) {
  return papers
    .map((paper) => ({ ...paper, scoring: scorePaper(paper, profile) }))
    .filter((paper) => !paper.scoring.rejected)
    .sort((a, b) => b.scoring.total - a.scoring.total)
    .slice(0, limit);
}

function countHits(text, terms) {
  return terms.reduce((count, term) => {
    const normalized = normalizeTitle(term);
    return normalized && text.includes(normalized) ? count + 1 : count;
  }, 0);
}

function hasMethodSignal(text) {
  return /\b(method|benchmark|dataset|experiment|evaluation|framework|model|algorithm|protocol|simulation|trial|analysis)\b/.test(text);
}

function hasAppliedSignal(text) {
  return /\b(code|dataset|benchmark|tool|system|application|clinical|pipeline|software|repository|implementation)\b/.test(text);
}

function scoreVenue(paper) {
  const source = normalizeTitle(paper.venue || paper.source || '');
  if (/\bnature\b|\bscience\b|\bcell\b|\bnejm\b|\blancet\b|\bacm\b|\bieee\b|\bneurips\b|\bicml\b|\biclr\b|\bcvpr\b/.test(source)) {
    return 15;
  }
  if (paper.doi) return 11;
  if (paper.arxivId) return 9;
  return 6;
}

function buildRationale(keywordHits, networkHits, excludeHits) {
  if (excludeHits > 0) return 'Contains configured exclusion terms; topic score was penalized.';
  if (networkHits > 0) return 'Matches configured topic terms and tracked author or institution signals.';
  if (keywordHits > 1) return 'Matches multiple configured topic terms.';
  return 'Selected by available metadata and partial topic match.';
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, Math.round(value)));
}
