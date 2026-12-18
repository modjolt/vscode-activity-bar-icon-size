# VS Code, with a size for the Activity Bar icons

<!-- modjolt:generated start -->
<img src="images/modjolt-mark.png" alt="ModJolt" width="160">

**Official [ModJolt](https://github.com/modjolt/modjolt) mod.** ModJolt: you describe the feature you want in an app, Claude Code builds it, and ModJolt keeps it working when the app updates. Not endorsed by Microsoft or the VS Code project.

![Two VS Code windows side by side: the default Activity Bar with 24 px icons, and with workbench.activityBar.iconSize 36, bigger icons in a wider bar](images/activity-icon-size.png)

Make the Activity Bar icons in [VS Code](https://github.com/microsoft/vscode) **1.151.0** bigger, or smaller, with one setting: `workbench.activityBar.iconSize`, from 12 to 48 px. The bar grows to fit, and the change applies at once.

[185 people asked for this](https://github.com/microsoft/vscode/issues/129771), and the request has been open since July 2021 (counted on 2026-12-18).

**Get it.** Code - OSS 1.151.0 with this mod, next to your VS Code (your settings and extensions are not touched). On Linux x64:

```bash
curl -fsSL https://github.com/modjolt/vscode-activity-bar-icon-size/releases/download/v1/code-oss-activity-bar-icon-size-linux-x64.tar.gz | tar xz && ./VSCode-linux-x64/code-oss
```

Then set `"workbench.activityBar.iconSize": 36` (or any size from 12 to 48) in your settings. [All downloads](https://github.com/modjolt/vscode-activity-bar-icon-size/releases/latest): Linux x64, macOS (Intel; on Apple silicon it runs through Rosetta 2) and Windows x64. It is Code - OSS, not Microsoft's build: no Microsoft branding, telemetry or extension marketplace.

**Asked for in** [vscode #129771](https://github.com/microsoft/vscode/issues/129771).

## Install

**Runs on macOS.** Its checks need a browser, so they do not run on a Mac: ModJolt adds the mod and marks it NOT CHECKED ON THIS MAC. Not tried on Linux yet.

**1.** Once, in Claude Code:

```text
/plugin install modjolt --marketplace modjolt/modjolt
```

**2.** Paste:

```text
Give me microsoft/vscode with this exact mod: https://github.com/modjolt/vscode-activity-bar-icon-size/tree/5019cac432d860af02686f58dec63a7b3e4a8dbe/activity-icon-size and nothing else. Use ModJolt from its Claude Code plugin; if ModJolt is not installed, stop and ask me to run /plugin install modjolt --marketplace modjolt/modjolt first. Use a fresh copy of the VS Code version the mod names. VS Code needs Node.js 24.22.3 and pnpm (corepack enable) on PATH before the install. After the install and before the import, run pnpm run build-fast once in that copy: it builds plain VS Code with VS Code's own command, outside ModJolt's isolation, and without it the import fails, because a first build writes files the isolation refuses. Then set the build command with modjolt config build 'mkdir -p .build/bin && corepack enable --install-directory .build/bin pnpm && PATH="$PWD/.build/bin:$PATH" node build/next/build-fast.ts'. Ask me to approve in a terminal where node -v prints v24.22.3. If the approval says the build folder could not be brought up to date, run pnpm run build-fast once more, with that Node.js, before the import. Show me what the mod changes and stop for my own approval before any third-party code runs. Then open the working app.
```

Nothing from the mod runs until you approve it in your own terminal. The link is pinned to commit `5019cac432d860af02686f58dec63a7b3e4a8dbe`.

## What it does and does not do

One setting in your settings:

```json
"workbench.activityBar.iconSize": 36
```

**Bigger or smaller.** Any size from 12 to 48 px. The icons of the views, and the account and settings icons at the bottom, are drawn at that size.

**The bar fits.** The Activity Bar and its items grow by as much as the icons do, so nothing is cut off or overlaps. They never shrink below their usual size.

**Live.** Change the number and the bar changes at once, no reload. `0` (the default) gives the usual size.

**With Compact.** `workbench.activityBar.compact` still works: with no size set it keeps its 16 px icons, and with a size set the icons use that size.

**With the new UI and without it.** It works with the Modern UI (floating panels, on by default in 1.151) and with it turned off.

**Limits.** Only the Activity Bar: the menu icon at its top and the icons elsewhere (tabs, the status bar) keep their size. It is a change to the source, so it works in a VS Code you build yourself (Code - OSS), not in the one downloaded from Microsoft. Code - OSS does not come set up for Microsoft's extension marketplace.

**Without ModJolt.** It is an ordinary patch. With Node.js 24.22.3 and pnpm:

```bash
git clone --depth 1 -b 1.151.0 https://github.com/microsoft/vscode.git vscode-activity-bar-icon-size-app
cd vscode-activity-bar-icon-size-app
curl -fsSL https://raw.githubusercontent.com/modjolt/vscode-activity-bar-icon-size/main/activity-icon-size/patch.diff | git apply
pnpm install --frozen-lockfile
pnpm run build-fast
./scripts/code.sh
```

**Until now** the choices were Default or Compact (smaller), or zooming the whole window. Nothing made only these icons bigger.

**Tests.** The checks open VS Code's own server in Chrome and measure the icons as drawn: at 36 px every icon and its item fit, the bar is wider, a click on the Search icon opens Search, and the size changes live (to 28, then back to the default). With Compact on, a size of 30 still applies. A guard checks that without the setting nothing changes: 24 px icons and the usual width. The same three checks also passed once with the Modern UI turned off (`workbench.experimental.modernUI: false`). VS Code's type check passes.

**Create.** Ask Claude to extend this mod and keep these checks. That stays on your machine until you share it.

**Share.** A mod you publish is a community mod under your name. It is not an official ModJolt mod.

## Checks and the tested code

| | Application runtime | Check record |
|---|---|---|
| macOS | Native. Installed, built and the feature tried on a Mac, 2026-12-18, with ModJolt 0.4.0-rc.6. | Its checks need a browser and do not run on a Mac when you add the mod. They passed on the maintainers' Mac when the mod was saved, 2026-12-18. Code: VS Code 1.151.0, mod tree `5019cac432d860af02686f58dec63a7b3e4a8dbe`. Evidence: `activity-icon-size/images/activity-icon-size.png` in that tree. Checks: `big`, `compact` and `stock-unchanged`. |
| Linux | The app can run on Linux. | Not recorded. |

Checked with Node.js 24. Node.js 24.22.3 and pnpm. VS Code is large: about 5 GB on disk, and about 5 minutes to install and build on the Mac it was tested on. The download at the top needs neither Node.js nor ModJolt.

## Licence

Independent mod, not endorsed by Microsoft or the VS Code project; the code change follows VS Code's MIT licence ([UPSTREAM-LICENSE](activity-icon-size/UPSTREAM-LICENSE)); this repository's own files (checks, docs) are MIT ([LICENSE](LICENSE)).

Made with [ModJolt](https://github.com/modjolt/modjolt). Make the feature. Keep the change. Share the feature, not the fork.
<!-- modjolt:generated end -->
