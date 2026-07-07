import fs from 'node:fs/promises';
import path from 'node:path';

export async function archiveDigest(config, digest, papers) {
  if (!config.archive?.enabled) return null;
  const date = new Date().toISOString().slice(0, 10);
  const root = path.resolve(config.archive.path || 'data/archive');
  await fs.mkdir(root, { recursive: true });
  const htmlPath = path.join(root, `${date}.html`);
  const jsonPath = path.join(root, `${date}.json`);
  await fs.writeFile(htmlPath, digest.html, 'utf8');
  await fs.writeFile(jsonPath, JSON.stringify({ date, papers }, null, 2), 'utf8');
  return { htmlPath, jsonPath };
}
