import { writeFileSync } from 'node:fs';
import { DOCS, toMarkdown } from '../src/data/legal';
import { sourcesPage } from '../src/data/sources';
writeFileSync('SOURCES.md', sourcesPage());
for (const d of ['privacy', 'terms'] as const) writeFileSync(DOCS[d].file, toMarkdown(d));
