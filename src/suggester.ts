import { EditorSuggest, type EditorSuggestContext, type EditorSuggestTriggerInfo } from "obsidian";
import type RuDatesPlugin from "./main";
import { findLongestMatch, resolveAll } from "./patterns";
import type { DateMatch } from "./patterns";

export class RuDateSuggest extends EditorSuggest<DateMatch> {
	constructor(private plugin: RuDatesPlugin) {
		super(plugin.app);
	}

	onTrigger(
		cursor: EditorSuggestContext["start"],
		editor: EditorSuggestContext["editor"],
	): EditorSuggestTriggerInfo | null {
		const textBefore = editor.getLine(cursor.line).slice(0, cursor.ch);
		const match = findLongestMatch(textBefore, this.plugin.settings);
		if (!match) {
			return null;
		}

		return {
			start: { line: cursor.line, ch: match.startCh },
			end: cursor,
			query: match.text,
		};
	}

	getSuggestions(context: EditorSuggestContext): DateMatch[] {
		return resolveAll(context.query, this.plugin.settings);
	}

	renderSuggestion(item: DateMatch, el: HTMLElement): void {
		el.createSpan({ text: item.originalText });
		el.createSpan({ cls: "ru-dates-arrow", text: " → " });
		el.createEl("code", { text: item.wikilink });
	}

	selectSuggestion(item: DateMatch): void {
		if (!this.context) {
			return;
		}
		this.context.editor.replaceRange(
			item.wikilink,
			this.context.start,
			this.context.end,
		);
	}
}
