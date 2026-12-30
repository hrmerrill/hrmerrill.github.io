---
name: tailor-resume
description: Tailor 1–2 page resumes from index.html for one or more job descriptions. Use when asked to tailor or target a resume to a job posting or JD.
---

Build a tailored resume for each job description below. If there are several, they are separated by `---` or given as several paths. Each is usually a role at the same employer.

$ARGUMENTS

Source of truth is `index.html` (full CV). Apply these rules to each JD independently:

1. **Never invent.** Every claim, metric, tool, and date must come from `index.html`. Reword freely; don't add facts. If a JD asks for something I lack, report it as a gap in the chat reply — never in a resume.
2. **Select.** Pull the JD's top 8–12 keywords and requirements. Keep the bullets that best prove them: ~4–6 for the current role, 2–4 for earlier roles, 0–2 for older ones. Keep every job title and date so the career progression stays visible. Use the `data-roles` tags as a starting hint only.
3. **Reframe.** Start each bullet with a strong verb and lead with impact or a metric. Use the JD's exact wording where it truthfully fits (helps ATS). One line per bullet where possible, two at most.
4. **Summary.** 2–3 lines aimed at this role, replacing the hero bio. Set `#hero-title` to the target job title when it's accurate.
5. **Skills.** One line per category, JD-relevant items first. Drop irrelevant ones.
6. **Other sections.** Include Service, Projects, and Publications only if they help this role, at most 2–3 items each. Otherwise collapse them into one line, e.g. "13 peer-reviewed publications, 12 patents". Always keep Education.
7. **Length.** 1 page for IC roles at or below senior; 2 pages for principal, staff, or lead roles. Never spill onto a third page. A "page" means the PDF Chrome prints using the `@page` rule in `style.css` (US Letter, 0.5in top/bottom and 0.55in left/right margins). Measure it, don't estimate: run `python3 -m http.server 8765` from the repo root, then `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --user-data-dir=$(mktemp -d) --no-pdf-header-footer --print-to-pdf=/tmp/r.pdf http://localhost:8765/private/<file>.html`, and count the pages (`grep -ao "/Count [0-9]*" /tmp/r.pdf`). Trim and re-measure until the page count fits. Then stop the server and delete `/tmp/r.pdf`.
8. **Several JDs: build a shared base first.** Before any per-role resume, write a base resume aimed at what the JDs have in common. Rules 2–7 apply, but with the requirements shared across the JDs: its summary should fit every role, and it stays within 2 pages. The base must be good enough to submit on its own (for an employer that takes one resume for several roles). It also fixes the canonical wording of every bullet, title, date, and metric.
9. **Per-role versions derive from the base.** The same recruiters may read every version, so they must not contradict each other. Each role resume may select, drop, and reorder base bullets, rewrite the summary and `#hero-title`, and reorder skills. It may add a bullet from `index.html` only if the base lacks one this JD needs; add that bullet to the base too, in the same wording, if it still fits in 2 pages. Never reword a base bullet in a role version.

Output: write one file per JD, `private/resume-<company>-<role>.html`, plus `private/resume-<company>-base.html` when there are several JDs (gitignored; never commit it). Build each file by copying `index.html` and then only deleting elements and editing text. The `@media print` rules in `style.css` depend on the exact markup, so never invent or simplify it. Keep the `<button class="entry-toggle|role-toggle" aria-expanded="true">` headers, `id`s, `data-roles`, and the original skills, publication, and education structure. Prefix the asset paths with `../`: `../style.css`, `../index.js`, and the existing font links. Keep the `<script src="../index.js">`; it fixes the PDF text order for ATS and adds the `?edit` phone placeholder. Delete the nav, tooltip, role switcher, footer, `.hero-actions`, and headshot. Give every `.entry-body-wrap` the `open` class and set `aria-expanded="true"` on every toggle. Set `<title>Hunter_Merrill_Resume_<Company></title>` so it becomes the default PDF filename. If there are several JDs, use `Hunter_Merrill_Resume_<Company>_<Role>` so the PDF filenames don't collide, and keep `Hunter_Merrill_Resume_<Company>` for the base.

Then reply in chat with:

- **Files:** list each file written. To print, serve from the **repo root**, not `private/`: serving `private/` breaks the `../style.css` and `../index.js` links, and the page prints unstyled. Tell me to run `python3 -m http.server 8000` from the repo root, open `http://localhost:8000/private/<file>.html?edit` for each file (type my phone number into the yellow placeholder), and press ⌘P → Save as PDF. Give the full URL for each file.
- **Gaps:** one table with a row for each requirement that any JD asks for and I lack (rule 1) and a column for each role, plus a Base column showing whether the base resume covers it. Mark each cell ✗ (gap), ~ (partial or adjacent evidence; name the evidence), or ✓. For a single JD, a plain list is fine.
- **Fit:** for several JDs, rank the roles by fit in one line each, citing the strongest evidence and the biggest gap.
