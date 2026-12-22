<p align="center">
  <img src="docs/images/hero.svg" alt="Recently Opened: the files you opened last, one click away. A panel lists five note names with the newest on top." width="100%">
</p>

<p align="center">
  <a href="#get-started"><b>Get started</b></a> ·
  <a href="LICENSE">MIT license</a> ·
  <a href="https://github.com/viggomeesters/obsidian-recent-files/releases/latest">Latest release</a>
</p>

## See it

![The Recently Opened panel in the left sidebar of Obsidian, dark theme: seven note names, the open note "Trip to Lisbon" on top and highlighted](docs/images/panel-dark.png)

*Open a note and it moves to the top of the list. Click a row to go back to that note.*

![The same panel in the light theme](docs/images/panel-light.png)

*The rows use Obsidian's own list style, so the panel follows your theme.*

## For people

You were just in a note, opened three others, and now you want the first one back. Searching for it or walking through folders breaks your train of thought.

Recently Opened keeps a short list in the sidebar of the files you opened last, newest on top:

- **Go back in one click.** The last 250 files you opened are always in the same place, grouped by day with the time you opened each one.
- **The list stays true.** Rename or move a file and its row follows; delete a file and its row is gone.
- **It is still there tomorrow.** The list survives closing and reopening Obsidian.

There is nothing to set up and there are no settings.

## Get started

The plugin is in Obsidian's [community directory](https://community.obsidian.md/plugins/recently-opened), so installing happens inside Obsidian (1.15.1 or later):

1. Open *Settings → Community plugins*, turn on community plugins if it asks, and choose **Browse**.
2. Search for **Recently Opened** and choose **Install**, then **Enable**.
3. A clock tab is added to the left sidebar; open a few notes and they show up there.

Updates then arrive through Obsidian. To install by hand instead, download `main.js`, `manifest.json` and `styles.css` from the [latest release](https://github.com/viggomeesters/obsidian-recent-files/releases/latest), put them in a new folder `<your vault>/.obsidian/plugins/recently-opened/`, restart Obsidian and enable **Recently Opened** under *Settings → Community plugins*.

Closed the panel? The command **Recently Opened: Show the list** brings it back. Ctrl/Cmd-click a row to open it in a new tab, or drag a row into a note to link to it. The list also works from the keyboard: Tab or the arrow keys move between rows, Enter opens the file and Ctrl/Cmd+Enter opens it in a new tab.

The search field at the top filters the list while you type. It looks only in the recently opened files, by name and without regard to case; with several words, a file must contain all of them. Escape empties the field, the down arrow moves to the first match and Enter opens it.

## Under the hood

The plugin listens to Obsidian's own events for a file being opened, renamed and deleted, and keeps an ordered list of at most 250 vault paths, with the time each was last opened, in its `data.json`. It has no runtime dependencies and no settings, and never lists or reads your files.

- [How it works](docs/how-it-works.md): the events, the list rules and what is stored.
- [Screenshots](docs/screenshots.md): how the images on this page are made.
- [Contributing](CONTRIBUTING.md): the one check command and the rules for changes.
- [Releasing](RELEASING.md): how a release is made, and who may make one.

## Status and privacy

Released on GitHub, listed in Obsidian's [community directory](https://community.obsidian.md/plugins/recently-opened) and in use in the maintainer's own vault. Changes are in the [changelog](CHANGELOG.md); building from source is in [CONTRIBUTING.md](CONTRIBUTING.md).

The plugin has no network access and no telemetry. The only thing it stores is the list of paths, inside your vault. Security reports: see [SECURITY.md](SECURITY.md). Taking part: the [code of conduct](CODE_OF_CONDUCT.md). Licensed under [MIT](LICENSE).
