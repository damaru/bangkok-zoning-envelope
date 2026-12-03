# Bangkok zoning rules and sample data: findings

Date of work: 2026-12-03. Scope: residential zones (ย.) of the Bangkok Comprehensive Plan B.E. 2556 (2013) that allow condominiums (อาคารอยู่อาศัยรวม), plus the Building Control Act rules that apply on top.

How to read this file: **verified** means I read the number in the text of the instrument itself (PDF saved in this folder) and the clause number in the same text. Page numbers are Royal Gazette page numbers for the BMA plan regulation and file page order for the other two. Anything I could not read in a primary or near-primary text is under "not verified". Nothing was filled in from memory.

Earlier note `bangkok-zoning-domain.md` was built from search snippets only and contains no numbers. It is superseded by this file for numeric values.

## Primary texts used

| Short name | Instrument | Copy used | Saved file |
|---|---|---|---|
| **BMA2556** | Ministerial Regulation enforcing the Bangkok Comprehensive Plan B.E. 2556, Royal Gazette vol. 130, part 41 ก, 16 May B.E. 2556 (given 9 May 2556), with the correction notice in vol. 130, part 91 ก, 9 Oct 2556 (p. 65) | Scan of the Gazette issue, text layer, 82 pp., hosted by the Association of Siamese Architects (ASA): https://download.asa.or.th/03media/04law/cpa/mr56-bma.pdf | `mr56-bma.pdf` |
| **MR55** | Ministerial Regulation No. 55 B.E. 2543 (2000) under the Building Control Act B.E. 2522 | ASA consolidated copy, updated to Reg. No. 68 B.E. 2563: https://download.asa.or.th/03media/04law/cba/mr/mr43-55-upd68.pdf | `mr55-upd68.pdf` |
| **MR33** | Ministerial Regulation No. 33 B.E. 2535 (1992), high-rise and extra-large buildings, as amended (Nos. 50, 69 etc.) | ASA consolidated copy, updated to Reg. No. 69 B.E. 2564: https://download.asa.or.th/03media/04law/cba/mr/mr35-33-upd69.pdf | `mr33-upd69.pdf` |

The Royal Gazette site (ratchakitcha.soc.go.th) answered 403, and krisdika.go.th, dpt.go.th and the bangkok.go.th pages did not respond from this network, so I could not read the original Gazette PDFs or the Krisdika texts directly. The ASA PDF of BMA2556 carries the Gazette header ("เล่ม ๑๓๐ ตอนที่ ๔๑ ก ราชกิจจานุเบกษา ๑๖ พฤษภาคม ๒๕๕๖") on each page, so it is a copy of the Gazette issue. The MR55 and MR33 files are consolidated copies and are mirrors, not the Gazette; they print the amendment footnotes, and I compared them with each other (same MR55 text in the search extract of a second ASA copy).

Note on instrument names: MR55 and MR33 are made under the Building Control Act B.E. 2522 (MR55's preamble cites ss. 5(3) and 8(1), (7), (8); MR33's cites ss. 5(3) and 8(1), (4), (6), (7), (8)). The Act itself contains the power to make these rules; the numbers below are in the regulations, not in the Act text. I did not read the text of the Act (see "not verified").

---

## Section A. Numeric rules

### A.1 Verified values: FAR and OSR by residential zone (BMA2556)

FAR = total floor area of all floors of all buildings / land area ("อัตราส่วนพื้นที่อาคารรวมต่อพื้นที่ดิน", def. in ข้อ ๔, p. 2). Maximum values.

OSR = open space / **total floor area of all buildings** ("อัตราส่วนของที่ว่างต่อพื้นที่อาคารรวม", def. in ข้อ ๔). This is a different base from the Building Control OSR in A.3. Minimum values. In each zone the open space must also not be lower than the minimum open space in the Building Control law, and at least 50% of the open space must be permeable ground for planting (clause ๓ (๒) in each article). The rule also applies to land that is later subdivided: the FAR and OSR of the parts together must still meet the limit.

