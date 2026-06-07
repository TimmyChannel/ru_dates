import {
	addDays,
	addMonths,
	addWeeks,
	addYears,
	format,
	getDay,
	getISOWeek,
	getISOWeekYear,
	getMonth,
	getYear,
} from "date-fns";

export type Granularity = "day" | "week" | "month" | "year";

export interface DateMatch {
	originalText: string;
	displayDate: string;
	wikilink: string;
	granularity: Granularity;
}

export interface RuDatesSettings {
	enableDays: boolean;
	enableWeeks: boolean;
	enableMonths: boolean;
	enableYears: boolean;
	weekStartsMonday: boolean;
	dateFormat: string;
	monthFormat: string;
	weekFormat: string;
	yearFormat: string;
}

export interface TextMatch {
	text: string;
	startCh: number;
}

export const DEFAULT_SETTINGS: RuDatesSettings = {
	enableDays: true,
	enableWeeks: true,
	enableMonths: true,
	enableYears: true,
	weekStartsMonday: true,
	dateFormat: "YYYY-MM-DD",
	monthFormat: "YYYY-MM",
	weekFormat: "YYYY-WWW",
	yearFormat: "YYYY",
};

const RELATIVE_DAYS: Record<string, number> = {
	позавчера: -2,
	вчера: -1,
	вчерашний: -1,
	сегодня: 0,
	сегодняшний: 0,
	завтра: 1,
	завтрашний: 1,
	послезавтра: 2,
};

const WEEKDAYS: Record<string, number> = {
	понедельник: 1,
	понедельника: 1,
	понедельнику: 1,
	вторник: 2,
	вторника: 2,
	вторнику: 2,
	среда: 3,
	среды: 3,
	среду: 3,
	среде: 3,
	четверг: 4,
	четверга: 4,
	четвергу: 4,
	пятница: 5,
	пятницы: 5,
	пятницу: 5,
	пятнице: 5,
	суббота: 6,
	субботы: 6,
	субботу: 6,
	субботе: 6,
	воскресенье: 0,
	воскресенья: 0,
	воскресенью: 0,
};

const WEEK_PHRASES: Record<string, number> = {
	"на этой неделе": 0,
	"эта неделя": 0,
	"на прошлой неделе": -1,
	"прошлая неделя": -1,
	"на следующей неделе": 1,
	"следующая неделя": 1,
	"через неделю": 1,
	"через две недели": 2,
	"две недели назад": -2,
};

const RELATIVE_MONTHS: Record<string, number> = {
	"в прошлом месяце": -1,
	"прошлый месяц": -1,
	"в этом месяце": 0,
	"этот месяц": 0,
	"в следующем месяце": 1,
	"следующий месяц": 1,
	"через месяц": 1,
	"через два месяца": 2,
	"два месяца назад": -2,
};

const MONTH_NAMES: Record<string, number> = {
	январе: 1,
	января: 1,
	январь: 1,
	феврале: 2,
	февраля: 2,
	февраль: 2,
	марте: 3,
	марта: 3,
	март: 3,
	апреле: 4,
	апреля: 4,
	апрель: 4,
	мае: 5,
	мая: 5,
	май: 5,
	июне: 6,
	июня: 6,
	июнь: 6,
	июле: 7,
	июля: 7,
	июль: 7,
	августе: 8,
	августа: 8,
	август: 8,
	сентябре: 9,
	сентября: 9,
	сентябрь: 9,
	октябре: 10,
	октября: 10,
	октябрь: 10,
	ноябре: 11,
	ноября: 11,
	ноябрь: 11,
	декабре: 12,
	декабря: 12,
	декабрь: 12,
};

const RELATIVE_YEARS: Record<string, number> = {
	"в прошлом году": -1,
	"прошлый год": -1,
	"в этом году": 0,
	"этот год": 0,
	"в следующем году": 1,
	"следующий год": 1,
	"через год": 1,
};

const EXPLICIT_YEAR_RE = /^(?:в\s+)?(20\d{2})\s*(?:года|году|год)?$/i;
const MONTH_YEAR_RE = /^в\s+([\p{L}]+)\s+(20\d{2})\s*(?:года|году|год)?$/iu;

interface PhraseEntry {
	text: string;
	granularity: Granularity;
}

function isWordChar(char: string): boolean {
	return /[\p{L}\p{N}]/u.test(char);
}

function hasWordBoundaryBefore(text: string, startCh: number): boolean {
	if (startCh === 0) {
		return true;
	}
	return !isWordChar(text[startCh - 1] ?? "");
}

function hasWordBoundaryAfter(text: string, endCh: number): boolean {
	if (endCh >= text.length) {
		return true;
	}
	return !isWordChar(text[endCh] ?? "");
}

function toDateFnsFormat(template: string): string {
	return template.replace(/YYYY/g, "yyyy").replace(/DD/g, "dd").replace(/MM/g, "MM");
}

