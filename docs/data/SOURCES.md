# Data sources, licences and attribution

All files in this folder were fetched on 2026-12-03 (see `research-docs/bangkok-zoning-data-findings.md` for context).

## 1. `osm_buildings_sukhumvit_asok.geojson` (about 371 KB)
- **What:** 1,004 building footprints (1,002 ways, 2 multipolygon relations) from OpenStreetMap, as GeoJSON (WGS84, lon/lat). All OSM tags are kept in `properties`; `osm_id` is added.
- **Area:** bbox south 13.7230, west 100.5600, north 13.7320, east 100.5720 (about 1.0 km x 1.0 km; Sukhumvit / Asok to Phrom Phong area, Khlong Toei and Watthana districts, Bangkok).
- **Query:** Overpass API (`overpass-api.de`), `way["building"]` and `relation["building"]` in the bbox, `out geom tags`. OSM data timestamp 2026-12-03T04:37:55Z.
- **Height data coverage:** `building:levels` is set on 90 of the 1,004 footprints; `height` on 22; the rest carry only `building=yes` or similar. Do not treat a missing tag as zero.
- **Licence:** Open Database Licence (ODbL) 1.0, https://opendatacommons.org/licenses/odbl/1-0/
- **Attribution required:** "© OpenStreetMap contributors", https://www.openstreetmap.org/copyright. Derived databases must be shared under ODbL (share-alike).
- **Note:** The 2 relation features whose outer ring is made of several closed ways are stored as MultiPolygon; inner rings are attached only when there is a single outer ring.

## 2. `osm_roads_sukhumvit_asok.geojson` (about 129 KB)
- **What:** 409 OSM `highway=*` ways in the same bbox (service, residential, primary, tertiary, footway and others) as LineString GeoJSON. Tags kept. Useful for road adjacency; OSM has **no road right-of-way (เขตทาง) width** here (0 of 409 ways have `width`; 46 have `lanes`). Road width for the zoning rules must come from the user or from another source.
- **Query:** Overpass API, `way["highway"]` in the bbox. OSM timestamp 2026-12-03T04:38:55Z.
- **Licence / attribution:** same as above (ODbL 1.0, © OpenStreetMap contributors).

## 3. `sample_plots_synthetic.geojson` (about 5 KB)
- **What:** 8 hand-made rectangular, rotated, trapezoid and corner test plots (330 sqm to 4,000 sqm) with assumed road widths.
- **They are synthetic.** They are not cadastral parcels, are not from the Department of Lands, and were placed arbitrarily near 13.7275 N, 100.5660 E. `zone_code` is null. No open parcel data for Bangkok was found (Department of Lands cadastre is not open data).
- **Licence:** CC0 1.0 (created for this project; no third-party data).

## 4. `bma2556_landuse_plan_raster.pdf` (about 3.4 MB)
- **What:** The annexed land-use plan map (แผนผังกำหนดการใช้ประโยชน์ที่ดิน) of the Ministerial Regulation enforcing the Bangkok Comprehensive Plan B.E. 2556, as a 6744 x 4768 px raster inside a PDF. It is **not vector GIS**; zone polygons would have to be digitised by hand.
- **Origin:** Copy hosted by the Association of Siamese Architects (ASA): https://download.asa.or.th/03media/04law/cpa/mr56-bma-landuse.pdf (PDF created 17 May 2013). The official source is the Royal Gazette vol. 130 part 41 ก, 16 May 2556 and the BMA City Planning Department (CPUD).
- **Licence: not verified.** The text of a ministerial regulation is not a copyright work under Thai Copyright Act B.E. 2537 s.7, but we did not verify the status of the map annex or of any BMA GIS data derived from it. Treat it as reference only. Do not redistribute a digitised layer without asking BMA CPUD (cpucdgis@bangkok.go.th, as listed on cityplangis.bangkok.go.th) for written terms.

## 5. Open zoning GIS layer: NOT FOUND
No open-licence shapefile/GeoJSON of the BMA 2556 zoning (ย./พ./อ./ก./ศ./ส.) was found. Checked or reported by search: data.bangkok.go.th (few spatial resources, mostly "licence not specified"), opendata.dpt.go.th (tables only), HDX (boundaries only), GitHub (district boundaries only). BMA hosts (cityplangis.bangkok.go.th, gid.bangkok.go.th, bangkokgis.com, data.bangkok.go.th, dpt.go.th, krisdika.go.th) did not respond from our network, so those pages could not be inspected directly. Web viewers (BMA CPUD GIS, DPT Landuse Plan, DOL LandsMaps) exist but give no download or open licence.

## 6. `zoning_rules_verified.json`
Machine-readable copy of the verified values in the findings report. Source texts: Royal Gazette scan of the BMA Plan regulation (ASA copy), MR 55 (ASA update to No. 68) and MR 33 (ASA update to No. 69). Legal texts are not copyright works (Copyright Act B.E. 2537 s.7); the JSON structure is CC0.
