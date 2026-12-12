# Toast Launcher desktop app

The first desktop prototype is a Tauri + React/TypeScript dashboard connected
to the Rust installation finder. It shows local Steam and Epic installs and is
read-only: no game-process access, injection, online-game modifications, or
anti-cheat bypasses.

## Run

From this directory:

```sh
npm install
npm run tauri dev
```

On Linux, Tauri's system build dependencies and WebKitGTK development package
must be installed. See the [Tauri Linux prerequisites](https://v2.tauri.app/start/prerequisites/).

The `npm run build` script builds the frontend independently. The Rust desktop
shell invokes the `scan_installations` command in `src-tauri/src/lib.rs`.
