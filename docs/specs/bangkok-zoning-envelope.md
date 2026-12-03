# Spec: Bangkok Zoning Envelope Tool

Status: v3, approved for plan (guide review edits applied)
Workspace: greenfield (repository has only assignment.md, guide/ and docs/; no code yet)

## Context

A real estate developer in Bangkok owns a plot. Before paying an architect, they want to know what can be built on it: how big, how tall, and what it might look like. The answer depends on building regulations that vary by zone. In Bangkok these are spread across separate documents, often only in Thai. The developer has no architecture or Thai building-law background.

This assignment asks for a browser tool that answers that question for one Bangkok zone, done properly, and is judged on thinking, working with AI, execution, and decisions and writing.

## Users / Actors

- **Developer (primary):** a non-specialist owner of a plot who wants a fast, credible answer before engaging an architect.
- **Reviewer (evaluator):** the General Machines team, who will try to break the tool and read the write-up.

## User stories

- As a developer, I want to draw my plot on a map, so that the tool works with the real shape of my land, not a rectangle.
- As a developer, I want to see which zone applies to my plot, so that the rules are picked for my site.
- As a developer, I want to set the road my plot faces, so that the setbacks reflect that frontage.
- As a developer, I want to choose a building type, so that the result fits what I plan to build.
- As a developer, I want to see the rules that apply to my plot in plain language, with values, units and sources, so that I understand the limits.
- As a developer, I want to see the buildable envelope in 3D among the real neighbouring buildings and roads, so that I can judge what it looks like in place.
- As a developer, I want at least two concept designs that fit the envelope, each with a pass/fail checklist, so that I can compare options.
- As a developer, I want changes to the plot, road or building type to update everything immediately, so that I can explore options without reloading.

## Functional requirements

1. The tool lets the user draw or edit a plot polygon of any shape on a map of Bangkok.
2. The tool supports one Bangkok zone. The zone is shown for the plot. If the plot is outside the supported zone, or spans two zones, the tool says so and shows no result.
3. The tool lets the user set the road (or roads) the plot faces, which affects the road setback.
4. The tool lets the user select a building type from at least two types, where at least one rule or checklist item differs between them. (If the candidate decides on condo only, this requirement is replaced by a recorded decision.)
5. The tool shows the rules that apply to the selected zone and building type, including floor area ratio (FAR), open space ratio (OSR), setbacks, and maximum height. Each rule is shown in plain language with its value, unit, and the source document and clause it comes from.
6. The tool computes the buildable envelope from the plot outline and the rules, and displays it in 3D. Every plot edge is set back by the distance its rule requires (road edges and other edges can differ), for convex and concave plots.
7. The user can see the effect of each rule (FAR, open space, road setback, side/rear setback, height) on the envelope, for example by an input that changes it such as road width or building type, or by toggling the rule.
8. The tool shows the site in 3D with the actual surrounding buildings and named roads near the plot.
9. The tool shows at least two concept designs that fit inside the envelope.
10. Each concept design has a pass/fail checklist covering each applicable rule, with the reason for any failure.
11. The tool reports per-floor areas and total floor area for each concept design. The totals are consistent with the envelope and the FAR limit.
12. Changing the plot, road or building type updates the envelope, the designs and the checklists without a page reload.
13. The tool runs in a standard desktop browser with no install step.
14. The result is finished and client-presentable: all labels use plain language and units (m, m², floors); the result is marked as indicative and not a legal opinion; no placeholder text or developer controls are visible; the tool shows no errors in the console.
16. The user can find a place by name. The map centres on it, and the OSM building footprint that contains that point is selected as the plot (the user can edit it or draw the plot instead). If no building contains the point, the tool says so and does not select a plot.
15. For an invalid input (self-intersecting or below the minimum plot area), for a plot with no buildable area after setbacks, or for a building type the rules ban on the selected road, the tool shows the reason and the failing checklist, and shows no designs.

## Acceptance criteria

- Given an L-shaped (concave) plot, when the envelope is shown, then each envelope edge is the required setback from its plot edge, within 0.1 m.
- Given a FAR limit, when a concept design is shown, then its total floor area is at or below plot area times FAR.
- Given each rule in FR7, when that rule is toggled or its driving input changes, then the envelope, or the designs' maximum floor area or footprint, changes, and the change is visible in the displayed numbers.
- Given a height limit, when the height limit changes, then the envelope's maximum height changes visibly in 3D.
- Given a concept design, then the sum of its per-floor areas equals its reported total floor area (within 1 m²), and the total is at or below plot area times FAR. Open space meets the zone's minimum ratio, or the checklist marks it as fail.
- Given a concept design, when its checklist is shown, then every applicable rule has a pass or fail result with a stated reason and source.
- Given a road width below the minimum for the selected building type, then the checklist shows fail with the rule and source, and no designs are shown.
- Given a change to the plot, road or building type, when the change is made, then the envelope, designs and checklists update with no page reload.
- Given a reference laptop with integrated graphics in current Chrome (the reference machine is recorded in the write-up), when a plot vertex is dragged or an input is changed, then the envelope, designs and checklists update within 500 ms, and the 3D view orbits at 30 fps or more.
- Given the plot, when the tool loads, then buildings and named roads within 300 m are shown in 3D from the chosen open data source. Buildings with no height data use a stated default height.
- Given the public URL, when opened in a fresh incognito window of current Chrome or Firefox, then the tool loads in under 10 s with no sign-in and no console errors.
- Given a self-intersecting plot, or a plot with no buildable area after setbacks, then the tool shows the reason and no envelope.
- Given a plot outside the supported zone, then the tool states this and shows no envelope.
- Given any result, then an "indicative, not a legal opinion" notice is visible.
- Given a place name that geocodes to a point inside a building footprint, when the user selects the building at place, then that footprint becomes the plot; given a point inside no footprint, then the tool says so, shows no envelope, and clears any previous plot.

## Out of scope

- Coverage of all Bangkok zones; one zone, done properly, is enough.
- A legal opinion or certified compliance check. The tool gives indicative results and says so.
- Full architectural drawings, structural design or cost estimates.
- Authentication, saving projects to a server, or multi-user features.
- Mobile-first layout.
- Plot boundary (cadastral) data; the user draws the plot.
- Rules not listed as modelled (see open questions).

## Open questions

- Which plan is in force: the Bangkok Comprehensive Plan B.E. 2556 (2013) or the draft revision?
- How is the zone set: fixed, picked by the user, or looked up from the plot location? (Default until decided: a plot across a zone boundary shows no result, per FR2.)
- Which building types besides condo are offered?
- Which rules are modelled, and which are explicitly listed as not modelled (for example FAR bonus, parking, fire access, EIA thresholds, airport height zones)?
- Is the UI in English only, or English with Thai terms alongside?
- What must a concept design show: massing only, or floors, floor area and open space? Which two typologies are offered?

Constraint (plan decides the choice): site data must be openly licensed and attributed in the tool.
