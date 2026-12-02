<p align="center">
  <img src="docs/assets/mascot.png" alt="RibbitFlip" width="300">
</p>

<p align="center">
  <a href="https://mastish.github.io/RibbitFlip/"><img src="docs/assets/buttons/project-page.png" alt="Project page" height="46"></a>
  <a href="https://discord.gg/tyv2MjjVdb"><img src="docs/assets/buttons/discord.png" alt="Discord" height="46"></a>
  <a href="../../releases"><img src="docs/assets/buttons/download.png" alt="Download the .exe" height="46"></a>
</p>

<p align="center">
  <a href="README.md"><img src="docs/assets/buttons/polski.png" alt="Polski" height="37"></a>
  <a href="README.en.md"><img src="docs/assets/buttons/english-aktywny.png" alt="English" height="37"></a>
</p>

<p align="center">
  <sub><i>This is the English translation. The project's main README is
  <a href="README.md">in Polish</a>; if the two ever disagree, that one is right.</i></sub>
</p>

<h1 align="center">RibbitFlip</h1>

<p align="center">
  <b>Turn the "Triki" capsule's motion into whatever you can think of.</b><br>
  RibbitFlip is a free Windows app that turns the "Triki" capsule into a motion controller for your whole computer.<br>
  Tilt, turn or click the capsule and RibbitFlip does what you set up: presses a key, moves the mouse,<br>
  pushes a gamepad button, plays a note or sends a command to another program. Everything runs on your own computer, with no cloud and no accounts.
</p>

<p align="center">
  Windows · free · open source (MIT) · needs the "Triki" capsule sold by Żabka.<br>
  Also built for people with motor disabilities: <a href="#accessibility-a-computer-with-one-signal">run a computer with one signal</a>.
</p>

<p align="center">
  <a href="../../releases/latest"><img src="https://img.shields.io/github/v/release/Mastish/RibbitFlip?label=Current%20version&color=e4007c" alt="Current version"></a>
  <img src="https://img.shields.io/badge/License-MIT-yellow.svg" alt="License: MIT">
  <img src="https://img.shields.io/badge/Platform-Windows-0078D6.svg" alt="Platform: Windows">
  <img src="https://img.shields.io/badge/no-cloud%20·%20no%20telemetry-2f9e57.svg" alt="No cloud, no telemetry">
</p>

## What the "Triki" capsule is

"Triki" is a small capsule with a motion sensor and a button that connects over Bluetooth. It is sold
by Żabka, a Polish convenience store chain, for a few dozen złoty. Officially it only works with the
games in Żabka's Żappka app. RibbitFlip lets you use it outside that app too: in PC games, in music
software and to run a computer without a mouse and keyboard.

