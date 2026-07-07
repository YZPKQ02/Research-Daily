export function assessReadingValue(papers) {
  return papers.map((paper) => ({ ...paper, readingAssessment: assessPaper(paper) }));
}

export function assessPaper(paper) {
  const score = paper.scoring?.total || 0;
  const hasArtifacts = Boolean(paper.projectPage || paper.githubRepo || paper.codeLinks?.length || paper.demoLinks?.length);
  const hasTopVenue = paper.scoring?.venueTier && paper.scoring.venueTier !== 'General scholarly source';
  const hasCoreTask = (paper.scoring?.taskTags || []).some((tag) => ['Image generation', 'Video generation', '3D generation', 'Multimodal LLM'].includes(tag));
  const hasAbstract = (paper.abstract || '').length > 300;

  if (score >= 80 && (hasTopVenue || hasArtifacts)) {
    return {
      priority: 'Read today',
      reason: 'High topic score with strong venue or usable artifacts.',
      depth: hasAbstract ? 'Abstract + links checked' : 'Metadata + links checked'
    };
  }
  if (score >= 68 && hasCoreTask) {
    return {
      priority: 'Skim soon',
      reason: 'Matches a core CV generation or multimodal task.',
      depth: hasAbstract ? 'Abstract checked' : 'Metadata checked'
    };
  }
  if (hasArtifacts) {
    return {
      priority: 'Track artifacts',
      reason: 'Open project, code, demo, or dataset found even if the paper score is moderate.',
      depth: 'Links checked'
    };
  }
  return {
    priority: 'Defer',
    reason: 'Useful metadata, but no immediate high-priority reading signal.',
    depth: hasAbstract ? 'Abstract checked' : 'Metadata checked'
  };
}
