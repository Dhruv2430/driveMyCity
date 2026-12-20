# Dahod Drive · baseline and build plan

Reviewed the supplied HTML, its data arrays and embedded Three.js dependency. The two earlier screenshot files could not be decoded through the attachment interface. The original is retained unchanged outside the build.

1. Original coordinates use a local equirectangular approximation. 1,400 width/polyline pairs omit way identifiers, access, directions and grades. 134 rail lines and 12 water polygons are flat. 983 footprints are mixed with 18,813 generated houses. Replace these arrays with the dated raw OSM export and a reproducible local metre projection. Keep survey uncertainty explicit.
2. Construct a directed graph from shared OSM node IDs. Separate structures by tagged grade with continuous approach profiles. Use a shared height sampler for roads, bodies and camera. Test the Jhalod, Chakaliya and bypass crossings before adding scenery.
3. Replace variable-step direct yaw, instant stops and point tests with fixed-step bicycle dynamics, body probes, spring motion, analogue input and camera occlusion. Retain the original car design.
4. Replace the two-zoom teleport map and straight-line tour with route search, pan, zoom, intentional travel and guided stops on the same graph.
5. Render only mapped structures, with decorative facades. Prioritize station platforms, bridge infrastructure and street furniture. Leave unobserved lots empty.
6. Add local traffic, rail movement, sound, time and weather. Batch reusable scenery. Limit rebuilds to local cells.
7. Verify graph, grades, vehicle and scene initialization independently. Record measured timings and untested work separately.
