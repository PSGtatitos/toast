# Toast Launcher: architecture decision

**Status:** Proposed  
**Date:** 2026-12-10  
**Working project name:** Toast  
**Product descriptor:** Toast Launcher  
**Name clearance:** not yet reviewed  
**License:** decide after dependency and distribution review  
**Platform order:** Linux first; Windows later

## Decision summary

Build a Linux-first desktop application with a Rust core and a web UI. The first release manages local presets and Rocket League Workshop maps; it does not modify a running game. Keep any future offline cosmetic application as a separately gated, reversible file-based capability, subject to compatibility and policy review. Do not inject into the game, read or write its process memory, intercept traffic, conceal modifications from EAC, or offer any online-game modification path.

Prefer Tauri + React/TypeScript for the desktop shell and interface, with narrowly scoped Rust commands and domain services. Keep the core usable without the UI so Linux filesystem and Steam integrations remain testable and a Windows UI can be added later. Use Steam’s own client for Workshop subscription and download where possible. Do not collect Steam credentials or automate credentialed SteamCMD downloads.

## Context and current constraints

Epic says third-party software is unsupported; mods are allowed only if they do not offer competitive advantage online, expose unreleased game content, or interfere with/exploit/abuse Rocket League services. Epic recommends disabling mods after game updates and waiting for the mod creator to update them. EAC is now available on Steam and Epic: when on, it enables online matches, private matches, and tournaments, and mods do not run; with EAC off, mods are described for offline matches, training, LAN, and replays. Steam Workshop maps are described as usable with EAC either way, though mods layered on them call for EAC off. These statements are product constraints, not a guarantee of immunity from enforcement or crashes. [Epic: third-party mods](https://www.epicgames.com/help/c-37599050/c-42869540/can-i-use-third-party-mods-with-rocket-league-a22460826?lang=en-US) · [Epic: EAC in Rocket League](https://www.epicgames.com/help/c-37599050/c-32343914/a10791900)

Valve documents Workshop consumption through `ISteamUGC`; subscriptions cause Steam Client downloads and updates, while `DownloadItem` and install-path APIs are also client SDK operations. SteamCMD’s Workshop documentation is aimed at creating/updating items for testing and explicitly warns that it requires users to enter Steam credentials. Rocket League is not our product, and this project cannot assume it has permission to integrate the Steamworks SDK or act as a Steamworks partner. Treat SteamCMD subscription/download access for Rocket League as uncertain and potentially restricted by ownership, app configuration, or authentication; verify with a small non-credential-collecting prototype before promising it. [Steamworks: Workshop implementation](https://partner.steamgames.com/doc/features/workshop/implementation) · [Steamworks: ISteamUGC](https://partner.steamgames.com/doc/api/isteamugc)

### Existing project review

| Project | Observed approach and useful lesson | Design implication |
| --- | --- | --- |
| **Shift** | Community videos describe Shift as a newer BakkesMod-like option focused on local cosmetics and Workshop maps. I did not find an authoritative project specification or source repository in this review, so feature, platform, and implementation details remain unverified. | Treat it as a product reference only. Re-check the official project site/repository before any compatibility or migration work. |
| **AlphaConsole** | The GitHub organization describes AlphaConsole as a large Rocket League mod; its Electron UI repository is archived. The download page says the plugin requires BakkesMod. | Its history demonstrates demand for cosmetics and an ecosystem, while its plugin/runtime coupling is a poor foundation for a new Linux-first app. [GitHub](https://github.com/AlphaConsole) · [AlphaConsole download](https://alphaconsole.io/download) |
| **ALXS-RL-Mod** | Open-source desktop application, advertises local file-based changes without injection/network interception, backups/undo, presets, Workshop maps, and a documented command/service architecture. Its current docs describe concrete file transformations, restoration data, and platform-specific implementation. | Strong reference for backups, reversible operations, preset concepts, and a service boundary. Do not copy game assets, code, or catalogs without checking licenses and provenance; do not assume its techniques are policy-approved or compatible with current builds. [README](https://github.com/ALXS-GitHub/ALXS-RL-Mod) · [Architecture](https://github.com/ALXS-GitHub/ALXS-RL-Mod/blob/main/docs/ARCHITECTURE.md) |
| **RocketSwap** | Public repository describes a Windows-only native C++ app with broad item/gameplay features, Workshop support, presets, overlays, signed updates, and local game file/memory changes. Its scope demonstrates how quickly this category can cross the safety boundary. | Borrow only user-facing ideas such as presets and repair/recovery UX. Exclude memory mutation, online overlays/advantages, game-state tools, and any EAC evasion. [GitHub](https://github.com/RocketSwapDev/RocketSwap) |

This review is a bounded public-source review, not a code audit, security audit, or legal opinion.

## Product scope

### In scope

- Discover installed Rocket League copies and record platform, path, build fingerprint, and compatibility state.
- Manage named local cosmetic preset documents and user-owned assets; initial release can be purely organizational/exportable without applying them to the game.
- Browse and organize Workshop maps; subscribe/open in Steam when available, inspect installed map files, and provide clear ownership/authentication limitations.
- Maintain an explicit library of maps with source IDs, title, preview, author, timestamps, local path, download state, and integrity metadata.
- Create recovery snapshots and explain what the app would change before any future optional file-based apply operation.
- Linux-first support, including native Steam and common Steam library locations. Proton game installs are recognized as Windows game data inside a Linux Steam library, not as Linux-native Rocket League.
- Later: optional offline-only cosmetic file application after technical and policy validation; Windows support through the same domain model and platform adapters.
- Eventually: community catalog and a plugin ecosystem under strict capability limits.

### Non-goals

- Online cosmetics visible to other players, inventory/account edits, trading, unlocks, progression changes, or any claim that users own items they do not own.
- Online gameplay changes, aim/physics/ball manipulation, matchmaking or MMR manipulation, competitive overlays that confer advantage, bots, automation, or private-match modifications.
- EAC bypass, hiding from anti-cheat, launching online while modified, patching EAC, process injection, hooks, memory reads/writes, packet interception, certificates, or anti-cheat probing.
- Redistribution of Rocket League files, extracted game assets, paid items, Workshop content without permission, or credentials/tokens.
- Upload/publishing of Workshop content in the MVP; Steamworks publishing capability is not assumed.
- Linux support for the Epic Games launcher in the MVP. Epic launcher paths may be added later if the distribution and support model is clear.

## Safety and threat boundaries

1. **EAC online is an immutable stop boundary.** The app must not launch or recommend an online session with modifications. It should not inspect EAC internals or infer that EAC is disabled based on process names. In MVP, it does not launch Rocket League at all. If a later offline apply workflow exists, it uses an explicit user action, displays current game/EAC policy text, and restores stock files before normal play. The app cannot reliably prove EAC state, so it must never claim a modified session is safe for online play.
2. **No runtime tampering.** No injected code, process handles for memory access, hooks, DLL loading, network interception, or anti-cheat concealment. Do not implement capabilities that would be straightforwardly reusable for these functions.
3. **Local assets are untrusted.** Workshop/map/texture/archive inputs can be malformed or malicious. Treat archives as data: enforce size/file-count/path limits, reject path traversal and symlinks, never execute scripts or binaries, and extract to a staging directory. Require explicit user confirmation before importing assets and show source/provenance.
4. **Backups and atomic writes.** Future game-file changes require exact-build compatibility, verified originals, same-volume staging, atomic replacement where supported, a durable journal, and one-click restore. If originals cannot be confidently restored, stop rather than apply.
5. **Least privilege.** Avoid elevated permissions. Confine app writes to its config/data directories, chosen game content destinations, and Steam’s documented client pathways. Never change ownership/permissions broadly.
6. **Community extensions are hostile by default.** No native plugins or arbitrary scripts in the first versions. Later extensions run out-of-process in a restricted WASM runtime with declared capabilities, resource/time limits, versioned APIs, explicit permissions, signed/hashed distribution metadata, and revocation. A plugin cannot access game processes, arbitrary filesystem paths, network sockets, credentials, or launch commands unless an individually reviewed capability is ever added. Prefer curated manifests and declarative themes/catalog providers over executable plugins.
7. **Supply chain.** Pin dependencies, publish reproducible build metadata where practical, sign release artifacts, provide checksums and SBOMs, and use signed update manifests. Updates never install silently; users can inspect version and release notes.

## Architecture evaluation and decision

| Option | Benefits | Costs / risks | Decision |
| --- | --- | --- | --- |
| **Rust + Tauri + React/TypeScript** | Rust provides strong filesystem parsing and type safety; Tauri uses the system WebView rather than bundling Chromium; React supports a flexible library/preset UI; one codebase can target Linux and Windows. | WebView differences; Tauri command exposure must be tightly scoped; Rust/Steam bindings add integration complexity; accessibility and native file dialogs need deliberate validation. | **Preferred**, with a narrow IPC surface and frontend treated as untrusted input. |
| **Electron + React + Node** | Mature ecosystem and fast UI iteration; many libraries. | Larger runtime; Node APIs increase impact if a renderer or dependency is compromised; Linux-first is not meaningfully improved. | Do not choose unless a specific required integration outweighs the footprint/security costs. |
| **Native Qt/C++ or GTK** | Mature native widgets and platform integration; no web UI boundary. | More UI/platform-specific work; harder to reuse frontend skills; C++ memory-safety burden. | Viable fallback if Tauri/WebView support proves unreliable for target Linux environments. |
| **Rust + egui/Slint** | Native-feeling Rust UI, compact distribution, one language. | Smaller ecosystem and potentially less flexible browsing/library UI. | Prototype only if Tauri accessibility/WebView testing fails. |

### Logical components

```text
React UI
  └─ typed, allowlisted Tauri commands (DTOs only)
      ├─ Application services (presets, game discovery, maps, updates)
      ├─ Domain model and policy gates (platform-neutral Rust)
      ├─ Adapters
      │   ├─ Linux paths / Steam library discovery / Proton metadata
      │   ├─ Steam Workshop provider (Steam client handoff first)
      │   ├─ filesystem scanner, safe archive staging, backup journal
      │   └─ future Windows paths and native Steam adapter
      └─ SQLite + content-addressed asset store + structured logs
```

Keep the domain and data model independent of Tauri. UI commands accept validated IDs and enum-like requests, not arbitrary paths or shell strings. Long-running scans/downloads use job IDs and progress events; cancellation is supported. Do not expose a generic “run command” IPC function. Tauri capabilities can restrict which frontend windows can invoke commands, but they do not protect against bugs in Rust command implementations; enforce path and input validation in the Rust core as well. [Tauri security model](https://tauri.app/security/capabilities/) · [Tauri frontend setup](https://tauri.app/start/frontend/)

## Linux game detection and installation abstraction

Represent a game install as `GameInstallation { id, distribution, root, platform, runtime, app_id?, build_fingerprint, confidence, last_seen }`. `distribution` distinguishes Steam, Epic/other, and manually selected installs; `runtime` distinguishes native, Proton/Wine, and unknown. A path is user-selected or discovered from configured Steam library manifests, not a hard-coded single directory. Steam library discovery should read `libraryfolders.vdf`; Rocket League install metadata comes from `appmanifest_252950.acf` where present. Account for custom library roots, removable drives, symlinks, Flatpak Steam filesystem portals, and Steam Deck paths. Discovery is read-only and reports confidence/reason.

Filesystem path logic belongs behind `InstallLocator` and `GameFileSystem` traits. Use platform-native path APIs; do not translate `Z:` paths heuristically where a Proton prefix/library path can be discovered. Keep Epic discovery out of the first Linux milestone, but leave a distribution adapter seam. On Windows, add a separate locator based on Steam library metadata and Epic manifests/user selection rather than baking Windows paths into domain logic.

The app should initially **not** edit the game install. It can identify the install, verify a selected directory, display build/version files, and manage its own content store. Any future game-file writer is a separately enabled adapter with read-only-by-default policy, checksummed backups, transaction journal, and a compatibility allowlist. It must not depend on running-game memory or game injection.

## Workshop discovery and download integration

Separate map metadata discovery from content transfer. A `WorkshopProvider` returns metadata, IDs, pagination, and Steam URLs; a `WorkshopTransferProvider` subscribes/downloads and reports installation paths.

1. **MVP default:** open the official Rocket League Steam Workshop page and the item page using a browser/Steam URL. If Steam is installed, optionally open the Steam URI. Let Steam perform subscription/download, then discover the local Rocket League Workshop content folder (`steamapps/workshop/content/252950`) and index already installed maps. The Steam Community web page may support browsing in-app, but do not scrape it as a stable API.
2. **Metadata/catalog:** prefer documented Steam UGC APIs only if the app can lawfully and reliably use them for this third-party game and their auth/application constraints are satisfied. Otherwise use Steam Community pages as links, not a mirrored catalog. Do not depend on undocumented endpoints as a hard requirement. Store an optional user-entered Workshop URL/ID.
3. **Direct transfer:** do not ask for Steam passwords or session cookies; do not embed user credentials or ship credential-capture flows. Steamworks docs describe `ISteamUGC` and client-managed downloads for games integrating the SDK; this standalone app does not control Rocket League’s integration. SteamCMD is not a guaranteed subscriber download route and its documented workflow is chiefly publisher/test use with credentialed login. Keep SteamCMD out of the MVP; only revisit if Valve’s current documented interfaces support the exact use case without credential collection or entitlement circumvention.
4. **Non-Steam game installs:** maps may be indexed from an existing local Workshop cache if the user points to it; the app must not claim it can obtain Workshop content outside Steam’s permitted pathways. For Epic users, show actionable guidance and a manual import path for files they are entitled and permitted to use.
5. **Activation:** map loading may require game-specific offline tooling. MVP only downloads through Steam, indexes, tags, previews, and organizes; it does not patch game files or launch a map. Any future activation method is independently reviewed for EAC state, game version, and policy boundary.

Steam Workshop maps are community content, not inherently trusted files. Display author, Workshop ID, source URL, file size, and last update when available. Do not promise malware scanning; provide quarantine/staging and never run payloads.

## Storage and data model

Use SQLite for relational metadata and migrations, with JSON columns only for versioned flexible preset fields. Keep binary assets in an application data directory addressed by SHA-256; keep source URL/author/license/attribution metadata alongside each asset. The database is rebuildable from manifests and files where possible.

Core entities:

- `GameInstallation`: platform/distribution/root/runtime/build fingerprint/discovery confidence.
- `Preset`: UUID, name, schema version, created/updated timestamps, tags, optional thumbnail; `PresetSlot`: slot type, item reference, paint/color data, optional asset hash. MVP entries are descriptive and export/import as versioned JSON.
- `WorkshopItem`: published ID, app ID, canonical source URL, title, author ID/name, description summary, preview URL/cache hash, tags, created/updated times, subscription state, trust state.
- `LocalMap`: Workshop item link or local origin, staged/install path, content hash, size, file count, discovered map metadata, scan/import time.
- `Operation` / `BackupRecord`: append-only operation journal, before/after hashes, original path, backup path, status, app/game version, rollback status. Only needed before introducing any game writer.
- `Plugin` / `CapabilityGrant`: later, with immutable package hash, API version, grants, provenance, enable state, revocation metadata.

Exports contain no credentials, absolute paths by default, telemetry, or proprietary game assets. Imports validate schema, IDs, asset size, and paths. Preserve unknown fields for forward compatibility only after bounded JSON validation.

## Plugin and community ecosystem

Build a community ecosystem in stages: (1) presets and map lists as data files, (2) signed catalog manifests with links to upstream sources, (3) declarative themes and metadata providers, (4) sandboxed WASM plugins only after a security review and stable versioned API. No native dynamic libraries, shell scripts, arbitrary JavaScript, or plugin-provided game patchers. Plugins receive only explicit capabilities such as `read_preset`, `write_preset`, or `query_public_catalog`; no game process, Steam credentials, unrestricted filesystem, or network by default. For every plugin release, show publisher, version, permissions, source/license, hash/signature, and compatibility range. Support disable/remove and revocation without app reinstall.

## Updates and compatibility

- Track Rocket League build fingerprint and the app’s validated compatibility range separately. Unknown game builds disable any future writer and present read-only mode.
- On game update detection, stop apply operations, preserve backups, mark affected map loaders/mod adapters incompatible, and show Epic’s recommendation to wait for an update.
- Keep schema migrations forward/backward-aware; maintain import/export compatibility through explicit schema versions.
- App updates use signed manifests and artifact signatures; reject rollback to an older vulnerable release unless the user performs a documented recovery action.
- Catalog metadata is signed by the project where practicable, but community assets remain separately attributed/untrusted.
- Define Linux distro/WebView support matrix early (Steam package types, Flatpak, native packages, Steam Deck) and add Windows later without leaking OS-specific paths into domain types.

## MVP milestones

1. **Feasibility spikes:** confirm Tauri behavior on target Linux distros and Steam Deck; read Steam library VDF/ACF formats; verify installed Workshop map discovery; test Steam URI handoff; characterize SteamCMD/Workshop constraints without credential collection. Document exact support matrix.
2. **Foundation:** Rust domain crate, Tauri shell, React UI, SQLite migrations, settings/logging, typed IPC, package/update signing plan, Linux CI/build pipeline.
3. **Read-only library MVP:** detect Steam and Proton Rocket League installs, show install/build data and confidence, browse official Steam Workshop page, import map URLs/IDs, index existing local maps, organize favorites/tags, export/import map lists and preset JSON.
4. **Steam handoff and map management:** open official item pages, hand off to Steam for subscribe/download, watch/index installed Workshop files, show progress/state where observable, safely stage manually imported archives. No game activation.
5. **Hardening and release:** threat model, malicious archive fixtures, path traversal checks, permission audit, accessible UI pass, crash-safe DB migration, signed release pipeline, documentation and support boundaries.
6. **Offline cosmetics discovery:** after feasibility and policy review, prototype an isolated read-only item catalog and preset mapping. A file apply feature requires a separate ADR, exact backup/restore behavior, compatibility gating, and opt-in acceptance; it is not assumed in MVP.
7. **Windows port:** implement path/Steam/Epic discovery adapters, Windows packaging/signing, and parity for non-game-mutating features. Only then consider safe offline file operations.
8. **Community ecosystem:** data formats and signed catalogs first; sandboxed plugins later, only after API, permission model, moderation, revocation, and security review are complete.

## Risks and mitigations

| Risk | Mitigation |
| --- | --- |
| Policy interpretation changes or undocumented enforcement | Keep MVP read-only and Steam-client-led; re-check official Epic guidance before each release; never promise safety from sanctions. |
| EAC/game updates break modifications or crash the game | No modifications in MVP; future writer requires exact build allowlist, stock restore, and update lockout. |
| Steam Workshop download API/ownership limitations | Prototype early; Steam handoff and existing-cache indexing remain useful if direct APIs are unavailable. |
| Steam or game assets redistributed improperly | Store user-provided/local files only; link to Workshop source; do not bundle proprietary assets. |
| Malicious map/archive payload | Never execute; bound extraction; reject traversal/symlinks; stage and quarantine. |
| Linux Steam packaging/path fragmentation | Discover roots from user config/manifests, accept manual selection, report confidence; test Flatpak and removable libraries. |
| Tauri/WebView security and distribution variation | CSP, narrow IPC, no remote UI code, pinned WebView support, permission review, signed updates. |
| Plugin ecosystem executes malicious code | Data-first ecosystem; WASM sandbox, capabilities, signatures/revocation, resource limits; no native plugins. |
| Project name, license, and dependency terms remain undecided | Avoid branding/license promises in MVP; produce dependency inventory and contributor policy before public release. |
| Existing projects have overlapping functionality and fast-moving code | Compare publicly, avoid copying code/assets without license review, keep adapters replaceable, monitor project compatibility. |

## Open technical questions

1. Can the Rocket League Steam Workshop be browsed and subscribed to reliably from Steam URI handoff without implementing Steamworks or undocumented HTTP calls?
2. What exact SteamCMD behavior currently applies to Rocket League Workshop downloads for users who own/do not own the Steam edition? Is it supported, and what authentication/entitlement rules apply? Do not build around this until verified.
3. Does Rocket League on Proton expose a stable build identifier and Workshop map cache layout across native Steam, Flatpak Steam, and Steam Deck?
4. Which Linux distributions/WebViews are minimum supported, and is Steam Deck a first-class target or best-effort?
5. Is offline client-side cosmetic file replacement within the intended product scope after the stated policy and EAC constraints? If yes, what exact file classes are acceptable, and how will the app ensure the user restores stock before online play without claiming to attest EAC status?
6. Can any future use of Steamworks SDK be licensed and distributed in a standalone third-party manager without a partner app integration?
7. Which data formats and compatibility guarantees should presets have, and should AlphaConsole/BakkesMod preset import be supported where licensing permits?
8. Which license best fits intended contribution, linking, and asset policies? Decide after dependency and Steamworks license review.
9. Should community catalog hosting be centralized, federated, or limited to user-added URLs? Who moderates abuse reports and handles takedown requests?
10. Is “Toast” available and suitable for the app name after checking existing software, domains, and trademark use?

## Sources

- Epic Games Support, [Can I use Third Party Mods with Rocket League?](https://www.epicgames.com/help/c-37599050/c-42869540/can-i-use-third-party-mods-with-rocket-league-a22460826?lang=en-US)
- Epic Games Support, [Easy Anti-Cheat is now available in Rocket League](https://www.epicgames.com/help/c-37599050/c-32343914/a10791900)
- Rocket League, [Easy Anti-Cheat Comes to Rocket League on PC Today](https://www.rocketleague.com/news/easy-anti-cheat-comes-to-rocket-league-on-pc-today/)
- Valve Steamworks, [Steam Workshop Implementation Guide](https://partner.steamgames.com/doc/features/workshop/implementation)
- Valve Steamworks, [ISteamUGC](https://partner.steamgames.com/doc/api/isteamugc)
- Tauri, [Capabilities and security boundaries](https://tauri.app/security/capabilities/) and [Frontend configuration](https://tauri.app/start/frontend/)
- AlphaConsole, [GitHub organization](https://github.com/AlphaConsole)
- ALXS-RL-Mod, [repository](https://github.com/ALXS-GitHub/ALXS-RL-Mod) and [architecture](https://github.com/ALXS-GitHub/ALXS-RL-Mod/blob/main/docs/ARCHITECTURE.md)
- RocketSwapDev, [RocketSwap repository](https://github.com/RocketSwapDev/RocketSwap)
- Shift: publicly surfaced community material included a YouTube overview, but no authoritative spec/repository was verified in this bounded review. Feature descriptions above are therefore explicitly provisional.
