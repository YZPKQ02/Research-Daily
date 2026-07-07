export function buildDigest(papers, config, metadata = {}) {
  const date = new Date().toISOString().slice(0, 10);
  const title = `${config.email.subjectPrefix || 'Research Daily'} | ${config.researchProfile.field} | ${date}`;
  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { margin: 0; font-family: Arial, sans-serif; color: #1f2933; line-height: 1.55; background: #f4f6f8; }
    .wrap { max-width: 760px; margin: 0 auto; background: #ffffff; }
    .header { background: #102a43; color: #ffffff; padding: 24px; }
    .header h1 { margin: 0 0 8px; font-size: 24px; line-height: 1.25; }
    .summary { padding: 16px 24px; background: #f0f7ff; border-bottom: 1px solid #d8e8f8; }
    .metric { display: inline-block; margin: 4px 12px 4px 0; padding: 6px 10px; background: #ffffff; border: 1px solid #bcccdc; border-radius: 6px; font-size: 13px; }
    .paper { border-top: 1px solid #d8dee9; padding: 22px 24px; }
    .paper h2 { margin: 0 0 10px; font-size: 20px; line-height: 1.3; color: #102a43; }
    .meta { color: #52606d; font-size: 13px; }
    .score { display: inline-block; font-weight: 700; color: #ffffff; background: #0b7285; padding: 3px 8px; border-radius: 999px; }
    .decision { display: inline-block; font-weight: 700; color: #ffffff; background: #5f3dc4; padding: 3px 8px; border-radius: 999px; }
    .tag { display: inline-block; margin: 3px 4px 3px 0; padding: 3px 8px; color: #1d4ed8; background: #dbeafe; border-radius: 999px; font-size: 12px; }
    .takeaway { background: #fff8e6; border-left: 4px solid #f59f00; padding: 10px 12px; margin: 12px 0; }
    .fine { border-left: 4px solid #0b7285; background: #f1fbfc; padding: 10px 12px; margin: 12px 0; }
    .fine p { margin: 6px 0; }
    img { max-width: 680px; width: 100%; height: auto; border: 1px solid #d8dee9; border-radius: 6px; }
    .image-fallback { background: #f5f7fa; border: 1px dashed #9fb3c8; padding: 12px; border-radius: 6px; }
    .abstract { background: #f5f7fa; padding: 12px; border-radius: 6px; }
    .links a { display: inline-block; margin: 4px 8px 4px 0; color: #0b7285; font-weight: 700; }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="header">
      <h1>${escapeHtml(title)}</h1>
      <div>${escapeHtml(config.researchProfile.field)}</div>
    </div>
    <div class="summary">
      <span class="metric">Candidates: ${escapeHtml(metadata.candidateCount || papers.length)}</span>
      <span class="metric">Selected: ${escapeHtml(papers.length)}</span>
      <span class="metric">Read today: ${escapeHtml(papers.filter((paper) => paper.readingAssessment?.priority === 'Read today').length)}</span>
      ${metadata.errors?.length ? `<div class="meta">Source warnings: ${escapeHtml(metadata.errors.join('; '))}</div>` : ''}
      ${metadata.dashboardPath ? `<div class="meta">Dashboard: ${escapeHtml(metadata.dashboardPath)}</div>` : ''}
    </div>
    ${metadata.trends?.summary ? renderTrendSummary(metadata.trends.summary) : ''}
    ${papers.map((paper, index) => renderPaper(paper, index)).join('')}
  </div>
</body>
</html>`;
  return { subject: title, html, text: htmlToText(html) };
}

function renderPaper(paper, index) {
  const authors = paper.authors?.slice(0, 6).join(', ') || 'Unknown authors';
  const moreAuthors = paper.authors?.length > 6 ? ' et al.' : '';
  const link = paper.url || paper.links?.[0] || '';
  const venueTier = paper.scoring.venueTier ? ` | ${paper.scoring.venueTier}` : '';
  const feedback = paper.scoring.feedbackAdjustment ? ` | Feedback ${paper.scoring.feedbackAdjustment > 0 ? '+' : ''}${paper.scoring.feedbackAdjustment}` : '';
  const artifacts = paper.artifactSummary ? `Artifacts: ${paper.artifactSummary}` : '';
  return `<section class="paper">
    <h2>#${index + 1} ${escapeHtml(paper.title)}</h2>
    <p class="meta">${escapeHtml(paper.venue || paper.source || 'Unknown source')}, ${escapeHtml((paper.published || '').slice(0, 4))} | ${escapeHtml(authors)}${moreAuthors} | <span class="score">${paper.scoring.displayScore}/10</span>${escapeHtml(venueTier)}${escapeHtml(feedback)}</p>
    ${renderTags(paper.scoring.taskTags || [])}
    ${paper.readingAssessment ? `<p><span class="decision">${escapeHtml(paper.readingAssessment.priority)}</span> ${escapeHtml(paper.readingAssessment.reason)} <span class="meta">(${escapeHtml(paper.readingAssessment.depth)})</span></p>` : ''}
    <div class="takeaway"><strong>Why it matters:</strong> ${escapeHtml(paper.scoring.rationale)}</div>
    ${paper.fineRead ? renderFineRead(paper.fineRead) : ''}
    <p class="abstract"><strong>Abstract:</strong> ${escapeHtml(paper.abstract || 'No abstract available from source metadata.')}</p>
    ${renderFigure(paper.mainFigure, link)}
    ${artifacts ? `<p class="meta">${escapeHtml(artifacts)}</p>` : ''}
    <p class="meta">Scores: topic ${paper.scoring.scores.topic}/35, method ${paper.scoring.scores.method}/20, source ${paper.scoring.scores.journal}/15, network ${paper.scoring.scores.network}/10, applied ${paper.scoring.scores.applied}/10, archive ${paper.scoring.scores.archival}/10</p>
    <p class="links">
      ${paper.projectPage ? `<a href="${escapeHtml(paper.projectPage)}">Project page</a>` : ''}
      ${paper.githubRepo ? `<a href="${escapeHtml(paper.githubRepo)}">GitHub repository</a>` : ''}
      ${link ? `<a href="${escapeHtml(link)}">Open paper</a>` : ''}
    </p>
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

function renderTags(tags) {
  if (!tags.length) return '';
  return `<div>${tags.map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join('')}</div>`;
}

function renderFigure(figure, paperLink) {
  if (!figure) {
    return `<div class="image-fallback"><strong>Figure:</strong> No reliable preview image found.${paperLink ? ` <a href="${escapeHtml(paperLink)}">Open paper page</a>` : ''}</div>`;
  }
  if (figure.type === 'figure-page') {
    return `<div class="image-fallback"><strong>Figure preview:</strong> Email clients may block paper figures. <a href="${escapeHtml(figure.url)}">Open figure page</a></div>`;
  }
  return `<figure>
    <a href="${escapeHtml(figure.url)}"><img src="${escapeHtml(figure.url)}" alt="Main figure"></a>
    <figcaption>${escapeHtml(figure.caption || 'Main figure')}<br><a href="${escapeHtml(figure.url)}">Open image if it does not load</a></figcaption>
  </figure>`;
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
