import { normalizeTitle } from './dedupe.js';

export function enrichFineRead(papers, profile = {}) {
  return papers.map((paper) => ({ ...paper, fineRead: buildFineRead(paper, profile) }));
}

export function buildFineRead(paper, profile = {}) {
  const text = normalizeTitle([paper.title, paper.abstract].filter(Boolean).join(' '));
  const task = paper.scoring?.taskTags?.[0] || inferTask(text);
  const method = inferMethod(text);
  const evidence = inferEvidence(text);
  const limitation = inferLimitation(paper, text);
  const relevance = inferRelevance(paper, profile, task);
  const contribution = inferContribution(paper, task, method);

  return {
    task,
    problem: inferProblem(task),
    contribution,
    method,
    evidence,
    limitation,
    relevance,
    readWhy: buildReadWhy(paper, contribution, limitation)
  };
}

function inferTask(text) {
  if (/video|motion|temporal/.test(text)) return 'Video generation';
  if (/3d|nerf|gaussian splatting|mesh|reconstruction/.test(text)) return '3D generation';
  if (/multimodal|vision language|vlm|mllm|visual instruction/.test(text)) return 'Multimodal LLM';
  if (/image|diffusion|text to image/.test(text)) return 'Image generation';
  return 'General CV/AI';
}

function inferProblem(task) {
  const problems = {
    'Image generation': 'Improving controllable image synthesis quality, alignment, or efficiency.',
    'Video generation': 'Improving temporal coherence, motion control, or long-horizon video synthesis.',
    '3D generation': 'Improving geometry, appearance, or editable 3D asset generation.',
    'Multimodal LLM': 'Improving visual understanding, instruction following, grounding, or multimodal reasoning.',
    'Vision foundation model': 'Improving reusable visual representations across downstream tasks.'
  };
  return problems[task] || 'Potentially relevant computer vision or multimodal AI contribution.';
}

function inferMethod(text) {
  const signals = [
    ['diffusion / denoising model', /diffusion|denoising|score matching/],
    ['transformer architecture or attention mechanism', /transformer|attention/],
    ['vision-language instruction tuning', /instruction tuning|visual instruction|alignment|preference/],
    ['3D representation or reconstruction pipeline', /nerf|gaussian splatting|mesh|radiance field|reconstruction/],
    ['benchmark or evaluation protocol', /benchmark|dataset|evaluation|leaderboard/],
    ['training or fine-tuning recipe', /pretraining|fine tuning|finetuning|distillation|adapter/]
  ];
  return signals.find(([, pattern]) => pattern.test(text))?.[0] || 'Method details require full-text inspection.';
}

function inferEvidence(text) {
  const signals = [];
  if (/benchmark|leaderboard|evaluation/.test(text)) signals.push('benchmark evaluation');
  if (/dataset|data/.test(text)) signals.push('dataset evidence');
  if (/human|user study|preference/.test(text)) signals.push('human or preference evaluation');
  if (/code|open source|repository|github/.test(text)) signals.push('reproducibility signal');
  if (/sota|state of the art|outperform|improve/.test(text)) signals.push('claimed performance gain');
  return signals.length ? signals.join(', ') : 'Abstract-level evidence only; inspect paper for metrics and baselines.';
}

function inferLimitation(paper, text) {
  if (!paper.abstract) return 'No abstract available, so claims need manual verification.';
  if (!/baseline|compare|ablation|benchmark|evaluation/.test(text)) return 'Evaluation details are not obvious from metadata.';
  if (!paper.githubRepo && !paper.codeLinks?.length) return 'No code repository was found during link inspection.';
  return 'Check full text for ablations, failure cases, data leakage, and compute cost.';
}

function inferRelevance(paper, profile, task) {
  const focus = profile.field || 'configured research direction';
  const artifacts = paper.artifactSummary && paper.artifactSummary !== 'no open artifacts found'
    ? ` It also exposes ${paper.artifactSummary}.`
    : '';
  return `${task} is aligned with ${focus}.${artifacts}`;
}

function inferContribution(paper, task, method) {
  if (paper.scoring?.venueTier && paper.scoring.venueTier !== 'General scholarly source') {
    return `${task} paper with ${method}, surfaced from a strong venue signal.`;
  }
  return `${task} paper with ${method}.`;
}

function buildReadWhy(paper, contribution, limitation) {
  const priority = paper.readingAssessment?.priority || 'Defer';
  return `${priority}: ${contribution} ${limitation}`;
}
