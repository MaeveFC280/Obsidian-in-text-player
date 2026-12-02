# Navidrome in-text player

Play songs and playlists from your Navidrome server directly within your Obsidian notes.

## Features
- Play individual songs.
- Play entire playlists with automatic track progression.
- Pause and resume playback.
- Control everything directly from Markdown code blocks.
- loops

## Usage

### Songs

````markdown
```navidrome
song: Name of the song
```
````

### Playlists

````markdown
```navidrome
playlist: Name of the playlist
```
````
### Loops
````markdown
```navidrome
song/playlist: Name :loop
```
````

## Configuration

Open the plugin settings and enter your Navidrome server URL, username and password.

## Network and privacy

This plugin requires a Navidrome server and an account on that server.

Network requests are used to search for songs, retrieve playlists and stream audio from the configured server.

Credentials are currently stored in the plugin's local settings and included in authentication requests. HTTPS is recommended.

The plugin does not include telemetry.

## License

See the LICENSE file for details.