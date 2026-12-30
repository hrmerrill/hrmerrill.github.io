---
description: Tailor a 1–2 page resume from index.html for a specific job description
---

Build a tailored resume for this job description:

${input:jd:Paste the job description (or a path to it)}

Source of truth is `index.html` (full CV). Rules:

1. **Never invent.** Every claim, metric, tool, and date must come from `index.html`. Reword freely; don't add facts. If the JD asks for something I lack, list it as a gap at the end of your chat reply — not in the resume.
2. **Select.** Pull the JD's top 8–12 keywords and requirements. Keep the bullets that best prove them: ~4–6 for the current role, 2–4 for earlier roles, 0–2 for older ones. Keep every job title and date so the career progression stays visible. Use the `data-roles` tags as a starting hint only.
3. **Reframe.** Start each bullet with a strong verb and lead with impact or a metric. Use the JD's exact wording where it truthfully fits (helps ATS). One line per bullet where possible, two at most.
4. **Summary.** 2–3 lines aimed at this role, replacing the hero bio. Set `#hero-title` to the target job title when it's accurate.
5. **Skills.** One line per category, JD-relevant items first. Drop irrelevant ones.
6. **Other sections.** Include Service, Projects, and Publications only if they help this role, at most 2–3 items each. Otherwise collapse them into one line, e.g. "13 peer-reviewed publications, 12 patents". Always keep Education.
7. **Length.** 1 page for IC roles at or below senior; 2 pages for principal, staff, or lead roles. Never spill onto a third page.

Output: write `private/resume-<company>-<role>.html` (gitignored; never commit it). Reuse the markup and classes from `index.html` and link `../style.css`, whose `@media print` rules produce the resume layout. Omit the nav, tooltip, role switcher, footer, `<script>`, and headshot. Give every `.entry-body-wrap` the `open` class. Set `<title>Hunter_Merrill_Resume_<Company></title>` so it becomes the default PDF filename.

Then tell me to open the file and press ⌘P → Save as PDF, and list the gaps from rule 1.
