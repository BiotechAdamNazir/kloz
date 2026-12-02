# Jambatan v0.1 contract

**Jambatan v0.1 is a snapshot.** A tuition teacher uses it to see which syllabus skills have worksheets and choose a skill to write for next. The reviewed JSON served with the app is the source of truth. [Snapshot](../../jambatan/data/jambatan.json)

## Scope and limits

| Teacher action | What v0.1 does | Limit |
| --- | --- | --- |
| Plan a lesson | Browse by subject, level and topic. See each skill's linked worksheets. | A gap means the snapshot has zero worksheets mapped to that skill. Assessing a learner's mastery takes a separate activity. |
| Make a new worksheet | Copy a prompt containing the selected skill and worksheet type. | Writing the exercise, reviewing it and choosing where to host it happen outside the app. |
| Use existing material | Open a linked worksheet in its original tool. | Full integration of Meja, Language Shelf and Kloz is future work. |
| Review Kloz imports | Accept, reject or retitle catalogue candidates and copy the accepted worksheet array. | Choices are local to the browser. Merge exported rows by ID into the snapshot to publish them. |
| Update the map | Edit the JSON, or run the importer and merge reviewed rows into the JSON. Validate and serve or publish the new snapshot. | Source edits, browser selections and copying a prompt do not write back to the snapshot. |
| Work offline | Reopen the cached app and snapshot after an online visit on a supported browser. | Linked worksheets and other sites have their own offline requirements. |

A live version would need a writable, authoritative source, a way to deliver each accepted update to other clients, and rules for concurrent edits and offline changes. In v0.1, `meta.updatedAt` records when the snapshot was revised.

## Data ownership and attribution

The maintaining teacher owns the syllabus map, the decision to link a worksheet to a skill, and the worksheet's review status. A worksheet may belong to another author. Linking it credits that person and keeps their original document as the content source. Keep student names, scores and answers out of the repository.

Every screen identifies `meta.source`, `meta.updatedAt` and the version. Subjects, topics and skills carry the snapshot editor's credit from `meta.author`. Worksheet cards carry the individual `worksheets[].author` credit. Mark the author as unknown when a source lacks a byline.

## Snapshot contract

A complete snapshot with one entry in each collection follows. IDs link the collections, so titles and skill codes can change independently.

```json
{
  "meta": {
    "version": "0.1",
    "updatedAt": "2026-12-01T08:00:00+08:00",
    "source": "Illustrative Form 1 reading map",
    "author": "Example map editor"
  },
  "subjects": [
    { "id": "english-f1", "name": "English", "curriculum": "KSSM", "language": "EN" }
  ],
  "topics": [
    { "id": "reading-detail", "subjectId": "english-f1", "level": "Form 1", "title": "Reading for detail", "order": 1 }
  ],
  "skills": [
    { "id": "find-detail", "topicId": "reading-detail", "code": "READ.1", "description": "Find a detail that supports the main idea." }
  ],
  "worksheets": [
    {
      "id": "market-day-reading",
      "title": "Market day",
      "type": "comprehension",
      "skillIds": ["find-detail"],
      "url": "https://example.org/worksheets/market-day",
      "status": "draft",
      "createdAt": "2026-11-30T16:00:00Z",
      "author": "Example worksheet author"
    }
  ]
}
```

| Field | Contract |
| --- | --- |
| `meta` | `version` is `"0.1"`. `updatedAt` is an ISO timestamp with a timezone. `source` identifies the origin of the snapshot. `author` identifies its editor. |
| `subjects[]` | `id` and `name` are strings. `curriculum` is `KSSR`, `KSSM`, `IGCSE` or `HOMESCHOOL`. `language` is `BM` or `EN`. Maths and Science can be subjects taught in either language. |
| `topics[]` | `subjectId` refers to a subject ID. `level` is a label such as `Std 6` or `Form 1`. `title` names the topic. `order` is an integer used to sort it. |
| `skills[]` | `topicId` refers to a topic ID. `code` is a readable curriculum or teacher reference. `description` describes what the learner should be able to do. |
| `worksheets[]` | `title` names the activity. `type` is `kloz`, `comprehension`, `practice` or `other`. `skillIds` lists zero or more distinct skill IDs. `url` is an HTTP(S) URL or a path relative to the snapshot. `status` is `draft`, `ready` or `used`. `createdAt` is an ISO timestamp with a timezone. `author` credits the worksheet. |

All four collections are arrays. Each record has a globally unique string `id`. Reuse a worksheet across skills by adding skill IDs to its one record. An imported worksheet can have an empty `skillIds` array until the teacher maps it. The validator checks the shape and the references. [JSON Schema](../../jambatan/data/schema.json)

## Module contract

| Interface | Behaviour |
| --- | --- |
| Each view exports `render(rootEl, data, ctx) → void` | Render the supplied snapshot into the mount element `rootEl`. |
| `ctx = { navigate(route), copyToClipboard(text) }` | The shell supplies both functions. It handles `#/`, `#/bridge`, `#/worksheets` and `#/review`. The Bridge invokes the clipboard function when the teacher taps **Copy prompt**. |
| `lib/hantar.js` exports `buildHantar({ aktiviti, masa, status, answers }) → string` | `answers` is an ordered array of `{ label, value }` entries. Each entry occupies one output line. Embedded line breaks are sanitised. |
| `lib/hantar.js` exports `renderHantarButton(rootEl, getPayload, ctx)` | Mount the copy button and obtain the current payload when the user taps it. |

For example, an activity named `Pecahan` with one answer produces this block.

```text
#HANTAR v1
AKTIVITI: Pecahan
MASA: 10 minit
STATUS: Selesai
1: 12
#TAMAT
```

## Folder ownership

| Task | Files it owns |
| --- | --- |
| A | `docs/jambatan/ARCHITECTURE.md` |
| B | `jambatan/data/` and `jambatan/scripts/` |
| C | Shell, home, worksheet list, router, styles, manifest, icons and service worker in `jambatan/app/` |
| D | `jambatan/app/views/bridge/`, including its standalone demo |
| E | `docs/jambatan/CONTRACT.md` and `docs/jambatan/README.md` |
| F | Shared modules and their tests in `jambatan/app/lib/` |

Keep each change within its task's paths. C consumes the interfaces exposed by D and F. Existing tools remain outside these task boundaries.

## End of life

The maintaining teacher decides whether to retire the app after 30 consecutive days without use or when a successor takes over. The teacher can confirm disuse directly. No usage tracking is required. If the teacher retires it, the repository maintainer archives the `jambatan/` folder with its last reviewed snapshot and records the retirement date, reason and successor location (if any) in these docs. Preserve the worksheet URLs so the archived map can still identify the original activities.
