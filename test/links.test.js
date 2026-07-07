import test from 'node:test';
import assert from 'node:assert/strict';
import { assessPaper } from '../src/reading.js';
import { extractResearchLinks } from '../src/links.js';

test('extracts project, GitHub, demo, and dataset links', () => {
  const html = `
    <a href="/project">Project page</a>
    <a href="https://github.com/org/model">Code</a>
    <a href="https://huggingface.co/spaces/org/demo">Demo</a>
    <a href="https://huggingface.co/datasets/org/data">Dataset</a>
  `;
  const links = extractResearchLinks(html, 'https://example.com/paper');

  assert.equal(links.find((link) => link.type === 'project').url, 'https://example.com/project');
  assert.equal(links.find((link) => link.type === 'github').url, 'https://github.com/org/model');
  assert.equal(links.find((link) => link.type === 'demo').url, 'https://huggingface.co/spaces/org/demo');
  assert.equal(links.find((link) => link.type === 'dataset').url, 'https://huggingface.co/datasets/org/data');
});

test('assigns read today when score and artifacts are strong', () => {
  const assessment = assessPaper({
    abstract: 'A '.repeat(200),
    githubRepo: 'https://github.com/org/model',
    scoring: {
      total: 84,
      venueTier: 'Top CS/CV conference',
      taskTags: ['Video generation']
    }
  });

  assert.equal(assessment.priority, 'Read today');
});
