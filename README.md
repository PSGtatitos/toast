# Toast Launcher

Toast Launcher is a Linux-first desktop app for organizing Rocket League
customization presets and Steam Workshop maps, with Windows support planned.

The initial release is intended to be read-only: it discovers game installs,
organizes preset data, and helps users manage Workshop maps through Steam. It
does not modify a running game or bypass anti-cheat. Any future offline file
changes require a separate compatibility and policy review.

## Repository layout

- `crates/toast-core/` — platform-neutral domain types and services.
- `apps/desktop/` — planned Tauri + React desktop shell.
- `docs/` — architecture and technical decisions.

See [`ARCHITECTURE.md`](ARCHITECTURE.md) for the architecture decision.

## Development status

Scaffold only. Linux install discovery, Steam Workshop integration, and the
desktop UI have not been implemented yet. The project license is undecided.
