import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { importCatalog } from './import-existing.mjs';
import { validateSnapshot } from './validate.mjs';

const sample = JSON.parse(readFileSync(new URL('../data/jambatan.json', import.meta.url), 'utf8'));
const fixture = () => structuredClone(sample);

test('the teaching snapshot validates and empty collections also validate', () => {
  assert.deepEqual(validateSnapshot(sample), []);
  assert.deepEqual(validateSnapshot({ meta: sample.meta, subjects: [], topics: [], skills: [], worksheets: [] }), []);
});

test('a worksheet can await skill mapping or address multiple skills', () => {
  const data = fixture();
  data.worksheets[0].skillIds = [];
  data.worksheets[1].skillIds = data.skills.slice(0, 3).map(skill => skill.id);
  assert.deepEqual(validateSnapshot(data), []);
});

test('all IDs are globally unique, including across different entity types', () => {
  const data = fixture();
  data.skills[1].id = data.skills[0].id;
  data.worksheets[0].id = data.subjects[0].id;
  const errors = validateSnapshot(data).join('\n');
  assert.match(errors, /skills\[1\]\.id: duplicate ID.*first at \$\.skills\[0\]/);
  assert.match(errors, /worksheets\[0\]\.id: duplicate ID.*first at \$\.subjects\[0\]/);
});

test('each foreign key resolves only against its intended collection', () => {
  const data = fixture();
  data.topics[0].subjectId = data.skills[0].id;
  data.skills[0].topicId = data.subjects[0].id;
  data.worksheets[0].skillIds = [data.topics[0].id, 'missing'];
  const errors = validateSnapshot(data).join('\n');
  assert.match(errors, /topics\[0\]\.subjectId: no matching ID .* in subjects/);
  assert.match(errors, /skills\[0\]\.topicId: no matching ID .* in topics/);
  assert.match(errors, /worksheets\[0\]\.skillIds\[0\]: no matching ID .* in skills/);
  assert.match(errors, /worksheets\[0\]\.skillIds\[1\]: no matching ID "missing" in skills/);
});

test('invalid enums, missing authors, unknown fields and repeated skill IDs identify their paths', () => {
  const data = fixture();
  data.meta.version = '0.2';
  data.subjects[0].curriculum = 'OTHER';
  data.subjects[0].language = 'Malay';
  data.topics[0].order = 1.5;
  data.skills[0].code = '   ';
  data.skills[0].author = 'Out of contract';
  data.worksheets[0].skillIds.push(data.worksheets[0].skillIds[0]);
  data.worksheets[0].type = 'quiz';
  data.worksheets[0].status = 'approved';
  delete data.worksheets[0].author;
  const errors = validateSnapshot(data);
  for (const path of ['meta.version', 'subjects[0].curriculum', 'subjects[0].language',
    'topics[0].order', 'skills[0].code', 'skills[0].author', 'worksheets[0].skillIds',
    'worksheets[0].type', 'worksheets[0].status', 'worksheets[0].author']) {
    assert.ok(errors.some(message => message.startsWith(`$.${path}:`)), path);
  }
});

test('reports malformed nested collections without throwing', () => {
  assert.match(validateSnapshot(null)[0], /expected object/);
  const data = fixture();
  data.meta = null;
  data.topics = 'not an array';
  data.skills = [null];
  data.worksheets[0].skillIds = { 0: 'abc' };
  const errors = validateSnapshot(data).join('\n');
  assert.match(errors, /meta: expected object/);
  assert.match(errors, /topics: expected array/);
  assert.match(errors, /skills\[0\]: expected object/);
  assert.match(errors, /skillIds: expected array/);
});

test('calendar dates are checked, with UTC and explicit offsets accepted', () => {
  const data = fixture();
  data.meta.updatedAt = '2023-02-29T02:00:00Z';
  data.worksheets[0].createdAt = '2026-12-01';
  assert.equal(validateSnapshot(data).length, 2);
  data.meta.updatedAt = '2024-02-29T23:15:04.123+08:00';
  data.worksheets[0].createdAt = '2026-12-01T15:00:00Z';
  assert.deepEqual(validateSnapshot(data), []);
});