| Zone | Density class | FAR max (:1) | OSR min (% of total floor area) | Clause (BMA2556) | Gazette page of the article |
|---|---|---|---|---|---|
| ย.1 | low | 1 | 40 | ข้อ ๘ วรรคสาม (๑), (๒) | 7 to 8 |
| ย.2 | low | 1.5 | 20 | ข้อ ๙ วรรคสาม (๑), (๒) | 9 to 12 |
| ย.3 | low | 2.5 | 12.5 | ข้อ ๑๐ วรรคสาม (๑), (๒) | 13 to 15 |
| ย.4 | low | 3 | 10 | ข้อ ๑๑ วรรคสาม (๑), (๒) | 16 to 19 |
| ย.5 | medium | 4 | 7.5 | ข้อ ๑๒ วรรคสาม (๑), (๒) | 20 to 23 |
| ย.6 | medium | 4.5 | 6.5 | ข้อ ๑๓ วรรคสาม (๑), (๒) | 23 to 27 |
| ย.7 | medium | 5 | 6 | ข้อ ๑๔ วรรคสาม (๑), (๒) | 27 to 30 |
| ย.8 | high | 6 | 5 | ข้อ ๑๕ วรรคสาม (๑), (๒) | 30 to 33 |
| ย.9 | high | 7 | 4.5 | ข้อ ๑๖ วรรคสาม (๑), (๒) | 33 to 35 |
| ย.10 | high | 8 | 4 | ข้อ ๑๗ วรรคสาม (๑), (๒) | 35 to 38 |

Zone class names, from ข้อ ๗ (๑) to (๓) (p. 4 to 5): ย.1 to ย.4 yellow, low-density residential; ย.5 to ย.7 orange, medium-density; ย.8 to ย.10 brown, high-density. Each is split into numbered areas (for example ย.5-1 to ย.5-37); the area numbers do not change the FAR/OSR, which are set per zone class.

Derived, not in the text (my arithmetic, for sanity checks): OSR% x FAR gives the open space as a share of land: ย.5 30%, ย.6 29.25%, ย.7 30%, ย.8 30%, ย.9 31.5%, ย.10 32%.

### A.2 Verified values: where a condominium is allowed, and the road-width conditions (BMA2556)

Each article has a "prohibited uses" paragraph (วรรคสอง). Condo = "อาคารอยู่อาศัยรวม" (defined in MR55 ข้อ ๑: a building for several families in separate units). Road width below means the width of the **public road right of way** ("ขนาดเขตทาง", ROW), not carriageway width.

| Zone | Rule on condominium (clause) | Verified reading |
|---|---|---|
| ย.1 | ข้อ ๘ วรรคสอง (๑๒) | Prohibited. The exceptions listed are only twin houses and row houses on plots of at least 50 / 30 sq wa in areas ย.1-1 and ย.1-4. Condo is not among them. |
| ย.2 | ข้อ ๙ วรรคสอง (๑๒) (ค) | Allowed only if total floor area is not over 1,000 sq m **and** the site is on a public road with ROW at least 16 m. |
| ย.3 | ข้อ ๑๐ วรรคสอง (๑๑) | Total floor area over 1,000 sq m is prohibited, except 1,000 to 10,000 sq m on a public road with ROW at least 30 m, or within 500 m of a mass-transit station. Up to 1,000 sq m is not restricted by this clause. |
| ย.4 | ข้อ ๑๑ วรรคสอง (๑๑) | Total floor area over 2,000 sq m is prohibited, except 2,000 to 10,000 sq m on a public road with ROW at least 10 m, or within 500 m of a mass-transit station; or housing run by BMA, the National Housing Authority or CODI for low-income people. |
| ย.5 | ข้อ ๑๒ วรรคสอง (๑๑) | Over 10,000 sq m is prohibited, except on a public road with ROW at least 30 m, or within 500 m of a station, or the low-income public housing exception. Up to 10,000 sq m is not restricted by this clause. |
| ย.6 | ข้อ ๑๓ วรรคสอง (๑๑) | Same as ย.5. |
| ย.7 | ข้อ ๑๔ วรรคสอง (๑๑) | Over 10,000 sq m is prohibited, except on a public road with ROW at least 30 m or within 500 m of a station. (No low-income exception in this clause.) |
| ย.8, ย.9, ย.10 | ข้อ ๑๕, ๑๖, ๑๗ วรรคสอง | The prohibited-use lists of these three articles contain no condominium item (I searched the whole article text for "อยู่อาศัยรวม": no hit between the start of ย.8 and the start of พ.1). |

