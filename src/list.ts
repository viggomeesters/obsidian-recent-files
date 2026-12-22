// The list rules, free of Obsidian: an ordered list of vault paths, most recently opened first.

/** The fixed length of the list; there is no setting for it. */
export const MAX_FILES = 50;

/** What is stored in data.json. */
export interface Stored {
	files: string[];
}

/** Reads stored data of any shape: keeps the strings, drops duplicates, cuts to the maximum. */
export function parseStored(raw: unknown): string[] {
	if (typeof raw !== "object" || raw === null || !("files" in raw) || !Array.isArray(raw.files)) return [];
	const files: unknown[] = raw.files;
	const paths = files.filter((entry): entry is string => typeof entry === "string" && entry !== "");
	return [...new Set(paths)].slice(0, MAX_FILES);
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
 * An entry that already had the new path (a file moved over a listed one) is dropped, so nothing shows twice.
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
