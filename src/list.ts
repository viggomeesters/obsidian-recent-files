// The list rules, free of Obsidian: an ordered list of vault paths, most recently opened first.

/** The fixed length of the list; there is no setting for it. */
export const MAX_FILES = 250;

/** When each listed path was last opened, in milliseconds since 1970. A path without a time is older than times were kept. */
export type Times = Record<string, number>;

/** What is stored in data.json. `times` came later; data without it still reads. */
export interface Stored {
	files: string[];
	times: Times;
}

/** Reads stored data of any shape: keeps the strings, drops duplicates, cuts to the maximum. */
export function parseStored(raw: unknown): string[] {
	if (typeof raw !== "object" || raw === null || !("files" in raw) || !Array.isArray(raw.files)) return [];
	const files: unknown[] = raw.files;
	const paths = files.filter((entry): entry is string => typeof entry === "string" && entry !== "");
	return [...new Set(paths)].slice(0, MAX_FILES);
}

function own(times: object, path: string): boolean {
	return Object.prototype.hasOwnProperty.call(times, path);
}

/** The time of `path`, if it has one (a path named like an object property, such as `constructor`, included). */
export function timeOf(times: Times, path: string): number | undefined {
	return own(times, path) ? times[path] : undefined;
}

/** Reads the stored times: finite positive numbers only, and only for paths that are listed. */
export function parseTimes(raw: unknown, paths: readonly string[]): Times {
	if (typeof raw !== "object" || raw === null || !("times" in raw)) return {};
	const stored = raw.times;
	if (typeof stored !== "object" || stored === null || Array.isArray(stored)) return {};
	const times: Times = {};
	for (const path of paths) {
		if (!own(stored, path)) continue;
		const time: unknown = (stored as Record<string, unknown>)[path];
		if (typeof time === "number" && Number.isFinite(time) && time > 0) times[path] = time;
	}
	return times;
}

/**
 * The file at `path` was opened at `now`: the times after that. The same object comes back when the time
 * stays in the same minute (the rows show minutes), so focusing the file on top again does not write each time.
 */
export function touched(times: Times, path: string, now: number): Times {
	const before = timeOf(times, path);
	if (before !== undefined && Math.floor(before / 60_000) === Math.floor(now / 60_000)) return times;
	return { ...times, [path]: now };
}

/**
 * The times that belong to the listed paths; after a rename the time moves along with its path.
 * When a file is renamed onto a listed path, the newer of the two times stays: the row that remains is the
 * higher one in the list (see `renamed`), and the list is newest first.
 */
export function timesFor(times: Times, paths: readonly string[], oldPath?: string, newPath?: string): Times {
	const moved: Times = {};
	for (const [path, time] of Object.entries(times)) {
		let to = path;
		if (oldPath !== undefined && newPath !== undefined) {
			if (path === oldPath) to = newPath;
			else if (isInside(path, oldPath)) to = newPath + path.slice(oldPath.length);
		}
		const other = timeOf(moved, to);
		moved[to] = other === undefined ? time : Math.max(other, time);
	}
	const kept: Times = {};
	for (const path of paths) {
		const time = timeOf(moved, path);
		if (time !== undefined) kept[path] = time;
	}
	return kept;
}

export function sameTimes(a: Times, b: Times): boolean {
	const keys = Object.keys(a);
	return keys.length === Object.keys(b).length && keys.every((k) => timeOf(b, k) === a[k]);
}

const DAY = 24 * 60 * 60 * 1000;

/** Midnight at the start of the local day of `time`. */
function dayStart(time: number): number {
	const d = new Date(time);
	d.setHours(0, 0, 0, 0);
	return d.getTime();
}

/** How many local calendar days `time` lies before `now`: 0 is today, 1 yesterday. Rounded, so a summer-time day still counts as one. */
export function daysAgo(time: number, now: number): number {
	return Math.round((dayStart(now) - dayStart(time)) / DAY);
}

/** The day group of a row: the local date as yyyy-mm-dd, or "" for a path without a time. */
export function dayKey(time: number | undefined): string {
	if (time === undefined) return "";
	const d = new Date(time);
	const pad = (n: number): string => String(n).padStart(2, "0");
	return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** The file at `path` was opened: it goes to the top, once. */
export function opened(paths: readonly string[], path: string): string[] {
	return [path, ...paths.filter((p) => p !== path)].slice(0, MAX_FILES);
}

function isInside(path: string, folder: string): boolean {
	return path.startsWith(folder + "/");
}

/** The file or folder at `path` was deleted: it and everything in it leave the list. */
export function removed(paths: readonly string[], path: string): string[] {
	return paths.filter((p) => p !== path && !isInside(p, path));
}

/**
 * The file or folder at `oldPath` now lives at `newPath`: entries keep their place under the new path.
 * When a file is moved over a listed one, the two become one row at the higher of their two places, so nothing shows twice.
 */
export function renamed(paths: readonly string[], oldPath: string, newPath: string): string[] {
	const moved = paths.map((p) => {
		if (p === oldPath) return newPath;
		if (isInside(p, oldPath)) return newPath + p.slice(oldPath.length);
		return p;
	});
	return [...new Set(moved)];
}

export function sameList(a: readonly string[], b: readonly string[]): boolean {
	return a.length === b.length && a.every((p, i) => p === b[i]);
}

/**
 * Whether a shown file name matches the search field: every word of the query occurs in the name,
 * in any order and without regard to case. An empty or blank query matches every name.
 */
export function matchesQuery(name: string, query: string): boolean {
	const lower = name.toLowerCase();
	return query
		.toLowerCase()
		.split(/\s+/)
		.every((word) => lower.includes(word));
}
