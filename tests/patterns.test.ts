import { describe, expect, it } from "vitest";
import {
	DEFAULT_SETTINGS,
	findLongestMatch,
	replaceTextDates,
	resolveDate,
	type RuDatesSettings,
} from "../src/patterns";

const NOW = new Date(2026, 5, 8, 12, 0, 0); // Monday, 8 June 2026
const FRIDAY = new Date(2026, 5, 12, 12, 0, 0); // Friday, 12 June 2026
const settings: RuDatesSettings = { ...DEFAULT_SETTINGS };

function resolve(text: string, now = NOW) {
	return resolveDate(text, now, settings);
}

describe("resolveDate — days", () => {
	it("resolves сегодня", () => {
		expect(resolve("сегодня")?.wikilink).toBe("[[2026-06-08|сегодня]]");
	});

	it("resolves завтра", () => {
		expect(resolve("завтра")?.wikilink).toBe("[[2026-06-09|завтра]]");
	});

	it("resolves вчера", () => {
		expect(resolve("вчера")?.wikilink).toBe("[[2026-06-07|вчера]]");
	});

	it("resolves позавчера", () => {
		expect(resolve("позавчера")?.wikilink).toBe("[[2026-06-06|позавчера]]");
	});

	it("resolves послезавтра", () => {
		expect(resolve("послезавтра")?.wikilink).toBe("[[2026-06-10|послезавтра]]");
	});

	it("resolves weekday in genitive: воскресенья", () => {
		expect(resolve("воскресенья")?.wikilink).toBe("[[2026-06-14|воскресенья]]");
	});

	it("resolves weekday with preposition: в пятницу", () => {
		expect(resolve("в пятницу")?.wikilink).toBe("[[2026-06-12|в пятницу]]");
	});

	it("resolves weekday with vo: во вторник", () => {
		expect(resolve("во вторник")?.wikilink).toBe("[[2026-06-09|во вторник]]");
	});

	it("on Friday, в пятницу means next Friday", () => {
		const match = resolve("в пятницу", FRIDAY);
		expect(match?.displayDate).toBe("2026-06-19");
	});

	it("resolves среда accusative", () => {
		expect(resolve("среду")?.displayDate).toBe("2026-06-10");
	});
});

describe("resolveDate — weeks", () => {
	it("resolves на следующей неделе", () => {
		const match = resolve("на следующей неделе");
		expect(match?.granularity).toBe("week");
		expect(match?.displayDate).toMatch(/^2026-W\d{2}$/);
	});

	it("resolves через неделю", () => {
		expect(resolve("через неделю")?.granularity).toBe("week");
	});

	it("resolves на этой неделе", () => {
		expect(resolve("на этой неделе")?.granularity).toBe("week");
	});

	it("resolves прошлая неделя", () => {
		expect(resolve("прошлая неделя")?.granularity).toBe("week");
	});

	it("resolves через две недели", () => {
		expect(resolve("через две недели")?.granularity).toBe("week");
	});

	it("resolves две недели назад", () => {
		expect(resolve("две недели назад")?.granularity).toBe("week");
	});
});

describe("resolveDate — months", () => {
	it("resolves в следующем месяце", () => {
		expect(resolve("в следующем месяце")?.wikilink).toBe(
			"[[2026-07|в следующем месяце]]",
		);
	});

	it("resolves в этом месяце", () => {
		expect(resolve("в этом месяце")?.wikilink).toBe("[[2026-06|в этом месяце]]");
	});

	it("resolves в прошлом месяце", () => {
		expect(resolve("в прошлом месяце")?.wikilink).toBe(
			"[[2026-05|в прошлом месяце]]",
		);
	});

	it("resolves named month in future: в июле", () => {
		expect(resolve("в июле")?.wikilink).toBe("[[2026-07|в июле]]");
	});

	it("resolves named month in past → next year: в марте", () => {
		expect(resolve("в марте")?.wikilink).toBe("[[2027-03|в марте]]");
	});

	it("resolves month name without preposition: июля", () => {
		expect(resolve("июля")?.displayDate).toBe("2026-07");
	});

	it("resolves через месяц", () => {
		expect(resolve("через месяц")?.displayDate).toBe("2026-07");
	});

	it("resolves через два месяца", () => {
		expect(resolve("через два месяца")?.displayDate).toBe("2026-08");
	});

	it("resolves два месяца назад", () => {
		expect(resolve("два месяца назад")?.displayDate).toBe("2026-04");
	});

	it("resolves explicit month and year: в июле 2027 года", () => {
		expect(resolve("в июле 2027 года")?.wikilink).toBe(
			"[[2027-07|в июле 2027 года]]",
		);
	});
});