Station distance (ข้อ ๓๗, p. 73): the 500 m is measured from the platform boundary of the mass-transit station.

Conditions on the exception roads (ข้อ ๓๖ as corrected, pp. 72 to 73). An exception that depends on a road of a given ROW applies only where the plot is on a road that meets the continuity test. Numbers read from (๑) to (๔):

| ROW needed on the road the plot fronts | Plot side on that road at least | Road must continue to join another public road, with ROW at least (one end / other end) | Distance limit in the clause |
|---|---|---|---|
| 10 m | 12 m | 10 m / 8 m | within 200 m |
| 12 m | 12 m | 12 m / 8 m | within 200 m |
| 16 m | 16 m | 16 m / 12 m | within 300 m |
| 30 m | 30 m | 30 m / 16 m | within 500 m |

The clause wording for how the distance limit is measured ("ในระยะไม่เกิน ... เมตร จากริมเขตทางนั้น") is ambiguous to a non-lawyer; I give the numbers but did not settle the geometry. Treat the geometry as a point for a legal or planner check.

### A.3 Verified values: Building Control rules that apply to condominiums

**Open space (OSR), Building Control version**

| Value | Number | Unit | Applies to | Clause | Source |
|---|---|---|---|---|---|
| Open space, residential and condo buildings | 30 | % of the **largest single floor area** of the building | Every "อาคารอยู่อาศัย" and "อาคารอยู่อาศัยรวม" | MR55 ข้อ ๓๓ (๑) | `mr55-upd68.pdf` |
| Open space, non-residential buildings | 10 | % of largest floor area; use 30% if also used as housing | Commercial, factory, public and other non-residential | MR55 ข้อ ๓๓ (๒) | `mr55-upd68.pdf` |
| Open space, high-rise or extra-large residential building | 30 | % of **land area** used as building site | High-rise (23 m or taller) and extra-large (10,000 sq m or more on all floors or on a single floor); residential use | MR33 ข้อ ๖ (๑) | `mr33-upd69.pdf` |
| Open space, same, non-residential | 10 | % of land area (30% if also housing) | Same buildings, non-residential | MR33 ข้อ ๖ (๒) | `mr33-upd69.pdf` |

Definition of "open space" (ที่ว่าง): ground area with no roof or structure over it; may be a pond, pool, waste storage or outdoor parking; also counts structures not higher than 1.20 m with nothing above (MR33 ข้อ ๑ as amended by Reg. No. 50; same wording in MR55). BMA2556 requires the stricter of its OSR (A.1) and the Building Control minimum.

**Definitions of high-rise and extra-large** (MR33 ข้อ ๑): high-rise = a building that people may enter or use, with height 23.00 m or more (measured from ground at the site to the roof slab; for gabled or hipped roofs to the top of the wall of the top floor). Extra-large = a building for living or business, with total floor area on all floors, or on any one floor of one building, of 10,000 sq m or more. MR55 ข้อ ๑ defines "large building" as over 2,000 sq m, or height 15.00 m or more with floor area over 1,000 and up to 2,000 sq m.

**Road setback (building line from a public road)** (MR55 ข้อ ๔๑, p. 7 of the file):

| Case | Setback | Unit |
|---|---|---|
| Any building next to a public road narrower than 6 m | at least 3 | m from the road centre line |
| Building over 2 storeys or over 8 m high (also shophouses, row houses, commercial buildings, factories, public buildings, signs, warehouses), road width under 10 m | at least 6 | m from the road centre line |
| Same, road width 10 m to 20 m | at least 1/10 of the road width | from the road boundary |
| Same, road width over 20 m | at least 2 | m from the road boundary |

Canal or river setback (MR55 ข้อ ๔๒): 3 m for a water body narrower than 10 m; 6 m for 10 m or wider; 12 m for a large water body (lake, sea). Minimum underside of awnings above the pavement: 3.25 m (ข้อ ๔๓). Fence next to a public road: at most 3 m above pavement (ข้อ ๔๗).

