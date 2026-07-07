export function buildDigest(papers, config, metadata = {}) {
  const date = new Date().toISOString().slice(0, 10);
  const title = `${config.email.subjectPrefix || 'Research Daily'} | ${config.researchProfile.field} | ${date}`;
  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; color: #1f2933; line-height: 1.5; }
    .paper { border-top: 1px solid #d8dee9; padding: 18px 0; }
    .meta { color: #52606d; font-size: 13px; }
    .score { font-weight: 700; color: #0b7285; }
    .decision { font-weight: 700; color: #5f3dc4; }
    .fine { border-left: 3px solid #0b7285; padding-left: 12px; }
    img { max-width: 680px; width: 100%; height: auto; border: 1px solid #d8dee9; }
    .abstract { background: #f5f7fa; padding: 12px; border-radius: 6px; }
  </style>
</head>
<body>
  <h1>${escapeHtml(title)}</h1>
  <p class="meta">Candidate pool: ${metadata.candidateCount || papers.length} -> selected: ${papers.length}</p>
  ${metadata.errors?.length ? `<p class="meta">Source warnings: ${escapeHtml(metadata.errors.join('; '))}</p>` : ''}
  ${metadata.dashboardPath ? `<p class="meta">Dashboard: ${escapeHtml(metadata.dashboardPath)}</p>` : ''}
  ${metadata.trends?.summary ? renderTrendSummary(metadata.trends.summary) : ''}
  ${papers.map((paper, index) => renderPaper(paper, index)).join('')}
</body>
</html>`;
  return { subject: title, html, text: htmlToText(html) };
}

function renderPaper(paper, index) {
  const authors = paper.authors?.slice(0, 6).join(', ') || 'Unknown authors';
  const moreAuthors = paper.authors?.length > 6 ? ' et al.' : '';
  const link = paper.url || paper.links?.[0] || '';
  const taskTags = paper.scoring.taskTags?.length ? ` | Tasks: ${paper.scoring.taskTags.join(', ')}` : '';
  const venueTier = paper.scoring.venueTier ? ` | ${paper.scoring.venueTier}` : '';
  const feedback = paper.scoring.feedbackAdjustment ? ` | Feedback ${paper.scoring.feedbackAdjustment > 0 ? '+' : ''}${paper.scoring.feedbackAdjustment}` : '';
  const artifacts = paper.artifactSummary ? `Artifacts: ${paper.artifactSummary}` : '';
  return `<section class="paper">
    <h2>#${index + 1} ${escapeHtml(paper.title)}</h2>
    <p class="meta">${escapeHtml(paper.venue || paper.source || 'Unknown source')}, ${escapeHtml((paper.published || '').slice(0, 4))} | ${escapeHtml(authors)}${moreAuthors} | <span class="score">${paper.scoring.displayScore}/10</span>${escapeHtml(venueTier)}${escapeHtml(taskTags)}${escapeHtml(feedback)}</p>
    ${paper.readingAssessment ? `<p><span class="decision">${escapeHtml(paper.readingAssessment.priority)}:</span> ${escapeHtml(paper.readingAssessment.reason)} <span class="meta">(${escapeHtml(paper.readingAssessment.depth)})</span></p>` : ''}
    <p><strong>One-line value:</strong> ${escapeHtml(paper.scoring.rationale)}</p>
    ${paper.fineRead ? renderFineRead(paper.fineRead) : ''}
    <p class="abstract"><strong>Abstract:</strong> ${escapeHtml(paper.abstract || 'No abstract available from source metadata.')}</p>
    ${paper.mainFigure ? `<figure><img src="${escapeHtml(paper.mainFigure.url)}" alt="Main figure"><figcaption>${escapeHtml(paper.mainFigure.caption || 'Main figure')}</figcaption></figure>` : '<p class="meta">Main figure: not available from open metadata.</p>'}
    ${artifacts ? `<p class="meta">${escapeHtml(artifacts)}</p>` : ''}
    <p class="meta">Scores: topic ${paper.scoring.scores.topic}/35, method ${paper.scoring.scores.method}/20, source ${paper.scoring.scores.journal}/15, network ${paper.scoring.scores.network}/10, applied ${paper.scoring.scores.applied}/10, archive ${paper.scoring.scores.archival}/10</p>
    ${paper.projectPage ? `<p><a href="${escapeHtml(paper.projectPage)}">Project page</a></p>` : ''}
    ${paper.githubRepo ? `<p><a href="${escapeHtml(paper.githubRepo)}">GitHub repository</a></p>` : ''}
    ${link ? `<p><a href="${escapeHtml(link)}">Open paper</a></p>` : ''}
  </section>`;
}

function renderFineRead(fineRead) {
  return `<div class="fine">
    <p><strong>Problem:</strong> ${escapeHtml(fineRead.problem)}</p>
    <p><strong>Method:</strong> ${escapeHtml(fineRead.method)}</p>
    <p><strong>Evidence:</strong> ${escapeHtml(fineRead.evidence)}</p>
    <p><strong>Limitation:</strong> ${escapeHtml(fineRead.limitation)}</p>
    <p><strong>Research value:</strong> ${escapeHtml(fineRead.relevance)}</p>
  </div>`;
}

function renderTrendSummary(summary) {
  const topTasks = topCounts(summary.recentTasks);
  const topPriorities = topCounts(summary.recentPriorities);
  return `<section class="paper">
    <h2>Recent Trend Snapshot</h2>
    <p class="meta">Runs: ${escapeHtml(summary.runCount || 0)} | Last run: ${escapeHtml(summary.lastRunDate || 'n/a')}</p>
    <p><strong>Tasks:</strong> ${escapeHtml(topTasks || 'No trend data yet')}</p>
    <p><strong>Priorities:</strong> ${escapeHtml(topPriorities || 'No priority data yet')}</p>
  </section>`;
}

function topCounts(counts = {}) {
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([key, value]) => `${key} (${value})`)
    .join(', ');
}

function htmlToText(html) {
  return html.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
