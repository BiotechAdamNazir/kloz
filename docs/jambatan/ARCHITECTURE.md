# Jambatan architecture and migration

A teacher can open a skill in Jambatan and find a worksheet that practises it. The snapshot stores the syllabus hierarchy and a link to each worksheet. Kloz owns the exercise behind the link, including its text, answer key and grading. A worksheet can practise several skills. A skill can have several worksheets or none.

## Existing tools

The inventory covers the tracked tree of `BiotechAdamNazir/kloz` at `389c18d`. At that revision, 18 source essays produce 36 hosted worksheet variants. Rak’s 24 catalogue items cover 18 local essays, two standalone English sets, two Google Docs and two entries in an external Claude artifact.

| Tool | Files and data | What the teacher or student does |
| --- | --- | --- |
| Kloz player | Root `index.html` resolves `#w=<id>` to `w/<id>.json`. It can also decode a compressed `#k=…` payload or read JSON embedded in a standalone HTML page. `P` mixes strings and gap indices, `A` lists accepted answers per gap, `B` is the word bank, `C` and `CL` describe word classes, and `N` can carry answer notes. | A student fills gaps, checks answers and can share a result. Browser storage holds the learner’s inputs. Hosted progress is keyed by sheet ID and `rev`, which the publisher derives from the answers and word bank. |
| Studio and publisher | `essays/<id>.json` holds title, language, level, genre, source, status, tokenised paragraphs, units and lesson spans. `studio/base-data.json` supplies category and label dictionaries. `worksheets.json` names the essay, variant ID, mode, gap selection and presentation settings. `publish.py` uses `studio/studio.html` to generate the player files and, on request, `studio/kloz-studio.html`. | A teacher selects an essay, adjusts gaps, previews a sheet and exports a link or file. `add.py` ingests essays or Studio exports, refreshes variants and updates catalogue entries. |
| Rak (the Kloz teacher shelf) | `rak/index.html` reads `catalog.json`. Its level dictionary has IDs, labels and ranks. Each item has a catalogue ID, title, language, level, status, source, dates and a map of links. The browser stores personal presets and use marks. | The teacher filters items, opens a student sheet or Studio, and prepares a request for a new sheet. The catalogue includes links to teaching material hosted elsewhere. |
| English cloze sets | `en/src/blog.json` and `en/src/article.json` hold player data and editorial notes. The companion `.txt` files hold the passages. `en/build.py` embeds selected JSON fields in copies of the root player and builds `en/index.html`, `en/blog.html` and `en/article.html`. | A student opens a standalone English worksheet. Rak already links both sets, so discovering the generated HTML again would count them twice. |
| Tayang (projector mode) | `tayang/build.py` joins `essays/<id>.json`, a `tayang/<id>.gaps.json` array of unit indices and the level dictionary. It embeds the resulting JSON in `tayang/template.html` to produce `tayang/<id>.html`. `make_mi_pedas.py` prepares the example’s essay and gap data. | A teacher projects an interactive cloze, runs individual or team scoring and can copy a `#HANTAR` result. Its score and game state belong to the browser session and its local storage. |
| Meja | The tracked tree contains no identifiable Meja implementation, export, or format specification. | The project names Meja for later integration. Its behavior and record structure require evidence from the owner. |
| Language Shelf | The tracked tree contains no separately identifiable implementation, export, or format specification under this name. Rak identifies itself as the Kloz shelf. | Confirm with the owner whether Language Shelf is a distinct tool or another name for Rak. A separate source would require its own mapping. |

Repository entry points and source formats are documented in [the Kloz README](../../README.md), [the English README](../../en/README.md), [the publisher](../../publish.py), [the catalogue sync](../../add.py) and [the projector builder](../../tayang/build.py).

## Mapping into the fixed contract

### Snapshot and syllabus

The author of the snapshot curates the syllabus. Existing language and level labels help find candidates. Together, a worksheet’s title, genre and word classes give insufficient evidence to assign a specific curriculum outcome.

