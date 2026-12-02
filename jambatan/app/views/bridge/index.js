import { h } from '../../lib/dom.js';

const styleUrl = new URL('./bridge.css', import.meta.url).href;
const snapshotUrl = new URL('../../../data/jambatan.json', import.meta.url);
const formats = [
  { value: 'kloz', name: 'Kloz', en: 'a cloze passage with gaps and a word bank', bm: 'petikan Kloz dengan tempat kosong dan kotak kata' },
  { value: 'comprehension', name: 'Comprehension', en: 'a reading passage and comprehension questions', bm: 'petikan dan soalan pemahaman' },
  { value: 'practice', name: 'Practice', en: 'practice questions that progress in difficulty', bm: 'soalan latihan yang meningkat aras kesukarannya' },
];
let nextId = 0;

function loadStyles() {
  if (!Array.from(document.styleSheets).some(sheet => sheet.href === styleUrl)
      && !document.querySelector('link[data-jambatan-bridge]')) {
    document.head.append(h('link', { rel: 'stylesheet', href: styleUrl, 'data-jambatan-bridge': '' }));
  }
}

function author(name) {
  return h('span', { class: 'jb-author' }, [name || 'Author unavailable']);
}

function field(label, control) {
  control.id = `jb-field-${++nextId}`;
  return h('div', { class: 'jb-field' }, [h('label', { for: control.id }, [label]), control]);
}

function titleCase(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function worksheetUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const url = new URL(value, snapshotUrl);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

function worksheetCard(sheet) {
  const url = worksheetUrl(sheet.url);
  const title = url
    ? h('a', { href: url }, [sheet.title, h('span', { 'aria-hidden': 'true' }, [' ↗'])])
    : h('span', {}, [sheet.title, ' · Link unavailable']);
  return h('li', { class: 'jb-worksheet' }, [
    h('span', { class: 'jb-format' }, [titleCase(sheet.type)]),
    h('div', { class: 'jb-sheet-main' }, [title, h('small', {}, ['By ', author(sheet.author)])]),
    h('span', { class: 'jb-status' }, [titleCase(sheet.status)]),
  ]);
}

function promptFor(subject, topic, skill, format) {
  if (subject.language === 'BM') {
    return [
      'Sediakan lembaran kerja dalam Bahasa Melayu.',
      `Mata pelajaran: ${subject.name} (${subject.curriculum})`,
      `Tahap: ${topic.level}`,
      `Topik: ${topic.title}`,
      `Kemahiran: ${skill.code} — ${skill.description}`,
      `Format: ${format.name}. Sediakan ${format.bm} untuk menguji kemahiran ini.`,
      'Sertakan arahan murid dan skema jawapan yang berasingan.',
    ].join('\n');
  }
  return [
    'Create a worksheet in English.',
    `Subject: ${subject.name} (${subject.curriculum})`,
    `Level: ${topic.level}`,
    `Topic: ${topic.title}`,
    `Skill: ${skill.code} — ${skill.description}`,
    `Format: ${format.name}. Write ${format.en} to assess this skill.`,
    'Include student instructions and a separate answer key.',
  ].join('\n');
}

function presetPanel(subject, topic, skill, ctx) {
  const id = `jb-preset-${++nextId}`;
  const toggle = h('button', {
    class: 'jb-toggle', type: 'button', 'aria-expanded': 'false', 'aria-controls': id,
  }, ['Make new worksheet']);
  const picker = h('select', {}, formats.map(format => h('option', { value: format.value }, [format.name])));
  const prompt = h('textarea', { rows: 7, readOnly: true });
  const copy = h('button', { class: 'jb-copy', type: 'button' }, ['Copy prompt']);
  const feedback = h('span', { class: 'jb-feedback', role: 'status' });
  const panel = h('div', { class: 'jb-panel', id, inert: true }, [
    h('div', { class: 'jb-panel-clip' }, [
      h('div', { class: 'jb-panel-body' }, [
        field('Worksheet type', picker),
        field('Prompt', prompt),
        h('div', { class: 'jb-copy-row' }, [copy, feedback]),
      ]),
    ]),
  ]);

  function updatePrompt() {
    prompt.value = promptFor(subject, topic, skill, formats[picker.selectedIndex]);
    feedback.textContent = '';
  }
  updatePrompt();
  picker.addEventListener('change', updatePrompt);
  function setOpen(open) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? 'Close preset' : 'Make new worksheet';
    panel.inert = !open;
    panel.classList.toggle('jb-open', open);
    if (!open) feedback.textContent = '';
  }
  toggle.addEventListener('click', () => setOpen(panel.inert));
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      setOpen(false);
      toggle.focus();
    }
  });
  copy.addEventListener('click', async () => {
    const text = prompt.value;
    try {
      const result = await ctx.copyToClipboard(text);
      if (result === false) throw new Error('Copy unavailable');
      if (prompt.value === text) feedback.textContent = 'Prompt copied ✓';
    } catch {
      prompt.focus();
      prompt.select();
      feedback.textContent = 'Copy the selected text manually.';
    }
  });
  return [toggle, panel];
}

