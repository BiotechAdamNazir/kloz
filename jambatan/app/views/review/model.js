const decisionStates = new Set(['pending', 'accepted', 'rejected']);

function editedTitle(title) {
  return typeof title === 'string' ? title.trim() : '';
}

export function readDecisions(candidates, readValue) {
  const decisions = new Map();
  for (const { id } of candidates) {
    const raw = readValue(id);
    if (raw == null) continue;
    let entry;
    try {
      entry = JSON.parse(raw);
    } catch {
      continue;
    }
    if (!decisionStates.has(entry?.decision)) continue;
    const title = editedTitle(entry.title);
    decisions.set(id, title ? { decision: entry.decision, title } : { decision: entry.decision });
  }
  return decisions;
}

export function acceptedWorksheets(candidates, snapshotWorksheets, decisions) {
  const existing = new Map(snapshotWorksheets.map(sheet => [sheet.id, sheet]));
  const accepted = [];
  for (const candidate of candidates) {
    const entry = decisions.get(candidate.id);
    if (entry?.decision !== 'accepted') continue;
    // Preserve teacher-reviewed fields when the source catalogue is imported again.
    const sheet = existing.get(candidate.id) ?? candidate;
    accepted.push({ ...sheet, title: editedTitle(entry.title) || sheet.title, skillIds: [...sheet.skillIds] });
  }
  return accepted;
}
