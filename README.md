# Prism

A music visualiser that runs in the browser. It listens to a file, the microphone, a line input or another browser tab, and draws the sound in nine screen styles and eighteen display modes, plus a signature mode for most styles.

Live page: https://ohnobehindyou.github.io/prism/

## Using it

1. Open the page in a desktop browser (Chrome, Edge, Firefox or Safari).
2. The picture fills the window, with one control bar under it. Each tab on the bar opens a single panel.
3. Under Source choose Files, Tab audio or Mic. Demo beat plays a built-in beat.
4. Pick a screen style, a display mode and a colour. The look is remembered for next time.

Keyboard: Space play or pause, Left and Right change display mode, Up and Down change colour, S next screen style, F full screen, H hide or show the controls, Esc close the open panel.

The Spotify link is optional. It only shows what is playing on your account; it cannot pass Spotify's sound to the page. It needs your own Client ID, which is kept in your browser and is not part of this repository.

## How the page is put together

`index.html` is the whole app in one file, so it can be served from anywhere and works offline. It is built from the parts in `src/`:

| Part | What is in it |
| --- | --- |
| `src/head.html`, `src/style.css`, `src/body.html` | Page head, styling and the control panel |
| `src/js/10-audio.js` | Inputs, playback, mini player, track tags |
| `src/js/20-analysis.js` | Hit detection (kick, snare, hats), levels, drops and rises |
| `src/js/30-colour.js` | Colour sets |
| `src/js/40-modes.js` | The display modes |
| `src/js/50-mode-list.js` | The list of modes every style offers |
| `src/js/60-styles.js` | The nine screen styles and the frame loop |
| `src/js/70-controls.js` | Keys, faders, favourites, shows, recording |
| `src/js/80-spotify.js` | The optional Spotify link |
| `src/js/90-menu-help-startup.js` | Panels, hover help, start-up |

After editing anything in `src/`, rebuild with:

    python3 build.py

## Checks

The checks drive the page in Chrome through Playwright. Serve the folder, then run them:

    python3 -m http.server 8765
    python3 tests/check.py       # every style and mode at three window sizes, shortcuts, Combine, Shows, stillness when stopped
    python3 tests/features.py    # remembered look, Combine availability, panels, lock, old saved looks, security policy
    python3 tests/sheet.py modern Neon "" song.mp3   # contact sheet of every mode while a song plays

They open the page with `#test` on the address, which is the only time the page exposes its internal readings.

## Notes

- `fonts/` holds the open-licence typefaces with their licence files: LCD Dot Matrix HD44780U (CC BY-SA 3.0), DSEG14 and Nixie One (SIL Open Font Licence), plus Archivo, Syncopate, Michroma and Share Tech Mono.
- Key lettering, the wordmark and panel titles ask for Bank Gothic, Data 70 and Horizon. These are not open fonts, so they are not in this repository: the page uses them if they are installed on the computer (or placed in `fonts/private/`), and otherwise falls back to Archivo and Syncopate.
- `sw.js` keeps a copy of the page for offline use. Change its cache name when the list of saved files changes.
