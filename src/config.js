import fs from 'node:fs/promises';
import path from 'node:path';

export async function loadConfig(configPath = 'config.json') {
  const resolved = path.resolve(configPath);
  const raw = await fs.readFile(resolved, 'utf8');
  const config = JSON.parse(raw);
  validateConfig(config);
  return config;
}

function validateConfig(config) {
  const missing = [];
  if (!config.researchProfile?.field) missing.push('researchProfile.field');
  if (!Array.isArray(config.researchProfile?.keywords) || config.researchProfile.keywords.length === 0) {
    missing.push('researchProfile.keywords');
  }
  if (!config.search?.lookbackDays) missing.push('search.lookbackDays');
  if (!config.search?.candidatePoolSize) missing.push('search.candidatePoolSize');
  if (!config.search?.finalSelectionCount) missing.push('search.finalSelectionCount');
  if (!config.email?.from) missing.push('email.from');
  if (!Array.isArray(config.email?.to) || config.email.to.length === 0) missing.push('email.to');
  if (!config.smtp?.host) missing.push('smtp.host');
  if (!config.smtp?.port) missing.push('smtp.port');
  if (!config.smtp?.user) missing.push('smtp.user');
  if (!config.smtp?.pass) missing.push('smtp.pass');
  if (missing.length > 0) {
    throw new Error(`Missing required config: ${missing.join(', ')}`);
  }
}
