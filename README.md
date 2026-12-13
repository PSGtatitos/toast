# Toast Launcher
<p align="center">
    <img width="256" height="256" alt="image" src="./apps/desktop/src-tauri/icons/icon.png" />
</p>
Toast Launcher is a Linux-first desktop app for organizing Rocket League
customization presets and community maps for both Steam and Epic Games installs.
Windows support is planned.

The initial release is intended to be read-only: it discovers game installs,
organizes preset data, and helps users manage maps. Steam Workshop subscriptions
and downloads use Steam; Epic installs can organize maps already present on the
computer or imported by the user. On Linux, Epic installs through Heroic/Wine are
best-effort because they use a community launcher and compatibility layer. The
app does not modify a running game or bypass anti-cheat. Any future offline file
changes require a separate compatibility and policy review.

## Repository layout

- `crates/toast-core/` — platform-neutral domain types and services.
- `apps/desktop/` — Tauri + React desktop prototype.
- `docs/` — architecture and technical decisions.

See [`ARCHITECTURE.md`](ARCHITECTURE.md) for the architecture decision.

## Development status

The first prototype can discover Steam installs, Epic Launcher Preview installs,
and Heroic/Legendary Epic installs on Linux, and inspect a user-selected game
folder. It only reads local launcher installation metadata and checks game file
paths; it does not read credentials or launch commands. Epic Preview detection
uses its current local install index and may need updates while the Preview is
changing. Steam Workshop integration and the desktop UI are not implemented
yet. The project license is undecided.

Run the discovery example with `cargo run -p toast-core --example discover`.
To inspect a manually selected install, add `--path /path/to/RocketLeague`.
