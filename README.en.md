<div align="center">

<sub>[Français](README.md) · **English**</sub>

<img src="cover.jpg" alt="Arcade: Pump Empire, Surchauffe and Donkey Dodge" width="100%">

<br>

# 🕹️ Arcade

**Three games in one cabinet, played in the browser. Nothing to install.**

<a href="https://ajoaquim.com/arcade/"><img src="https://img.shields.io/badge/▶_Play-ajoaquim.com%2Farcade-facc15?style=for-the-badge&labelColor=0b0a10" alt="Play on ajoaquim.com/arcade"></a>

<br>

<img src="https://img.shields.io/badge/JavaScript-vanilla-F7DF1E?logo=javascript&logoColor=black" alt="Vanilla JavaScript">
<img src="https://img.shields.io/badge/Canvas-2D-ff6a2a" alt="Canvas 2D">
<img src="https://img.shields.io/badge/dependencies-0-4fd1ff" alt="0 dependencies">
<img src="https://img.shields.io/badge/build-none-a3e635" alt="No build">

<sub>The games are in French.</sub>

</div>

---

## 🎮 The games

<table>
<tr>
<td width="33%" valign="top">

### 🏋️ Pump Empire
<a href="https://ajoaquim.com/arcade/pump/"><img src="docs/pump.jpg" alt="Pump Empire gameplay"></a>

**Gym tycoon.** Build your gym up from a basement. Place machines, hire staff, set the entry price and raise the Hype to attract stronger customers.

- Customers with a program, patience and cravings
- 20-mission campaign, weekly challenge
- Online co-op and neighborhood war
- **Upgrade all / repair all** in one click

[▶ Play](https://ajoaquim.com/arcade/pump/)

</td>
<td width="33%" valign="top">

### 🔥 Surchauffe
<a href="https://ajoaquim.com/arcade/surchauffe/"><img src="docs/surchauffe.jpg" alt="Surchauffe gameplay"></a>

**Data center tycoon.** Stack servers, cool them down, sign contracts. If a tile goes above 100 °C, it catches fire.

- A real thermal model: heat spreads tile by tile
- Web, Storage, AI and Crypto contracts, research, staff
- 20 missions, from the garage to low orbit
- **Upgrade all / repair all** in one click

[▶ Play](https://ajoaquim.com/arcade/surchauffe/)

</td>
<td width="33%" valign="top">

### 🍌 Donkey Dodge
<a href="https://ajoaquim.com/arcade/dodge/"><img src="docs/dodge.jpg" alt="Donkey Dodge gameplay"></a>

**Platform duel.** The Warrior jumps from platform to platform while the Monkeys pelt them with bananas. Three hearts, then the leaderboard.

- **Solo** against AI monkeys that aim, and speed up with your score
- **Duel** for two on the same keyboard
- Accelerating run, jump, dash
- Web port of the [original Pygame game](https://github.com/Andre27aj/Donkey-Dodge)

[▶ Play](https://ajoaquim.com/arcade/dodge/)

</td>
</tr>
</table>

## ⌨️ Controls

| | Pump Empire | Surchauffe | Donkey Dodge |
|---|---|---|---|
| **Build** | `1`…`9`, `Tab` changes category | `1`…`9`, `Tab`, `R` rotates | — |
| **Upgrade** | `U` · `Shift+U`: all of the same type | `U` · `Shift+U`: in bulk | — |
| **Move** | — | — | `←` `→` run · `↑` jump · `↓` drop down · `Shift` dash |
| **Monkeys (Duel)** | — | — | hold then release `Q` / `D` · `Z` / `S` launchers |
| **Other** | `M` move · right-click sell · `−` / `+` price | `H` heat map · `M` move | `Space` pause · `M` music |

The **← Arcade** button at the top of each game goes back to the menu.

## 🌐 Solo everywhere, multiplayer on claude.ai

All three games run on any static host, in solo, with saves kept in the browser.

Opened as an artifact on claude.ai, they also use the platform: real-time rooms for co-op and versus in Pump Empire and Surchauffe, and separate online leaderboards (`lbp/`, `lbs/`, `lbd/`). The code detects this by itself (`globalThis.claude`) and hides what isn't available.

## 🚀 Run it locally

```bash
git clone https://github.com/Andre27aj/arcade.git
cd arcade
python3 -m http.server 8000
# then open http://localhost:8000
```

Opening `index.html` directly works too. A local server only avoids some browsers' restrictions on `file://`.

## 🗂️ Structure

```
arcade/
├── index.html          # The cabinet's menu (← → then Enter)
├── cover.jpg           # Menu thumbnail
├── pump/               # Pump Empire
│   ├── js/sim.js       #   pure simulation, no DOM (testable in Node)
│   ├── js/ui.js        #   interface, panels, shortcuts
│   ├── js/render.js    #   canvas rendering, everything is drawn in code
│   ├── js/net.js       #   co-op, versus, leaderboard
│   └── test/           #   player bots and mission checks
├── surchauffe/         # Surchauffe (same architecture)
└── dodge/              # Donkey Dodge
    ├── js/game.js      #   exact port of the Pygame physics, monkey AI
    ├── img/            #   original sprites, resized for the web
    └── audio/          #   music theme
```

Design notes for [Pump Empire](pump/README.md) and [Surchauffe](surchauffe/README.md) are in French.

## 🧪 Tests

The Pump Empire and Surchauffe simulations never touch the DOM: bots play hours of game time in a few seconds to check balance and missions.

```bash
node pump/test/bot.js        # 2 simulated hours: money, Hype, when prestige happens
node pump/test/mis.js        # can every mission be completed?
node surchauffe/test/bot.js  # 3 simulated hours: $1M around 1 h, first prestige
node surchauffe/test/mis.js
```

## 👥 Credits

**Donkey Dodge** is a student project by **Clément Hebraut**, **Adam Hadj Isa**, **Lisa Martins-Silva**, **André Albuquerque Joaquim** and **Roman Delporte**. Sprites and music come from the [original repository](https://github.com/Andre27aj/Donkey-Dodge).

## 📄 License

MIT, see [LICENSE](LICENSE), **except Donkey Dodge**: the `dodge/` folder and its images belong to the authors of the student project, all rights reserved.
