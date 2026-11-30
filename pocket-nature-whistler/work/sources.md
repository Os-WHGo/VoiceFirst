# Sources — Pocket City Whistler Village

Map: OpenStreetMap contributors (ODbL), Overpass, base 2026-06-01. Plot 220 m, turned 31°, centred on Skiers Plaza.

## Climate
- Tourism Whistler, "Whistler Weather by Month" https://www.whistler.com/weather/history/ — average annual snowfall 10.4 m; January high -1 °C / low -6 °C; April high 11 °C / low 0 °C; July high 25 °C / low 11 °C; October high 11 °C / low 3 °C; November high 4 °C / low 0 °C.
- Environment Canada, Whistler forecast page (linked from whistler.ca) https://weather.gc.ca/en/location/index.html?coords=50.117,-122.955 — late-November normals max 1 °C, min -4 °C; rain forecast at the end of November 2026.
- Tourism Whistler, hours of operation https://www.whistler.com/hours-of-operation/ — Winter 2026/27: Blackcomb November 20 – May 16, Whistler Mountain opens November 25.
- Whistler Blackcomb, Bike Park hours https://www.whistlerblackcomb.com/explore-the-resort/activities-and-events/whistler-mountain-bike-park/explore-the-park/hours-of-operation.aspx — Fitzsimmons Express (bike park) May 15 – October 12 in 2026.
- Tourism Whistler, fall things to do https://www.whistler.com/blog/post/things-to-do-in-fall-whistler/ — the green valley "peppered with yellows, golds, oranges and reds" in fall.

## Occasions
- Whistler Blackcomb, Fire & Ice https://www.whistlerblackcomb.com/explore-the-resort/activities-and-events/winter-activities/fire-and-ice.aspx — Sunday evenings, Skiers Plaza, every Sunday January 3 – March 7, 2027, 7:30 pm; skiers and riders jump through a blazing ring of fire.
- Crankworx, Spectator Info https://www.crankworx.com/whistler/spectator-info/ — "Head to the finish corral in Skiers Plaza"; Boneyard events "sitting atop Skiers Plaza".
- Whistler Blackcomb blog https://blog.whistlerblackcomb.com/2026/07/crankworx-returns-to-whistler-what-to-know-before-you-go/ — Crankworx Whistler July 24 – August 2, 2026; born in Whistler in 2004.

## Buildings (photographs looked at)
- Carleton Lodge: carletonlodge.com, whistler.com accommodation, booking.com and Gibbons photos — five storeys over the plaza patios, ochre walls with grey-blue window bays, five shallow gables with timber trim, dark grey metal hipped roof with chimneys; timber pergolas with diagonal braces over the ground-floor patios (Longhorn).
- Whistler Village Gondola base: Indagare (GLC) and Lift Blog photos — grey sided ground floor with stone piers (rentals, guest relations, tickets), glazed upper floor with railing (Garibaldi Lift Co.), long low-pitched metal roof with skylights; lift-status tower at the west corner.
- Pan Pacific Whistler Mountainside: luxetravelfamily and whattodoinwhistler photos — cream stucco, 7–8 storeys, pale grey metal hipped roofs with steep glazed gables and dormers, chimneys; stone podium.
- Ticket kiosk: octagonal, grey-blue walls, pyramid roof ("TICKETS").
- Fitzsimmons Express bottom station: grey shed with skylights and red stripe.
- Whistler Village design: Eldon Beck's Village Stroll, no right angles; Resort Municipality of Whistler, Schedule T Village Design Guidelines https://www.whistler.ca/wp-content/uploads/2023/02/Schedule-T-Whistler-Village-Design-Guidelines.pdf (not read in full).

## Longhorn Saloon (added on request)
- Gibbons Whistler, The Longhorn Saloon https://gibbonswhistler.com/venue/longhorn-saloon-grill/ — "Located right at the base of Whistler Mountain, just steps from the gondolas"; "Our expansive slopeside patio is famous for popping champagne bottles, shot skis, high-energy music"; "DJs in the afternoon keep the energy flowing throughout the evening." Photo: yellow patio umbrellas, sparklers, gondola base behind.
- USA Today 10Best https://10best.usatoday.com/awards/longhorn-saloon-whistler-british-columbia/ — patio at the base of the Whistler and Blackcomb gondolas (search snippet).
- OSM node "Longhorn Bar and Grill" on the plaza face of Carleton Lodge.

## Tooling notes
- prep.py (skill copy) patched to skip boats when no water lies inside the plot (it crashed on empty water).
- Renders made with a copy of render.mjs that adds --no-sandbox (Chrome runs as root in this container).

