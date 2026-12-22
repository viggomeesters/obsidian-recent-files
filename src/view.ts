import { type App, ItemView, Keymap, moment, Scope, SearchComponent, type TFile, type WorkspaceLeaf } from "obsidian";
import { dayKey, daysAgo, matchesQuery, timeOf } from "./list.ts";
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

/** The heading of a day group, in the app's language for weekdays and dates. */
function dayLabel(time: number | undefined, now: number): string {
	if (time === undefined) return "Earlier";
	const ago = daysAgo(time, now);
	if (ago <= 0) return "Today";
	if (ago === 1) return "Yesterday";
	const date = moment(time);
	if (ago < 7) return date.format("dddd");
	return date.format(date.year() === moment(now).year() ? "dddd D MMMM" : "D MMMM YYYY");
}

export class RecentView extends ItemView {
	private readonly plugin: RecentlyOpened;
	/** The search field and the list under it; made in onOpen, so a redraw before that does nothing. */
	private search: SearchComponent | null = null;
	private listEl: HTMLElement | null = null;
	/** The day the headings were drawn on; after midnight "Today" has to become "Yesterday". */
	private drawnDay = "";

	constructor(leaf: WorkspaceLeaf, plugin: RecentlyOpened) {
		super(leaf);
		this.plugin = plugin;
		// Ctrl/Cmd+Enter is a hotkey of the app, which takes it before a key listener on a row sees it.
		// The view's own scope comes first while the view is in use.
		this.scope = new Scope(this.app.scope);
		this.scope.register(["Mod"], "Enter", () => {
			const focused = this.contentEl.doc.activeElement;
			// In the search field the key combination opens the first match, like Enter does.
			const row = focused === this.search?.inputEl ? this.firstRow() : focused;
			const path = row && this.contentEl.contains(row) ? row.getAttribute("data-path") : null;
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
		this.contentEl.empty();
		this.contentEl.addClass("recently-opened");
		// The field is drawn once and never redrawn, so it keeps the focus and the caret while the list changes.
		const search = new SearchComponent(this.contentEl.createDiv({ cls: "recently-opened-search" }));
		search.setPlaceholder("Search recent files");
		search.inputEl.setAttr("aria-label", "Search recently opened files");
		search.onChange(() => this.renderList());
		search.inputEl.addEventListener("keydown", (evt) => this.onSearchKey(evt));
		this.search = search;
		this.listEl = this.contentEl.createDiv({ cls: "recently-opened-list" });
		this.renderList();
		this.registerInterval(
			window.setInterval(() => {
				if (dayKey(Date.now()) !== this.drawnDay) this.renderList();
			}, 60_000),
		);
	}

	private firstRow(): HTMLElement | null {
		return this.listEl?.querySelector<HTMLElement>(".recently-opened-row") ?? null;
	}

	private onSearchKey(evt: KeyboardEvent): void {
		const search = this.search;
		// A key that confirms an input method's composition is not a command.
		if (!search || evt.isComposing) return;
		if (evt.key === "Escape") {
			// Only a filled field takes Escape; an empty one leaves it to the app.
			if (search.getValue() === "") return;
			evt.preventDefault();
			evt.stopPropagation();
			search.setValue("");
			// The same path as the clear button: it updates the button and calls onChange, which redraws.
			search.onChanged();
		} else if (evt.key === "ArrowDown") {
			evt.preventDefault();
			this.firstRow()?.focus();
		} else if (evt.key === "Enter" && !evt.shiftKey && !evt.altKey && !evt.ctrlKey && !evt.metaKey) {
			// Plain Enter opens the first match; with Ctrl/Cmd it goes to the view's scope instead.
			evt.preventDefault();
			const path = this.firstRow()?.getAttribute("data-path");
			const file = path ? this.app.vault.getFileByPath(path) : null;
			if (file) void this.app.workspace.getLeaf(false).openFile(file);
		}
	}

	/** Draws the list again, filtered by the search field; at most MAX_FILES path lookups, no vault listing. */
	renderList(): void {
		const el = this.listEl;
		if (!el) return;
		const query = this.search?.getValue() ?? "";
		// A redraw must not take the keyboard focus away from the list.
		// It goes back to the row of the same file, or (the file was renamed or deleted) the same position.
		const focused = el.doc.activeElement;
		const hadFocus = focused !== null && el.contains(focused) && focused.hasAttribute("data-path");
		const focusedPath = hadFocus ? focused.getAttribute("data-path") : null;
		const focusedIndex = hadFocus
			? Array.from(el.querySelectorAll(".recently-opened-row")).indexOf(focused)
			: -1;
		const rows: HTMLElement[] = [];
		// Emptying the list scrolls it to the top; a redraw keeps the place the user scrolled to.
		const scrollTop = el.scrollTop;
		el.empty();
		const active = this.app.workspace.getActiveFile()?.path;
		const now = Date.now();
		this.drawnDay = dayKey(now);
		// The list is newest first, so each day is one run of rows; a heading starts each run that has a row to show.
		let day: string | null = null;
		let listed = 0;
		for (const path of this.plugin.paths) {
			const file = this.app.vault.getFileByPath(path);
			if (!file) continue;
			listed++;
			const name = file.extension === "md" ? file.basename : file.name;
			if (!matchesQuery(name, query)) continue;
			const time = timeOf(this.plugin.times, path);
			const key = dayKey(time);
			if (key !== day) {
				day = key;
				el.createDiv({ cls: "recently-opened-day", text: dayLabel(time, now) });
			}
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
				text: name,
			});
			if (time !== undefined) self.createDiv({ cls: "recently-opened-time", text: moment(time).format("HH:mm") });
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
					const index = rows.indexOf(self) + (evt.key === "ArrowDown" ? 1 : -1);
					// Up from the first row goes back to the search field.
					(index < 0 ? this.search?.inputEl : rows[index])?.focus();
				}
			});
			rows.push(self);
		}
		if (hadFocus) {
			const target = rows.find((r) => r.getAttribute("data-path") === focusedPath) ?? rows[Math.min(focusedIndex, rows.length - 1)];
			// No row left (the filter hides them all): the focus goes back to the search field.
			(target ?? this.search?.inputEl)?.focus({ preventScroll: true });
		}
		el.scrollTop = scrollTop;
		if (listed === 0) el.createDiv({ cls: "pane-empty", text: "No files opened yet." });
		else if (rows.length === 0) el.createDiv({ cls: "pane-empty", text: "No matching files." });
	}
}