**Boundary setback to neighbours' land**

| Case | Value | Unit | Clause |
|---|---|---|---|
| Wall with windows, doors, vents or balcony; building height up to 9 m | at least 2 | m from plot boundary | MR55 ข้อ ๕๐ (๑) |
| Same; building height over 9 m and under 23 m | at least 3 | m from plot boundary | MR55 ข้อ ๕๐ (๒) |
| Closer than the above: wall must be blank, at least 0.5 m from boundary unless built on the boundary; build on the boundary only up to 15 m high and with written consent of the neighbour; roof-deck wall at least 1.80 m high | see clause | | MR55 ข้อ ๕๐ วรรคสอง |
| High-rise or extra-large building: outermost part, above and below ground, from neighbour's land **or a public road** | at least 6.00 | m (foundations excluded) | MR33 ข้อ ๔ |
| Also in BMA2556 zones ย.1 and ย.2: open space around the building | at least 2 (ย.2 detached house: 2 m front and rear, 1 m each side) | m | BMA2556 ข้อ ๘ and ข้อ ๙ วรรคสาม (๓) |

**Maximum height**

| Value | Number | Unit | Zone / case | Clause | Source |
|---|---|---|---|---|---|
| Absolute height cap | 12 | m, measured from road level to the top of the wall of the highest floor | ย.1 and ย.2 only | BMA2556 ข้อ ๘ and ข้อ ๙ วรรคสาม (๔) | `mr56-bma.pdf` |
| Height cap tied to the street | height at any point at most **2 x** the horizontal distance from that point, perpendicular to the opposite boundary of the nearest public road | ratio | Every building, all zones (two-road and corner cases in ข้อ ๔๕, ๔๖) | MR55 ข้อ ๔๔ | `mr55-upd68.pdf` |
| How height is measured | vertical from road or ground level up to the highest part; gabled or hipped: to top of the wall of the top floor; structures on the roof that are themselves "buildings" are not counted | | | MR55 ข้อ ๔๔ วรรคสอง, three | `mr55-upd68.pdf` |

I found no fixed height limit in metres or storeys for ย.3 to ย.10 in BMA2556 (the "ความสูงไม่เกิน ๑๒ เมตร" clause appears only for ย.1, ย.2 and the ก. conservation/rural classes). In those zones the practical cap comes from MR55 ข้อ ๔๔ (road width and setback) together with the FAR and OSR.

**FAR hard limit for high-rise**: MR33 ข้อ ๕: total floor area of all buildings on the site / site area must not exceed 10:1 for a high-rise or extra-large building. This sits above the zone FAR (ย.10 is 8:1).

**FAR bonus** (BMA2556 ข้อ ๕๑ to ๕๗, pp. 77 to 79): the zone FAR may be increased for low-income or existing-resident housing (up to 20%, extra area at most 4 x the area of those units, ข้อ ๕๒), for public open space (public buildings only in ย.8 to ย.10 and พ.2 to พ.5, ข้อ ๕๓), for public parking near stations (ข้อ ๕๔), for a stormwater retention area at 1 cu m per 50 sq m of land for up to 5%, scaling up to 20% (ข้อ ๕๕), and for energy-saving certified buildings at levels 1 to 4 of 5%, 10%, 15%, 20% (ข้อ ๕๖). **All bonuses together may not exceed 20% of the FAR** (ข้อ ๕๗). The conditions for each bonus are only summarised here; read the clause before coding.

### A.4 Verified values: road-width rules for the building site

