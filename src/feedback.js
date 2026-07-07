import fs from 'node:fs/promises';
import path from 'node:path';
import { normalizeTitle } from './dedupe.js';

const DEFAULT_FEEDBACK = {
  likedKeywords: [],
  skippedKeywords: [],
  trackedAuthorsOrOrgs: [],
  papers: {}
};

export async function loadFeedback(config) {
  const feedbackPath = feedbackFile(config);
  try {
    const raw = await fs.readFile(feedbackPath, 'utf8');
    return { ...DEFAULT_FEEDBACK, ...JSON.parse(raw) };
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return DEFAULT_FEEDBACK;
  }
}

export function applyFeedback(papers, feedback = DEFAULT_FEEDBACK) {
  return papers.map((paper) => {
    const adjustment = scoreAdjustment(paper, feedback);
    const scoring = {
      ...paper.scoring,
      feedbackAdjustment: adjustment,
      adjustedTotal: Math.max(0, Math.min(100, (paper.scoring?.total || 0) + adjustment)),
      displayScore: Number((Math.max(0, Math.min(100, (paper.scoring?.total || 0) + adjustment)) / 10).toFixed(1))
    };
    return { ...paper, scoring };
  });
}

export function sortByAdjustedScore(papers) {
  return [...papers].sort((a, b) => (b.scoring?.adjustedTotal || b.scoring?.total || 0) - (a.scoring?.adjustedTotal || a.scoring?.total || 0));
}

export function scoreAdjustment(paper, feedback = DEFAULT_FEEDBACK) {
  const text = normalizeTitle([paper.title, paper.abstract, paper.authors?.join(' ')].filter(Boolean).join(' '));
  const titleKey = normalizeTitle(paper.title);
  let adjustment = 0;
  for (const keyword of feedback.likedKeywords || []) {
    if (text.includes(normalizeTitle(keyword))) adjustment += 4;
  }
  for (const keyword of feedback.skippedKeywords || []) {
    if (text.includes(normalizeTitle(keyword))) adjustment -= 5;
  }
  for (const author of feedback.trackedAuthorsOrOrgs || []) {
    if (text.includes(normalizeTitle(author))) adjustment += 3;
  }
  const action = feedback.papers?.[titleKey]?.action;
  if (action === 'like') adjustment += 8;
  if (action === 'read_later') adjustment += 3;
  if (action === 'skip') adjustment -= 12;
  return Math.max(-20, Math.min(20, adjustment));
}

export async function ensureFeedbackTemplate(config) {
  const feedbackPath = feedbackFile(config);
  try {
    await fs.access(feedbackPath);
  } catch {
    await fs.mkdir(path.dirname(feedbackPath), { recursive: true });
    await fs.writeFile(feedbackPath, `${JSON.stringify(DEFAULT_FEEDBACK, null, 2)}\n`, 'utf8');
  }
  return feedbackPath;
}

function feedbackFile(config) {
  return path.resolve(config.feedback?.path || 'data/feedback.json');
}
