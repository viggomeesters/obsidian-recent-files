# How it works

## What is stored

`<vault>/.obsidian/plugins/recently-opened/data.json` holds one ordered list of vault paths, most recently opened first:

```json
{
  "files": ["Trip to Lisbon.md", "recipes/Sourdough recipe.md"],
  "times": { "Trip to Lisbon.md": 1797926400000, "recipes/Sourdough recipe.md": 1797840000000 }
}
```

`times` holds, per listed path, when it was last opened (milliseconds since 1970). It came in a later version: data without it still reads, and a path without a time shows under **Earlier** until it is opened again. An older version of the plugin (0.2.0 or earlier) reads `files` but writes it back without `times` and cut to 50 paths on its next change. Through a sync service that erases the times and 200 paths on every device, so update the plugin on all synced devices together.

The list holds at most 250 paths (`MAX_FILES` in `src/list.ts`). There is no setting for it. The file is written each time the list or a time changes, one write after the other. A time is kept to the minute: focusing the file that is already on top again within the same minute writes nothing. A new time is never older than the time on top (a clock set back, or a device whose clock is behind), so the list stays newest first.

## Events

| Event | What happens to the list |
| --- | --- |
| A file is opened, or its already open tab gets the focus (`workspace` `file-open`) | Its path moves to the top with the current time; it is listed once. Past 250, the oldest path drops off with its time. |
| A file is renamed or moved (`vault` `rename`) | Its path is replaced in place, so the row keeps its position. |
| A folder is renamed or moved | Every listed path inside it gets the new folder path. |
| A file or folder is deleted (`vault` `delete`) | The path, and every listed path inside the folder, is removed. |
| `data.json` changes from outside (a sync service) | The list is read again. |

Any kind of file that opens in a tab counts, not only notes. Notes show without `.md`; other files show with their extension. The full path is the tooltip.

The rules are pure functions in `src/list.ts`, free of Obsidian, with tests in `test/list.test.ts`.

## The view

The view (`src/view.ts`) draws the list from path lookups only: at most 250 calls to `vault.getFileByPath`. It never lists the vault or reads a file. A path that is not a file at that moment is skipped, so a file deleted while Obsidian was closed shows no row. Its path stays in `data.json` until it drops off the end: on a device whose files are still syncing, "not here yet" must not erase the list for every device. The row of the active file is highlighted.

Rows are grouped by the local day they were last opened: **Today**, **Yesterday**, the weekday within the past week, then the date (in the app's language, through Obsidian's `moment`). Because the list is newest first, each day is one run of rows, and a heading is drawn only above a run that has a row to show, so the search hides empty days. Each row shows the time on the right, always in 24-hour notation (`HH:mm`, for example 14:05), whatever the app language. Once a minute the view checks whether the date changed and then redraws, so after midnight Today becomes Yesterday.

After a delete or rename the view is redrawn once the burst of events has settled (20 ms), also when the list itself did not change: when a folder is renamed, the files in it get their new path just after the folder's own event.

A click opens the file in the current tab; Ctrl/Cmd-click opens it in a new tab. A row drags like a file of the file explorer: it starts the drag through the app's drag manager (not in the public API) and, when that is missing, carries a wikilink as plain text.

A search field (Obsidian's own `SearchComponent`) sits above the list. Typing redraws only the list, never the field, so the caret stays put. A row is shown when every word of the query occurs in its shown name, without regard to case (`matchesQuery` in `src/list.ts`); an empty field shows the whole list. The filter looks only at the listed paths, never the vault. Escape empties a filled field (an empty one leaves the key to the app), the down arrow moves to the first row, Enter opens the first row and Ctrl/Cmd+Enter opens it in a new tab; the up arrow on the first row goes back to the field. The query lives only in the open view and is not stored.

Every row can take the keyboard focus (`tabindex="0"`), shown by an outline. Tab and Shift+Tab, or the up and down arrows, move between rows; Enter opens the focused file and Ctrl/Cmd+Enter opens it in a new tab. Ctrl/Cmd+Enter is registered on the view's own key scope, because the app takes that key combination before a listener on a row sees it; the other keys are plain `keydown` listeners on the rows. A redraw keeps the scroll position and puts the focus back on the row of the same file, or on the row at the same position when that file was just renamed or deleted.

## Obsidian version

The plugin needs Obsidian 1.15.1 or later (`minAppVersion`). That is the version it is tested on; it is not tried on older ones.

## Where the view sits

The first time the plugin runs in a vault (there is no `data.json` yet) it adds the view to the left sidebar. After that the workspace layout is yours: move the view, or close it and bring it back with the command **Show the list**. The plugin does not re-add a view you closed. On a second device that receives a synced `data.json` but not the workspace layout, use the command once.

## What it does not do

No settings, no filters, no pinning, no clearing, no file menu on the rows, no network access.
