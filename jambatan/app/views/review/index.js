import { h } from '../../lib/dom.js';
import { importCatalog } from './import-catalog.js';
import { acceptedWorksheets, readDecisions } from './model.js';

const catalogueURL = new URL('../../../../catalog.json', import.meta.url);
const storagePrefix = 'jambatan:review:v1:' + catalogueURL.pathname + ':';
const button = (label, className, props = {}) => h('button', { type: 'button', className, ...props }, label);

function card(candidate, existing, getEntry, update) {
  const sheet = existing ?? candidate;
  const displayTitle = () => getEntry().title ?? sheet.title;
  const heading = h('h2', {}, displayTitle());
  const editor = h('input', { type: 'text', required: true, 'aria-label': 'Worksheet title' });
  const save = h('button', { type: 'submit', className: 'review-control' }, 'Save title');
  const cancel = button('Cancel', 'review-control');
  const restore = button('Restore original title', 'review-control');
  const edit = button('Edit title', 'review-control edit-title');
  const form = h('form', { className: 'title-form', hidden: true }, [
    h('label', {}, ['Worksheet title', editor]), h('div', { className: 'review-actions' }, [save, cancel, restore]),
  ]);
  function closeEditor() {
    form.hidden = true;
    edit.hidden = false;
    edit.focus();
  }
  edit.onclick = () => {
    editor.value = displayTitle();
    editor.setCustomValidity('');
    restore.hidden = !getEntry().title;
    edit.hidden = true;
    form.hidden = false;
    editor.focus();
    editor.select();
  };
  cancel.onclick = closeEditor;
  restore.onclick = () => {
    update({ title: undefined });
    closeEditor();
  };
  editor.oninput = () => editor.setCustomValidity('');
  form.onkeydown = event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeEditor();
    }
  };
  form.onsubmit = event => {
    event.preventDefault();
    const title = editor.value.trim();
    if (!title) {
      editor.setCustomValidity('Enter a title.');
      editor.reportValidity();
      return;
    }
    update({ title: title === sheet.title ? undefined : title });
    closeEditor();
  };

  const accept = button('Accept', 'review-control decide', { 'aria-pressed': false });
  const reject = button('Reject', 'review-control decide', { 'aria-pressed': false });
  function toggle(decision) {
    update({ decision: getEntry().decision === decision ? 'pending' : decision });
  }
  accept.onclick = () => toggle('accepted');
  reject.onclick = () => toggle('rejected');

  const item = h('article', { className: 'candidate-card' }, [
    h('div', { className: 'candidate-meta' }, [
      h('span', { className: 'status-tag' }, sheet.status),
      existing && h('span', {}, 'Already in snapshot'),
    ]),
    heading,
    h('p', { className: 'candidate-credit' }, [
      'By ', h('span', { className: 'person' }, sheet.author), ' · ',
      h('time', { dateTime: sheet.createdAt }, sheet.createdAt.slice(0, 10)),
    ]),
    h('a', { className: 'candidate-link', href: candidate.url, target: '_blank', rel: 'noopener' }, 'Open Kloz worksheet'),
    h('div', { className: 'review-actions' }, [accept, reject, edit]),
    form,
  ]);
  function refresh() {
    const { decision } = getEntry();
    heading.textContent = displayTitle();
    item.dataset.decision = decision;
    accept.setAttribute('aria-pressed', String(decision === 'accepted'));
    reject.setAttribute('aria-pressed', String(decision === 'rejected'));
    accept.textContent = decision === 'accepted' ? 'Accepted' : 'Accept';
    reject.textContent = decision === 'rejected' ? 'Rejected' : 'Reject';
  }
  return { item, refresh };
}

