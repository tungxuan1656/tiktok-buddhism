---
name: new-episode
description: >-
  Create a new Buddhist slide episode end-to-end from a prompt, tagged
  Markdown brief, or tagged .txt file under sources/ (for example
  /new-episode @sources/kinh-tri-an/01-hai-hang-nguoi-khong-the-tra-on-du.txt)
  through ready_for_review. Use when the user asks to start a new episode.
---

# Create a New Episode

Execute the full episode production workflow using the repository's guidelines and scripts. Do not skip verification gates or ask the user to approve intermediate steps unless required by editorial policy.

## 1. Read Required Guidelines

If not already read in the current session, read these before drafting or generating images:

- `docs/workflow.md`
- `docs/editorial.md`
- `docs/visual-style.md`
- `characters/README.md`
- `templates/README.md`
- `.agents/skills/title-hook/SKILL.md`
- `docs/image-api.md` (or `.agents/skills/use-agy-image-generator/SKILL.md` if the user explicitly invoked `/skill:use-agy-image-generator`)

Use the template, the current style reference, and the source and character assets relevant to this episode. Do not load stacks of past episodes or inspect CLI internals unless a specific question or failure requires it.

## 2. Lock Down the Brief and Sources

1. Capture the user's content from the prompt after `/new-episode`, a tagged `.txt` file under `sources/`, or the content section of a tagged Markdown brief (see [brief-template.md](./references/brief-template.md)). Save it verbatim in `request` for Telegram, excluding production instructions. Do not silently correct wording, spelling, or punctuation. Ask before changing the text unless the user has already authorized the correction; update `request` before locking.
2. Classify the episode mode as `original`, `adaptation`, or `verbatim` per `docs/editorial.md`.
3. **Set the source**: if the user tagged a `.txt` file under `sources/`, read that exact file (and check its sibling `README.md` row for any editorial notes/speaker notes); otherwise if the supplied text is complete and clear, use it as-is, label it user-provided, and do not reopen the local corpus or search the web. Ask before drafting if text is missing, quotation or attribution is unclear, or an anomaly could change the meaning. Consult external sources only if the user requests verification; follow `docs/editorial.md` and do not claim an edition was verified unless it was checked.
4. If keeping verbatim wording readable exceeds the 35-slide maximum (including cover/closing), ask how to split across episodes rather than shrinking text or cutting quotes.

## 3. Allocate Code and Prepare Script

1. Choose the episode `title` (<= 90 characters) and cover slide copy using `.agents/skills/title-hook/SKILL.md` grounded in the scripture (`quote`) text (or brief and `evidence` for `original`/`adaptation` episodes without `quote`), honoring any exact title or cover wording specified by the user. Then allocate the next episode directory via script (never invent a code, pre-assign codes in `sources/`, or print the episode code onto slides).
   - When the input is a `.txt` file under `sources/`, allocate directly from that file so `title`, verbatim `request`, and `source.repo_source` are populated cleanly:
     ```bash
     node scripts/episode-tools.mjs new --source-file sources/<source-dir>/<file>.txt --title "<Finalized Title>"
     ```
     *(Omit `--title` if the first line of the file is already the best plain title.)*
   - Otherwise, allocate with inline title and content:
     ```bash
     node scripts/episode-tools.mjs new "Episode Title" "User-provided content"
     ```
2. Search `characters/` for matching characters (read both JSON metadata and reference images; pick the highest version number with `user_approved`, otherwise `generated`; never use `retired`).
3. Write all slides directly into `episodes/Tn/artifact/episode.json` following `templates/episode.json`; do not repeat the full script in chat. Break lines or slides at natural points for readability before locking, without changing source wording or punctuation:
   - `verbatim`: save the verbatim scripture text (`quote` slides only) in `episodes/Tn/source.txt` and align segments accurately, while keeping the full verbatim user input (original title, source citation, hashtags, scripture, and `LỜI BÀN` if present) in `request`. When created with `--source-file`, keep `source.repo_source` alongside `"file": "source.txt"` in `episode.source`.
   - `original` / `adaptation`: state grounding or mark agent-proposed illustration in `evidence`.
   - `text`: include only reader-facing copy (no episode codes, workflow statuses, or meta-notes).
   - Cover, commentary & closing slides: put only the finalized question, lead-in, or plain title from `title-hook` on the opening `cover` slide; do not print `"Trích sách..."` or source citations onto the cover or closing image by default (source citations stay in the TikTok description). When the source includes a `LỜI BÀN` section, do **not** draw commentary slides unless explicitly requested; instead copy `references/closing-commentary.jpg` into `episodes/Tn/references/closing-commentary.jpg` and append one final `role: "closing"` slide with `"text": "Xem thêm lời bàn bên dưới"`, `"static_image": "references/closing-commentary.jpg"`, `"scene_type": "concept"`, and `"characters": []`. When the source has **no** `LỜI BÀN`, end directly on the final `quote` slide (do not attach the static closing image or add `"Hết"`).
