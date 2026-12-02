# Jambatan

In **Bridge**, choose **Bahasa Melayu → Std 4 → Urutan dalam cerita** to see the Kloz worksheets for sequencing a story. An orange gap marks a skill with no linked worksheet. Choose **Make new worksheet**, pick a type and copy the prompt to start writing one. Open **Worksheets** to browse the full list.

## Run locally

From the repository root, start any static file server that serves HTML, JavaScript modules and JSON. With Python 3, run this command.

```sh
python3 -m http.server 3000 --bind 127.0.0.1
```

Serve the repository root so the app can fetch its sibling `data/` folder and open relative worksheet links. The app runs directly in the browser with no build step. [Open Jambatan on this computer](http://127.0.0.1:3000/jambatan/app/) · [Open the standalone Bridge demo](http://127.0.0.1:3000/jambatan/app/views/bridge/demo.html)

## Validate the snapshot

From the repository root, run the validator and test suites with Node.js (tested with Node 24).

```sh
node jambatan/scripts/validate.mjs
node --test jambatan/scripts/validate.test.mjs jambatan/app/lib/*.test.mjs
```

The default validation target is `jambatan/data/jambatan.json`. The validator checks the record shapes, duplicate IDs and links between records. To check another complete snapshot before replacing the current one, pass its filename to `validate.mjs`.

## Add a worksheet

1. In `jambatan/data/jambatan.json`, find the topic under the intended subject and level. Read the descriptions under `skills` and choose the IDs for the skills the worksheet actually practises. [Open the snapshot](../../jambatan/data/jambatan.json)
2. Append one object to `worksheets`. Give it a new ID, the author's credit, the creation time with timezone and a working link. This example adds the answer-key version of a Kloz activity as a separate worksheet. Replace the illustrative byline and date with the worksheet's actual details.

   ```json
   {
     "id": "hari-sukan-sequence-review",
     "title": "Hari Sukan Sekolah — skema",
     "type": "kloz",
     "skillIds": ["bm-urutan"],
     "url": "../../#w=bm-cerita-hari-sukan-skema",
     "status": "draft",
     "createdAt": "2026-12-01T09:00:00+08:00",
     "author": "Example author"
   }
   ```

3. Use `draft` while preparing the sheet, `ready` when it is ready to teach, and `used` once used in a lesson. If an existing worksheet also fits a second skill, append the skill ID to that worksheet's `skillIds`. Relative URLs resolve from `jambatan/data/`.
4. Set `meta.updatedAt` to the time of this revision. Make sure `meta.source` identifies the material used and `meta.author` credits its editor. Keep the worksheet's own byline in `worksheets[].author`.
5. Run the validator, reload the app online, and check that the worksheet opens from its skill card. To share the update, publish the revised snapshot with the static site.

### Import existing Kloz material

The importer reads the repository's Kloz catalogue and prints an array of candidate worksheets. Capture it in a scratch file so you can review the output.

```sh
node jambatan/scripts/import-existing.mjs > /tmp/jambatan-candidates.json
```

Compare candidate IDs and links with the existing `worksheets` array. Review the credits, dates and status, then match each candidate to the relevant syllabus skills. Merge the chosen objects into `worksheets` and follow steps 4 and 5 above. Keep the complete snapshot as the file the app loads. The importer output contains only worksheet records.

## Install on Android

1. On your Android phone, open the published app in Chrome while online. [Open Jambatan on GitHub Pages](https://biotechadamnazir.github.io/kloz/jambatan/app/)
2. Wait for the subject cards to appear, then open **Bridge** and check the source and update time. Open Chrome's **⋮** menu and choose **Add to home screen → Install**. Some versions show **Install app** directly.
3. Launch **Jambatan** from its icon. To check offline access, turn on airplane mode and reopen Bridge. The saved snapshot should still list your topics and skills. Worksheets hosted on other sites may need an internet connection.

## Publish updates on GitHub Pages

This repository publishes the root of `main` using GitHub Pages' **Deploy from a branch** setting. When changes reach `main`, the existing Pages build publishes Kloz and Jambatan together. Check **Actions → pages build and deployment** for the deployment result.

The installation URL ends in `/kloz/jambatan/app/`. Keep `jambatan/app/` and `jambatan/data/` side by side in the published tree so that `../data/jambatan.json` loads under the repository's `/kloz/` prefix. To verify a release, open the app online, reload it, then follow the source link in the footer and compare the snapshot version and update time. [Published snapshot](https://biotechadamnazir.github.io/kloz/jambatan/data/jambatan.json)

The source bar dates the snapshot being displayed. To pick up a newly published revision, open the app online and reload. The contract covers data ownership, formats and retirement. The architecture guide maps existing tools and the migration sequence. [Contract](CONTRACT.md) · [Architecture guide](ARCHITECTURE.md)
