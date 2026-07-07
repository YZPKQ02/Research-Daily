import { getLabels } from './i18n.js';

export function buildDigest(papers, config, metadata = {}) {
  const date = new Date().toISOString().slice(0, 10);
  const labels = getLabels(config);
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
    .guide { padding: 18px 24px; background: #ffffff; border-bottom: 1px solid #d8dee9; }
    .guide h2 { margin: 0 0 12px; color: #102a43; font-size: 18px; line-height: 1.3; }
    .guide-card { display: inline-block; vertical-align: top; width: 204px; min-height: 112px; margin: 0 8px 10px 0; padding: 12px; border: 1px solid #d8dee9; border-top: 4px solid #0b7285; border-radius: 6px; background: #f8fafc; }
    .guide-card strong { display: block; color: #102a43; margin-bottom: 5px; font-size: 14px; }
    .guide-card span { display: inline-block; color: #ffffff; background: #0b7285; padding: 2px 7px; border-radius: 999px; font-size: 12px; font-weight: 700; margin-bottom: 6px; }
    .guide-card p { margin: 0; color: #52606d; font-size: 13px; line-height: 1.4; }
    .paper { border-top: 1px solid #d8dee9; padding: 22px 24px; }
    .paper h2 { margin: 0 0 10px; font-size: 20px; line-height: 1.3; color: #102a43; }
    .meta { color: #52606d; font-size: 13px; }
    .venue-badge { display: inline-block; color: #102a43; background: #e7f5ff; border: 1px solid #74c0fc; padding: 3px 8px; border-radius: 6px; font-weight: 700; }
    .score { display: inline-block; font-weight: 700; color: #ffffff; background: #0b7285; padding: 3px 8px; border-radius: 999px; }
    .decision { display: inline-block; font-weight: 700; color: #ffffff; background: #5f3dc4; padding: 3px 8px; border-radius: 999px; }
    .tag { display: inline-block; margin: 3px 4px 3px 0; padding: 3px 8px; color: #1d4ed8; background: #dbeafe; border-radius: 999px; font-size: 12px; }
    .affiliations { margin: 8px 0 10px; padding: 10px 12px; background: #f8fafc; border: 1px solid #e4e7eb; border-radius: 6px; }
    .affiliations strong { display: block; margin-bottom: 5px; color: #334e68; }
    .affiliation-line { color: #52606d; font-size: 13px; margin: 2px 0; }
    .note { border-left: 4px solid #f59f00; background: #fff8e6; padding: 10px 12px; margin: 12px 0; border-radius: 0 6px 6px 0; }
    .insight-grid { margin: 12px 0; }
    .insight-card { border: 1px solid #d8dee9; border-left-width: 4px; padding: 10px 12px; margin: 8px 0; border-radius: 0 6px 6px 0; background: #ffffff; }
    .insight-card strong { display: block; margin-bottom: 3px; font-size: 13px; letter-spacing: .02em; text-transform: uppercase; }
    .insight-problem { border-left-color: #d9480f; background: #fff4ed; }
    .insight-method { border-left-color: #0b7285; background: #eefafb; }
    .insight-evidence { border-left-color: #2b8a3e; background: #effaf1; }
    .insight-limitation { border-left-color: #6741d9; background: #f4f0ff; }
    .insight-value { border-left-color: #1864ab; background: #edf6ff; }
    img { max-width: 680px; width: 100%; height: auto; border: 1px solid #d8dee9; border-radius: 6px; }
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
      <span class="metric">${escapeHtml(labels.candidates)}: ${escapeHtml(metadata.candidateCount || papers.length)}</span>
      <span class="metric">${escapeHtml(labels.selected)}: ${escapeHtml(papers.length)}</span>
      <span class="metric">${escapeHtml(labels.readToday)}: ${escapeHtml(papers.filter((paper) => paper.readingAssessment?.priority === 'Read today').length)}</span>
      ${metadata.errors?.length ? `<div class="meta">${escapeHtml(labels.sourceWarnings)}: ${escapeHtml(metadata.errors.join('; '))}</div>` : ''}
      ${metadata.dashboardPath ? `<div class="meta">${escapeHtml(labels.dashboard)}: ${escapeHtml(metadata.dashboardPath)}</div>` : ''}
    </div>
    ${renderEmailGuide(papers, metadata, labels)}
    ${metadata.trends?.summary ? renderTrendSummary(metadata.trends.summary, labels) : ''}
    ${papers.map((paper, index) => renderPaper(paper, index, labels)).join('')}
  </div>
</body>
</html>`;
  return { subject: title, html, text: htmlToText(html) };
}

function renderPaper(paper, index, labels) {
  const authors = paper.authors?.slice(0, 6).join(', ') || labels.unknownAuthors;
  const moreAuthors = paper.authors?.length > 6 ? ' et al.' : '';
  const link = paper.url || paper.links?.[0] || '';
  const venueTier = paper.scoring.venueTier ? ` | ${paper.scoring.venueTier}` : '';
  const feedback = paper.scoring.feedbackAdjustment ? ` | Feedback ${paper.scoring.feedbackAdjustment > 0 ? '+' : ''}${paper.scoring.feedbackAdjustment}` : '';
  const artifacts = paper.artifactSummary ? `${labels.artifacts}: ${paper.artifactSummary}` : '';
  const affiliations = getAffiliations(paper);
  const venue = paper.venue || paper.source || labels.unknownSource;
  return `<section class="paper">
    <h2>#${index + 1} ${escapeHtml(paper.title)}</h2>
    <p class="meta"><span class="venue-badge">${escapeHtml(venue)}</span> ${escapeHtml((paper.published || '').slice(0, 4))} | ${escapeHtml(authors)}${moreAuthors} | <span class="score">${paper.scoring.displayScore}/10</span>${escapeHtml(venueTier)}${escapeHtml(feedback)}</p>
    ${renderAffiliations(affiliations, labels)}
    ${renderTags(paper.scoring.taskTags || [])}
    ${paper.readingAssessment ? `<p><span class="decision">${escapeHtml(paper.readingAssessment.priority)}</span> ${escapeHtml(paper.readingAssessment.reason)} <span class="meta">(${escapeHtml(paper.readingAssessment.depth)})</span></p>` : ''}
    <div class="note"><strong>${escapeHtml(labels.whyItMatters)}:</strong> ${escapeHtml(paper.scoring.rationale)}</div>
    ${paper.fineRead ? renderFineRead(paper.fineRead, labels) : ''}
    <p class="abstract"><strong>${escapeHtml(labels.abstract)}:</strong> ${escapeHtml(paper.abstract || 'No abstract available from source metadata.')}</p>
    ${renderFigure(paper.mainFigure)}
    ${artifacts ? `<p class="meta">${escapeHtml(artifacts)}</p>` : ''}
    <p class="meta">${escapeHtml(labels.scores)}: ${escapeHtml(labels.topic)} ${paper.scoring.scores.topic}/35, ${escapeHtml(labels.method.toLowerCase())} ${paper.scoring.scores.method}/20, ${escapeHtml(labels.source)} ${paper.scoring.scores.journal}/15, ${escapeHtml(labels.network)} ${paper.scoring.scores.network}/10, ${escapeHtml(labels.applied)} ${paper.scoring.scores.applied}/10, ${escapeHtml(labels.archive)} ${paper.scoring.scores.archival}/10</p>
    <p class="links">
      ${paper.projectPage ? `<a href="${escapeHtml(paper.projectPage)}">${escapeHtml(labels.projectPage)}</a>` : ''}
      ${paper.githubRepo ? `<a href="${escapeHtml(paper.githubRepo)}">${escapeHtml(labels.githubRepository)}</a>` : ''}
      ${link ? `<a href="${escapeHtml(link)}">${escapeHtml(labels.openPaper)}</a>` : ''}
    </p>
  </section>`;
}

function renderEmailGuide(papers, metadata, labels) {
  const stats = {
    papers: papers.length,
    insights: papers.filter((paper) => paper.fineRead).length,
    affiliations: papers.reduce((count, paper) => count + getAffiliations(paper).length, 0),
    figures: papers.filter((paper) => paper.mainFigure?.type === 'image').length,
    artifacts: papers.filter((paper) => paper.projectPage || paper.githubRepo || paper.codeLinks?.length || paper.demoLinks?.length || paper.datasetLinks?.length).length,
    trends: metadata.trends?.summary ? 1 : 0
  };
  const t = (key, fallback) => labels[key] || fallback;
  return `<section class="guide">
    <h2>${escapeHtml(t('emailGuideTitle', 'What is in this email'))}</h2>
    ${renderGuideCard(stats.trends, t('guideTrendTitle', 'Trend snapshot'), t('guideTrendText', 'Recent task and reading-priority distribution.'))}
    ${renderGuideCard(stats.papers, t('guidePapersTitle', 'Selected papers'), t('guidePapersText', 'Ranked papers with venue, score, authors, and reading priority.'))}
    ${renderGuideCard(stats.insights, t('guideInsightsTitle', 'Reading insights'), t('guideInsightsText', 'Problem, method, evidence, limitation, and research value.'))}
    ${renderGuideCard(stats.affiliations, t('guideAffiliationsTitle', 'Author affiliations'), t('guideAffiliationsText', 'Universities, labs, institutes, or companies when metadata is available.'))}
    ${renderGuideCard(stats.figures, t('guideFiguresTitle', 'Paper figures'), t('guideFiguresText', 'Representative paper figures when a reliable image is found.'))}
    ${renderGuideCard(stats.artifacts, t('guideLinksTitle', 'Links and archive'), t('guideLinksText', 'Paper, project, GitHub, dashboard, and local archive links.'))}
  </section>`;
}

function renderGuideCard(count, title, text) {
  return `<div class="guide-card"><span>${escapeHtml(count)}</span><strong>${escapeHtml(title)}</strong><p>${escapeHtml(text)}</p></div>`;
}

function renderFineRead(fineRead, labels) {
  return `<div class="insight-grid">
    ${renderInsight('insight-problem', labels.problem, fineRead.problem)}
    ${renderInsight('insight-method', labels.method, fineRead.method)}
    ${renderInsight('insight-evidence', labels.evidence, fineRead.evidence)}
    ${renderInsight('insight-limitation', labels.limitation, fineRead.limitation)}
    ${renderInsight('insight-value', labels.researchValue, fineRead.relevance)}
  </div>`;
}

function renderInsight(className, label, value) {
  if (!value) return '';
  return `<div class="insight-card ${className}"><strong>${escapeHtml(label)}</strong>${escapeHtml(value)}</div>`;
}

function renderTrendSummary(summary, labels) {
  const topTasks = topCounts(summary.recentTasks);
  const topPriorities = topCounts(summary.recentPriorities);
  return `<section class="paper">
    <h2>${escapeHtml(labels.recentTrendSnapshot)}</h2>
    <p class="meta">${escapeHtml(labels.runs)}: ${escapeHtml(summary.runCount || 0)} | ${escapeHtml(labels.lastRun)}: ${escapeHtml(summary.lastRunDate || 'n/a')}</p>
    <p><strong>${escapeHtml(labels.tasks)}:</strong> ${escapeHtml(topTasks || labels.noTrendData)}</p>
    <p><strong>${escapeHtml(labels.priorities)}:</strong> ${escapeHtml(topPriorities || labels.noTrendData)}</p>
  </section>`;
}

function renderTags(tags) {
  if (!tags.length) return '';
  return `<div>${tags.map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join('')}</div>`;
}

function renderFigure(figure) {
  if (!figure || figure.type !== 'image') return '';
  return `<figure>
    <a href="${escapeHtml(figure.url)}"><img src="${escapeHtml(figure.url)}" alt="Main figure"></a>
  </figure>`;
}

function renderAffiliations(affiliations, labels) {
  if (!affiliations.length) return '';
  return `<div class="affiliations"><strong>${escapeHtml(labels.affiliations)}</strong>${affiliations.map((affiliation) => `<div class="affiliation-line">${escapeHtml(affiliation)}</div>`).join('')}</div>`;
}

function getAffiliations(paper) {
  const values = [
    ...(paper.affiliations || []),
    ...(paper.authorAffiliations || []).flatMap((item) => item.affiliations || [])
  ];
  return Array.from(new Set(values.filter(Boolean)));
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