4. If a new character is needed, after writing all 1–35 slides in `draft` status, place a prompt file inside `episodes/Tn/` and generate a text-free character reference. If the user explicitly invoked `/skill:use-agy-image-generator`, follow `.agents/skills/use-agy-image-generator/SKILL.md` (`--prepare-character` → `image-generator` → `--import ... --import-token ...`) instead of calling the local API; otherwise generate per `docs/image-api.md`:
   ```bash
   node scripts/draw-image.mjs --character episodes/Tn ID/v1 episodes/Tn/character-prompt.txt [REF ...]
   ```
   Inspect the compressed JPEG, save `character.json` and the reference image as `generated` in `characters/`, and pin the snapshot under `episodes/Tn/references/`.

## 4. Validate and Lock Script

Run sequentially (no user script approval needed beforehand):

```bash
node scripts/episode-tools.mjs validate episodes/Tn
node scripts/episode-tools.mjs lock episodes/Tn
```

## 5. Draw and Visually Verify Each Slide

1. Run `node scripts/episode-tools.mjs handoff episodes/Tn` to get the next slide/action. Follow the lookahead loop in `docs/workflow.md`; reuse the current review JPEG when available.
2. To draw or repair the first unfinished slide:
   ```bash
   node scripts/draw-image.mjs --slide episodes/Tn N
   ```
   - When handoff returns `lookahead: M`, start `node scripts/draw-image.mjs --lookahead episodes/Tn M` in the background. Review the current JPEG while it runs. Wait for that one request before sending another; if the current slide is rejected, keep the prefetched JPEG and repair the current slide first. Fall back to sequential drawing if the terminal cannot track the background command.
   - Never call the image API directly, retry automatically, or switch model/provider. On API errors, stop the episode, preserve recovery files, and report per `docs/image-api.md`. If the user explicitly invoked `/skill:use-agy-image-generator`, use AGY's `image-generator` per `.agents/skills/use-agy-image-generator/SKILL.md` instead of `scripts/draw-image.mjs`.
3. Open the **compressed JPEG** (`episodes/Tn/drafts/.../image.jpg`, or `episodes/Tn/references/closing-commentary.jpg` when `handoff` returns `next: "review"` with `page.static_image: true`), zooming in if needed, and verify every line, character, diacritic, and punctuation mark against `slides[N-1].text`. Also check soft rounded sans-serif lettering in dark brown `#4B2F1E`, clean off-white paper background, layout balance, and character consistency per `docs/visual-style.md`.
4. Record the outcome once, immediately before moving to the next slide. Keep per-slide results in the check or reject record, not in `notes.md`:
   - Pass (drawn slide or pinned `static_image` closing slide):
     ```bash
     node scripts/export-slide.mjs --checked episodes/Tn drafts/NNN-aK/image.jpg "visual check note for text, layout, and character"
     # For a pinned static closing slide (no API/image-generator draw needed):
     node scripts/export-slide.mjs --checked episodes/Tn references/closing-commentary.jpg "static closing slide verified"
     ```
   - Fail (max 3 visual drafts per identical slide content; never edit `episode.json` to accommodate a model error):
     ```bash
     node scripts/episode-tools.mjs reject episodes/Tn drafts/NNN-aK/image.jpg --note "specific visual defect description"
     ```
5. Give a short progress update every 5–10 newly verified slides, or report promptly if blocked.

## 6. Finalize and Hand Off

1. When `handoff` returns `next: "finalize"`, run:
   ```bash
   node scripts/episode-tools.mjs finalize episodes/Tn
   ```
2. If the episode came from a file in `sources/` (`source.repo_source`), update the matching row in `sources/<source-dir>/README.md` with the allocated `Tn` code and `ready_for_review` status, and update the progress count in `sources/<source-dir>/README.md` and `sources/README.md`.
3. Report the episode directory path (`episodes/Tn`), title, and verified slide count (`ready_for_review`) to the user. If comparable log metrics are already available, use the T36 baseline in `docs/workflow.md`; do not delay handoff to collect metrics.
4. Never call Telegram directly, publish posts, or mark `published` without explicit user confirmation.
