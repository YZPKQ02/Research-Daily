import fs from 'node:fs/promises';
import path from 'node:path';

export async function writeDashboard(config, papers, trends) {
  if (config.dashboard?.enabled === false) return null;
  const root = path.resolve(config.dashboard?.path || 'data/dashboard');
  await fs.mkdir(root, { recursive: true });
  const htmlPath = path.join(root, 'index.html');
  await fs.writeFile(htmlPath, buildDashboardHtml(config, papers, trends), 'utf8');
  return htmlPath;
}

export function buildDashboardHtml(config, papers, trends = {}) {
  const date = new Date().toISOString().slice(0, 10);
  const summary = trends.summary || {};
  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Research Daily Dashboard</title>
  <style>
    body { margin: 0; font-family: Arial, sans-serif; background: #f7f8fa; color: #1f2933; }
    header { background: #ffffff; border-bottom: 1px solid #dde2e8; padding: 18px 24px; }
    main { max-width: 1160px; margin: 0 auto; padding: 20px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; }
    .card { background: #fff; border: 1px solid #dde2e8; border-radius: 8px; padding: 14px; }
    .paper { background: #fff; border: 1px solid #dde2e8; border-radius: 8px; padding: 14px; margin: 12px 0; }
    .meta { color: #66788a; font-size: 13px; }
    .score { color: #0b7285; font-weight: 700; }
    .tag { display: inline-block; border: 1px solid #c7d2fe; color: #3730a3; padding: 2px 6px; border-radius: 999px; font-size: 12px; margin: 2px; }
    a { color: #0b7285; }
  </style>
</head>
<body>
  <header>
    <h1>Research Daily Dashboard</h1>
    <div class="meta">${escapeHtml(config.researchProfile?.field || 'Research Daily')} | ${date}</div>
  </header>
  <main>
    <section class="grid">
      ${metricCard('Runs', summary.runCount || 0)}
      ${metricCard('Last run', summary.lastRunDate || date)}
      ${metricCard('Selected papers', papers.length)}
      ${metricCard('Read today', papers.filter((paper) => paper.readingAssessment?.priority === 'Read today').length)}
    </section>
    <section class="grid">
      ${countCard('Recent tasks', summary.recentTasks)}
      ${countCard('Recent venues', summary.recentVenues)}
      ${countCard('Recent priorities', summary.recentPriorities)}
    </section>
    <section>
      <h2>Latest Papers</h2>
      ${papers.map(renderPaper).join('')}
    </section>
  </main>
</body>
</html>`;
}

function metricCard(label, value) {
  return `<div class="card"><div class="meta">${escapeHtml(label)}</div><h2>${escapeHtml(value)}</h2></div>`;
}

function countCard(title, counts = {}) {
  const rows = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([key, value]) => `<div>${escapeHtml(key)} <span class="meta">${value}</span></div>`)
    .join('') || '<div class="meta">No data yet</div>';
  return `<div class="card"><h3>${escapeHtml(title)}</h3>${rows}</div>`;
}

function renderPaper(paper) {
  const tags = (paper.scoring?.taskTags || []).map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join('');
  const link = paper.projectPage || paper.githubRepo || paper.url || paper.links?.[0];
  return `<article class="paper">
    <h3>${escapeHtml(paper.title)}</h3>
    <div class="meta">${escapeHtml(paper.venue || paper.source || 'Unknown')} | <span class="score">${paper.scoring?.displayScore || '-'}/10</span> | ${escapeHtml(paper.readingAssessment?.priority || 'Unrated')}</div>
    <p>${escapeHtml(paper.fineRead?.contribution || paper.scoring?.rationale || '')}</p>
    <div>${tags}</div>
    ${link ? `<p><a href="${escapeHtml(link)}">Open</a></p>` : ''}
  </article>`;
}

function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
