# Submission checklist (section 5: one doc, seven parts, in this order, all required)

**Hard deadline:** 2026-12-05 04:03:39 UTC (= 09:33 IST, Sat 5 Dec). The server stops accepting submissions at that time.
**Internal deadline:** first full submission by **2026-12-04 23:00 UTC (T+43h)**. You can resubmit as many times as you like before the hard deadline, and the latest submission is the one that counts. So submit early and replace it later.
Started 2026-12-03 04:03:39 UTC. Times below are T+hours from that start.

| # | Part | What it needs | Owner | Draft by | Final by |
|---|------|---------------|-------|----------|----------|
| 1 | Live link | Public URL, no sign-in, works on a normal laptop. Use the same URL as `live_url`. | AI + candidate | T+12 (skeleton deployed) | T+43 |
| 2 | Repo | Public GitHub repo with a README (how to run, data sources, licences). Use the same URL as `repo_url`. No secrets or access key in the repo or its history. | AI + candidate | T+2 (create it public on day 1) | T+43 |
| 3 | One-pager | Four headings, exactly these: **(a)** What you understood **(b)** What you did, and why **(c)** Technical decisions, and why: stack, how allowed space is computed, where site data comes from, how it stays smooth **(d)** What's still wrong, and what you'd do next. Keep it to one page, specific and short. | Candidate (AI drafts) | T+38 | T+43 |
| 4 | Transcripts | 2–3 raw, unedited links to the **first** sessions: the one where the MCP was connected and the assignment started, then the research and planning sessions. Do not include coding sessions. Above the links, a short note: what the AI missed, how you knew, what made you catch it, how you researched it. | Candidate | Log "AI misses" from now on | T+43 |
| 5 | Your setup | Six short answers with real tools and numbers: (1) daily tools/models/agents and what each is for (2) how you run them: parallel sessions, rules, skills, MCP, automations (3) monthly token or money spend (4) most ambitious AI-built thing, with a link and where the AI broke (5) how you get up to speed on an unseen codebase or domain (6) experience with 3D, vision, diffusion, local/OSS models | **Candidate only** | T+30 | T+43 |
| 6 | Best project | One link to the most complete end-to-end project, plus which parts were yours. | **Candidate only** | T+30 | T+43 |
| 7 | About you | Short intro, links (résumé, LinkedIn, GitHub, portfolio), other projects, optional note. The résumé link must be public and the same as `resume_url`. | **Candidate only** | T+30 | T+43 |

## Doc hosting
- One doc (Google Doc with "Anyone with the link: Viewer", Notion public page, or a public GitHub markdown/Pages URL). The server opens `doc_url`, `live_url`, `repo_url` and `resume_url`, and rejects any link that needs a sign-in or doesn't exist.
- Test every link in a private/incognito window before you submit.

## `submit_application` fields (all values must come from the candidate)
- [ ] full_name: Damarugendra M (confirm the spelling)
- [ ] email: damaru@gmail.com (must match the start email)
- [ ] access_key: the candidate pastes it at submit time. Never commit it.
- [ ] phone / WhatsApp with country code
- [ ] current_city
- [ ] bangalore_hybrid: Yes / Yes, would relocate / No
- [ ] linkedin_url, github_url
- [ ] doc_url, live_url, repo_url, resume_url
- [ ] optional: portfolio_url, x_handle, project_links, note
- [ ] Save the receipt ID, then run `check_submission`

## Transcript hygiene (part 4 is judged on "working with AI")
- Keep the current session (MCP connected, clock started) exportable. Don't delete or edit it.
- Keep research/planning in separate sessions from coding, so the 2–3 links are clean.
- Keep a running list in `guide/ai-misses.md` (or similar) of AI errors you caught, with the evidence. That list becomes the note above the links.
- Redact the access key if it appears in a transcript. Check before sharing.