| Rule | Number | Clause | Source |
|---|---|---|---|
| High-rise or extra-large building with total floor area up to 30,000 sq m: plot side on a public road, with ROW, continuous to another public road | plot side at least 12.00 m; road ROW at least 10.00 m (both ends at least 10.00 m) | MR33 ข้อ ๒ วรรคแรก | `mr33-upd69.pdf` |
| Same, total floor area over 30,000 sq m | plot side at least 12.00 m; road ROW at least 18.00 m | MR33 ข้อ ๒ วรรคสอง | `mr33-upd69.pdf` |
| Plot frontage must be this wide continuously to the building and stay clear for fire engines | at least 12.00 m | MR33 ข้อ ๒ วรรคสาม | `mr33-upd69.pdf` |
| Fire access road with clear carriageway all around the high-rise or extra-large building | at least 6.00 m carriageway, no cover | MR33 ข้อ ๓ | `mr33-upd69.pdf` |
| Zone-based condo exceptions by ROW (10, 12, 16, 30 m) and plot frontage (12, 16, 30 m) | see A.2 | BMA2556 ข้อ ๓๖ and zone articles | `mr56-bma.pdf` |

### A.5 Table of verified values: summary for a plot

For the tool, the minimum set for a condo in zone ย.k is: FAR (A.1), OSR (A.1, plus 50% permeable), the condo size/road/station test (A.2), setbacks and height (A.3), and, if 23 m or taller, the MR33 rules (A.3, A.4). The same values are in machine-readable form in `docs/data/zoning_rules_verified.json`.

| Item | Value | Unit | Zone | Clause | Source URL |
|---|---|---|---|---|---|
| FAR max | 1 / 1.5 / 2.5 / 3 / 4 / 4.5 / 5 / 6 / 7 / 8 | :1 | ย.1 / ย.2 / ย.3 / ย.4 / ย.5 / ย.6 / ย.7 / ย.8 / ย.9 / ย.10 | BMA2556 ข้อ ๘ to ๑๗ วรรคสาม (๑) | https://download.asa.or.th/03media/04law/cpa/mr56-bma.pdf |
| OSR min (of total floor area) | 40 / 20 / 12.5 / 10 / 7.5 / 6.5 / 6 / 5 / 4.5 / 4 | % | ย.1 to ย.10 | BMA2556 ข้อ ๘ to ๑๗ วรรคสาม (๒) | same |
| Permeable part of open space | 50 | % of open space | ย.1 to ย.10 | same, (๒) | same |
| FAR bonus cap, all bonuses | 20 | % of FAR | all | BMA2556 ข้อ ๕๗ | same |
| OSR, building law | 30 | % of largest floor | residential and condo | MR55 ข้อ ๓๓ (๑) | https://download.asa.or.th/03media/04law/cba/mr/mr43-55-upd68.pdf |
| OSR, high-rise/extra-large residential | 30 | % of land | all | MR33 ข้อ ๖ (๑) | https://download.asa.or.th/03media/04law/cba/mr/mr35-33-upd69.pdf |
| FAR cap, high-rise | 10 | :1 | all | MR33 ข้อ ๕ | same |
| Road setback | 6 m from centre line / 1/10 of road width from boundary / 2 m from boundary | | road under 10 m / 10 to 20 m / over 20 m wide (building over 2 storeys or 8 m) | MR55 ข้อ ๔๑ | MR55 URL above |
| Boundary setback with openings | 2 (up to 9 m high); 3 (over 9 m, under 23 m); 6 (23 m or more) | m | all | MR55 ข้อ ๕๐; MR33 ข้อ ๔ | MR55 and MR33 URLs |
| Height | 12 (ย.1, ย.2 only); 2 x distance to opposite road boundary (all) | m / ratio | | BMA2556 ข้อ ๘, ๙ (๔); MR55 ข้อ ๔๔ | BMA2556 and MR55 URLs |
| Road ROW for condo exception | 10 (ย.4), 16 (ย.2), 30 (ย.3, ย.5, ย.6, ย.7) | m | per zone | BMA2556 ข้อ ๙ to ๑๔ วรรคสอง | BMA2556 URL |
| Site access, high-rise | 12 m plot side on road ROW 10 m (floor area up to 30,000 sq m) or 18 m (over 30,000) | m | all | MR33 ข้อ ๒ | MR33 URL |

### A.6 Table of values not verified

