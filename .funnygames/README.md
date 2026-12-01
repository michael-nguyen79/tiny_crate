# FunnyGames R2 web adapter

Run with Node 24+ and the official Godot 3.6.2 stable editor plus matching regular HTML5 templates installed:

```sh
node --test .funnygames/build.test.mjs
GODOT_BIN=/absolute/path/to/godot node .funnygames/build.mjs
```

For an immutable release, pass both `GAME_RELEASE_ID=<checked-out-sha40>-<runid>-<attempt>` and `GAME_BASE_PATH=/releases/<same-id>/`. The adapter rejects partial, malformed, mismatched, or wrong-source pairs. With neither variable, it builds a relative local preview. `dist/index.html` is the entry point; upload the entire `dist/` tree, including `.pck`, `.wasm`, `.js`, the audio worklet, icons, and notices. The generated base element keeps every runtime asset within its release prefix. No external API, CDN, or account is needed.

The adapter copies source to an OS temporary directory, imports and exports there with `--no-window --audio-driver Dummy --export "FunnyGames R2 Web"`, and removes the temporary copy. It never rewrites the checked-in project or export profiles. The web profile is regular single-thread HTML5 (`variant/export_type=0`), GLES2, with desktop/mobile texture imports and PWA disabled. It needs no cross-origin isolation headers. Original license notices and source information remain in `licenses.html` and `licenses/`, without an overlay on the playfield. `licenses/SOURCE.txt` points to the exact checkout commit and complete public source archive, including this build adapter.

PWA is disabled only in the temporary R2 web export profile. The existing PWA/native profiles remain unchanged. Immutable R2 releases register no service worker and create no offline cache which could serve another release.

## Save compatibility

Save schema remains version 1. Project name, custom user directory (`tiny_crate`), and original save filenames remain unchanged: `save/0` through `save/5`, `box.save`, replay `.save` files, `save/keys.tres`, and `save/options.tres`. Godot HTML5 persists `user://` in the origin-scoped IndexedDB database/mount `/userfs`; release URL prefixes do not enter the database name. The bucket-per-game origin is therefore significant: publishing a new release path on the same game origin preserves saves. Changing origin, clearing site data, or blocking IndexedDB creates a separate/temporary save context. No migration or renaming is performed.

## Export provenance

Official Godot 3.6.2 stable release: `godotengine/godot-builds`, commit `3cd3caab6`.

- macOS editor archive SHA256: `1430f3fae6240795a0bc8c52043f0ed712ecf5867d0fddc9e3a2abcd37bea8db`
- Export templates TPZ SHA256: `41bdd00ac3141fc50f8eb261d4cf6f25c46dba6abb2401dfe49b39cba555898e`
- Extracted `webassembly_release.zip` SHA256: `002c5b09f1d13c06e4e7b9fd33c4532920b549dd03c0538f7b8145b62ef31761`
- Extracted `webassembly_debug.zip` SHA256: `8704dd3c061e597aa4f9225a6f83795de566c95ab45464abe73bd2bbc970e4c9`

Install the two regular templates under Godot's `templates/3.6.2.stable/` directory. Self-contained installations use `._sc_` next to the editor binary and `editor_data/templates/3.6.2.stable/`. Godot notices in `licenses/` are copied from this engine revision.

## Browser verification

Serve `dist/` over HTTP at a nested `/releases/<id>/` prefix with `.wasm` as `application/wasm` and `.pck` as `application/octet-stream`. Use a 1280×720 viewport and a fresh browser profile. Check all requests stay on the game origin/prefix, there are no script/engine errors, and no service worker is registered. Godot 3.6.2 emits a browser ScriptProcessorNode deprecation warning; headless Chromium may report GPU ReadPixels performance warnings.

After the splash, press `X`, wait 300 ms, `X`, then wait 800 ms for the character creator. Press Down nine times with 80 ms between presses and `X` to accept the character; wait 1.2 seconds for level selection. Press `X`, wait one second, then hold Right for about 1.6 seconds to walk into the first exit. The gem count changes from 0 to 1. The game's own slot JSON gains `maps["1-1"]` and its replay is stored in `save/0/1-1.save`. Both files were checked across a different release URL prefix. The original in-game credits are also copied into the distribution notices.
