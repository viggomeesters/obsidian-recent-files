import { ItemView, Keymap, Scope, type WorkspaceLeaf } from "obsidian";
import type RecentlyOpened from "./main.ts";

export const VIEW_TYPE = "recently-opened";

export class RecentView extends ItemView {
	private readonly plugin: RecentlyOpened;

	constructor(leaf: WorkspaceLeaf, plugin: RecentlyOpened) {
		super(leaf);
		this.plugin = plugin;
		// Ctrl/Cmd+Enter is a hotkey of the app, which takes it before a key listener on a row sees it.
		// The view's own scope comes first while the view is in use.
		this.scope = new Scope(this.app.scope);
		this.scope.register(["Mod"], "Enter", () => {
			const focused = this.contentEl.doc.activeElement;
			const path = focused && this.contentEl.contains(focused) ? focused.getAttribute("data-path") : null;
			const file = path === null ? null : this.app.vault.getFileByPath(path);
			if (!file) return true;
			void this.app.workspace.getLeaf("tab").openFile(file);
			return false;
		});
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
		// A redraw must not take the keyboard focus away from the list.
		const focused = el.doc.activeElement;
		const focusedPath = focused && el.contains(focused) ? focused.getAttribute("data-path") : null;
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
			self.setAttr("data-path", path);
			self.tabIndex = 0;
			self.createDiv({
				cls: "tree-item-inner recently-opened-name",
				text: file.extension === "md" ? file.basename : file.name,
			});
			self.addEventListener("click", (evt) => {
				void this.app.workspace.getLeaf(Keymap.isModEvent(evt)).openFile(file);
			});
			self.addEventListener("keydown", (evt) => {
				if (evt.key === "Enter") {
					// Plain Enter; with Ctrl/Cmd it goes to the view's scope instead.
					evt.preventDefault();
					void this.app.workspace.getLeaf(false).openFile(file);
				} else if (evt.key === "ArrowDown" || evt.key === "ArrowUp") {
					evt.preventDefault();
					const rows = Array.from(el.querySelectorAll<HTMLElement>(".recently-opened-row"));
					rows[rows.indexOf(self) + (evt.key === "ArrowDown" ? 1 : -1)]?.focus();
				}
			});
			if (path === focusedPath) self.focus();
		}
		if (shown === 0) el.createDiv({ cls: "pane-empty", text: "No files opened yet." });
	}
}
