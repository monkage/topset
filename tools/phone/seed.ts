import { writeFileSync } from 'node:fs';
import { pack, wrap } from '../../src/backup';
import { exampleHistory } from '../../src/seed';
import { DEFAULTS } from '../../src/store';
writeFileSync(process.argv[2], wrap(pack({ ...DEFAULTS, ...exampleHistory() })));
