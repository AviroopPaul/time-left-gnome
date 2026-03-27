# Time Left — GNOME Shell Extension

A minimal GNOME Shell extension that shows how much of the current year, month, and week has elapsed — right on your top bar.

![GNOME 45-48](https://img.shields.io/badge/GNOME-45--48-blue)

## What it looks like

**Top bar:**
```
2026 ██░░░░ 24%   Mar ██████░ 87%   Wk █████░ 71%
```

**Popup (click to expand):**
```
2026      ██████████░░ 24% done
March     ██████████░░ 87% done
Week      ████████░░░░ 71% done
```

Unicode block progress bars with smooth rendering. The popup uses yellow-accented filled bars against a dark neobrutalism theme.

## Features

- Year / month / week elapsed percentage with unicode progress bars
- Configurable panel position (left, center, right)
- Adjustable font size
- Neobrutalism dark theme for the popup
- Updates every 60 seconds

## Install

### Quick install (from release zip)

Download `time-left@local.zip` from [Releases](../../releases), then:

```bash
gnome-extensions install time-left@local.zip --force
```

Restart GNOME Shell (log out/in on Wayland, or Alt+F2 → `r` on X11), then enable:

```bash
gnome-extensions enable time-left@local
```

### Dev install (from source)

```bash
git clone https://github.com/AviroopPaul/time-left-gnome.git
cd time-left-gnome

# Compile schemas
glib-compile-schemas schemas/

# Symlink to extensions directory
ln -sf "$(pwd)" ~/.local/share/gnome-shell/extensions/time-left@local
```

Restart GNOME Shell, then enable:

```bash
gnome-extensions enable time-left@local
```

### Build the zip yourself

```bash
./build.sh
# Output: releases/time-left@local.zip
```

## Settings

Open extension preferences:

```bash
gnome-extensions prefs time-left@local
```

- **Panel Position** — left, center, or right
- **Font Size** — 10px to 30px

## Requirements

- GNOME Shell 45, 46, 47, or 48
- `glib-compile-schemas` (usually comes with `libglib2.0-dev` or `glib2-devel`)

## Uninstall

```bash
gnome-extensions disable time-left@local
gnome-extensions uninstall time-left@local
```