| Item | Status | Why / what is missing |
|---|---|---|
| Whether the BMA2556 regulation is still in force today (2026-12-03) in the exact 2013 text | **not verified** | Clause ข้อ ๑ says it applies for five years. A search result says it has been extended and amended several times (an amending notice of 12 Jan 2561 was mentioned in a social-media post) and that a 4th revision is in draft. I did not read any extension or amendment notice. Check the Gazette or BMA CPUD. |
| Any amendment of the zone tables (FAR, OSR) since 16 May 2556 | **not verified** | No amending text was read. |
| The Building Control Act B.E. 2522 text itself (sections on permit, height, setback powers) | **not verified** | Not read; the English consolidated texts found are unofficial and stop at 2008. Only the sections cited in the MR55 and MR33 preambles are known. The Act has no FAR, OSR or setback number as far as the regulations show, but I did not confirm that by reading it. |
| Original Royal Gazette PDFs of MR55 (B.E. 2543), MR33 (B.E. 2535) and their amendments | **not verified** | ratchakitcha.soc.go.th returned 403. The consolidated ASA texts were used. They have an OCR/encoding layer with dropped Thai vowels in the MR55 file; digits and clause numbers were read from it, and the same numbers appear in the other ASA copy and in the search extract. |
| BMA building control by-laws (ข้อบัญญัติกรุงเทพมหานคร) and any BMA rule that adds to MR55 | **not verified** | Not found or read. |
| Parking minimums, stair/lift, ceiling height for condos | **not verified** | Out of scope of the requested values; not searched. |
| Airport, heritage-area or flood-zone height limits (e.g. around airports, ศ. zones) | **not verified** | Not searched. |
| Which ย.-zone any given plot lies in | **not verified** | The plan is a map (see Section B). No parcel-to-zone data was available. |
| Open space zones (ล. classes) that can override the land-use zone (ข้อ ๓๔) | **not verified** | ข้อ ๓๔ says land-use zone rules apply as far as they do not conflict with the open-space plan (ผังแสดงที่โล่ง). I did not read the open-space plan provisions or map. |
| ASA copy equals the Gazette text word for word | **not verified** | The ASA PDF has the Gazette header and page numbers, but I did not compare it with the Gazette PDF. |
| Whether the road-continuity test in ข้อ ๓๖ also applies to the 500 m station branch of the condo exceptions | **not verified** | ข้อ ๓๖ is worded for exceptions "ริมถนนสาธารณะ" (on a public road); the station branch has no road test in the zone articles. I did not settle how the two interact. |

---

## Section B. Sample data

Files saved in `docs/data/`; licence and attribution in `docs/data/SOURCES.md`.

### B.1 OpenStreetMap footprints, heights and roads (found)
- Area: bbox 13.7230,100.5600 to 13.7320,100.5720 (S, W, N, E): Sukhumvit, Asok to Phrom Phong area, Khlong Toei and Watthana districts. About 1 km x 1 km. Chosen as a dense mid-rise and high-rise condo area so that `building:levels` is common.
- Got 1,004 building features (all valid polygons, none skipped); 912 tagged `building=yes`, 58 `apartments`, 9 `hotel`, 7 `commercial`, 6 `residential`, others minor.
- Height information is sparse: `building:levels` on 90 features, `height` on 22. The levels seen include 29, 30, 34 and 33; the data is useful for demo and for checking envelopes, not as a complete height model.
- 409 road ways saved. None has `width`; 46 have `lanes`. OSM has no right-of-way width, which is the number the rules in A need. The tool must ask the user for ROW.
- Overpass API was flaky (502 on some runs); I retried and used a mirror (`maps.mail.ru`) for one query. Data timestamp 2026-12-03.
- Licence ODbL 1.0, attribution "© OpenStreetMap contributors".

### B.2 Sample plot polygons (synthetic only)
- No open parcel (cadastre) data for Bangkok was found; Department of Lands data is accessible via viewers only.
- I made 8 synthetic plots (330 to 4,000 sq m: rectangle, narrow, wide, corner, rotated, large, trapezoid, small) with assumed road widths. They are marked `synthetic: true` and are not real parcels. This is test data only.

