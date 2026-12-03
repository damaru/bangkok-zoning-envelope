# Bangkok Zoning Envelope

A prototype browser tool that shows what can be built on a plot in Bangkok zone ย.4. Draw or load a plot, set the road it faces, and pick a building type. The tool shows the allowed space, the rules that apply, and concept designs with pass/fail checklists, in 3D on the real site.

**Live app:** https://bangkok-zoning-envelope.vercel.app

Indicative only. This is not a legal opinion.

![Plot envelope screenshot](screenshots/shot-1796284364.png)

[Screenshot](screenshots/shot-1796284364.png)

## User guide

### 1. Set the plot
- Click **Load demo plot** to start with a sample plot on a real block.
- Or click the corners of your plot on the map, then close the ring by clicking the first corner again.

### 2. Set the road
- Under **Road it faces**, tick every edge that faces a public road.
- Set the **Right-of-way width W (m)**. Try 8, 10 and 12 m to see how the envelope changes.

### 3. Set the building
- **Building type**: Condo, Office, Hotel, Residence or Public utility.
- **Design**: switch between the concept designs.

### 4. Read the result
- **Applicable rules** lists the rules that apply to the plot, such as floor area ratio, open space, setbacks and height.
- **Concept designs** shows each design with its **Checklist** of pass/fail checks.
- **Numbers** shows totals, including **Total GFA** and **Floor areas**.
- **Plan view** and **Section view** show the buildable envelope from above and from the side.
- **Layers** toggles the 3D layers on and off.

### 5. Other controls
- **Find a place (name)** and **Select building at place**: search for a place and use the building there as the plot.
- **Export PDF** saves a report of the plot, road, building type, height cap, checklist, designs and floor areas. It is enabled once a result exists.
- **Clear** removes the current plot.
- Drag the panel edges to resize the inputs and rules panels.

## Run locally

```bash
npm install
npm run dev
npm test
npm run build
```

## Data and sources

Rule sources, verified clauses and open items are in [`research-docs/bangkok-zoning-data-findings.md`](research-docs/bangkok-zoning-data-findings.md). Data licences are in [`docs/data/SOURCES.md`](docs/data/SOURCES.md). The architecture is in [`docs/architecture.md`](docs/architecture.md).
