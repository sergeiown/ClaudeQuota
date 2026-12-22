# <img src="build/icon-source.png" width="32" height="32" alt=""> ClaudeQuota

[![Windows](https://img.shields.io/badge/platform-windows-0078D6?logo=windows&logoColor=white)](https://en.wikipedia.org/wiki/List_of_Microsoft_Windows_versions)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/sergeiown/ClaudeQuota/blob/master/LICENSE)
[![Downloads](https://img.shields.io/github/downloads/sergeiown/ClaudeQuota/total)](https://github.com/sergeiown/ClaudeQuota/releases)

[![English](https://img.shields.io/badge/-English-blue)](README.md)
[![Українська](https://img.shields.io/badge/-%D0%A3%D0%BA%D1%80%D0%B0%D1%97%D0%BD%D1%81%D1%8C%D0%BA%D0%B0-lightgrey)](README.uk.md)

A Windows tray app that shows your Claude usage limits at a glance, in either of two styles:

- **Horizontal bars** (default): two fill bars, one for the 5-hour window and one for the 7-day window.
- **Vertical bars**: the same two values as vertical columns side by side, left for the 5-hour window, right for the 7-day one.

- **Hover** the icon to see the exact percentages and reset times in the tooltip.
- **Left-click** the icon to open a small popup with an enlarged, more detailed view of the same bars/columns, matching whichever display style is currently selected.
- **Free limit reset offers**: when Anthropic gives your account a free limit reset (e.g. "One full limit reset"), the popup shows a card with its deadline and what it clears, plus an **Open claude.ai** button to use it there (or run `/limit-reset` in Claude Code). The tooltip shows it too. ClaudeQuota only tells you about the offer - it never uses it for you.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/popup-dark.png">
  <img src="docs/popup-light.png" width="300" alt="ClaudeQuota popup">
</picture>

Pin the popup open (top-right button) to keep it visible instead of closing when it loses focus, and click Minimize (appears next to Pin once pinned) to shrink it down to just the two bars and their reset time - a lightweight, compact readout for keeping an eye on fast-changing usage during a long session without it getting in the way.

- **Right-click** the icon for the tray menu: start with Windows (on by default after install, toggleable), show notifications (on by default, toggleable), show limit reset offers (on by default, toggleable), display style (switches between horizontal and vertical bars, remembered across restarts), about, and quit.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/tray-menu-dark.png">
  <img src="docs/tray-menu-light.png" width="260" alt="ClaudeQuota tray menu">
</picture>

Each bar's empty ("track") color is fixed and just identifies which one is which - blue for the 5-hour window, purple for the 7-day one - it doesn't change with usage. The filled part is colored by how close that window is to its limit: green at 50% and under, amber from 51% to 80%, red at 81% and above. Both use the same thresholds, and a thin outline keeps each bar visible even near empty.

You'll also get a Windows notification the first time a window's usage passes 51%, 81%, 99%, and 100% - the last one also says when that window resets. Each one shows the app icon plus a small preview of that bar, and clicking it opens the popup. Nothing fires retroactively: usage already past a threshold when the app starts doesn't trigger a notification for it. A free limit reset offer gets a notification too - once when it appears, and once more when less than a day is left to use it.

All of these colors, plus the icon itself, follow your Windows light/dark theme and redraw immediately if you switch it - no restart needed.

| | Light theme | Dark theme |
|---|---|---|
| 5-hour track | ![](https://img.shields.io/badge/-%20-78A0D2) `#78A0D2` (12% opacity) | ![](https://img.shields.io/badge/-%20-64A5FF) `#64A5FF` (8% opacity) |
| 7-day track | ![](https://img.shields.io/badge/-%20-C3A5DC) `#C3A5DC` (12% opacity) | ![](https://img.shields.io/badge/-%20-C89BFF) `#C89BFF` (8% opacity) |
| Fill, 0-50% | ![](https://img.shields.io/badge/-%20-00C800) `#00C800` | ![](https://img.shields.io/badge/-%20-00C800) `#00C800` |
| Fill, 51-80% | ![](https://img.shields.io/badge/-%20-FFC800) `#FFC800` | ![](https://img.shields.io/badge/-%20-FFC800) `#FFC800` |
| Fill, 81-100% | ![](https://img.shields.io/badge/-%20-E00000) `#E00000` | ![](https://img.shields.io/badge/-%20-FF3B30) `#FF3B30` |

## How it works

The app reads the OAuth token that the Claude Code CLI already saved locally (`~/.claude/.credentials.json`) and polls the undocumented `GET https://api.anthropic.com/api/oauth/usage` endpoint, which returns the current `five_hour` and `seven_day` limit utilization. No data goes anywhere except `api.anthropic.com`.

Since the endpoint is undocumented and the access token lives for about an hour, the app:

- polls the usage endpoint no more than once every 180 seconds (a limit enforced by the token itself, not an arbitrary choice);
- proactively refreshes the access token via the refresh token before it expires;
- never writes to the CLI's own credentials file - a refreshed token is kept in a separate private cache instead, and whichever of the two (CLI file or private cache) has the newer token wins on the next check.

![ClaudeQuota data flow](docs/structure.svg)

## Requirements

- Windows 10/11.

That's it - ClaudeQuota takes care of the rest itself. It needs the Claude Code CLI signed in behind the scenes (a terminal tool, separate from both Claude Desktop and claude.ai - Claude Desktop's own **Code** tab looks similar but doesn't create the login ClaudeQuota reads), but you never have to open a terminal or type a command for it:

- **CLI missing entirely?** The popup opens on its own and asks to install it - one click, no terminal. This uses `winget`, the installer built into Windows 10 (1809+) and Windows 11 - virtually every up-to-date machine already has it.
- **CLI installed but not signed in (or the sign-in expired)?** ClaudeQuota signs you in itself - a browser tab opens on its own, no click needed. Just sign in with the same account you use in Claude Desktop or claude.ai.

The browser tab it opens for signing in looks like this, and you can close it once it says so:

<img src="docs/setup-browser-success.png" width="380" alt="Claude Code sign-in success page">

> Tray icon nowhere to be found? Windows sometimes hides new tray icons - click the little **^** arrow near the clock to check. If the popup ever shows a "Log in" or "Install Claude CLI" button, click it and ClaudeQuota takes it from there.

## License

[MIT](LICENSE).

Bundles the [Fredoka](https://fonts.google.com/specimen/Fredoka) font (SIL Open Font License, see `assets/fonts/OFL.txt`).
