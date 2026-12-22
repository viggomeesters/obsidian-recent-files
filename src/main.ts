import { debounce, Plugin } from "obsidian";
import {
	opened,
	parseStored,
	parseTimes,
	removed,
	renamed,
	sameList,
	sameTimes,
	timeOf,
	timesFor,
	touched,
	type Stored,
	type Times,
} from "./list.ts";
import { RecentView, VIEW_TYPE } from "./view.ts";

export default class RecentlyOpened extends Plugin {
	/** Vault paths, most recently opened first. */
	paths: string[] = [];
	/** When each listed path was last opened; a path without a time predates the times. */
	times: Times = {};
	private saving: Promise<void> = Promise.resolve();
	/**
	 * Redraws the open views once a burst of events has settled. Every delete and rename asks for it,
	 * also when the list did not change: when a folder is renamed the files in it get their new path
	 * only after the folder's own event, and the list is drawn from path lookups.
	 */
	private readonly refreshViews = debounce(
		() => {
			for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE)) {
				if (leaf.view instanceof RecentView) leaf.view.renderList();
			}
		},
		20,
		true,
	);

	async onload(): Promise<void> {
		let raw: unknown = null;
		let firstRun = false;
		try {
			raw = await this.loadData();
			firstRun = raw === null || raw === undefined;
		} catch (error: unknown) {
			console.error("Recently Opened: could not read the list; starting empty", error);
		}
		this.paths = parseStored(raw);
		this.times = parseTimes(raw, this.paths);
		this.register(() => this.refreshViews.cancel());
		this.registerView(VIEW_TYPE, (leaf) => new RecentView(leaf, this));
		this.addCommand({
			id: "show",
			name: "Show the list",
			callback: () => void this.showView(true),
		});

		const { workspace, vault } = this.app;
		this.registerEvent(
			workspace.on("file-open", (file) => {
				if (file) {
					// Never older than the row on top (a clock set back, or a device whose clock is behind),
					// so the list stays newest first and each day stays one group.
					const top = this.paths[0] === undefined ? undefined : timeOf(this.times, this.paths[0]);
					const now = Math.max(Date.now(), top ?? 0);
					this.setPaths(opened(this.paths, file.path), touched(this.times, file.path, now));
				}
				// Also without a change: the highlight follows the active file.
				this.refreshViews();
			}),
		);
		this.registerEvent(
			vault.on("delete", (file) => {
				const next = removed(this.paths, file.path);
				this.setPaths(next, timesFor(this.times, next));
				this.refreshViews();
			}),
		);
		this.registerEvent(
			vault.on("rename", (file, oldPath) => {
				const next = renamed(this.paths, oldPath, file.path);
				this.setPaths(next, timesFor(this.times, next, oldPath, file.path));
				this.refreshViews();
			}),
		);

		workspace.onLayoutReady(() => {
			// Only the very first time: after that the place of the view, or its absence, is the user's
			// layout. (Checking for an open view here instead would add a second one when the plugin is
			// switched off and on, because the app brings the existing one back a moment later.)
			if (firstRun) {
				this.save();
				void this.showView(false);
			}
		});
	}

	/** data.json was changed from outside, for example by a sync service. */
	async onExternalSettingsChange(): Promise<void> {
		// First let our own writes land, then read; a file opened during the read wins over what was read.
		await this.saving;
		const before = this.paths;
		let raw: unknown;
		try {
			raw = await this.loadData();
		} catch {
			return; // half-written by the sync service; the next change is read again
		}
		if (this.paths !== before) return;
		this.paths = parseStored(raw);
		this.times = parseTimes(raw, this.paths);
		this.refreshViews();
	}

	private setPaths(next: string[], times: Times): void {
		// The times of the new list only: an entry that dropped off the end takes its time along.
		const kept = timesFor(times, next);
		if (sameList(next, this.paths) && sameTimes(kept, this.times)) return;
		this.paths = next;
		this.times = kept;
		this.save();
	}

	private save(): void {
		const data: Stored = { files: this.paths, times: this.times };
		// One write after the other, so an older list never lands on top of a newer one.
		this.saving = this.saving
			.then(() => this.saveData(data))
			.catch((error: unknown) => console.error("Recently Opened: could not save the list", error));
	}

	/** Puts the view in the left sidebar when it is not open anywhere; `reveal` also brings it to the front. */
	private async showView(reveal: boolean): Promise<void> {
		const { workspace } = this.app;
		let leaf = workspace.getLeavesOfType(VIEW_TYPE)[0];
		if (!leaf) {
			const created = workspace.getLeftLeaf(false);
			if (!created) return;
			await created.setViewState({ type: VIEW_TYPE, active: reveal });
			leaf = created;
		}
		if (reveal) await workspace.revealLeaf(leaf);
	}
}
