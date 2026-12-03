# General Machines: Founding Team Engineer, Generalist

## Clock

- Started: 2026-12-03T04:03:39.685Z (UTC)
- Deadline: 2026-12-05T04:03:39.685Z (UTC), 48 hours. Cannot be paused, reset or restarted.
- Candidate: Damarugendra M, damaru@gmail.com (submit with this same email)
- Access key: returned once at start, also the 32-character code in the personal PDF link. Not recorded here; keep it private and out of commits. Every later call needs it with the email.
- Brief PDF: personal link in the candidate's PDF (contains the access key; not copied here)

## About the company and role

General Machines is an applied AI research lab building open datasets, evals and small models for AI agents. First release: CartTrace-100k (101,416 journeys of an AI shopping agent through checkout and payment). Works closely with Silicon Bricks (real estate software, plot to building).

Role: Founding Team Engineer, Generalist. Part entrepreneur-in-residence, part builder. AI-native, fast to get up to speed, owns projects end to end, founding-team intensity.

## 1. Constraints

- Time: 48 hours from start.
- Tools: anything, as long as the result runs in a browser.
- Questions: not answered. Make a call and write it down.
- Submit: one doc via `submit_application`. Doc and every link viewable by anyone with the link. No email.
- Location: Bangalore / hybrid. Unpaid.

## 2. The problem

A real estate developer in Bangkok owns a plot and wants to know what can be built on it: how big, how tall, what it might look like. Rules vary by zone, spread across separate documents, often only in Thai. No architecture or Thai building-law knowledge assumed.

## 3. What to build

A browser tool. Given a plot, its location or zone, the road it faces, and a building type (e.g. condo):
- Output: applicable rules (floor area ratio, open space, setbacks, height), the buildable envelope, and at least two fitting concept designs, each with a pass/fail checklist. 3D.
- Scope: one Bangkok zone, done properly.
- Must have:
  - Any plot shape, drawn on a map.
  - Accurate: envelope follows the real plot outline, each rule visibly changes it, floor areas add up.
  - Real site: plot sits in 3D among actual surrounding buildings and roads.
  - Live: changing plot, road or building type updates everything with no reload.
  - Finished: runs smoothly on a normal laptop, client-presentable.

## 4. How it is judged

- Thinking: research depth in an unseen domain; calls made where unclear.
- Working with AI: how AI is used from the first session.
- Execution: accurate, real site, live, finished. Will be stress-tested.
- Decisions and writing: clear, specific reasons, few words.

## 5. What to submit (one doc, seven parts, in order, all required)

1. Live link: the tool, open to anyone.
2. Repo: the code (must be public).
3. One-pager with four headings: (a) What you understood. (b) What you did, and why. (c) Technical decisions, and why: stack, how allowed space is computed, where site data comes from, how it stays smooth. (d) What's still wrong, and what you'd do next.
4. Transcripts: two or three raw, unedited links to first AI sessions, starting with the session where the MCP server was connected and the assignment started, through research and planning (not coding sessions). Above the links, a short note: what the AI missed, how you knew, what made you catch it, how you researched it.
5. Your setup: six short answers with real tools and numbers: (1) tools/models/agents daily and for what; (2) how run (parallel sessions, rules, skills, MCP, automations); (3) monthly token or money spend; (4) most ambitious AI-built thing, with link, and where AI broke; (5) how you get up to speed on an unseen codebase or domain; (6) experience with 3D, vision, diffusion, local or open-source models.
6. Best project: one link to the most complete end-to-end project, and which parts were yours.
7. About you: short intro, links (résumé, LinkedIn, GitHub, portfolio), other projects, optional note.

## 6. How to submit

Call `submit_application` with email, access key, details (full name, phone/WhatsApp with country code, current city, Bangalore/hybrid answer: Yes / Yes, would relocate / No, LinkedIn, GitHub), doc_url, live_url, repo_url, resume_url. Server opens links; sign-in-gated or missing links are rejected with reason. Keep the receipt ID. Resubmit allowed until deadline; latest is read. `check_submission` and `time_left` available.

## Work log

- [x] Overview retrieved (no clock)
- [x] Clock started
- [ ] Plan and research
- [ ] Build tool
- [ ] Write one-pager, transcripts note, setup, about
- [ ] Submit (before deadline)