function showCandidates(root, snapshot, ctx, catalog) {
  const candidates = importCatalog(catalog);
  const known = new Map(snapshot.worksheets.map(sheet => [sheet.id, sheet]));
  let decisions = new Map();
  let storage;
  try { storage = window.localStorage; } catch { storage = null; }
  function syncFromStorage() {
    if (!storage) return;
    try { decisions = readDecisions(candidates, id => storage.getItem(storagePrefix + id)); }
    catch { storage = null; }
  }
  syncFromStorage();

  const count = h('p', { className: 'review-count', role: 'status' });
  const copy = button('Copy accepted JSON', 'primary-action');
  const feedback = h('p', { className: 'copy-feedback', role: 'status' });
  const preview = h('textarea', { readOnly: true, rows: 7, 'aria-label': 'Accepted worksheet JSON' });
  const details = h('details', { className: 'review-preview' }, [
    h('summary', {}, 'Preview JSON'), preview,
    h('p', {}, ['Merge these records into ', h('code', {}, 'worksheets'), ' in jambatan.json. Replace matching IDs and append new ones.']),
  ]);
  const grid = h('section', { className: 'candidate-grid', 'aria-label': 'Kloz candidates' });
  const cards = candidates.map(candidate => {
    const getEntry = () => decisions.get(candidate.id) ?? { decision: 'pending' };
    return card(candidate, known.get(candidate.id), getEntry, change => {
      syncFromStorage();
      const entry = { ...getEntry(), ...change };
      decisions.set(candidate.id, entry);
      if (storage) {
        try { storage.setItem(storagePrefix + candidate.id, JSON.stringify(entry)); }
        catch { storage = null; }
      }
      feedback.textContent = '';
      refresh();
    });
  });
  grid.append(...cards.map(({ item }) => item));

  const storageNote = h('p', { className: 'review-local' });
  function refresh() {
    const rows = acceptedWorksheets(candidates, snapshot.worksheets, decisions);
    const rejected = [...decisions.values()].filter(entry => entry.decision === 'rejected').length;
    count.textContent = (candidates.length - rows.length - rejected) + ' pending · ' + rows.length + ' accepted · ' + rejected + ' rejected';
    copy.disabled = !rows.length;
    preview.value = JSON.stringify(rows, null, 2);
    storageNote.textContent = storage ? 'Review choices are saved in this browser.' : 'Browser storage is unavailable. Copy your choices before leaving.';
    for (const row of cards) row.refresh();
  }
  if (storage && root.isConnected) {
    const controller = new AbortController();
    const { signal } = controller;
    window.addEventListener('hashchange', () => controller.abort(), { once: true, signal });
    window.addEventListener('storage', event => {
      if (event.storageArea !== storage || (event.key !== null && !event.key.startsWith(storagePrefix))) return;
      syncFromStorage();
      feedback.textContent = '';
      refresh();
    }, { signal });
  }
  copy.onclick = async () => {
    syncFromStorage();
    refresh();
    if (copy.disabled) return;
    const text = preview.value;
    try {
      if (await ctx.copyToClipboard(text) === false) throw new Error('Clipboard unavailable');
      if (preview.value === text) feedback.textContent = 'Accepted worksheets copied.';
    } catch {
      details.open = true;
      preview.focus();
      preview.select();
      feedback.textContent = 'Select and copy the JSON from the preview.';
    }
  };
  refresh();
  root.replaceChildren(
    h('h1', { className: 'page-title' }, 'Review Kloz imports'),
    h('p', { className: 'review-origin' }, [
      String(candidates.length), ' candidates from ', h('a', { href: catalogueURL.href }, 'the Kloz catalogue'),
      ' · Updated ', h('time', { dateTime: catalog.updated }, catalog.updated || 'date unavailable'),
    ]),
    h('div', { className: 'review-toolbar' }, [h('div', {}, [count, storageNote]), copy]),
    feedback, details,
    candidates.length ? grid : h('p', { className: 'empty-list' }, 'The catalogue has no worksheets eligible for import.'),
  );
}

export function render(rootEl, data, ctx) {
  const styles = new URL('./review.css', import.meta.url).href;
  if (!document.querySelector('link[data-review-styles]')) {
    document.head.append(h('link', { rel: 'stylesheet', href: styles, 'data-review-styles': '' }));
  }
  async function load() {
    rootEl.replaceChildren(h('p', { role: 'status' }, 'Reading the Kloz catalogue…'));
    try {
      const response = await fetch(catalogueURL);
      if (!response.ok) throw new Error('Catalogue unavailable');
      const catalog = await response.json();
      showCandidates(rootEl, data, ctx, catalog);
    } catch {
      rootEl.replaceChildren(
        h('h1', { className: 'page-title' }, 'Review Kloz imports'),
        h('p', { role: 'status' }, 'Could not load the Kloz catalogue. Check the connection and try again.'),
        button('Try again', 'primary-action', { onclick: load }),
      );
    }
  }
  load();
}