function formatWeekDate(date: Date, template: string): string {
	const year = getISOWeekYear(date);
	const week = String(getISOWeek(date)).padStart(2, "0");
	return template.replace(/YYYY/g, String(year)).replace(/WW/g, week);
}

function formatYearDate(date: Date, template: string): string {
	return template.replace(/YYYY/g, String(getYear(date)));
}

function formatMonthDate(year: number, month: number, template: string): string {
	const date = new Date(year, month - 1, 1);
	return format(date, toDateFnsFormat(template));
}

function buildWikilink(datePart: string, originalText: string): string {
	return `[[${datePart}|${originalText}]]`;
}

function resolveWeekday(weekday: number, now: Date): Date {
	const today = getDay(now);
	let diff = weekday - today;
	if (diff <= 0) {
		diff += 7;
	}
	return addDays(now, diff);
}

function resolveNamedMonth(monthNum: number, now: Date): { year: number; month: number } {
	const currentMonth = getMonth(now) + 1;
	const currentYear = getYear(now);
	if (monthNum < currentMonth) {
		return { year: currentYear + 1, month: monthNum };
	}
	if (monthNum === currentMonth) {
		return { year: currentYear, month: monthNum };
	}
	return { year: currentYear, month: monthNum };
}

function collectPhrases(settings: RuDatesSettings): PhraseEntry[] {
	const phrases: PhraseEntry[] = [];

	if (settings.enableDays) {
		for (const text of Object.keys(RELATIVE_DAYS)) {
			phrases.push({ text, granularity: "day" });
		}
		for (const text of Object.keys(WEEKDAYS)) {
			phrases.push({ text, granularity: "day" });
			phrases.push({ text: `в ${text}`, granularity: "day" });
			if (text.startsWith("втор")) {
				phrases.push({ text: `во ${text}`, granularity: "day" });
			}
		}
	}

	if (settings.enableWeeks) {
		for (const text of Object.keys(WEEK_PHRASES)) {
			phrases.push({ text, granularity: "week" });
		}
	}

	if (settings.enableMonths) {
		for (const text of Object.keys(RELATIVE_MONTHS)) {
			phrases.push({ text, granularity: "month" });
		}
		for (const text of Object.keys(MONTH_NAMES)) {
			phrases.push({ text, granularity: "month" });
			phrases.push({ text: `в ${text}`, granularity: "month" });
		}
	}

	if (settings.enableYears) {
		for (const text of Object.keys(RELATIVE_YEARS)) {
			phrases.push({ text, granularity: "year" });
		}
	}

	phrases.sort((a, b) => b.text.length - a.text.length);
	return phrases;
}

function tryPhraseMatch(
	text: string,
	startCh: number,
	settings: RuDatesSettings,
): TextMatch | null {
	const slice = text.slice(startCh).toLowerCase();
	const phrases = collectPhrases(settings);

	for (const phrase of phrases) {
		if (!slice.startsWith(phrase.text)) {
			continue;
		}
		const endCh = startCh + phrase.text.length;
		if (!hasWordBoundaryAfter(text, endCh)) {
			continue;
		}
		return { text: text.slice(startCh, endCh), startCh };
	}

	return null;
}

function tryRegexMatch(text: string, startCh: number, settings: RuDatesSettings): TextMatch | null {
	const slice = text.slice(startCh);

	if (settings.enableMonths && settings.enableYears) {
		const monthYearMatch = slice.match(MONTH_YEAR_RE);
		if (monthYearMatch && monthYearMatch.index === 0) {
			const endCh = startCh + monthYearMatch[0].length;
			if (hasWordBoundaryAfter(text, endCh)) {
				return { text: text.slice(startCh, endCh), startCh };
			}
		}
	}

	if (settings.enableYears) {
		const yearMatch = slice.match(EXPLICIT_YEAR_RE);
		if (yearMatch && yearMatch.index === 0) {
			const endCh = startCh + yearMatch[0].length;
			if (hasWordBoundaryAfter(text, endCh)) {
				return { text: text.slice(startCh, endCh), startCh };
			}
		}
	}

	return null;
}

export function findMatchAt(
	text: string,
	startCh: number,
	settings: RuDatesSettings,
): TextMatch | null {
	if (!hasWordBoundaryBefore(text, startCh)) {
		return null;
	}

	return tryPhraseMatch(text, startCh, settings) ?? tryRegexMatch(text, startCh, settings);
}

export function findLongestMatch(
	textBefore: string,
	settings: RuDatesSettings,
): TextMatch | null {
	for (let startCh = textBefore.length; startCh >= 0; startCh--) {
		if (!hasWordBoundaryBefore(textBefore, startCh)) {
			continue;
		}
		const match =
			tryPhraseMatch(textBefore, startCh, settings) ??
			tryRegexMatch(textBefore, startCh, settings);
		if (match && match.startCh + match.text.length === textBefore.length) {
			return match;
		}
	}
	return null;
}

