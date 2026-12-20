# Dahod Drive • accuracy and validation

**20 December 2026 · playable beta.** The strongest evidence is the road and rail topology in the dated OpenStreetMap export. Skyline, road profiles, bridge dimensions and traffic require further evidence. The game is not a surveyed digital twin.

## Evidence and scope

The original game was reviewed directly. Its two earlier screenshot files were unavailable as image pixels. The supplied short Maps link could not be opened by the research tool. No Street View or satellite images were traced or redistributed.

The raw [OpenStreetMap](https://www.openstreetmap.org/copyright) snapshot from Overpass is timestamped 2026-12-20 12:12:19 UTC. It contains 19,532 elements. The query covers latitudes 22.782–22.890 and longitudes 74.198–74.314. Ways can extend outside the query area. The compiler clips linework at a local boundary of ±6,085 m. Download completeness outside the query rectangle is unknown.

World units are metres. WGS84 local tangent scale at 22.8359° N, 74.2557° E uses 102646.0485 m per degree longitude and 110741.7220 m per degree latitude. East is +X and south is +Z. Projection scale varies slightly away from the origin. Rounding to centimetres does not imply centimetre-level positional accuracy. The old file's 8,794 road vertices were transformed through its own geographic formula. Each was within 0.30 m of a new centreline. Both datasets draw on OSM, so this measures preservation only.

| Imported features | Result |
| --- | --- |
| Motor-road and track ways | 1,400, covering 371.41 km of centreline including separate carriageways |
| GPS network | 369.82 km after access exclusions, 56 directed ways including a roundabout, 10 restricted ways |
| Widths and lanes | No width tags. 22 ways specify lanes. Widths estimated by class, direction and lane count |
| Road structures | 26 bridge ways and 9 tunnel ways. Contiguous ways can describe the same structure |
| Railway | 134 rail ways, 15 tagged bridge ways, 3 station platform areas, 20 level-crossing nodes |
| Walkways and stairs | 18 ways including 4 bridge ways |
| Hydrography and recreation | 12 water polygons, 19 river, stream or ditch lines, 4 park or sports areas |
| Buildings | 983 mapped footprints, 55 withheld because estimated road envelopes conflict, 928 used |
| Search | 161 entries including points, approximate area centres, road sections and grouped crossing labels |

The CSV inventory lists 54 road, rail and pedestrian structure ways. The building review CSV identifies each held-back footprint. The GeoJSON index includes categories, coordinates, source references and status. Labels such as “central bus station” and numbered level crossings describe mapped features and are not official names. The point index includes repeated road names on separate ways. The raw JSON carries the source geometries and original tags.

## Locations and crossing evidence

The [Dahod Smart City Citizen Portal](https://portal.dahodsmartcity.in/CitizenPortalApplication-Dahod/gu/node/118) supplied four reference points. These match its published coordinates, with no field check of entrances or orientation. Each GPS endpoint snaps to a mapped road. The map shows the gap to the pin.

| Published point | Latitude | Longitude | Road gap |
| --- | ---: | ---: | ---: |
| Dahod Railway Station | 22.8439654 | 74.2522069 | 46 m |
| St. Mary’s School | 22.8467574 | 74.2518906 | 22 m |
| Government Engineering College | 22.8553963 | 74.2417079 | 17 m |
| Chab Talav | 22.8376442 | 74.2458734 | 6 m |

The portal lake pin is west of the main reservoir polygon. The pin and shoreline are retained separately. The station point differs from OSM's rail node. The platform canopies and bilingual signs are interpretations. No anonymous building is relabeled as a named landmark.

[Local reporting by Sandesh](https://sandesh.com/gujarat/news/dahod/dahod-people-face-a-lot-of-trouble-during-diwali-festival-as-underbridge-remains-closed) identifies the Chakaliya Road underbridge and Jhalod Road overbridge. Matching those names to the eastern and western OSM structures is an inference. Verify those associations locally. The reported historical closure is not a live status feed.

| Structure | OSM evidence | Model |
| --- | --- | --- |
| Jhalod Road | [216933076](https://www.openstreetmap.org/way/216933076) and [216933074](https://www.openstreetmap.org/way/216933074), layer +1 | 7 m deck offset, separated from station road and rail |
| Chakaliya Road | [632538368](https://www.openstreetmap.org/way/632538368), layer −1 | Road lowered 5.6 m beneath railway |
| NH56 / bypass | [635226370](https://www.openstreetmap.org/way/635226370), layer +1 | 7 m above two carriageways |
| Northwest NH56 | [975136927](https://www.openstreetmap.org/way/975136927), layer +1 | 7 m deck across railway and lower road |

All vertical dimensions, clearances, pier positions and approach lengths are estimates. Bridge and tunnel tags identify structure types. The compiler uses smooth profiles along connected edges and locally cuts terrain for underpasses. Low bridge offsets are illustrative. The 311.55 m station and platform tags cannot establish citywide topography. **No DEM is bundled.** Outside engineered profiles the ground uses a level datum. The optional HGT pipeline was not tested with real elevation data. Recheck every grade before using new data.

## Test results

Node 20.20.2 on the local Mac. See tests/results.txt and tests/scene.txt for captured output.

| GPS itinerary | Computed distance |
| --- | ---: |
| Dahod Railway Station → Government Engineering College | 2,208 m |
| Chab Talav → central bus station | 2,629 m |
| Dahod centre → St. Mary’s School | 2,134 m |
| Chakaliya underbridge → Jhalod overbridge | 2,022 m |
| Sports Complex → Dahod Railway Station | 3,770 m |
| Rentiya station → Dhamarda station | 12,228 m |

These are directed graph routes between road snaps. Each interior transition and path length passed automated checks. The six itineraries were not driven on site or compared to a live routing service. All indexed entries were reachable from spawn in this snapshot.

- Checked 56,751 road segments. Sampled each routable centreline at 10%, 50% and 90%. No sampled centreline intersected a retained building. Facade projections and every possible off-road collision remain untested.
- Intersected road and rail line segments away from endpoints. All 38 detected non-node intersections had at least 5.6 m of model surface separation. This is neither a structure count nor physical headroom. The test excludes endpoint contacts, parallel segments and at-grade crossings.
- Simulated steering across six ways, including both the elevated Jhalod deck and road beneath it, the Chakaliya cut, both levels of the bypass and a northwest deck. Three longer approach drives returned to the base elevation after gaining 7 m, descending 5.6 m and gaining 7 m, respectively. Tested a deck barrier, underpass camera sight line and gate closure, blocking and reopening at one crossing group.
- Replayed the same five-second input at 30, 60, 90, 120 and 144 Hz. Vehicle states matched at a fixed 120 Hz simulation step. Long stalls over 100 ms are capped. NPCs were excluded from this comparison.
- CPU timings from one recorded run include 465.1 ms for index construction and edge checks, 3.99 ms median and 8.78 ms 95th percentile for route calculations to all pins, and 230.8 ms for 60,000 isolated vehicle ticks. These are not render timings.
- Three.js scene creation, finite transforms, controls, search, navigation, tour, camera cycling, touch-size canvas and standalone script initialization passed with browser and GPU interfaces stubbed. A software geometry inspection was used for the deck and underpass. Browser startup, shader compilation, audio, physical gamepad, touch handling and mobile layouts still need live-device tests. Local HTTP binding and local-file browser inspection were unavailable. No hosted preview or desktop/mobile FPS result was obtained. The pause panel measures the actual session on the device.

## Remaining work in priority order

1. Obtain licensed terrain and field measurements for elevations, widths, ramp starts, underpass clearance, service access, bridge decks and crossings. The model does not establish that all Dahod roads or structures are present. Only Dahod Bypass carries a highway name in this extract. Highway references and generic labels fill other gaps. No neighbourhood boundary layer or complete shop, market, school or religious-site register was available.
2. Validate more access rules and legal manoeuvres. No turn-restriction relations or traffic signals were returned. GPS uses the available one-way and access tags. It cannot guarantee legal or current conditions. Some isolated roads and private drives cannot be routed. Free driving can cross open land. ETA assumes 25.2 km/h. Sharp bends can produce extra turn instructions.
3. Replace missing buildings and streetscape details with surveyed or licensed geometry. Only 19 source footprints fall within 500 m of the origin by first vertex. Generated homes were removed. Height, color, tanks, trees, street furniture, signs and facade treatments are illustrative. Coverage is visibly sparse. Detailed landmarks, verified entrances, pavements, street markets, parked fleets and precise utilities remain incomplete.
4. Expand the traffic and rail simulation. Seven level-crossing nodes join public road geometry and form two nearby groups. The remaining nodes have no public road connection in the graph. A simulated service follows one main rail alignment. Gate timing, drivers, pedestrians and speeds are approximations. Vehicles may stop, overlap or despawn in tight traffic. Side-line trains and real timetables are absent. Engine, rain, horn and train audio are synthesized. No verified market recordings are included.
5. Test WebGL and handling on the target Mac and phones. Upgrade cockpit and mirrors, suspension, body collisions, ambient occlusion, water reflections, night lighting and asset streaming. The current renderer streams 128 m cells, uses instancing, frustum culling and distance-based detail, and preloads the compact database. It has no worker pipeline, compressed textures or measured frame-budget guarantee.