### B.3 Open Bangkok zoning layer (not found)
- Found no open-licence vector zoning layer. What exists: the annexed land-use plan map as a raster PDF (saved: `bma2556_landuse_plan_raster.pdf`, 3.4 MB), per-district map PDFs on the BMA CPUD site, and web-GIS viewers (BMA CPUD GIS, DPT Landuse Plan, DOL LandsMaps).
- The BMA open data portal (data.bangkok.go.th) was reported by a search to have few spatial resources and mostly "licence not specified"; DPT's CKAN portal lists tables of plans, not shapefiles; HDX has administrative boundaries only (CC BY-IGO for COD-AB); GitHub has district boundaries only. I could not reach the BMA hosts to inspect these myself, so the "not found" applies to what search results and the one host that responded (ASA) show.
- Leads that were reported but not verified: BMA "GIS Common Data" / gid.bangkok.go.th, bangkokgis.com shapefile module (from a social-media post), and cpucdgis@bangkok.go.th for a data request.
- Licence of the raster map: not verified (see SOURCES.md).

---

## Section C. EIA size threshold, MNRE notice B.E. 2566 (low priority)

I could not reach the Royal Gazette, ONEP, or the MNRE hub. The 2566 text was **not read**. Status below is from mirrors only.

| Item | Value reported | Status |
|---|---|---|
| Condominium or "อาคารอยู่อาศัยรวม" under the Building Control Act | 80 or more units/rooms (ห้องชุดหรือห้องพัก), **or** usable area of 4,000 sq m or more; item number 31 in the table | A summary table from ASA (`eia-summary-asa-undated.pdf`, item 31) shows these numbers, but it is undated and its item numbers (27, 30, 31) match the older notice, not necessarily the 2566 one. Other secondary sites (Reflexion, Stable Inter, Enviclinic) quote the same numbers for the 2566 notice. **Not verified against the 2566 text.** |
| High-rise or extra-large building | 23 m or higher, or 10,000 sq m or more, only in the listed location or use cases (riverside, sea, lake, beach, national park, retail/wholesale, private office) | ASA summary item 27, same status. |
| Hotel | 80 rooms or 4,000 sq m (item 30) | same status. |
| Subdivision | 500 plots or over 100 rai (item 28) | same status. |
| Later amendment | MNRE notice (No. 2) B.E. 2568, in force 1 Aug 2568, said to change item 27 (retail/mixed use) and not item 31 | Reported by news sites and a law-firm alert; not read. |

Treat all EIA numbers in this section as not verified.

---

## Files saved

In `docs/data/`:
- `osm_buildings_sukhumvit_asok.geojson` (about 371 KB, 1,004 buildings, ODbL)
- `osm_roads_sukhumvit_asok.geojson` (about 129 KB, 409 road ways, ODbL)
- `sample_plots_synthetic.geojson` (8 synthetic plots, CC0)
- `bma2556_landuse_plan_raster.pdf` (3.4 MB raster zoning map, licence not verified)
- `zoning_rules_verified.json` (machine-readable copy of the verified values)
- `SOURCES.md` (licence and attribution)

In `research-docs/`:
- `bangkok-zoning-data-findings.md` (this file)
- `mr56-bma.pdf` (BMA Comprehensive Plan 2556 regulation, Gazette copy, 82 pp.)
- `mr55-upd68.pdf` (MR55 B.E. 2543, updated to Reg. 68)
- `mr33-upd69.pdf` (MR33 B.E. 2535, updated to Reg. 69)
- `eia-summary-asa-undated.pdf` (ASA summary table of EIA project sizes, undated)

I did not touch the assignment file or any file containing the access key.

---

## Still missing

1. A parcel-to-zone lookup: no open vector zoning layer and no open cadastre. The tool needs the user to enter the zone code (ย.1 to ย.10), plot area, shape and road ROW. Options: digitise the raster plan, or request data from BMA CPUD.
2. Confirmation that the 2013 text is the version in force now, and any amendment or extension notices; the 4th revision draft status.
3. A read of the Building Control Act text and the BMA building by-laws.
4. Original Gazette PDFs of MR55 and MR33 (the ASA copies are mirrors).
5. The 2566 MNRE EIA notice text (item 31 threshold is reported, not read).
6. Road right-of-way widths for the OSM roads, and parking and other requirements for condos.
7. Airport, heritage and open-space-plan overlays that can cap height or use.
