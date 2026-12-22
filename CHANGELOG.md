# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.3.0] - 2026-12-22

### Added

- A search field at the top of the view filters the list by file name while you type; several words must all match. Escape clears it, the down arrow moves to the first match and Enter opens it (#25).

### Changed

- The list keeps up to 250 files instead of 50, shows the time each file was last opened (24-hour, HH:mm; #29) and groups the rows by day: Today, Yesterday, the weekday within the past week, then the date. Files from before this version sit under Earlier until they are opened again. Update the plugin on every synced device together: an older version writes the list back without times and cut to 50 (#26).

## [0.2.0] - 2026-12-15

### Added

- A row can be dragged like a file in the file explorer: drop it in a note for a link, or on a tab to open it there (#19).

## [0.1.0] - 2026-12-14

First release. Needs Obsidian 1.15.1 or later, the version the plugin is tested on (#11).

### Added

- Sidebar view with the 50 most recently opened files, newest on top; click a row to open the file, Ctrl/Cmd-click for a new tab (#1).
- The list is kept across restarts; a renamed or moved file keeps its row under the new name and a deleted file leaves the list, also when a whole folder is renamed or deleted (#1).
- Command **Show the list** (#1).
- Keyboard use of the list: Tab or the arrow keys move between rows, Enter opens the file, Ctrl/Cmd+Enter opens it in a new tab (#11).