export function resolveDate(
	text: string,
	now: Date,
	settings: RuDatesSettings,
): DateMatch | null {
	const normalized = text.toLowerCase().trim();

	const monthYearMatch = normalized.match(MONTH_YEAR_RE);
	if (monthYearMatch && settings.enableMonths && settings.enableYears) {
		const monthName = monthYearMatch[1].toLowerCase();
		const year = parseInt(monthYearMatch[2], 10);
		const monthNum = MONTH_NAMES[monthName];
		if (monthNum) {
			const datePart = formatMonthDate(year, monthNum, settings.monthFormat);
			return {
				originalText: text,
				displayDate: datePart,
				wikilink: buildWikilink(datePart, text),
				granularity: "month",
			};
		}
	}

	const explicitYearMatch = normalized.match(EXPLICIT_YEAR_RE);
	if (explicitYearMatch && settings.enableYears) {
		const year = parseInt(explicitYearMatch[1], 10);
		const datePart = String(year);
		return {
			originalText: text,
			displayDate: datePart,
			wikilink: buildWikilink(datePart, text),
			granularity: "year",
		};
	}

	if (settings.enableYears && normalized in RELATIVE_YEARS) {
		const offset = RELATIVE_YEARS[normalized];
		const date = addYears(now, offset);
		const datePart = formatYearDate(date, settings.yearFormat);
		return {
			originalText: text,
			displayDate: datePart,
			wikilink: buildWikilink(datePart, text),
			granularity: "year",
		};
	}

	if (settings.enableMonths && normalized in RELATIVE_MONTHS) {
		const offset = RELATIVE_MONTHS[normalized];
		const date = addMonths(now, offset);
		const datePart = format(date, toDateFnsFormat(settings.monthFormat));
		return {
			originalText: text,
			displayDate: datePart,
			wikilink: buildWikilink(datePart, text),
			granularity: "month",
		};
	}

	if (settings.enableMonths) {
		const monthKey = normalized.startsWith("в ") ? normalized.slice(2) : normalized;
		if (monthKey in MONTH_NAMES) {
			const monthNum = MONTH_NAMES[monthKey];
			const { year, month } = resolveNamedMonth(monthNum, now);
			const datePart = formatMonthDate(year, month, settings.monthFormat);
			return {
				originalText: text,
				displayDate: datePart,
				wikilink: buildWikilink(datePart, text),
				granularity: "month",
			};
		}
	}

	if (settings.enableWeeks && normalized in WEEK_PHRASES) {
		const offset = WEEK_PHRASES[normalized];
		const date = addWeeks(now, offset);
		const datePart = formatWeekDate(date, settings.weekFormat);
		return {
			originalText: text,
			displayDate: datePart,
			wikilink: buildWikilink(datePart, text),
			granularity: "week",
		};
	}

	if (settings.enableDays && normalized in RELATIVE_DAYS) {
		const offset = RELATIVE_DAYS[normalized];
		const date = addDays(now, offset);
		const datePart = format(date, toDateFnsFormat(settings.dateFormat));
		return {
			originalText: text,
			displayDate: datePart,
			wikilink: buildWikilink(datePart, text),
			granularity: "day",
		};
	}

	if (settings.enableDays) {
		const weekdayKey = normalized.startsWith("в ")
			? normalized.slice(2)
			: normalized.startsWith("во ")
				? normalized.slice(3)
				: normalized;
		if (weekdayKey in WEEKDAYS) {
			const weekday = WEEKDAYS[weekdayKey];
			const date = resolveWeekday(weekday, now);
			const datePart = format(date, toDateFnsFormat(settings.dateFormat));
			return {
				originalText: text,
				displayDate: datePart,
				wikilink: buildWikilink(datePart, text),
				granularity: "day",
			};
		}
	}

	return null;
}

export function resolveAll(
	query: string,
	settings: RuDatesSettings,
	now: Date = new Date(),
): DateMatch[] {
	const match = resolveDate(query, now, settings);
	return match ? [match] : [];
}

interface TextReplacement {
	start: number;
	end: number;
	wikilink: string;
}

function findAllMatchesInText(
	text: string,
	settings: RuDatesSettings,
	now: Date,
): TextReplacement[] {
	const results: TextReplacement[] = [];
	let i = 0;

	while (i < text.length) {
		if (!hasWordBoundaryBefore(text, i)) {
			i++;
			continue;
		}

		const match = findMatchAt(text, i, settings);
		if (match) {
			const resolved = resolveDate(match.text, now, settings);
			if (resolved) {
				results.push({
					start: match.startCh,
					end: match.startCh + match.text.length,
					wikilink: resolved.wikilink,
			 });
				i = match.startCh + match.text.length;
				continue;
			}
		}
		i++;
	}

	return results;
}

export function replaceTextDates(
	text: string,
	settings: RuDatesSettings,
	now: Date = new Date(),
): string {
	const matches = findAllMatchesInText(text, settings, now);
	if (matches.length === 0) {
		return text;
	}

	matches.sort((a, b) => b.start - a.start);
	let result = text;
	for (const m of matches) {
		result = result.slice(0, m.start) + m.wikilink + result.slice(m.end);
	}
	return result;
}
