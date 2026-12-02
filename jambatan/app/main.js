import { navigate, readRoute, watchRoutes } from './router.js';

const SNAPSHOT = new URL('../data/jambatan.json', import.meta.url);
const main = document.getElementById('content');
const sourceBar = document.getElementById('source-bar');
const titles = { '/': 'Teaching overview', '/bridge': 'Syllabus bridge', '/worksheets': 'Worksheet library', '/review': 'Review Kloz imports' };
let snapshot;
let renderId = 0;
let relativeTime;
let routeStarted = false;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function icon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const graphic = document.createElementNS(ns, 'svg');
  graphic.setAttribute('class', 'icon');
  graphic.setAttribute('aria-hidden', 'true');
  const graphicRef = document.createElementNS(ns, 'use');
  graphicRef.setAttribute('href', './icons.svg#' + name);
  graphic.append(graphicRef);
  return graphic;
}

function action(text, href, style, glyph = 'arrow') {
  const link = el('a', style, text);
  link.href = href;
  link.append(icon(glyph));
  return link;
}

async function copyToClipboard(text) {
  if (navigator.clipboard?.writeText) {
    try { await navigator.clipboard.writeText(String(text)); return; }
    catch { /* An embedded browser can still allow the selection-based API. */ }
  }
  const previousFocus = document.activeElement;
  const field = el('textarea', 'clipboard-field');
  field.value = String(text);
  field.readOnly = true;
  document.body.append(field);
  try {
    field.select();
    if (!document.execCommand('copy')) throw new Error('Clipboard unavailable');
  } finally {
    field.remove();
    previousFocus?.focus({ preventScroll: true });
  }
}

const ctx = { navigate, copyToClipboard };

function renderSource() {
  sourceBar.replaceChildren();
  const dataLink = el('a', 'source-link');
  dataLink.href = SNAPSHOT.href;
  dataLink.append(icon('layers'), el('span', '', snapshot?.meta.source || 'jambatan/data/jambatan.json'));
  const source = el('div', 'source-info');
  source.append(el('strong', '', 'Data source'), dataLink);
  sourceBar.append(source);
  if (!snapshot) {
    sourceBar.append(el('span', 'source-facts', 'Snapshot unavailable · Author, date and version unavailable'));
    return;
  }
  const { author, updatedAt, version } = snapshot.meta;
  const facts = el('div', 'source-facts');
  const byline = el('span', 'credit');
  byline.append('Snapshot by ', el('span', 'person', author));
  const timestamp = el('time');
  timestamp.dateTime = updatedAt;
  timestamp.title = updatedAt;
  // The shell can also be previewed before the shared library is installed.
  const daysFromNow = Math.round((Date.parse(updatedAt) - Date.now()) / 86_400_000);
  timestamp.textContent = relativeTime ? relativeTime(updatedAt, 'en') : Number.isFinite(daysFromNow)
    ? new Intl.RelativeTimeFormat('en', { numeric: 'auto' }).format(daysFromNow, 'day') : 'unknown';
  const age = el('span', 'updated');
  age.append(icon('clock'), 'Updated ', timestamp);
  facts.append(byline, age, el('span', 'version', 'v' + version));
  sourceBar.append(facts);
}

function metric(label, number, glyph) {
  const group = el('div', 'stat');
  const symbol = el('span', 'stat-icon');
  symbol.append(icon(glyph));
  const content = el('div');
  content.append(el('strong', 'stat-value', number), el('span', 'stat-name', label));
  group.append(symbol, content);
  return group;
}

