# Chord Player

A tiny Chrome extension that plays any chord you type. Click the toolbar icon, type a chord name like `Cmaj7` or `Db/Eb`, hit Enter, and hear it. Works fully offline — no piano, no account, no internet required.

Built for the moment you want to hear a chord but don't have an instrument in front of you.

---

## Features

- **Type a chord, hear it** — instant playback from a chord symbol.
- **Smart voicing** — slash chords like `Db/Eb` are voiced correctly, with the bass note in its own register and the chord tones stacked above.
- **Wide chord vocabulary** — triads, sixths, sevenths, extensions, sus, add, alterations, and slash chords (full list below).
- **Case-flexible** — `Cmaj7`, `CMaj7`, and `CMAJ7` all work. The only place case matters is a lone `M` vs `m` (standard notation: `CM7` is major, `Cm7` is minor).
- **Fully offline** — synth playback via the Web Audio API. No samples to download, no network calls, no tracking.
- **No permissions** — the extension requests nothing. It just plays sound.

---

## Install

This isn't on the Chrome Web Store — it loads as an unpacked extension in about 30 seconds.

1. Download or clone this repo, and unzip it if needed so you have the `chord-player` folder.
2. Open `chrome://extensions` in Chrome.
3. Turn on **Developer mode** (toggle, top-right).
4. Click **Load unpacked** and select the `chord-player` folder.
5. The note icon appears in your toolbar. Click it, type a chord, press Enter.

To update after pulling changes, hit the refresh icon on the extension's card at `chrome://extensions`.

> Works in any Chromium-based browser that supports Manifest V3 (Chrome, Edge, Brave, etc.).

---

## Usage

- Type a chord name and press **Enter**, or click the play button.
- Tap any of the preset chips for a quick example.
- If a symbol can't be parsed, it tells you instead of playing something wrong.

### Chord vocabulary

| Category | Examples |
|---|---|
| Triads | `C`, `Cm`, `Cdim`, `Caug` |
| Suspended | `Csus2`, `Csus4` |
| Power chord | `C5` |
| Sixths | `C6`, `Cm6`, `C6/9` |
| Sevenths | `C7`, `Cmaj7`, `Cm7`, `Cm7b5`, `Cdim7`, `CmMaj7` |
| Ninths | `C9`, `Cmaj9`, `Cm9`, `Cadd9` |
| Elevenths / thirteenths | `C11`, `Cm11`, `C13`, `Cmaj13`, `Cm13` |
| Alterations | `C7b5`, `C7#5`, `C7b9`, `C7#9`, `C7#11`, `C7b13` |
| Slash chords | `Db/Eb`, `Dm/G`, `F/A`, `Bb/C` |

Roots accept sharps and flats (`F#`, `Bb`, `Db`). Case-insensitive for spelled-out qualities (`maj`, `min`, `dim`, `aug`, `sus`, `add`).

---

## How it works

Three small pieces, all running in the browser:

- **`chords.js`** — a self-contained chord engine. Parses a chord symbol into pitch classes, applies voicing, and resolves slash chords. No dependencies.
- **`popup.js`** — synthesizes the notes with the Web Audio API (a warm, lightly detuned synth) and wires up the UI.
- **`popup.html`** — the popup interface.

No external libraries, no build step, no servers.

---

## Project structure

```
chord-player/
├── manifest.json     Extension manifest (Manifest V3)
├── popup.html        Popup UI
├── popup.js          Playback + UI logic
├── chords.js         Chord parsing & voicing engine
└── icons/            Toolbar icons (16 / 48 / 128px)
```

---

## Roadmap / ideas

This started as a single-purpose utility and may grow into a small suite of browser-based music tools (an ear trainer is sketched out). A couple of deferred ideas — like an editable favorites list and richer piano-sample playback — are intentionally parked until there's demand, to keep the tool simple.

Feedback and feature requests are welcome.

---

## License

MIT — do what you like with it.
