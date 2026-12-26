# Myrgic Isles

**Small islands in one sea. Fish, sail, keep critters, have friends over.**

[![A boat at dusk beside Hearth Isle](media/hero-dusk.webp)](https://myrgic.com/isles/)

### [Play](https://myrgic.com/isles/play/) · [What it is](https://myrgic.com/isles/)

It runs in the browser, on a computer, tablet or phone. It's free and needs no account.
Your game is saved in your own browser, and friends come over by a link that joins your
browsers directly. It's an alpha, so new things arrive often and now and then something
breaks.

## What this repository is

The published site and game, already built. There is no source to edit here, and each
release replaces the files.

| | |
|---|---|
| `index.html`, `media/` | The homepage |
| `play/` | The game: `engine/`, and `pack/` with the islands themselves |
| `door.js`, `sw.js` | Lead anyone who played before the game moved to `play/` over to it, with their isles |
| `engine/`, `pack/`, `agent.js`, `manifest.webmanifest` at the root | Kept from 0.9.0, for old links, open pages and installed copies |

Found something broken? [Tell us](https://github.com/myrgic/isles/issues), with the
version, the browser and the device.
