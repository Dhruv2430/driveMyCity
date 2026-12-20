# Dahod Drive • 2.0 beta

A free-driving browser game using a local snapshot of Dahod. Start on the Jhalod Road deck, looking south towards the station area. The scene is an interpretation of mapped streets. It is unsuitable for real navigation.

## Play

Open the standalone release in a recent desktop Chrome, Edge, Firefox or Safari with WebGL enabled. Download the file first if a document preview blocks scripts. No account, network, API key or installation is needed. In the source package, extract the ZIP first and open dist/index.html. The modular index.html at the project root also loads directly.

Accelerate gently. The deck bends sharply near the southern end. For a quick test press M, search for Chakaliya, select the underbridge and choose Drive route. This keeps your current position. Use Fast travel for a separate jump to the nearest routable surface. To inspect both levels, search for NH56 bridge near 22.82265, 74.26203 and drive along the bypass beneath it.

| Input | Action |
| --- | --- |
| W / ↑ and S / ↓ | Accelerate, brake and hold to reverse |
| A / D or ← / → | Steer |
| Space | Handbrake |
| C / B | Cycle cameras / hold for rear view |
| Drag the world / scroll | Look around / change distance |
| M | Map, search, waypoint, GPS, city tour, Street View link |
| R / L / H | Recover, toggle headlights, hold horn |
| Esc / U | Pause and settings / toggle HUD |
| Standard gamepad | Left stick, RT/LT pedals, A brake, X recover, Y camera, B horn, LB rear, RB lights, Select map, Start pause |
| Touch | Left/right arrows, up/down pedals, P handbrake, top camera/map/pause, drag and pinch map |

Audio starts disabled. Enable it in settings. Press Esc after driving to inspect frame rate. If the computer struggles, use Low, turn off traffic or reduce the browser window. Enable the coordinates option in settings to identify a street while driving. The displayed height is a relative model offset.

## Local development

Node 20 or newer runs the data compiler, tests and release packager without installed dependencies. Python 3 is only needed for the optional server. Run these from the extracted project root.

```sh
node tools/import.mjs
node tools/inventory.cjs
npm test
npm run build
npm run dev
```

Open http://127.0.0.1:5173 in a browser when the server is running. Stop it with Ctrl+C. Source files are ordinary scripts sharing a Drive namespace so a local file works without ES module fetches. The production HTML is generated. Edit the source files and rebuild.

| Folder or file | Responsibility |
| --- | --- |
| data/osm.json, query.overpassql | Source dataset and bounded query |
| tools/import.mjs | Coordinate projection, road direction, access, grades, place and geometry extraction |
| data/city.js, places.geojson | Game database and portable point index |
| tools/inventory.cjs | Structure and held-back building inventories |
| src/geo.js, navigation.js, map.js | Surface queries, spatial index, directed A*, guidance, map |
| src/vehicle.js, camera.js | Dynamics and views |
| src/streets.js, architecture.js, world.js | Structures, terrain, nearby cells, lighting, weather |
| src/assets.js, traffic.js, audio.js | Original car adapted from supplied game, model geometry, textures, actors and synthesized audio |
| src/main.js, style.css, index.html | Input, settings, lifecycle and interface |
| tests | Repeatable logic and scene checks with sample output |
| vendor/three.js | Bundled Three.js r160 with its MIT license |

## Update the map

Run data/query.overpassql in https://overpass-turbo.eu/ and export raw OSM JSON into data/osm.json. Retain a backup before replacing the snapshot. Rerun the commands above. Review changed OSM IDs in the grade exceptions, named crossing labels, tour, train sequence and tests. The importer stops if new turn-restriction relations appear because they need explicit support. Check that the train sequence is continuous before releasing data changes.

For an optional local elevation input use an appropriately licensed, void-filled, big-endian N22E074.hgt file in data/ with 1201 or 3601 samples per side. The importer averages a small neighbourhood and resamples to a 50 m grid. This experimental path requires a fresh slope, water, terrain and structure review. It is not enabled in this release. Source rights and attribution for any added DEM are the maintainer's responsibility.

## Deploy

Run npm run build. Serve the contents of dist as a static website over HTTPS with index.html as the entry point. A static host can use npm run build as the build command and dist as the publish directory. No environment variables or backend are required. Keep the OSM credit on the map, the data license and attribution, the Three.js notice and a link or offer for the underlying OSM-derived database alongside any distributed release. Do not deploy the whole development folder unless you intend to share its contents.

## Sources

Map database © OpenStreetMap contributors, Open Database License 1.0. See https://www.openstreetmap.org/copyright and https://opendatacommons.org/licenses/odbl/1-0/. The OSM-derived database is included under ODbL. The separate municipal point references, local reporting and data limitations are documented in ACCURACY.md. No Google imagery is included. The optional Street View link passes your in-game location to Google when you open it. No external asset requests are needed for play.
