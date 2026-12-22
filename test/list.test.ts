import assert from "node:assert/strict";
import { test } from "node:test";
import {
	dayKey,
	daysAgo,
	MAX_FILES,
	matchesQuery,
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
} from "../src/list.ts";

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

test("the list keeps up to 250 files", () => {
	assert.equal(MAX_FILES, 250);
});

test("stored times are read for listed paths only, and only as positive numbers", () => {
	const raw = { files: ["a.md", "b.md", "c.md"], times: { "a.md": 1000, "b.md": "x", "c.md": -1, "gone.md": 5 } };
	assert.deepEqual(parseTimes(raw, ["a.md", "b.md", "c.md"]), { "a.md": 1000 });
});

test("data from before the times gives no times", () => {
	for (const raw of [{ files: ["a.md"] }, { files: ["a.md"], times: [] }, { files: ["a.md"], times: null }, null])
		assert.deepEqual(parseTimes(raw, ["a.md"]), {});
});

test("opening a file sets its time, but not again within the same minute", () => {
	const minute = 60_000;
	const first = touched({}, "a.md", 10 * minute + 5_000);
	assert.deepEqual(first, { "a.md": 10 * minute + 5_000 });
	assert.equal(touched(first, "a.md", 10 * minute + 50_000), first);
	assert.deepEqual(touched(first, "a.md", 11 * minute), { "a.md": 11 * minute });
});

test("times follow the list: a removed path loses its time", () => {
	assert.deepEqual(timesFor({ "a.md": 1, "b.md": 2 }, ["b.md"]), { "b.md": 2 });
});

test("a renamed file or folder keeps its times under the new path", () => {
	const times = { "a.md": 1, "old/b.md": 2, "older/c.md": 3 };
	const paths = ["new.md", "new/b.md", "older/c.md"];
	assert.deepEqual(timesFor(times, paths, "a.md", "new.md"), { "new.md": 1, "older/c.md": 3 });
	assert.deepEqual(timesFor(times, paths, "old", "new"), { "new/b.md": 2, "older/c.md": 3 });
});

test("a rename onto a listed path keeps the time of the moved file", () => {
	assert.deepEqual(timesFor({ "a.md": 1, "b.md": 2 }, ["a.md"], "b.md", "a.md"), { "a.md": 2 });
	assert.deepEqual(timesFor({ "b.md": 2, "a.md": 1 }, ["a.md"], "b.md", "a.md"), { "a.md": 2 });
});

test("times compare by content", () => {
	assert.ok(sameTimes({ a: 1, b: 2 }, { b: 2, a: 1 }));
	assert.ok(!sameTimes({ a: 1 }, { a: 2 }));
	assert.ok(!sameTimes({ a: 1 }, { a: 1, b: 2 }));
});

test("days ago count local calendar days, not 24-hour spans", () => {
	const now = new Date(2026, 11, 22, 0, 30).getTime();
	assert.equal(daysAgo(new Date(2026, 11, 22, 0, 5).getTime(), now), 0);
	assert.equal(daysAgo(new Date(2026, 11, 21, 23, 55).getTime(), now), 1);
	assert.equal(daysAgo(new Date(2026, 11, 15, 12, 0).getTime(), now), 7);
	assert.equal(daysAgo(new Date(2026, 2, 28, 12, 0).getTime(), new Date(2026, 2, 30, 12, 0).getTime()), 2);
});

test("a row's day group is its local date, or empty without a time", () => {
	assert.equal(dayKey(new Date(2026, 0, 5, 23, 59).getTime()), "2026-01-05");
	assert.equal(dayKey(undefined), "");
});

test("a rename onto a listed path keeps the newer time, so the list stays newest first", () => {
	const paths = renamed(["a.md", "x.md", "b.md"], "b.md", "a.md");
	assert.deepEqual(paths, ["a.md", "x.md"]);
	assert.deepEqual(timesFor({ "a.md": 10, "x.md": 8, "b.md": 5 }, paths, "b.md", "a.md"), { "a.md": 10, "x.md": 8 });
});

test("a path named like an object property has no time until it gets one", () => {
	assert.equal(timeOf({}, "constructor"), undefined);
	assert.deepEqual(parseTimes({ files: ["constructor"], times: {} }, ["constructor"]), {});
	assert.deepEqual(timesFor({ constructor: 5 }, ["constructor"]), { constructor: 5 });
	assert.deepEqual(timesFor({}, ["toString"]), {});
	assert.deepEqual(touched({}, "constructor", 60_000), { constructor: 60_000 });
});