## Pocket Nature version (real terrain)
- Plot 480 m, north-up, centred 50.112451, -122.95409; Terrarium tiles at zoom 14 (6.1 m/px), relief 673–742 m.
- Google Street View screenshots looked at (visual reference only, nothing traced): Westin front on Whistler Way (Dec 2009) — golden stucco, red-brown balcony bands, dark stone piers, timber cross rails; Skiers Plaza toward the Pan Pacific (Nov 2012) — taupe stucco, round stone corner, steep grey roofs with dormers, interlocking pavers; Gondola Transit Exchange (Sep 2019) — timber bus shelters, Excalibur tower; gondola base from the snow (Dec 2009) — lift-status tower at the slope end, GLC deck with umbrellas, long grey roof; Village Stroll by Summit (Dec 2009) — taupe stucco, stone piers, repeated steep gables, birches.
- Longhorn position: OSM node 3882098244 "Longhorn Bar and Grill".
- Engine patch (skill copy): assets/nature/nature.js gains `CITY.snowRoofs` (listed add-on roof colours turn snowy in seasons with snow: true); the original is saved as nature.js.orig.

## Excalibur yard and events (photos looked at)
- Pique Newsmagazine (2023) https://www.piquenewsmagazine.com/local-news/whistler-blackcomb-shifts-to-spring-operating-hours-2023-6864827 — Excalibur Gondola terminal: raised white/grey drum with a dark glazed top band, queue maze, steps and stone walls in front, map board with a blue roof.
- Lift Blog, Excalibur Gondola Stage 1 https://liftblog.com/excalibur-gondola-whistler-blackcomb-bc/ — 2022 photos: open terminal with cabins underneath; a black stage with a big screen, white tents and fences set up on the ski-out beside the lifts.
- Alamy stock photos (winter and summer, captions only used to identify the place): snow-covered ski-out with the Excalibur terminal; bike-park queue at the Excalibur Gondola in summer.
- Engine patch: `CITY.eventOnly` (add-on faces in listed colours drawn only in one season) added to nature.js next to `snowRoofs`.

## Reference set from the user (Google Drive zip "pocket-city-whistler-referencias.zip", 29 Nov 2026)
Private reference photos, used only to read colours and forms (not copied into the page): Westin (beige stucco, rust trim,
glazed gables, stone base), Sundial (ochre above red-brown floors, grey roof with rows of dormers), Listel (taupe stucco,
grey standing-seam roofs, copper awning), Pan Pacific Village Centre (beige siding, stone piers, red timber balconies),
GLC (rentals below, glazed bar above, lift-status tower), Excalibur (white drum, maroon window band), Earls (blue patio
umbrellas), pools of the Westin and Pan Pacific with hot tubs. Delta Hotels and COWS lie north of the plot (Main St).

## Second reference set from the user (Drive folder of loose files, 30 Nov 2026; index INDICE.md)
Viewed: aerea-verano (ski-out and Boneyard as bare dirt in summer), mapa-satelite-skiers-plaza, explanada-verano
(Excalibur and Fitzsimmons terminals as roofs on columns, grey ticket kiosk with blue pyramid roof, paved plaza, GLC),
explanada-verano-cola (lift sheds with cedar-shingle roofs and red doors beside Excalibur, queue corrals, wooden
stair on the slope), crankworx-skiers-plaza (screen stage east of the gondola building, arch at the foot of the run,
tents), carleton-lodge (taupe with blue vertical bays). The index's written descriptions were used for the other lodges
(Hilton, Village Inn, Mountainside, Blackcomb Lodge, St. Andrews, Village Gate House, Whistler Peak Lodge, the
Fitzsimmons, Crystal Lodge, Conference and Visitor Centres, Gateway Loop). Not copied into the page.
- Terrain shape: work/shape.json adds the summer dirt of the ski-out (cover "sand"), snowed over in winter.

## Build steps (in order)
1. `python3 SKILL/scripts/nature/build.py --scene work/scene.json --city work/city.json --out pocket-nature-whistler.html`
2. `python3 work/mobile_patch.py pocket-nature-whistler.html` (folds the season card on phones; run after every build)
- Village Gate House turret and the Boneyard jumps are drawn in life.py (illustrative sizes); the jumps turn white in snowy seasons.
- Pan Pacific Mountainside pool deck: photo from Condé Nast Traveler sent by the user — the pool sits on a stone podium
  one storey above the plaza, between the tower wings, with blue umbrellas; red umbrellas of the restaurant below.
- Roofs: triangulation switched to shapely's constrained Delaunay so L-shaped and curved roofs have no gaps.
- Balconies are now slabs with railings on three sides; pools on sloping ground get a raised terrace.