function skillCard(subject, topic, skill, sheets, ctx) {
  const heading = h('div', { class: 'jb-skill-header' }, [
    h('div', { class: 'jb-skill-labels' }, [
      h('span', { class: 'jb-code' }, [skill.code]),
      ...(sheets.length ? [] : [h('span', { class: 'jb-gap-pill' }, ['Coverage gap'])]),
    ]),
    h('h3', {}, [skill.description]),
  ]);
  return h('article', { class: sheets.length ? 'jb-skill' : 'jb-skill jb-gap' }, [
    heading,
    ...(sheets.length ? [h('ul', { class: 'jb-worksheets' }, sheets.map(worksheetCard))]
      : [h('p', { class: 'jb-empty-note' }, ['No linked worksheets yet.'])]),
    ...presetPanel(subject, topic, skill, ctx),
  ]);
}

function groupBy(items, key) {
  const groups = new Map();
  for (const item of items) {
    if (!groups.has(item[key])) groups.set(item[key], []);
    groups.get(item[key]).push(item);
  }
  return groups;
}

export function render(rootEl, data, ctx) {
  loadStyles();
  const { subjects = [], topics = [], skills = [], worksheets = [], meta = {} } = data || {};
  const topicsBySubject = groupBy(topics, 'subjectId');
  const skillsByTopic = groupBy(skills, 'topicId');
  const linked = new Map(skills.map(skill => [skill.id, []]));
  for (const sheet of worksheets) {
    for (const id of sheet.skillIds) linked.get(id)?.push(sheet);
  }

  const map = h('section', { class: 'jb-bridge' }, [
    h('header', { class: 'jb-heading' }, [
      h('h1', {}, ['Syllabus bridge']),
      h('p', {}, ['Subjects, topics and skills by ', author(meta.author)]),
    ]),
  ]);
  rootEl.replaceChildren(map);
  if (!subjects.length) {
    map.append(h('p', { class: 'jb-empty' }, ['The syllabus map is empty. Add a subject to the snapshot to get started.']));
    return;
  }
  const subjectPicker = h('select', {}, subjects.map(subject =>
    h('option', { value: subject.id }, [`${subject.name} · ${subject.curriculum}`])));
  const requestedId = new URLSearchParams(location.hash.split('?')[1]).get('subject');
  if (subjects.some(subject => subject.id === requestedId)) subjectPicker.value = requestedId;
  const levelPicker = h('select', {});
  const topicsList = h('div', { class: 'jb-topics' });
  const detail = h('div', { class: 'jb-detail' });
  const topicsPanel = h('section', { class: 'jb-topic-panel', 'aria-label': 'Choose a topic' }, [
    h('h2', {}, ['Topics']), topicsList,
  ]);
  map.append(
    h('div', { class: 'jb-filters' }, [field('Subject', subjectPicker), field('Level', levelPicker)]),
    h('div', { class: 'jb-columns' }, [topicsPanel, detail]),
  );

  let subjectTopics = [];
  let topicButtons = new Map();
  function coverage(topic) {
    const rows = skillsByTopic.get(topic.id) || [];
    return { rows, covered: rows.filter(skill => linked.get(skill.id).length > 0).length };
  }

  function showTopic(topic) {
    for (const [id, button] of topicButtons) button.setAttribute('aria-pressed', String(id === topic.id));
    const { rows, covered } = coverage(topic);
    const subject = subjects.find(entry => entry.id === subjectPicker.value);
    const count = `${covered} of ${rows.length} skills have worksheets`;
    const summary = h('header', { class: 'jb-topic-heading' }, [
      h('h2', {}, [topic.title]),
      h('div', { class: 'jb-coverage' }, [
        h('span', {}, [count]),
        h('progress', { value: covered, max: rows.length || 1, 'aria-label': count }),
      ]),
    ]);
    detail.replaceChildren(summary, ...(rows.length
      ? rows.map(skill => skillCard(subject, topic, skill, linked.get(skill.id), ctx))
      : [h('p', { class: 'jb-empty-note' }, ['No skills mapped to this topic yet.'])]));
  }

  function showLevel() {
    const rows = subjectTopics.filter(topic => topic.level === levelPicker.value)
      .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
    topicButtons = new Map(rows.map(topic => {
      const { rows: topicSkills, covered } = coverage(topic);
      const label = `${topic.title}, ${covered} of ${topicSkills.length} skills have worksheets`;
      const button = h('button', { class: 'jb-topic', type: 'button', 'aria-label': label }, [
        h('span', {}, [topic.title]),
        h('small', { 'aria-hidden': 'true' }, [`${covered}/${topicSkills.length}`]),
      ]);
      button.addEventListener('click', () => showTopic(topic));
      return [topic.id, button];
    }));
    topicsList.replaceChildren(...topicButtons.values());
    topicsPanel.hidden = !rows.length;
    if (rows.length) showTopic(rows[0]);
    else {
      detail.replaceChildren(h('p', { class: 'jb-empty' }, ['No topics are mapped to this subject yet.']));
    }
  }

  function showSubject() {
    subjectTopics = topicsBySubject.get(subjectPicker.value) || [];
    const levels = [...new Set(subjectTopics.map(topic => topic.level))];
    levelPicker.disabled = !levels.length;
    levelPicker.replaceChildren(...(levels.length ? levels.map(level => h('option', { value: level }, [level]))
      : [h('option', { value: '' }, ['No levels yet'])]));
    showLevel();
  }
  subjectPicker.addEventListener('change', showSubject);
  levelPicker.addEventListener('change', showLevel);
  showSubject();
}