test('permits HTTP(S) and relative worksheet URLs and rejects unusable or executable schemes', () => {
  const data = fixture();
  for (const url of ['https://example.edu/sheet', 'http://localhost:3000/lesson', '../../#w=name']) {
    data.worksheets[0].url = url;
    assert.deepEqual(validateSnapshot(data), [], url);
  }
  for (const url of ['', 'https://', 'javascript:alert(1)', 'data:text/html,test', '//example.edu/x', 'https:host/sheet', 'bad path']) {
    data.worksheets[0].url = url;
    assert.match(validateSnapshot(data).join('\n'), /worksheets\[0\]\.url/, url);
  }
});

function entry(changes = {}) {
  return {
    id: 'garden', title: 'The school garden', made: '2024-02-29', status: 'disahkan',
    links: { student: 'https://example.edu/#w=school-garden', key: 'https://example.edu/#w=key' },
    ...changes
  };
}

test('import preserves student links and supplied credits, normalises dates, and leaves skills for review', () => {
  const catalog = { items: [entry({ author: 'A teacher' }), entry({ id: 'next', status: 'draf', source: 'Claude draft 2024-02-29' })] };
  const original = structuredClone(catalog);
  const sheets = importCatalog(catalog);
  assert.deepEqual(catalog, original);
  assert.deepEqual(sheets[0], {
    id: 'kloz-garden', title: 'The school garden', type: 'kloz', skillIds: [],
    url: catalog.items[0].links.student, status: 'ready', createdAt: '2024-02-29T00:00:00Z',
    author: 'A teacher'
  });
  assert.equal(sheets[1].status, 'draft');
  assert.equal(sheets[1].author, 'Claude');
  assert.deepEqual(validateSnapshot({ ...sample, worksheets: sheets }), []);
});

test('import skips unusable rows with reasons and preserves uncertainty', () => {
  const warnings = [];
  const worksheets = importCatalog({ items: [
    entry({ status: 'unknown', source: 'Approved by Adam' }), entry(),
    entry({ id: 'missing-student-link', links: { key: 'https://example.edu/key' } }),
    entry({ id: 'undated', made: null }), entry({ id: 'impossible-day', made: '2026-02-30' }),
    entry({ id: 'unsafe', links: { student: 'javascript:alert(1)' } }), null
  ] }, message => warnings.push(message));
  assert.equal(worksheets.length, 1);
  assert.equal(worksheets[0].author, 'Author unrecorded');
  assert.equal(worksheets[0].status, 'draft');
  assert.equal(warnings.length, 7);
  assert.ok(warnings.some(message => message.includes('duplicate ID')));
  assert.throws(() => importCatalog({}), /catalog.items/);
});

test('CLI returns parseable import output, reports invalid input and never writes to the catalogue', t => {
  const dir = mkdtempSync(join(tmpdir(), 'jambatan-data-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const run = (script, ...args) => spawnSync(process.execPath,
    [fileURLToPath(new URL(script, import.meta.url)), ...args],
    { cwd: dir, encoding: 'utf8' });
  const file = join(dir, 'catalog.json');
  const source = JSON.stringify({ items: [entry(), null] });
  writeFileSync(file, source);
  const imported = run('./import-existing.mjs', file);
  assert.equal(imported.status, 0, imported.stderr);
  assert.equal(JSON.parse(imported.stdout)[0].id, 'kloz-garden');
  assert.match(imported.stderr, /skipped/);
  assert.equal(readFileSync(file, 'utf8'), source);

  assert.equal(run('./validate.mjs').status, 0);
  const badShape = run('./validate.mjs', file);
  assert.notEqual(badShape.status, 0);
  assert.match(badShape.stderr, /meta: required field/);
  writeFileSync(file, '{');
  const malformed = run('./validate.mjs', file);
  assert.notEqual(malformed.status, 0);
  assert.match(malformed.stderr, /Cannot validate snapshot/);
});
