import fs from 'node:fs/promises';
import path from 'node:path';

export async function updateTrends(config, papers, metadata = {}) {
  const trendPath = path.resolve(config.trends?.path || 'data/trends.json');
  const history = await readJson(trendPath, { runs: [] });
  const run = summarizeRun(papers, metadata);
  const maxRuns = config.trends?.maxRuns || 90;
  history.runs = [...history.runs, run].slice(-maxRuns);
  history.summary = summarizeHistory(history.runs);
  await fs.mkdir(path.dirname(trendPath), { recursive: true });
  await fs.writeFile(trendPath, `${JSON.stringify(history, null, 2)}\n`, 'utf8');
  return history;
}

export function summarizeRun(papers, metadata = {}) {
  return {
    date: new Date().toISOString().slice(0, 10),
    candidateCount: metadata.candidateCount || papers.length,
    selectedCount: papers.length,
    tasks: countBy(papers.flatMap((paper) => paper.scoring?.taskTags || ['Unclassified'])),
    venues: countBy(papers.map((paper) => paper.venue || paper.source || 'Unknown')),
    sources: countBy(papers.map((paper) => paper.source || 'unknown')),
    artifacts: countBy(papers.map((paper) => paper.artifactSummary || 'no open artifacts found')),
    priorities: countBy(papers.map((paper) => paper.readingAssessment?.priority || 'Unrated')),
    topPapers: papers.slice(0, 10).map((paper) => ({
      title: paper.title,
      score: paper.scoring?.displayScore,
      venue: paper.venue,
      priority: paper.readingAssessment?.priority,
      taskTags: paper.scoring?.taskTags || []
    }))
  };
}

export function summarizeHistory(runs) {
  const recent = runs.slice(-7);
  return {
    runCount: runs.length,
    lastRunDate: runs.at(-1)?.date || null,
    recentTasks: mergeCounts(recent.map((run) => run.tasks)),
    recentVenues: mergeCounts(recent.map((run) => run.venues)),
    recentSources: mergeCounts(recent.map((run) => run.sources)),
    recentPriorities: mergeCounts(recent.map((run) => run.priorities))
  };
}

function countBy(values) {
  return values.reduce((counts, value) => {
    const key = value || 'Unknown';
    counts[key] = (counts[key] || 0) + 1;
    return counts;
  }, {});
}

function mergeCounts(groups) {
  return groups.reduce((merged, group) => {
    for (const [key, value] of Object.entries(group || {})) {
      merged[key] = (merged[key] || 0) + value;
    }
    return merged;
  }, {});
}

async function readJson(filePath, fallback) {
  try {
    return JSON.parse(await fs.readFile(filePath, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return fallback;
  }
}
