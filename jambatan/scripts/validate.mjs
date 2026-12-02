import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const defaultSnapshot = new URL('../data/jambatan.json', import.meta.url);
const schema = JSON.parse(readFileSync(new URL('../data/schema.json', import.meta.url), 'utf8'));

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const typeChecks = {
  object: isObject,
  array: Array.isArray,
  string: value => typeof value === 'string',
  integer: Number.isInteger
};

export function validTimestamp(value) {
  if (typeof value !== 'string') return false;
  const parts = /^(\d{4}-\d\d-\d\d)T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/i.exec(value);
  if (!parts || !Number.isFinite(Date.parse(value))) return false;
  // Date.parse normalises some impossible dates, such as 30 February.
  const midnight = new Date(parts[1] + 'T00:00:00Z');
  return Number.isFinite(midnight.getTime()) && midnight.toISOString().slice(0, 10) === parts[1];
}

export function validWorksheetUrl(value) {
  if (typeof value !== 'string' || !value || /[\u0000-\u0020\u007f\\]/u.test(value)) return false;
  if (value.startsWith('//')) return false;
  if (/^[a-z][a-z\d+.-]*:/i.test(value) && !/^https?:\/\/[^/]/i.test(value)) return false;
  try {
    const target = new URL(value, 'https://example.org/jambatan/data/jambatan.json');
    return ['https:', 'http:'].includes(target.protocol);
  } catch {
    return false;
  }
}

// Apply the subset of JSON Schema used in this repository. All field lists,
// types, enums and required keys come from schema.json.
function checkShape(value, rule, path, errors) {
  if (rule.$ref) {
    return checkShape(value, schema.$defs[rule.$ref.slice('#/$defs/'.length)], path, errors);
  }
  if (rule.type && !typeChecks[rule.type](value)) {
    errors.push(`${path}: expected ${rule.type}`);
    return;
  }
  if (Object.hasOwn(rule, 'const') && value !== rule.const) {
    errors.push(`${path}: expected ${JSON.stringify(rule.const)}`);
  }
  if (rule.enum && !rule.enum.includes(value)) {
    errors.push(`${path}: expected one of ${rule.enum.join(', ')}`);
  }
  if (rule.type === 'object') {
    for (const field of rule.required) {
      if (!Object.hasOwn(value, field)) errors.push(`${path}.${field}: required field missing`);
    }
    for (const [field, child] of Object.entries(value)) {
      if (Object.hasOwn(rule.properties, field)) {
        checkShape(child, rule.properties[field], `${path}.${field}`, errors);
      } else if (rule.additionalProperties === false) {
        errors.push(`${path}.${field}: unexpected field`);
      }
    }
  }
  if (rule.type === 'array') {
    value.forEach((child, index) => checkShape(child, rule.items, `${path}[${index}]`, errors));
    if (rule.uniqueItems && new Set(value).size !== value.length) {
      errors.push(`${path}: repeated item`);
    }
  }
  if (rule.format === 'date-time' && !validTimestamp(value)) {
    errors.push(`${path}: expected a valid ISO date and time with timezone`);
  } else if (rule.format === 'uri-reference' && !validWorksheetUrl(value)) {
    errors.push(`${path}: expected an HTTP(S) URL or a relative worksheet path`);
  } else if ((rule.minLength && value.length < rule.minLength) ||
             (rule.pattern && !new RegExp(rule.pattern, 'u').test(value))) {
    errors.push(`${path}: ${rule.format ? 'invalid worksheet URL' : 'expected non-blank text'}`);
  }
}

export function validateSnapshot(data) {
  const errors = [];
  checkShape(data, schema, '$', errors);
  if (!isObject(data)) return errors;

  const firstSeen = new Map();
  const ids = {};
  for (const kind of ['subjects', 'topics', 'skills', 'worksheets']) {
    ids[kind] = new Set();
    if (!Array.isArray(data[kind])) continue;
    for (const [index, item] of data[kind].entries()) {
      if (typeof item?.id !== 'string') continue;
      const path = `$.${kind}[${index}].id`;
      if (firstSeen.has(item.id)) {
        errors.push(`${path}: duplicate ID ${JSON.stringify(item.id)}, first at ${firstSeen.get(item.id)}`);
      } else {
        firstSeen.set(item.id, path);
      }
      ids[kind].add(item.id);
    }
  }

  function checkReference(value, target, path) {
    if (typeof value === 'string' && !ids[target].has(value)) {
      errors.push(`${path}: no matching ID ${JSON.stringify(value)} in ${target}`);
    }
  }
  if (Array.isArray(data.topics)) data.topics.forEach((topic, i) =>
    checkReference(topic?.subjectId, 'subjects', `$.topics[${i}].subjectId`));
  if (Array.isArray(data.skills)) data.skills.forEach((skill, i) =>
    checkReference(skill?.topicId, 'topics', `$.skills[${i}].topicId`));
  if (Array.isArray(data.worksheets)) data.worksheets.forEach((sheet, i) => {
    if (Array.isArray(sheet?.skillIds)) sheet.skillIds.forEach((id, j) =>
      checkReference(id, 'skills', `$.worksheets[${i}].skillIds[${j}]`));
  });
  return errors;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const data = JSON.parse(readFileSync(process.argv[2] ?? defaultSnapshot, 'utf8'));
    const errors = validateSnapshot(data);
    if (errors.length) {
      console.error(errors.join('\n'));
      process.exitCode = 1;
    } else {
      console.log(`Valid Jambatan snapshot: ${data.subjects.length} subjects, ${data.topics.length} topics, ${data.skills.length} skills, ${data.worksheets.length} worksheets.`);
    }
  } catch (error) {
    console.error(`Cannot validate snapshot: ${error.message}`);
    process.exitCode = 1;
  }
}
