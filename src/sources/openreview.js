import { normalizeTitle } from '../dedupe.js';

export async function searchOpenReview(config) {
  const venues = config.sourceOptions?.openReview?.venues || defaultVenues();
  const batches = await Promise.allSettled(venues.map(fetchVenue));
  return batches.flatMap((batch) => batch.status === 'fulfilled' ? batch.value : []);
}

async function fetchVenue(venue) {
  const invitation = venue.invitation || `${venue.venue}.cc/${venue.year}/Conference/-/Submission`;
  const url = `https://api2.openreview.net/notes?invitation=${encodeURIComponent(invitation)}&limit=${venue.limit || 100}`;
  const response = await fetch(url, { headers: { 'User-Agent': 'ResearchDaily/0.2' } });
  if (!response.ok) throw new Error(`OpenReview request failed for ${venue.venue} ${venue.year}: ${response.status}`);
  const json = await response.json();
  return (json.notes || []).map((note) => mapNote(note, venue));
}

export function mapOpenReviewNote(note, venue) {
  return mapNote(note, venue);
}

function mapNote(note, venue) {
  const content = note.content || {};
  const title = value(content.title);
  const authors = value(content.authors) || [];
  const affiliations = normalizeList(value(content.affiliations) || value(content.author_affiliations));
  const authorList = Array.isArray(authors) ? authors : String(authors).split(',').map((author) => author.trim()).filter(Boolean);
  const abstract = value(content.abstract) || '';
  const pdf = note.pdf ? new URL(note.pdf, 'https://openreview.net').toString() : null;
  const forumUrl = `https://openreview.net/forum?id=${note.forum || note.id}`;
  return {
    source: 'openreview',
    title,
    abstract,
    published: dateFromTimestamp(note.cdate || note.mdate),
    authors: authorList,
    affiliations,
    authorAffiliations: authorList.map((author, index) => ({
      author,
      affiliations: affiliations[index] ? [affiliations[index]] : []
    })).filter((item) => item.affiliations.length),
    venue: `${venue.venue || 'OpenReview'} ${venue.year || ''}`.trim(),
    openReviewId: note.id,
    links: [forumUrl, pdf].filter(Boolean),
    url: forumUrl,
    pdfUrl: pdf,
    sourceRank: 'official_review_platform',
    readingSignals: extractSignals(content)
  };
}

function extractSignals(content) {
  const venue = value(content.venue);
  const decision = value(content.decision);
  const keywords = value(content.keywords);
  return {
    venue: venue ? normalizeTitle(venue) : '',
    decision: decision ? normalizeTitle(decision) : '',
    keywords: Array.isArray(keywords) ? keywords : []
  };
}

function value(field) {
  if (field && typeof field === 'object' && 'value' in field) return field.value;
  return field;
}

function normalizeList(value) {
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  if (!value) return [];
  return String(value).split(/[;,]/).map((item) => item.trim()).filter(Boolean);
}

function defaultVenues() {
  const year = new Date().getFullYear();
  return [
    { venue: 'ICLR', year },
    { venue: 'NeurIPS', year },
    { venue: 'ICML', year },
    { venue: 'ICLR', year: year - 1 },
    { venue: 'NeurIPS', year: year - 1 },
    { venue: 'ICML', year: year - 1 }
  ];
}

function dateFromTimestamp(timestamp) {
  if (!timestamp) return '';
  return new Date(timestamp).toISOString().slice(0, 10);
}
