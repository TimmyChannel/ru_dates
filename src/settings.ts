import { App, PluginSettingTab, Setting } from "obsidian";
import type RuDatesPlugin from "./main";
import { DEFAULT_SETTINGS, type RuDatesSettings } from "./patterns";

export class RuDatesSettingTab extends PluginSettingTab {
	plugin: RuDatesPlugin;

	constructor(app: App, plugin: RuDatesPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		containerEl.createEl("h2", { text: "RU Dates — настройки" });

		new Setting(containerEl)
			.setName("Дни")
			.setDesc("Распознавать «завтра», «в пятницу» и т.п.")
			.addToggle((toggle) =>
				toggle
					.setValue(this.plugin.settings.enableDays)
					.onChange(async (value) => {
						this.plugin.settings.enableDays = value;
						await this.plugin.saveSettings();
					}),
			);

		new Setting(containerEl)
			.setName("Недели")
			.setDesc("Распознавать «на следующей неделе», «через неделю» и т.п.")
			.addToggle((toggle) =>
				toggle
					.setValue(this.plugin.settings.enableWeeks)
					.onChange(async (value) => {
						this.plugin.settings.enableWeeks = value;
						await this.plugin.saveSettings();
					}),
			);

		new Setting(containerEl)
			.setName("Месяцы")
			.setDesc("Распознавать «в июле», «в следующем месяце» и т.п.")
			.addToggle((toggle) =>
				toggle
					.setValue(this.plugin.settings.enableMonths)
					.onChange(async (value) => {
						this.plugin.settings.enableMonths = value;
						await this.plugin.saveSettings();
					}),
			);

		new Setting(containerEl)
			.setName("Годы")
			.setDesc("Распознавать «в 2027 году», «в следующем году» и т.п.")
			.addToggle((toggle) =>
				toggle
					.setValue(this.plugin.settings.enableYears)
					.onChange(async (value) => {
						this.plugin.settings.enableYears = value;
						await this.plugin.saveSettings();
					}),
			);

		new Setting(containerEl)
			.setName("Неделя начинается с понедельника")
			.setDesc("Используется для ISO-недель (date-fns getISOWeek)")
			.addToggle((toggle) =>
				toggle
					.setValue(this.plugin.settings.weekStartsMonday)
					.onChange(async (value) => {
						this.plugin.settings.weekStartsMonday = value;
						await this.plugin.saveSettings();
					}),
			);

		new Setting(containerEl)
			.setName("Формат дня")
			.setDesc("Шаблон: YYYY-MM-DD")
			.addText((text) =>
				text
					.setPlaceholder("YYYY-MM-DD")
					.setValue(this.plugin.settings.dateFormat)
					.onChange(async (value) => {
						this.plugin.settings.dateFormat = value || DEFAULT_SETTINGS.dateFormat;
						await this.plugin.saveSettings();
					}),
			);

		new Setting(containerEl)
			.setName("Формат недели")
			.setDesc("Шаблон: YYYY-WW")
			.addText((text) =>
				text
					.setPlaceholder("YYYY-WW")
					.setValue(this.plugin.settings.weekFormat)
					.onChange(async (value) => {
						this.plugin.settings.weekFormat = value || DEFAULT_SETTINGS.weekFormat;
						await this.plugin.saveSettings();
					}),
			);

		new Setting(containerEl)
			.setName("Формат месяца")
			.setDesc("Шаблон: YYYY-MM")
			.addText((text) =>
				text
					.setPlaceholder("YYYY-MM")
					.setValue(this.plugin.settings.monthFormat)
					.onChange(async (value) => {
						this.plugin.settings.monthFormat = value || DEFAULT_SETTINGS.monthFormat;
						await this.plugin.saveSettings();
					}),
			);

		new Setting(containerEl)
			.setName("Формат года")
			.setDesc("Шаблон: YYYY")
			.addText((text) =>
				text
					.setPlaceholder("YYYY")
					.setValue(this.plugin.settings.yearFormat)
					.onChange(async (value) => {
						this.plugin.settings.yearFormat = value || DEFAULT_SETTINGS.yearFormat;
						await this.plugin.saveSettings();
					}),
			);
	}
}

export type { RuDatesSettings };