describe("resolveDate — years", () => {
	it("resolves в следующем году", () => {
		expect(resolve("в следующем году")?.wikilink).toBe("[[2027|в следующем году]]");
	});

	it("resolves в этом году", () => {
		expect(resolve("в этом году")?.wikilink).toBe("[[2026|в этом году]]");
	});

	it("resolves в прошлом году", () => {
		expect(resolve("в прошлом году")?.wikilink).toBe("[[2025|в прошлом году]]");
	});

	it("resolves explicit past year: в 2025 году", () => {
		expect(resolve("в 2025 году")?.wikilink).toBe("[[2025|в 2025 году]]");
	});

	it("resolves explicit future year: 2027 году", () => {
		expect(resolve("2027 году")?.wikilink).toBe("[[2027|2027 году]]");
	});

	it("resolves через год", () => {
		expect(resolve("через год")?.displayDate).toBe("2027");
	});
});

describe("findLongestMatch", () => {
	it("prefers longer phrase: на следующей неделе", () => {
		const match = findLongestMatch("встреча на следующей неделе", settings);
		expect(match?.text).toBe("на следующей неделе");
	});

	it("matches at end of text", () => {
		const match = findLongestMatch("запланировано на завтра", settings);
		expect(match?.text).toBe("завтра");
	});

	it("returns null when no match", () => {
		expect(findLongestMatch("обычный текст", settings)).toBeNull();
	});

	it("does not match partial word", () => {
		expect(findLongestMatch("сегодняшний день", settings)).toBeNull();
	});
});

describe("replaceTextDates", () => {
	it("replaces multiple expressions in one line", () => {
		const result = replaceTextDates("завтра и в пятницу", settings, NOW);
		expect(result).toBe("[[2026-06-09|завтра]] и [[2026-06-12|в пятницу]]");
	});

	it("leaves text unchanged when no matches", () => {
		expect(replaceTextDates("hello world", settings, NOW)).toBe("hello world");
	});
});

describe("settings toggles", () => {
	it("skips days when disabled", () => {
		const s = { ...settings, enableDays: false };
		expect(resolveDate("завтра", NOW, s)).toBeNull();
	});

	it("skips weeks when disabled", () => {
		const s = { ...settings, enableWeeks: false };
		expect(resolveDate("через неделю", NOW, s)).toBeNull();
	});

	it("skips months when disabled", () => {
		const s = { ...settings, enableMonths: false };
		expect(resolveDate("в июле", NOW, s)).toBeNull();
	});

	it("skips years when disabled", () => {
		const s = { ...settings, enableYears: false };
		expect(resolveDate("в 2025 году", NOW, s)).toBeNull();
	});
});

describe("year boundary", () => {
	it("December relative month crosses year", () => {
		const dec = new Date(2026, 11, 20);
		expect(resolveDate("в следующем месяце", dec, settings)?.displayDate).toBe(
			"2027-01",
		);
	});

	it("January relative month stays in same year", () => {
		const jan = new Date(2026, 0, 5);
		expect(resolveDate("в следующем месяце", jan, settings)?.displayDate).toBe(
			"2026-02",
		);
	});
});