| Jambatan field | Source or decision |
| --- | --- |
| `meta.version` | Use the Jambatan contract version `0.1`. Kloz’s player version and answer revision have separate meanings. |
| `meta.updatedAt` | Record the ISO timestamp of the snapshot update. Rak’s `updated` and `review` describe its catalogue maintenance dates. |
| `meta.source` | Identify the syllabus or sample source and the worksheet inputs, including the repository revision when importing. |
| `meta.author` | Credit the person or team responsible for the snapshot. This is the available attribution for subject, topic and skill records. The fixed contract gives individual author fields to worksheets only. |
| `subjects[].id`, `.name` | Assign a stable subject ID and a teacher-confirmed name (for example Bahasa Melayu). Use separate subject records when curricula differ. |
| `subjects[].curriculum`, `.language` | Match the programme and teaching language. Kloz `bm` and `en` map to `BM` and `EN`. Labels such as `kssm-2` and `igcse-0472` supply curriculum evidence. `asas` alone describes proficiency. Ask the teacher to resolve ambiguous levels such as `tahun-8`. |
| `topics[].id`, `.subjectId` | Assign a stable topic ID under the confirmed subject. `subjectId` references that subject’s existing ID. |
| `topics[].level`, `.title`, `.order` | Normalise the confirmed level (e.g. `kssm-2` to `Form 2`). Take the topic title and sequence from the teacher’s syllabus. Rak’s level rank orders levels, and an essay title names a resource. |
| `skills[].id`, `.topicId` | Assign a stable skill ID and reference the existing topic ID. |
| `skills[].code`, `.description` | Use an outcome code and description confirmed against the selected syllabus, or clearly identify a teacher-defined local code. Annotations such as `KT.sendi` can suggest relevant skills for review. |

IDs must be unique across the snapshot. A worksheet reaches a subject through its skill IDs, each skill’s topic and each topic’s subject. An empty skill list leaves that worksheet in the inventory pending alignment. Count distinct worksheet IDs when several skills in the same topic lead to the same worksheet.

### Worksheets

The v0.1 Kloz importer reads the teacher catalogue. It selects one worksheet for each entry with a student link. At the inspected revision that yields 20 candidates. The student link selects the variant the teacher already shares. Answer-key, Studio, external document and artifact links remain available in Rak.

| Jambatan field | Kloz mapping |
| --- | --- |
| `worksheets[].id` | Prefix the catalogue item ID with `kloz-`. Catalogue IDs can differ from the player’s worksheet ID. |
| `.title` | Copy `items[].title`. Studio refreshes it from the essay title. The English set’s corresponding display field is `t`. |
| `.type` | Use `kloz` for these linked cloze activities, including the standalone English sets. |
| `.skillIds` | Start with `[]`. A teacher inspects what the learner must do, then adds existing skill IDs. Student blanks, lesson-lens IDs and gap counts are insufficient evidence of syllabus coverage. |
| `.url` | Copy the complete `items[].links.student`, including its fragment. The English rows link directly to HTML. |
| `.status` | Map `draf` to `draft` and `disahkan` to `ready`. A teacher records `used` after actual use. Publication and browser-local progress alone do not establish classroom use. |
| `.createdAt` | Convert a valid `made` date to an ISO timestamp at midnight UTC. The source records a day, so the time is a formatting convention. Flag missing or invalid dates for review. |
| `.author` | Use an explicit author where available. Credit Claude when the source explicitly identifies it as the creator. Use `Author unrecorded` until the owner can supply missing attribution. A reviewer, publisher or repository owner may be a different person. |

For example, catalogue ID `bm-perihal-taman-eko-rimba` produces worksheet ID `kloz-bm-perihal-taman-eko-rimba`. Its student URL ends in `#w=taman-eko-rimba-fokus`. Reconstructing that URL from either the essay ID or the Jambatan ID would break the link. The answer-key variant ends in `#w=taman-eko-rimba-skema`. See [the catalogue](../../catalog.json) and [the worksheet definitions](../../worksheets.json).

