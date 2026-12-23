import { writeFileSync } from 'node:fs';
import { DOCS, toMarkdown } from '../src/data/legal';
for (const d of ['privacy', 'terms'] as const) writeFileSync(DOCS[d].file, toMarkdown(d));
