import { normalizeTitle } from './dedupe.js';

export const DEFAULT_COMPUTER_SCIENCE_VENUES = {
  flagshipConferences: [
    'CVPR',
    'ICCV',
    'ECCV',
    'NeurIPS',
    'ICML',
    'ICLR',
    'AAAI',
    'IJCAI',
    'ACM Multimedia',
    'SIGGRAPH',
    'SIGGRAPH Asia'
  ],
  flagshipJournals: [
    'IEEE Transactions on Pattern Analysis and Machine Intelligence',
    'International Journal of Computer Vision',
    'IEEE Transactions on Image Processing',
    'IEEE Transactions on Multimedia',
    'ACM Transactions on Graphics',
    'IEEE Transactions on Visualization and Computer Graphics'
  ],
  aliases: {
    CVPR: ['Computer Vision and Pattern Recognition', 'IEEE/CVF Conference on Computer Vision and Pattern Recognition'],
    ICCV: ['International Conference on Computer Vision', 'IEEE/CVF International Conference on Computer Vision'],
    ECCV: ['European Conference on Computer Vision'],
    NeurIPS: ['Neural Information Processing Systems', 'Advances in Neural Information Processing Systems'],
    ICML: ['International Conference on Machine Learning'],
    ICLR: ['International Conference on Learning Representations'],
    AAAI: ['AAAI Conference on Artificial Intelligence'],
    IJCAI: ['International Joint Conference on Artificial Intelligence'],
    TPAMI: ['IEEE Transactions on Pattern Analysis and Machine Intelligence', 'PAMI'],
    IJCV: ['International Journal of Computer Vision'],
    TIP: ['IEEE Transactions on Image Processing'],
    TMM: ['IEEE Transactions on Multimedia'],
    TOG: ['ACM Transactions on Graphics'],
    TVCG: ['IEEE Transactions on Visualization and Computer Graphics']
  }
};

export function getVenueTerms(profile = {}) {
  const configured = profile.venueSources || {};
  return uniqueTerms([
    ...(configured.flagshipConferences || []),
    ...(configured.flagshipJournals || []),
    ...Object.keys(configured.aliases || {}),
    ...Object.values(configured.aliases || {}).flat()
  ]);
}

export function getConfiguredOrDefaultVenues(profile = {}) {
  if (profile.venueSources) return profile.venueSources;
  return DEFAULT_COMPUTER_SCIENCE_VENUES;
}

export function matchVenueTier(paper, profile = {}) {
  const venues = getConfiguredOrDefaultVenues(profile);
  const sourceText = normalizeTitle([
    paper.venue,
    paper.source,
    paper.title,
    paper.abstract
  ].filter(Boolean).join(' '));

  const conferenceMatch = findMatch(sourceText, [
    ...(venues.flagshipConferences || []),
    ...aliasValuesFor(venues, venues.flagshipConferences || [])
  ]);
  if (conferenceMatch) return { tier: 'Top CS/CV conference', match: conferenceMatch };

  const journalMatch = findMatch(sourceText, [
    ...(venues.flagshipJournals || []),
    ...aliasValuesFor(venues, Object.keys(venues.aliases || {}))
  ]);
  if (journalMatch) return { tier: 'Top CS/CV journal', match: journalMatch };

  return { tier: 'General scholarly source', match: null };
}

export function buildSearchTerms(profile = {}) {
  const keywords = profile.keywords || [];
  const subtopics = profile.subtopics || [];
  const venueTerms = getVenueTerms(profile);
  return uniqueTerms([...keywords, ...subtopics, ...venueTerms]).slice(0, 50);
}

function aliasValuesFor(venues, names) {
  return names.flatMap((name) => venues.aliases?.[name] || []);
}

function findMatch(text, terms) {
  return uniqueTerms(terms).find((term) => {
    const normalized = normalizeTitle(term);
    return normalized && text.includes(normalized);
  });
}

function uniqueTerms(terms) {
  return Array.from(new Set(terms.filter(Boolean)));
}