### Data held by the existing tools

The contract carries worksheet discovery metadata. Essay units, lesson spans, prompts, answer alternatives, word banks, decoys, print settings and projector state continue to be interpreted by the tool at the worksheet URL. Personal presets, names, submissions and results stay outside the public snapshot. Kloz’s existing send-back text can contain a learner name. Jambatan’s `buildHantar` formats a new plain-text block for copying, independent of those historical records.

For Meja and Language Shelf, request the versioned source or a redacted export, the meaning of its fields and one owner-confirmed example. Apply the two tables above to **each** export, recording the actual source field, transformation or teacher decision for every destination field. Start with the subject, curriculum and language. Match levels, topic order and outcome codes before linking worksheets. Verify the original author, creation date, lifecycle status and a learner-accessible URL for each candidate. Keep unmatched fields and ambiguous records in the owner’s review notes until their meanings are established.

## Migration order

| Step | Action and check | Risk to resolve |
| --- | --- | --- |
| 1. Link the Kloz catalogue | Run the read-only importer and review its output alongside the existing snapshot. Match repeated imports on the stable prefixed ID to preserve reviewed skill links, authors and usage. Open one hosted student link and one English HTML link, compare both with Rak, and validate all IDs and references before publishing the snapshot. | Constructed URLs can lose the hash. Counting player files, key variants and catalogue items together inflates coverage. |
| 2. Review the rest of the Kloz family | Keep Studio and the player as the authoring and delivery paths. Link a Tayang session separately only if the teacher wants to offer it as a distinct activity. Review the four external catalogue entries for learner access and reuse rights before adding a link. | A shared Claude artifact can contain multiple items. An editable teacher document can have different access from a student worksheet. Some catalogue notes explicitly restrict copying published material. |
| 3. Align Language Shelf | Resolve its identity with the owner. If it is Rak, reconcile its items with the existing Kloz IDs. If it is separate, map a small export to the contract, review duplicates with the teacher, and verify the first mapped worksheet from a skill in Bridge. | Matching on title or on a shared URL alone can merge distinct exercises. Teacher-owned records may lack reliable creator credits. |
| 4. Integrate Meja | Inspect an owner-provided export and document one complete mapping. If it supplies syllabus records, reconcile their IDs and relationships first. If it supplies activities, reuse the learner-link review. Pilot one subject with the teacher before widening the import. | Unknown grain, permissions or editing behavior could cause duplicate syllabus records or expose personal work. Keep the original tool usable while checking the pilot. |

Each stage can be rolled back by restoring the previous Jambatan snapshot. The existing tool paths and their own deployment processes remain the recovery path for links already distributed to a class.

## Glossary

| Term | Meaning here |
| --- | --- |
| Snapshot | A dated copy of syllabus and worksheet metadata delivered with Jambatan. Editing a source catalogue takes effect after a snapshot refresh. |
| Curriculum | Programme under which a subject is taught. KSSR covers Malaysian primary school, KSSM secondary school, IGCSE an international secondary qualification, and HOMESCHOOL a teacher-defined homeschool programme. |
| Subject, level, topic | A subject identifies what is taught under a curriculum and language. A level is the learner stage (for example Form 2). A topic groups its learning outcomes at that level. |
| Skill | One learning outcome within a topic. Its code labels it for the teacher. Its stable ID connects it to worksheets. |
| Coverage gap | A skill with zero linked worksheets. One link establishes that a resource exists, irrespective of its approval status or a learner’s mastery. |
| Kloz gap and lens | A gap is a blank the learner fills. A lens marks a teaching feature in an essay, such as vocabulary or a connective. |
| Variant and skema | A variant is a playable configuration of one essay. A skema is the answer-key variant. |
| Provenance | The recorded source, responsible author and update time that help a teacher judge a snapshot. |
| `#HANTAR` | A marked plain-text block for sharing an activity result by copying it. |
