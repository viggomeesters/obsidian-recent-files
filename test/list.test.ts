import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_FILES, matchesQuery, opened, parseStored, removed, renamed, sameList } from "../src/list.ts";

test("an opened file goes to the top", () => {
	assert.deepEqual(opened(["a.md", "b.md"], "c.md"), ["c.md", "a.md", "b.md"]);
});

test("opening a listed file moves it up instead of listing it twice", () => {
	assert.deepEqual(opened(["a.md", "b.md", "c.md"], "c.md"), ["c.md", "a.md", "b.md"]);
});

test("the list never grows past the maximum; the oldest entry drops off", () => {
	const full = Array.from({ length: MAX_FILES }, (_, i) => `n${i}.md`);
	const next = opened(full, "new.md");
	assert.equal(next.length, MAX_FILES);
	assert.equal(next[0], "new.md");
	assert.ok(!next.includes(`n${MAX_FILES - 1}.md`));
});

test("a deleted file leaves the list", () => {
	assert.deepEqual(removed(["a.md", "b.md"], "a.md"), ["b.md"]);
});

test("a deleted folder takes its files along, but not a file that only shares the prefix", () => {
	assert.deepEqual(removed(["dir/a.md", "dir/sub/b.md", "dir.md", "dir2/c.md"], "dir"), ["dir.md", "dir2/c.md"]);
});

test("a renamed file keeps its place under the new path", () => {
	assert.deepEqual(renamed(["a.md", "b.md", "c.md"], "b.md", "moved/b2.md"), ["a.md", "moved/b2.md", "c.md"]);
});

test("a renamed folder moves every file in it", () => {
	assert.deepEqual(renamed(["old/a.md", "x.md", "old/sub/b.md", "older/c.md"], "old", "new"), [
		"new/a.md",
		"x.md",
		"new/sub/b.md",
		"older/c.md",
	]);
});

test("a rename onto a listed path leaves one entry", () => {
	assert.deepEqual(renamed(["a.md", "b.md"], "b.md", "a.md"), ["a.md"]);
});

test("a rename of a file that is not listed changes nothing", () => {
	assert.deepEqual(renamed(["a.md"], "x.md", "y.md"), ["a.md"]);
});

test("stored data of the wrong shape gives an empty list", () => {
	for (const raw of [null, undefined, 3, "x", [], {}, { files: "a.md" }]) assert.deepEqual(parseStored(raw), []);
});

test("stored data keeps strings only, once each, up to the maximum", () => {
	assert.deepEqual(parseStored({ files: ["a.md", 1, "", null, "a.md", "b.md"] }), ["a.md", "b.md"]);
	const many = Array.from({ length: MAX_FILES + 5 }, (_, i) => `n${i}.md`);
	assert.equal(parseStored({ files: many }).length, MAX_FILES);
});

test("lists compare by content and order", () => {
	assert.ok(sameList(["a", "b"], ["a", "b"]));
	assert.ok(!sameList(["a", "b"], ["b", "a"]));
	assert.ok(!sameList(["a"], ["a", "b"]));
});

test("an empty or blank query matches every name", () => {
	assert.ok(matchesQuery("Trip to Lisbon", ""));
	assert.ok(matchesQuery("Trip to Lisbon", "   "));
});

test("the query ignores case", () => {
	assert.ok(matchesQuery("Trip to Lisbon", "lisBON"));
	assert.ok(matchesQuery("trip to lisbon", "TRIP"));
});

test("every word of the query must occur in the name, in any order", () => {
	assert.ok(matchesQuery("Sourdough recipe", "recipe sour"));
	assert.ok(!matchesQuery("Sourdough recipe", "recipe rye"));
	assert.ok(matchesQuery("Sourdough recipe", "  sour   dough  "));
});

test("a name without the query does not match", () => {
	assert.ok(!matchesQuery("Trip to Lisbon", "porto"));
});
