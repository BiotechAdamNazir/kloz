import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { importCatalog } from '../app/views/review/import-catalog.js';
export { importCatalog };

const defaultCatalog = new URL('../../catalog.json', import.meta.url);

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const catalogFile = process.argv[2] ?? defaultCatalog;
  try {
    const catalog = JSON.parse(readFileSync(catalogFile, 'utf8'));
    const worksheets = importCatalog(catalog, message => console.error(message));
    console.log(JSON.stringify(worksheets, null, 2));
  } catch (error) {
    if (error.code === 'ENOENT' && !process.argv[2]) {
      console.error('No Kloz catalog.json found in the repository.');
      console.log('[]');
    } else {
      console.error(`Cannot import Kloz catalogue: ${error.message}`);
      process.exitCode = 1;
    }
  }
}
