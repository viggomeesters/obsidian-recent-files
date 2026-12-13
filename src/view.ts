import { ItemView, Keymap, type WorkspaceLeaf } from "obsidian";
import type RecentlyOpened from "./main.ts";

export const VIEW_TYPE = "recently-opened";

export class RecentView extends ItemView {
	private readonly plugin: RecentlyOpened;

	constructor(leaf: WorkspaceLeaf, plugin: RecentlyOpened) {
		super(leaf);
		this.plugin = plugin;
	}

	getViewType(): string {
		return VIEW_TYPE;
	}

	getDisplayText(): string {
		return "Recently opened";
	}

	getIcon(): string {
		return "clock";
	}

	async onOpen(): Promise<void> {
		this.contentEl.addClass("recently-opened");
		this.renderList();
	}

	/** Draws the whole list again; at most MAX_FILES path lookups, no vault listing. */
	renderList(): void {
		const el = this.contentEl;
		el.empty();
		const active = this.app.workspace.getActiveFile()?.path;
		let shown = 0;
		for (const path of this.plugin.paths) {
			const file = this.app.vault.getFileByPath(path);
			if (!file) continue;
			shown++;
			const row = el.createDiv({ cls: "tree-item" });
			const self = row.createDiv({ cls: "tree-item-self is-clickable recently-opened-row" });
			self.toggleClass("is-active", path === active);
			self.setAttr("aria-label", path);
			self.setAttr("data-tooltip-position", "right");
			self.createDiv({
				cls: "tree-item-inner recently-opened-name",
				text: file.extension === "md" ? file.basename : file.name,
			});
			self.addEventListener("click", (evt) => {
				void this.app.workspace.getLeaf(Keymap.isModEvent(evt)).openFile(file);
			});
		}
		if (shown === 0) el.createDiv({ cls: "pane-empty", text: "No files opened yet." });
	}
}