function subjectCard(subject, data) {
  const topics = data.topics.filter(topic => topic.subjectId === subject.id);
  const topicIds = new Set(topics.map(topic => topic.id));
  const skills = data.skills.filter(skill => topicIds.has(skill.topicId));
  const skillIds = new Set(skills.map(skill => skill.id));
  const sheets = data.worksheets.filter(sheet => sheet.skillIds.some(id => skillIds.has(id)));
  const link = el('a', 'subject-card');
  link.href = '#/bridge?subject=' + encodeURIComponent(subject.id);
  const header = el('div', 'card-header');
  const name = subject.name.toLowerCase();
  const glyph = /math|matematik/.test(name) ? 'math' : /scien|sains/.test(name) ? 'science'
    : subject.language === 'BM' ? 'book' : 'pen';
  const symbol = el('span', 'subject-icon');
  symbol.append(icon(glyph));
  const tags = el('span', 'card-tags');
  tags.append(el('span', 'curriculum-tag', subject.curriculum), el('span', 'lang-tag', subject.language));
  header.append(symbol, tags);
  const counts = el('dl', 'card-counts');
  for (const [label, value] of [['Topics', topics.length], ['Skills', skills.length], ['Worksheets', sheets.length]]) {
    const group = el('div');
    group.append(el('dt', '', label), el('dd', '', value));
    counts.append(group);
  }
  const footer = el('div', 'card-footer');
  const byline = el('span', 'credit');
  byline.append('Snapshot by ', el('span', 'person', data.meta.author));
  footer.append(byline, icon('arrow'));
  link.append(header, el('h3', '', subject.name), counts, footer);
  return link;
}

function home(root, data) {
  const hero = el('section', 'overview-hero');
  const copy = el('div', 'hero-copy');
  copy.append(el('h1', '', 'Teaching overview'),
    el('p', '', 'Connect syllabus skills to worksheets across your subjects.'),
    action('Open syllabus bridge', '#/bridge', 'primary-action'));
  const art = el('img', 'bridge-art');
  art.src = './bridge-illustration.webp';
  art.alt = '';
  art.width = 1220;
  art.height = 592;
  hero.append(art, copy);
  const stats = el('div', 'stats');
  stats.setAttribute('aria-label', 'Snapshot totals');
  stats.append(metric('Subjects', data.subjects.length, 'book'), metric('Topics', data.topics.length, 'topic'),
    metric('Skills', data.skills.length, 'skill'), metric('Worksheets', data.worksheets.length, 'sheets'));

  const section = el('section', 'subject-section');
  const heading = el('div', 'section-heading');
  heading.append(el('h2', '', 'Your subjects'), action('Worksheet library', '#/worksheets', 'text-action'));
  const cards = el('div', 'subject-list');
  cards.append(...data.subjects.map(subject => subjectCard(subject, data)));
  section.append(heading, cards);
  if (!data.subjects.length) section.append(el('p', 'empty-list', 'Add a subject to the snapshot to start mapping your syllabus.'));
  root.append(hero, stats, section);
}

function sheetUrl(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try {
    const url = new URL(raw, SNAPSHOT);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : null;
  } catch { return null; }
}

function worksheetCard(sheet) {
  const card = el('article', 'sheet-card');
  const info = el('div', 'sheet-info');
  const tags = el('div', 'sheet-tags');
  tags.append(el('span', 'type-tag', sheet.type), el('span', 'status-tag', sheet.status));
  const byline = el('div', 'credit');
  byline.append('By ', el('span', 'person', sheet.author));
  info.append(tags, el('h2', '', sheet.title), byline);
  const href = sheetUrl(sheet.url);
  card.append(info);
  if (href) {
    const open = action('Open worksheet', href, 'sheet-open', 'out');
    open.setAttribute('aria-label', 'Open ' + sheet.title);
    card.append(open);
  } else card.append(el('span', 'credit', 'Link unavailable'));
  return card;
}

