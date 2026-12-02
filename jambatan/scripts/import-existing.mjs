import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { validTimestamp, validWorksheetUrl } from './validate.mjs';

const defaultCatalog = new URL('../../catalog.json', import.meta.url);
const hasText = value => typeof value === 'string' && Boolean(value.trim());

function worksheetAuthor(item) {
  if (hasText(item.author)) return item.author.trim();
  if (/^Claude draft\b|^(?:Karangan|Petikan) asal Claude\b|\(Claude, /i.test(item.source ?? '')) return 'Claude';
  return 'Author unrecorded';
}

// A catalogue item groups the student sheet and its answer key. The stable ID
// belongs to the catalogue item; the worksheet URL can have a different slug.
export function importCatalog(catalog, warn = () => {}) {
  if (!Array.isArray(catalog?.items)) throw new Error('catalog.items must be an array');
  const worksheets = [];
  const seen = new Set();
  for (const [index, item] of catalog.items.entries()) {
    const path = `catalog.items[${index}]`;
    if (!hasText(item?.id) || !hasText(item?.title)) {
      warn(`${path}: skipped item with missing ID or title`);
      continue;
    }
    const url = item.links?.student;
    if (!validWorksheetUrl(url) || !/^https?:\/\//i.test(url)) {
      warn(`${path} (${item.id}): skipped item without a valid HTTP(S) student link`);
      continue;
    }
    const createdAt = `${item.made}T00:00:00Z`;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(item.made) || !validTimestamp(createdAt)) {
      warn(`${path} (${item.id}): skipped item without a valid creation day in made`);
      continue;
    }
    const id = `kloz-${item.id.trim()}`;
    if (seen.has(id)) {
      warn(`${path}: skipped duplicate ID ${id}`);
      continue;
    }
    if (item.status !== 'disahkan' && item.status !== 'draf') {
      warn(`${path} (${item.id}): unrecognised review status, imported as draft`);
    }
    seen.add(id);
    worksheets.push({
      id, title: item.title.trim(), type: 'kloz', skillIds: [], url,
      status: item.status === 'disahkan' ? 'ready' : 'draft',
      createdAt, author: worksheetAuthor(item)
    });
  }
  return worksheets;
}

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
