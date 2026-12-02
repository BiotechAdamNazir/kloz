import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { validateSnapshot } from '../../../scripts/validate.mjs';
import { importCatalog } from '../../../scripts/import-existing.mjs';
import { acceptedWorksheets, readDecisions } from './model.js';

const snapshot = JSON.parse(readFileSync(new URL('../../../data/jambatan.json', import.meta.url)));
const catalogue = JSON.parse(readFileSync(new URL('../../../../catalog.json', import.meta.url)));
const candidates = importCatalog(catalogue);

test('exports only accepted rows in catalogue order and includes saved title edits', () => {
  const [first, second, third, fourth] = candidates;
  const decisions = new Map([
    [fourth.id, { decision: 'accepted', title: '  Edited title  ' }],
    [second.id, { decision: 'rejected', title: 'Omitted row' }],
    [first.id, { decision: 'accepted' }],
    [third.id, { decision: 'pending' }],
  ]);
  assert.deepEqual(acceptedWorksheets(candidates, [], decisions), [
    first,
    { ...fourth, title: 'Edited title' },
  ]);
  assert.deepEqual(acceptedWorksheets(candidates, [], new Map()), []);
});

test('merging accepted records by ID preserves the teacher’s worksheet data and validates', () => {
  const original = candidates[0];
  const tables = structuredClone(snapshot);
  const curated = {
    ...original, title: 'Reviewed title', author: 'Reviewed byline', url: 'worksheets/lesson.html',
    status: 'used', skillIds: [tables.skills[0].id],
  };
  tables.worksheets = [...tables.worksheets.filter(sheet => sheet.id !== curated.id), curated];
  const decisions = new Map(candidates.map(({ id }) => [id, { decision: 'accepted' }]));
  const accepted = acceptedWorksheets(candidates, tables.worksheets, decisions);
  const merged = new Map(tables.worksheets.map(sheet => [sheet.id, sheet]));
  for (const row of accepted) merged.set(row.id, row);
  assert.equal(accepted.length, candidates.length);
  assert.deepEqual(accepted[0], curated);
  assert.deepEqual(validateSnapshot({ ...tables, worksheets: [...merged.values()] }), []);

  decisions.get(original.id).title = 'Edited after acceptance';
  const [edited] = acceptedWorksheets(candidates, tables.worksheets, decisions);
  assert.deepEqual(edited, { ...curated, title: 'Edited after acceptance' });
  edited.skillIds.length = 0;
  assert.deepEqual(curated.skillIds, [tables.skills[0].id]);
  assert.equal(curated.title, 'Reviewed title');
  assert.equal(original.title, catalogue.items.find(item => 'kloz-' + item.id === original.id).title);
});

test('restores decisions and edits, including candidate IDs that are object property names', () => {
  const decisions = new Map([
    ['__proto__', { decision: 'accepted', title: 'Decimal revision' }],
    ['constructor', { decision: 'rejected' }],
    ['toString', { decision: 'pending', title: 'Peribahasa' }],
  ]);
  const records = [...decisions.keys()].map(id => ({ id }));
  const stored = new Map([...decisions].map(([id, entry]) => [id, JSON.stringify(entry)]));
  assert.deepEqual(readDecisions(records, id => stored.get(id)), decisions);
});

test('ignores a corrupt candidate record independently and keeps valid decisions', () => {
  const records = ['active', 'blank', 'invalid', 'corrupt', 'null', 'missing'].map(id => ({ id }));
  const values = new Map([
    ['active', JSON.stringify({ decision: 'accepted', title: '  Revised  ', url: 'field outside review state' })],
    ['blank', JSON.stringify({ decision: 'accepted', title: '   ' })],
    ['invalid', JSON.stringify({ decision: 'maybe' })],
    ['corrupt', '{'],
    ['null', 'null'],
    ['removed', JSON.stringify({ decision: 'rejected' })],
  ]);
  assert.deepEqual(readDecisions(records, id => values.get(id)), new Map([
    ['active', { decision: 'accepted', title: 'Revised' }], ['blank', { decision: 'accepted' }],
  ]));
});

test('propagates a storage access error so the view can show persistence feedback', () => {
  const denied = new Error('Storage unavailable');
  assert.throws(() => readDecisions([{ id: 'a' }], () => { throw denied; }), error => error === denied);
});
