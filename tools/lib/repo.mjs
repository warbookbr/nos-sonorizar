/* raiz do repositório (para as bancadas e ferramentas acharem node_modules, motor/, pecas-som/) */
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
export const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
