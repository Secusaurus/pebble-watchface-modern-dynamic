
# Tilt! A watchface for Pebble Round 2

Tilt! is a watchface for the **Pebble Round 2 (gabbro, 260×260 round color display)** built with
**Alloy (Moddable SDK)**. Big slanted time, date, live weather, step progress and battery, 
everything at a confident −8.45°.

## Features

- **Slanted large time**
- **Weekday + date**, localized (German 2-letter / English 3-letter, follows the watch language)
- **Live weather** via the system plugin `weather/location` (no own API key, no Internet permission —
  uses the weather provider, locations and units the user configured in the Pebble app)
- **Step count** with progress bar (Pebble Health)
- **Battery** percentage + fill bar
- **Bluetooth connection** status flag
- Battery-friendly

## Requirements

- Pebble Round 2 (gabbro) — the layout is designed for 260×260 round only
- Pebble mobile app ≥ 2.0 (plugin system enabled) for weather
- Permissions: `Location` (weather), `health` capability (steps)

## Building & running

```sh
pebble build                          # build for all targetPlatforms
pebble install --emulator gabbro       # install on the gabbro emulator
pebble install --phone <ip>           # install to a paired phone
```

## External resources

- Font is Carter One, via Google Fonts
- Small icons from Google Icon Library
- Scripts in tools are copied from official Pebble repos

## AI notice

The watchface was crafted by hand. AI was used for getting the principles, not code.