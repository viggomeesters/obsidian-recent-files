import { type App, ItemView, Keymap, Scope, type TFile, type WorkspaceLeaf } from "obsidian";
import type RecentlyOpened from "./main.ts";

export const VIEW_TYPE = "recently-opened";

/** Obsidian's own drag of a vault file, as the file explorer starts it. Not in the public API. */
interface DragManager {
	dragFile(evt: DragEvent, file: TFile): unknown;
	onDragStart(evt: DragEvent, data: unknown): void;
}

/**
 * Starts the drag of a row. With Obsidian's drag manager the row behaves like a file of the
 * file explorer (a link in an editor, a tab in the workspace, a file for other plugins).
 * Without it the drag still carries a wikilink as plain text.
 */
function startDrag(app: App, evt: DragEvent, file: TFile): void {
	const manager = (app as unknown as { dragManager?: Partial<DragManager> }).dragManager;
	if (typeof manager?.dragFile === "function" && typeof manager.onDragStart === "function") {
		manager.onDragStart(evt, manager.dragFile(evt, file));
		return;
	}
	evt.dataTransfer?.setData("text/plain", app.fileManager.generateMarkdownLink(file, ""));
}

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
			// No row has the focus: the key combination does nothing here (it is still taken).
			if (!file) return;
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
		// It goes back to the row of the same file, or (the file was renamed or deleted) the same position.
		const focused = el.doc.activeElement;
		const hadFocus = focused !== null && el.contains(focused) && focused.hasAttribute("data-path");
		const focusedPath = hadFocus ? focused.getAttribute("data-path") : null;
		const focusedIndex = hadFocus
			? Array.from(el.querySelectorAll(".recently-opened-row")).indexOf(focused)
			: -1;
		const rows: HTMLElement[] = [];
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
			self.draggable = true;
			self.addEventListener("dragstart", (evt) => startDrag(this.app, evt, file));
			self.createDiv({
				cls: "tree-item-inner recently-opened-name",
				text: file.extension === "md" ? file.basename : file.name,
			});
			self.addEventListener("click", (evt) => {
				void this.app.workspace.getLeaf(Keymap.isModEvent(evt)).openFile(file);
			});
			self.addEventListener("keydown", (evt) => {
				if (evt.key === "Enter" && !evt.shiftKey && !evt.altKey && !evt.ctrlKey && !evt.metaKey) {
					// Plain Enter; with Ctrl/Cmd it goes to the view's scope instead.
					evt.preventDefault();
					void this.app.workspace.getLeaf(false).openFile(file);
				} else if (evt.key === "ArrowDown" || evt.key === "ArrowUp") {
					evt.preventDefault();
					rows[rows.indexOf(self) + (evt.key === "ArrowDown" ? 1 : -1)]?.focus();
				}
			});
			rows.push(self);
		}
		if (hadFocus) {
			const target = rows.find((r) => r.getAttribute("data-path") === focusedPath) ?? rows[Math.min(focusedIndex, rows.length - 1)];
			target?.focus({ preventScroll: true });
		}
		if (shown === 0) el.createDiv({ cls: "pane-empty", text: "No files opened yet." });
	}
}
