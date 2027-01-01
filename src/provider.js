import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

// Optional local module supplied by the operator. No network calls by default.
export async function loadProvider(modulePath = process.env.AI_PROVIDER_MODULE) {
  if (!modulePath) return null;
  const module = await import(pathToFileURL(resolve(modulePath)).href);
  if (typeof module.generate !== 'function') {
    throw new Error('AI provider module must export an async generate(input) function.');
  }
  return module.generate;
}

export function validateSuggestion(value) {
  return value && typeof value.intent === 'string' && value.intent.length <= 80 &&
    typeof value.draft === 'string' && value.draft.length <= 2000;
}
