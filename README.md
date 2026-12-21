# Prism

A music visualiser that runs in the browser. It listens to a file, the microphone, a line input or another browser tab, and draws the sound in nine screen styles and more than twenty display modes.

Live page: https://ohnobehindyou.github.io/prism/

## Using it

1. Open the page in a desktop browser (Chrome, Edge, Firefox or Safari).
2. Under Input choose Files, Mic or Tab audio. Demo plays a built-in beat.
3. Pick a screen style, a display mode and a colour. The look is remembered for next time.

Keyboard: Space play or pause, Left and Right change display mode, Up and Down change colour, S next screen style, F full screen, H hide or show the controls.

The Spotify link is optional. It only shows what is playing on your account; it cannot pass Spotify's sound to the page. It needs your own Client ID, which is kept in your browser and is not part of this repository.

## How the page is put together

`index.html` is the whole app in one file, so it can be served from anywhere and works offline. It is built from the parts in `src/`:

| Part | What is in it |
| --- | --- |
| `src/head.html`, `src/style.css`, `src/body.html` | Page head, styling and the control panel |
| `src/js/10-audio.js` | Inputs, playback, mini player, track tags |
| `src/js/20-analysis.js` | Hit detection (kick, snare, hats), levels, drops and rises |
| `src/js/30-colour.js` | Colour sets |
| `src/js/40-modes.js` | The display modes, including Ferrofluid |
| `src/js/50-picture-and-model.js` | Picture 2D and Model 3D |
| `src/js/60-styles.js` | The nine screen styles and the frame loop |
| `src/js/70-controls.js` | Keys, faders, favourites, shows, recording |
| `src/js/80-spotify.js` | The optional Spotify link |
| `src/js/90-menu-help-startup.js` | Folding sections, hover help, start-up |

After editing anything in `src/`, rebuild with:

    python3 build.py

## Checks

The checks drive the page in Chrome through Playwright. Serve the folder, then run them:

    python3 -m http.server 8765
    python3 tests/check.py       # every style and mode at three window sizes, shortcuts, Combine, Shows, stillness when stopped
    python3 tests/features.py    # remembered look, Combine availability, folding sections, security policy
    python3 tests/sheet.py modern Neon "" song.mp3   # contact sheet of every mode while a song plays

They open the page with `#test` on the address, which is the only time the page exposes its internal readings.

## Notes

- `models/` holds the 3D models used by Model 3D.
- `sw.js` keeps a copy of the page for offline use. Change its cache name when the list of saved files changes.