The main part of the project is the RibbitFlip app. The [RibbitBeat](#also-included-the-ribbitbeat-game)
game that comes with it is a bonus in an early version.

> [!NOTE]
> **An unofficial hobby project, not connected with Żabka.** RibbitFlip works with the "Triki"
> capsule, but Żabka does not make, support or sponsor it. The full disclaimer is
> [at the end of this file](#disclaimer).

<p align="center"><img src="docs/assets/readme/panel-en.webp" alt="Screenshots of the real RibbitFlip app, changing every few seconds: the Controller with a virtual Xbox pad and a live condition chart, the Selection wheel, the Mouse, the Scanner with its test desktop, the Synth with a play pad and the capsule Connection." width="880"><br>
<sub>The real RibbitFlip panel: Controller, Selection wheel, Mouse, Scanner, Synth and Connection.</sub></p>

<p align="center"><a href="https://mastish.github.io/RibbitFlip/#jak"><img src="docs/assets/readme/karta-en.gif" alt="RibbitFlip card: see what the capsule can do. A carousel of short films about the app's modules, including controller emulation, the mouse, key mapping, the screen scanner and the AI assistant. Click to watch all 14 on the project page." width="880"></a><br>
<sub><a href="https://mastish.github.io/RibbitFlip/#jak">▶ Click the card to watch 14 short films on the project page.</a></sub></p>

## Quick start

[Releases](../../releases) has three files:

- `RibbitFlip.exe`: the whole app; if you are not sure which one you want, it is this one.
- `RibbitFlip-Essential.exe`: the same app without the Synth and the game, for when the capsule only drives your computer.
- `RibbitBeat.exe`: just the RibbitBeat rhythm game (a bonus in an early version), full screen straight away, to play with friends.
  Capsules join the game when RibbitFlip or RibbitFlip Essential runs on the same computer.

1. Download `RibbitFlip.exe` from [Releases](../../releases) and put it in a folder of its own.
2. Run it. The panel opens in your browser by itself.
3. Press the middle of the capsule and hold it close to the computer. No Windows pairing needed.
4. In the **Setups** tab, load a ready-made setup and switch its module on with **Off/On**.

No capsule? Switch the panel to **Simulation** and drive the capsule with your mouse. The full
guide, the SmartScreen window and troubleshooting: **[Getting started](docs/en/getting-started.md)**.

## How it works

<p align="center"><img src="docs/assets/how-it-works-en.png" alt="The Triki capsule sends its motion over Bluetooth to RibbitFlip on your computer. RibbitFlip turns it into keyboard and mouse, a selection wheel, a screen scanner, a gamepad, MIDI, OSC, network services, a synth or the RibbitBeat game, where you try the capsule right away. Alt+R+F stops everything at once." width="820"></p>

The capsule keeps telling your computer how it is tilted, whether it is turning and whether
someone pressed the button. You set rules of the kind **"when the capsule does X, do Y"**, for
example: when I tilt the capsule to the right, skip to the next track. You set everything up in
the **panel**, which opens in your browser. The emergency stop `Alt`+`R`+`F` switches everything
off at once.

| Module | What it does |
|---|---|
| **Mapping** | Tilting, turning or clicking the capsule presses a key, clicks the mouse or presses a gamepad button. |
| **Selection wheel** | A wheel with up to 16 actions on screen; you pick one by moving the capsule. |
| **Mouse** | The capsule drives the cursor, and a click can happen by itself when you hold the cursor still. |
| **Scanner** | The whole computer with one signal: a bar sweeps the screen and you stop it where it should click. |
| **Controller** | The capsule acts as a gamepad: Xbox 360, DualShock 4 or Wii. |
| **MIDI** | The capsule's motion controls a music program: volume, a filter or notes. |
| **OSC** | The capsule's motion goes to visuals, lighting and stage software (TouchDesigner, Resolume, VRChat). |
| **Services** | The capsule's motion sends a command to Discord, Home Assistant, OBS Studio and more. |
| **Synth** | The capsule plays in the browser like an instrument. |
| **RibbitBeat** | A rhythm game: you sing a song's notes by tilting the capsule, alone or with friends. |

Several capsules at once, setups to share, overlays over your game and an AI assistant (MCP):
**[all features](docs/en/features.md)**.

**A slower computer?** Switch off the modules you do not use at start, in **Settings → Modules
switched off at start** or with an option such as `RibbitFlip.exe --disable wheel,overlay,synth,game`.
Details: **[A slower computer](docs/en/features.md#a-slower-computer-start-only-the-modules-you-need)**.

## Accessibility: a computer with one signal

RibbitFlip was also made for people who can't use a standard mouse or keyboard. **The screen
scanner** turns one reliable movement, say a nod or a button press, into control of the whole
computer. **Click without clicking** clicks when you hold the cursor still, and the capsule can be
clipped to a cap. It is the same technique as Switch Control on Apple and Switch Access on Android,
and the capsule costs very little, so it is a cheap test before anyone buys specialist equipment.
To be fair: this is a hobby project, not a medical device.
More: **[RibbitFlip as a helping hand](docs/en/helping-hand.md)**.

## Also included: the RibbitBeat game

<p align="center"><a href="https://mastish.github.io/RibbitFlip/#zagraj"><img src="docs/assets/plakaty/en-1-gra.jpg" alt="See all RibbitBeat posters in motion on the project page" width="820"></a><br>
<sub><a href="https://mastish.github.io/RibbitFlip/#zagraj">▶ RibbitBeat posters in motion: the carousel on the project page</a></sub></p>

**RibbitBeat** is a rhythm game that comes with RibbitFlip as a bonus. It is the quickest way to see
what the capsule does: tilt it to hit the pitch of each note and hold the button while your frog should
sing. Up to eight players at once, and without a capsule you can play with the mouse, the keyboard or
a gamepad. The game is in an **early version**, so the look and the scoring may still change. It was
**made with the help of AI**: code and artwork directed by the author of the project. In the panel,
the **RibbitBeat** button in the **Try it out** group opens it.
The full description: **[RibbitBeat: the game that comes with the project](docs/en/ribbitbeat.md)**.

## Documentation

| You want to… | Read |
|---|---|
| install and run the app, fix a problem | [Getting started](docs/en/getting-started.md) |
| learn every module and setting | [What RibbitFlip can do](docs/en/features.md) |
| get to know RibbitBeat: rules, controls, songs, rewards | [RibbitBeat: the game that comes with the project](docs/en/ribbitbeat.md) |
| control the computer without a mouse or keyboard, or with one signal | [A helping hand](docs/en/helping-hand.md) |
| know what the app sends and how it is protected | [Safety & privacy](docs/en/privacy.md) |
| run from source, build the `.exe`, see how it is built | [For developers](docs/en/developers.md) |
| connect an AI assistant | [MCP](docs/MCP.md) |
| see what changed | [CHANGELOG](CHANGELOG.md) |
| contribute or report a vulnerability | [CONTRIBUTING](.github/CONTRIBUTING.md) · [SECURITY](.github/SECURITY.md) |

Every module also has an **About** tab in the panel with an illustrated guide.

## For developers

From source (Windows, Python 3.10 or newer):

```bash
pip install -r requirements.txt
python ribbitflip_monitor.py --simulate     # no hardware: synthetic motion, real output
python ribbitflip_monitor.py                # real capsule, full control
```

The panel opens on `http://127.0.0.1:8770/`. Command-line flags, building the `.exe` and how it
works inside: **[For developers](docs/en/developers.md)**.

```text
ribbitflip_monitor.py   the app: capsule connection, rules, outputs, local panel server
web/                    the browser panel (HTML, JS, CSS)
docs/                   documentation, project page, graphics
Presets/                setups bundled with the app
examples/               sample configuration files
tests/                  tests
tools/                  helper tools, releases, pre-publication review
build_exe.bat           builds dist/RibbitFlip.exe and dist/RibbitBeat.exe with a double-click (PyInstaller); full, essential, beat, all: one or all
RibbitFlip.spec         the PyInstaller recipe: what goes into the one-file .exe (full and Essential)
RibbitBeat.spec         the recipe for the game on its own; its entry point is ribbitbeat_app.py
```

## Community

Setups, help, ideas and clips: the **[Discord server](https://discord.gg/tyv2MjjVdb)**, forums
#zestawy (setups), #pomoc (help), #pochwal-się (show off) and #pomysły (ideas). The **"Report a
problem"** button in the panel footer prepares a report; nothing is sent automatically.
Reproducible bugs: [GitHub Issues](../../issues).

<p align="center"><img src="docs/assets/readme/sciaga-big-walk-en.gif" alt="Animated motion cheat sheet for the two-capsule Big Walk setup, made by RibbitFlip: for each rule a 3D capsule shows the move (tilt, turn, shake, button), next to a short line on what to do and the key or mouse button the move presses." width="880"><br>
<sub>This is the motion cheat sheet RibbitFlip makes on its own. The post wizard in the "Share with others" card adds it to your setup,
and in the Library the "GIF: board" or "GIF: slides" button makes one. Whoever downloads the setup sees right away how to move the capsule.</sub></p>

It is free and it stays free. If it helps you, you can
[buy me a coffee on Ko-fi](https://ko-fi.com/mastish) or pass it on to a friend.

## License

MIT, © 2026 Mastish. If you use or fork it, keep the copyright and attribution notice.
Dependencies and their licenses: [`third_party_licenses/`](third_party_licenses/README.md).
Community protocol reverse-engineering and credits: [`CREDITS.md`](docs/CREDITS.md).

## Disclaimer

- **Unofficial hobby project.** RibbitFlip works with the "Triki" capsule sold by Żabka, but
  Żabka does not make, endorse or sponsor it.
- **Names are descriptive only.** "Triki" and every other product, company, game, application
  and service name belong to their owners. They appear only to show what RibbitFlip works with
  and imply no affiliation or endorsement.
- **No warranty.** The app is provided as-is, for hobbyist and educational use (see
  [`LICENSE`](LICENSE)). It is not a medical device.
