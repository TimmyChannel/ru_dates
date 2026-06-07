import { Plugin, type Editor } from "obsidian";
import { DEFAULT_SETTINGS, replaceTextDates, resolveDate, type RuDatesSettings } from "./patterns";
import { RuDatesSettingTab } from "./settings";
import { RuDateSuggest } from "./suggester";

export default class RuDatesPlugin extends Plugin {
	settings: RuDatesSettings = { ...DEFAULT_SETTINGS };

	async onload(): Promise<void> {
		await this.loadSettings();

		this.registerEditorSuggest(new RuDateSuggest(this));

		this.addCommand({
			id: "replace-selection",
			name: "Заменить выделенный текст датой",
			editorCallback: (editor) => replaceSelection(editor, this.settings),
		});

		this.addCommand({
			id: "replace-all-in-file",
			name: "Заменить все временные выражения в файле",
			editorCallback: (editor) => replaceAllInFile(editor, this.settings),
		});

		this.addSettingTab(new RuDatesSettingTab(this.app, this));
	}

	async loadSettings(): Promise<void> {
		this.settings = { ...DEFAULT_SETTINGS, ...(await this.loadData()) };
	}

	async saveSettings(): Promise<void> {
		await this.saveData(this.settings);
	}
}

function replaceSelection(editor: Editor, settings: RuDatesSettings): void {
	const selected = editor.getSelection();
	if (!selected) {
		return;
	}

	const match = resolveDate(selected, new Date(), settings);
	if (match) {
		editor.replaceSelection(match.wikilink);
	}
}

function replaceAllInFile(editor: Editor, settings: RuDatesSettings): void {
	const lineCount = editor.lineCount();
	for (let line = 0; line < lineCount; line++) {
		const original = editor.getLine(line);
		const replaced = replaceTextDates(original, settings);
		if (replaced !== original) {
			editor.setLine(line, replaced);
		}
	}
}
