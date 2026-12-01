import {
    Modal,
    Notice,
    Plugin,
    requestUrl,
    setIcon
} from 'obsidian';

import {
    DEFAULT_SETTINGS,
    MyPluginSettings,
    SampleSettingTab,
} from './settings';


export default class Navidrome_Plugin extends Plugin {

    settings!: MyPluginSettings;
    audio = new Audio();

    private currentSong: string = '';
    private queue: { id: string; title: string }[] = [];
    private currentIndex: number = 0;
    private currentIcon: HTMLElement | undefined;


    async riproduzioneID(id: string): Promise<void> {

        const streamUrl = new URL(
            this.settings.serverURL + '/rest/stream'
        );

        streamUrl.searchParams.set('u', this.settings.username);
        streamUrl.searchParams.set('p', this.settings.password);
        streamUrl.searchParams.set('c', 'obsidian-plugin');
        streamUrl.searchParams.set('v', '1.16.1');
        streamUrl.searchParams.set('id', id);

        this.audio.src = streamUrl.toString();
        await this.audio.play();
    }


    async riproduzioneCanzone(songName: string): Promise<void> {

        this.queue = [];
        this.currentIndex = 0;

        // Costruzione URL di ricerca
        const url = new URL(
            this.settings.serverURL + '/rest/search3'
        );

        url.searchParams.set('query', songName.trim());
        url.searchParams.set('f', 'json');
        url.searchParams.set('u', this.settings.username);
        url.searchParams.set('p', this.settings.password);
        url.searchParams.set('c', 'obsidian-plugin');
        url.searchParams.set('v', '1.16.1');

        // Ricerca della traccia
        const response = await requestUrl(url.toString());

        const songs = response.json['subsonic-response']
            .searchResult3?.song ?? [];

        if (songs.length === 0) {
            throw new Error('Song not found');
        }

        // Riproduzione audio
        await this.riproduzioneID(songs[0].id);

        new Notice('Playing ' + songName);
    }


    async riproduzionePlaylist(songsName: string): Promise<void> {

        // Costruzione URL di ricerca
        const url = new URL(
            this.settings.serverURL + '/rest/getPlaylists'
        );

        url.searchParams.set('f', 'json');
        url.searchParams.set('u', this.settings.username);
        url.searchParams.set('p', this.settings.password);
        url.searchParams.set('c', 'obsidian-plugin');
        url.searchParams.set('v', '1.16.1');

        // Ricerca della playlist
        const response = await requestUrl(url.toString());

        const playlists: { id: string; name: string }[] =
            response.json['subsonic-response'].playlists?.playlist ?? [];

        const desiredPlaylist = playlists.find(playlist =>
            playlist.name.trim().toUpperCase() ===
            songsName.trim().toUpperCase()
        );

        if (!desiredPlaylist) {
            throw new Error('Playlist not found');
        }

        // Ricerca delle canzoni della playlist
        const songsUrl = new URL(
            this.settings.serverURL + '/rest/getPlaylist'
        );

        songsUrl.searchParams.set('f', 'json');
        songsUrl.searchParams.set('u', this.settings.username);
        songsUrl.searchParams.set('p', this.settings.password);
        songsUrl.searchParams.set('c', 'obsidian-plugin');
        songsUrl.searchParams.set('v', '1.16.1');
        songsUrl.searchParams.set('id', desiredPlaylist.id);

        const response2 = await requestUrl(songsUrl.toString());

        const songs: { id: string; title: string }[] =
            response2.json['subsonic-response'].playlist?.entry ?? [];

        this.queue = songs;
        this.currentIndex = 0;


        // Riproduzione della prima canzone
        const firstSong = this.queue[this.currentIndex];

        if (!firstSong) {
            throw new Error('Playlist is empty');
        }

        await this.riproduzioneID(firstSong.id);

        new Notice('Playing ' + songsName);
    }


    async onload() {

        await this.loadSettings();

        this.addSettingTab(
            new SampleSettingTab(this.app, this)
        );


        // Pulsante per la riproduzione di un file audio
        this.registerMarkdownCodeBlockProcessor(
            'navidrome',
            (source, el, ctx) => {

                const cd: string[] = source.split(':');

                if (cd.length !== 2) {
                    el.createEl('p', { text: 'Invalid syntax' });
                    return;
                }

                const type = cd[0]?.trim().toLowerCase();
                const songName = cd[1]?.trim();

                if (!songName) {
                    el.createEl('p', { text: 'Missing name' });
                    return;
                }

                if (type !== 'song' && type !== 'playlist') {
                    el.createEl('p', {
                        text: 'Invalid type. Use "song" or "playlist"'
                    });
                    return;
                }

                const button = el.createEl('button', {
                    cls: 'navidrome-button'
                });

                const title = button.createEl('span', {
                    text: songName
                });

                const icon = button.createEl('span');

                const selection = type + ':' + songName.toUpperCase();

                if (this.currentSong === selection && !this.audio.paused) {
                    setIcon(icon, 'pause');
                    this.currentIcon = icon;
                } else {
                    setIcon(icon, 'play');
                }


                // Gestione del click
                button.addEventListener('click', async () => {
                    try {

                        if (this.currentSong === selection) {

                            if (!this.audio.paused) {

                                this.audio.pause();

                                if (this.currentIcon) {
                                    setIcon(this.currentIcon, 'play');
                                }

                                setIcon(icon, 'play');

                            } else {

                                await this.audio.play();
                                setIcon(icon, 'pause');
                                this.currentIcon = icon;
                            }

                        } else {

                            // Interrompe la riproduzione precedente
                            this.audio.pause();

                            if (this.currentIcon) {
                                setIcon(this.currentIcon, 'play');
                            }

                            this.currentSong = '';
                            this.queue = [];
                            this.currentIndex = 0;

                            if (type === 'song') {

                                await this.riproduzioneCanzone(songName);

                            } else if (type === 'playlist') {

                                await this.riproduzionePlaylist(songName);
                            }

                            this.currentSong = selection;
                            this.currentIcon = icon;

                            setIcon(icon, 'pause');
                        }

                    } catch (error) {

                        this.audio.pause();
                        this.currentSong = '';
                        this.queue = [];
                        this.currentIndex = 0;

                        setIcon(icon, 'play');

                        new Notice(
                            'An error occurred.'
                        );
                    }
                });
            }
        );


        // Gestione della fine della traccia
        this.audio.addEventListener('ended', async () => {

            try {

                if (
                    this.queue.length > 0 &&
                    this.currentIndex < this.queue.length - 1
                ) {

                    this.currentIndex++;

                    const nextSong = this.queue[this.currentIndex];

                    if (!nextSong) {
                        throw new Error('Song not found');
                    }

                    await this.riproduzioneID(nextSong.id);

                    new Notice('Playing ' + nextSong.title);

                } else {

                    this.currentIndex = 0;
                    this.queue = [];
                    this.currentSong = '';

                    new Notice('Track ended');

                    if (this.currentIcon) {
                        setIcon(this.currentIcon, 'play');
                    }
                }

            } catch (error) {

                this.currentIndex = 0;
                this.queue = [];
                this.currentSong = '';

                if (this.currentIcon) {
                    setIcon(this.currentIcon, 'play');
                }
                new Notice('Playback error');
            }
        });
    }


    onunload() {
        this.audio.pause();
    }


    async loadSettings() {
        this.settings = Object.assign(
            {},
            DEFAULT_SETTINGS,
            (await this.loadData()) as Partial<MyPluginSettings>,
        );
    }


    async saveSettings() {
        await this.saveData(this.settings);
    }
}


