# No Quest Left · Game packs

These playable snapshots retain their original Brazilian Portuguese content and legacy source files. Use English for documentation, new code and reviews. The [web portal](https://github.com/noquestleft/noquestleft) supports English, Brazilian Portuguese and Spanish. Switching languages there does not translate these standalone legacy apps.

## Install on a new machine

Use Node.js 22 or later, Git and tar. Start in an empty folder. Keep the local servers off the public internet.

```sh
git clone https://github.com/noquestleft/noquestleft
git clone https://github.com/noquestleft/game-packs
git clone https://github.com/noquestleft/assets
node game-packs/install.mjs .
cd noquestleft
npm run local
```

Open http://localhost:4173 and choose a game. The installer reads committed snapshots and pins the artwork revision. It refuses to replace existing game folders. Run tests from game-packs with `node tests/check.mjs` and `node --test dawnwalker-companion/test/*.test.mjs`.

The pack includes no player state, account credentials or personalized map corrections. GTA progress is shared with other installations running under the same OS account. Use a separate test account or disposable home directory to verify a clean setup.

## Attribution and limitations

- [Dawnwalker atlas](https://dawnwalkergameguide.wiki/map), [region outlines](https://dawnwalker.org/maps/vale-sangora) and [walkthrough](https://www.powerpyx.com/the-blood-of-dawnwalker-walkthrough-all-quests/). The guided campaign contains 163 steps. Individual source references are preserved in the campaign.
- [Gator Map](https://gatormap.com/), [mission list](https://www.pcgamer.com/games/grand-theft-auto/gta-6-mission-list/) and [completion checklist](https://www.powerpyx.com/gta-6-100-completion-checklist-guide/). The 91 mission cards and 100 editorial side entries include approximate locations and stages. These are not a guarantee of full in-game completion.
- Leaflet 1.9.4 is distributed under its [BSD license](LEAFLET-LICENSE.txt). Third-party map, game and guide materials retain their respective rights. Redistribution permissions remain unverified. The engine distribution excludes these snapshots.

## Leonida secrets

Open **Missões secretas e easter eggs** below the mission summary. Six guided routes cover 34 steps. The chapter labels are editorial recommendations unless the guide identifies a prerequisite. The tower and lighthouse routes and the Lake Bonner investigation are optional. The other three use the existing side mission completion keys. Checking an atlas point records a visit separately from completing a route.

The 244 atlas entries are individual points, including overlapping clues and multiple stages of a single event. Sorting uses straight-line distance from the current mission reference, which may be approximate. Reveal original names to search the raw atlas notes. Some notes are in Spanish or English and some points only have a location. Rebuild the local index with `node gta6-map-data/build-egg-index.cjs` after updating the atlas.

The walkthrough sources below contain spoilers. Coordinates come from the Gator Map snapshot. Controls, triggers and time windows have not been verified on a console.

- [Tower sequence](https://www.guiasgta6.com/en/easter-eggs/gta-6-vice-city-portal-tommy-vercetti/)
- [Kelly County encounter](https://gtavicecityhub.com/missions/ufo-abduction)
- [Lighthouse](https://www.videogameschronicle.com/guide/gta-6-cursed-knife-ghost-ship-easter-egg-walkthrough/)
- [Lake Bonner](https://gtadojo.com/guides/how-to-find-killer-karen)
- [Jose and the two bunkers](https://www.windowscentral.com/gaming/how-to-start-and-complete-the-gta-6-presidential-bunker-and-brainwashing-secret-mission-to-get-a-permanent-max-focus-boost)
- [Project Rumba](https://www.gtafinder.com/gta-6/guides/presidential-bunker)

### Nearby suggestions

The campaign card recommends the next eligible step of a guided mystery or a standalone clue. A chapter is the earliest editorial review, not proof of an in-game unlock. The guide never reads the console. The first story card suppresses automatic detours. Pending deadlines take priority.

The default origin is the current mission reference. Use the map center scan to explore off-route locations. This captures a point once, so moving the map to inspect a clue does not change the origin. Scan again after moving. Optional time, character and equipment filters reset on mission change or reload and never change progression.

Distances are Euclidean in atlas coordinates. The editorial limits are 800 units for routes and 320 for standalone hints. In-progress routes can also appear as explicitly labeled resumptions away from the objective. The automatic shortlist uses 35 curated standalone hints. The full 244-point atlas remains opt-in. Run `node tests/check.mjs` to check prerequisites, exclusions, map references and progress gates.

## Games and attribution

No Quest Left is an independent fan project. The official game sites are [Grand Theft Auto VI by Rockstar Games](https://www.rockstargames.com/VI) and [The Blood of Dawnwalker by Rebel Wolves and Bandai Namco](https://www.bandainamcoent.com/games/dawnwalker).

Community sources include [Gator Map](https://gatormap.com/), [Dawnwalker Game Guide](https://dawnwalkergameguide.wiki/map) and [Dawnwalker.org](https://dawnwalker.org/maps/vale-sangora). The engine’s MIT license does not cover third-party artwork, map layers, icons or guide materials. Redistribution permissions for those materials remain unverified. Check the terms of each source before reuse. For attribution corrections or removal requests, contact noquestleft@gmail.com.
