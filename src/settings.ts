import { App, PluginSettingTab, Setting } from 'obsidian';
import MyPlugin from './main';

export interface MyPluginSettings {
	serverURL: string;
	username: string;
	password: string;
}

export const DEFAULT_SETTINGS: MyPluginSettings = {
	serverURL: 'http://localhost:4533',
	username: '',
	password: '',
};

export class SampleSettingTab extends PluginSettingTab {
	plugin: MyPlugin;

	constructor(app: App, plugin: MyPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;

		containerEl.empty();

		new Setting(containerEl)
			.setName('Server URL')
			.setDesc('Enter the URL of your Navidrome server')
			.addText((text) =>
				text
					.setPlaceholder('http://localhost:4533')
					.setValue(this.plugin.settings.serverURL)
					.onChange(async (value) => {
						this.plugin.settings.serverURL = value;
						await this.plugin.saveSettings();
					}),
			);

		new Setting(containerEl)
			.setName('Username')
			.setDesc('Enter your Navidrome username')
			.addText((text) =>
				text
					.setPlaceholder('Username')
					.setValue(this.plugin.settings.username)
					.onChange(async (value) => {
						this.plugin.settings.username = value;
						await this.plugin.saveSettings();
					}),
			);

		new Setting(containerEl)
			.setName('Password')
			.setDesc('Enter your Navidrome password')
			.addText((text) =>
				text
					.setPlaceholder('Password')
					.setValue(this.plugin.settings.password)
					.onChange(async (value) => {
						this.plugin.settings.password = value;
						await this.plugin.saveSettings();
					}),
			);
	}

	
}
