# No Quest Left · Private game packs

These playable snapshots retain their original Brazilian Portuguese content and legacy source files. Use English for documentation, new code and reviews. The portal language selector applies to the demo only.

## Install on a new machine

Use Node.js 22 or later, Git, tar and GitHub CLI with read access to all three repositories. Start in an empty folder. Keep these repositories and the resulting servers private.

```sh
gh repo clone noquestleft/noquestleft
gh repo clone noquestleft/game-packs
gh repo clone noquestleft/assets
node game-packs/install.mjs .
cd noquestleft
npm run local
```

Open http://localhost:4173 and choose a game. The installer reads committed snapshots and pins the artwork revision. It refuses to replace existing game folders. Run tests from game-packs with `node tests/check.mjs` and `node --test dawnwalker-companion/test/*.test.mjs`.

The pack includes no player state, account credentials or personalized map corrections. GTA progress is shared with other installations running under the same OS account. Use a separate test account or disposable home directory to verify a clean setup.

## Attribution and limitations

- [Dawnwalker atlas](https://dawnwalkergameguide.wiki/map), [region outlines](https://dawnwalker.org/maps/vale-sangora) and [walkthrough](https://www.powerpyx.com/the-blood-of-dawnwalker-walkthrough-all-quests/). The guided campaign contains 163 steps. Individual source references are preserved in the campaign.
- [Gator Map](https://gatormap.com/), [mission list](https://www.pcgamer.com/games/grand-theft-auto/gta-6-mission-list/) and [completion checklist](https://www.powerpyx.com/gta-6-100-completion-checklist-guide/). The 91 mission cards and 100 editorial side entries include approximate locations and stages. These are not a guarantee of full in-game completion.
- Leaflet 1.9.4 is distributed under its [BSD license](LEAFLET-LICENSE.txt). Third-party map, game and guide materials retain their respective rights. Redistribution permissions remain unverified. Do not include these snapshots in public builds.
