#!/usr/bin/env node
import { archiveDigest } from './archive.js';
import { loadConfig } from './config.js';
import { dedupePapers } from './dedupe.js';
import { buildDigest } from './digest.js';
import { sendEmail } from './email.js';
import { writeDashboard } from './dashboard.js';
import { applyFeedback, ensureFeedbackTemplate, loadFeedback, sortByAdjustedScore } from './feedback.js';
import { enrichAffiliations } from './affiliations.js';
import { enrichMainFigures } from './figures.js';
import { enrichFineRead } from './fine-read.js';
import { enrichPaperLinks } from './links.js';
import { assessReadingValue } from './reading.js';
import { rankPapers } from './scoring.js';
import { searchAllSources } from './sources/index.js';
import { updateTrends } from './trends.js';

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const config = await loadConfig(args.config || 'config.json');
  await ensureFeedbackTemplate(config);
  const feedback = await loadFeedback(config);
  const { papers, errors } = await searchAllSources(config);
  const deduped = dedupePapers(papers).slice(0, config.search.candidatePoolSize);
  const ranked = rankPapers(deduped, config.researchProfile, config.search.candidatePoolSize);
  const feedbackRanked = sortByAdjustedScore(applyFeedback(ranked, feedback)).slice(0, config.search.finalSelectionCount);
  const withLinks = await enrichPaperLinks(feedbackRanked);
  const withAffiliations = await enrichAffiliations(withLinks);
  const withFigures = await enrichMainFigures(withAffiliations);
  const assessed = assessReadingValue(withFigures);
  const enriched = enrichFineRead(assessed, config.researchProfile);
  const trends = await updateTrends(config, enriched, { candidateCount: deduped.length });
  const dashboardPath = await writeDashboard(config, enriched, trends);
  const digest = buildDigest(enriched, config, { candidateCount: deduped.length, errors, trends, dashboardPath });
  const archived = await archiveDigest(config, digest, enriched);

  if (args.dryRun) {
    console.log(digest.text);
    if (archived) console.log(`Archived: ${archived.htmlPath}`);
    if (dashboardPath) console.log(`Dashboard: ${dashboardPath}`);
    return;
  }

  await sendEmail({
    smtp: config.smtp,
    from: config.email.from,
    to: config.email.to,
    subject: digest.subject,
    html: digest.html,
    text: digest.text
  });
  console.log(`Sent ${enriched.length} papers to ${config.email.to.join(', ')}`);
  if (archived) console.log(`Archived: ${archived.htmlPath}`);
  if (dashboardPath) console.log(`Dashboard: ${dashboardPath}`);
}

function parseArgs(args) {
  const parsed = {};
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === '--dry-run') parsed.dryRun = true;
    if (arg === '--config') {
      parsed.config = args[index + 1];
      index += 1;
    }
  }
  return parsed;
}

main().catch((error) => {
  console.error(error.stack || error.message);
  process.exitCode = 1;
});