function worksheets(root, data) {
  root.append(el('h1', 'page-title', 'Worksheet library'));
  const filters = el('div', 'library-filters');
  const searchLabel = el('label', 'search-box');
  const search = el('input');
  search.type = 'search';
  search.placeholder = 'Search worksheets';
  search.setAttribute('aria-label', 'Search worksheets by title or author');
  searchLabel.append(icon('search'), search);
  const statuses = el('select');
  statuses.setAttribute('aria-label', 'Filter by worksheet status');
  for (const [key, label] of [['', 'All statuses'], ['draft', 'Draft'], ['ready', 'Ready'], ['used', 'Used']]) {
    statuses.add(new Option(label, key));
  }
  filters.append(searchLabel, statuses);
  const results = el('p', 'result-count');
  results.setAttribute('role', 'status');
  const list = el('div', 'worksheet-list');
  function filter() {
    const term = search.value.trim().toLowerCase();
    const matches = data.worksheets.filter(sheet => (!statuses.value || sheet.status === statuses.value)
      && (sheet.title + ' ' + sheet.author).toLowerCase().includes(term));
    results.textContent = matches.length + (matches.length === 1 ? ' worksheet' : ' worksheets');
    list.replaceChildren(...matches.map(worksheetCard));
    if (!matches.length) list.append(el('p', 'empty-list', data.worksheets.length
      ? 'No matches. Try another title, author, or status.' : 'Add a worksheet to the snapshot to see it here.'));
  }
  search.addEventListener('input', filter);
  statuses.addEventListener('change', filter);
  filter();
  root.append(filters, results, list);
}

function message(root, title, description, control) {
  const box = el('section', 'message');
  const symbol = el('span', 'subject-icon');
  symbol.append(icon('layers'));
  box.append(symbol, el('h1', 'page-title', title), el('p', '', description));
  if (control) box.append(control);
  root.append(box);
}

async function showRoute({ path }) {
  const id = ++renderId;
  const root = el('div', 'route-view');
  document.title = (titles[path] || 'Page unavailable') + ' · Jambatan';
  document.querySelectorAll('[data-nav]').forEach(a => {
    if (a.dataset.nav === path) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  main.replaceChildren(root);
  main.setAttribute('aria-busy', 'true');
  if (routeStarted) { main.focus({ preventScroll: true }); window.scrollTo(0, 0); }
  routeStarted = true;

  if (!snapshot) {
    const retry = el('button', 'primary-action', 'Try again');
    retry.type = 'button';
    retry.addEventListener('click', async () => {
      retry.disabled = true;
      await loadSnapshot();
      renderSource();
      showRoute(readRoute());
    });
    message(root, 'Your syllabus is unavailable', 'Jambatan reads its syllabus from jambatan/data/jambatan.json. Check that the file is available, then try again.', retry);
  } else if (path === '/') home(root, snapshot);
  else if (path === '/worksheets') worksheets(root, snapshot);
  else if (path === '/bridge' || path === '/review') {
    root.append(el('p', '', 'Opening ' + titles[path].toLowerCase() + '…'));
    try {
      const view = path === '/bridge' ? await import('./views/bridge/index.js') : await import('./views/review/index.js');
      if (id !== renderId) return;
      root.replaceChildren();
      view.render(root, snapshot, ctx);
    } catch {
      if (id !== renderId) return;
      root.replaceChildren();
      message(root, titles[path] + ' unavailable', 'This view could not be opened. You can still explore the worksheet library.',
        action('View worksheets', '#/worksheets', 'primary-action'));
    }
  } else {
    message(root, 'Page unavailable', 'Return to your teaching overview to explore the syllabus.', action('Go home', '#/', 'primary-action'));
  }
  main.setAttribute('aria-busy', 'false');
}

async function loadSnapshot() {
  try {
    const response = await fetch(SNAPSHOT);
    if (!response.ok) throw new Error('Snapshot unavailable');
    const data = await response.json();
    if (!data?.meta || !['subjects', 'topics', 'skills', 'worksheets'].every(key => Array.isArray(data[key]))) {
      throw new Error('Incomplete snapshot');
    }
    snapshot = data;
  } catch { snapshot = undefined; }
}

document.querySelector('.skip').addEventListener('click', event => {
  event.preventDefault();
  main.focus();
});
await Promise.all([
  loadSnapshot(),
  import('./lib/time.js').then(module => { relativeTime = module.relativeTime; }).catch(() => {})
]);
renderSource();
watchRoutes(showRoute);
document.addEventListener('visibilitychange', () => { if (!document.hidden) renderSource(); });
if ('serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.register('./service-worker.js').catch(error => console.warn('Offline setup failed:', error));
}
