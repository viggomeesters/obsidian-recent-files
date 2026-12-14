# Screenshots

The images in `docs/images/` are captures of the running plugin in a test vault with made-up notes, never of a personal vault. `hero.svg` is drawn by hand; edit the file to change it. `social-preview.png` (1280×640) is that hero on its background colour, for the repository's social preview under *Settings → General*; after a change to the hero, render it again: put `hero.svg` at full width, vertically centred, on a 1280×640 page with background `#1e1e2a` and capture that page with a headless browser (`--window-size=1280,640 --screenshot`).

| Image | Shows |
| --- | --- |
| `panel-dark.png`, `panel-light.png` | The view in the left sidebar next to an open note, in the default dark and light theme |

## Make them again

1. Build the plugin, copy `main.js`, `manifest.json` and `styles.css` into the test vault's `.obsidian/plugins/recently-opened/` and enable it there.
2. Start Obsidian on that vault with a debugging port, for example `obsidian --remote-debugging-port=9372`, and open a handful of made-up notes so the list has rows.
3. Run:

```bash
node scripts/screenshots.mjs 9372
```

The script shows the view, captures it in the dark and the light theme and puts the theme back. It changes no notes. Look at the images before committing them.
