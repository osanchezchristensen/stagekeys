# StageKeys – Product Requirements (v1)

## 1. What it is
A simple web app I open on my iPad (portrait) or laptop to read chords, lyrics and my own keyboard notes while performing or rehearsing. I can write on each song with the Apple Pencil. It just needs to **work, reliably, offline, on stage**. No fancy features.

## 2. User and situation
- One user: a keyboard player (also a DJ) playing live venues and rehearsals.
- Main device: iPad in **portrait**, often in dim lighting, sometimes with no Wi-Fi. Secondary: laptop.
- Hands are busy playing, so reading must be fast: big text, high contrast, little tapping. A Bluetooth page-turner pedal may be used.

## 3. Goals
1. See the chords and lyrics of the current song, large and clear.
2. See piano diagrams of the chords in that song, pinned at the top of the screen while the chart scrolls.
3. Keep my own keyboard notes (patch, intro part, what the left hand does) visible at the top of the song.
4. Write and highlight on a song with the Apple Pencil, and have the marks saved.
5. Work with no internet once loaded, and install on the iPad home screen.
6. Easy for me to update and test with Claude Code, hosted free on GitHub Pages.

## 4. Non-goals (keep it simple)
- No accounts, no login, no server, no database, no cloud sync.
- No scraping or auto-downloading lyrics or chords from any website. I paste my own text.
- No audio, no MIDI, no backing tracks, no social or sharing features.
- No build tools or frameworks unless clearly needed. Plain HTML, CSS and JavaScript.

## 5. Requirements

### Must have (already in the v0 prototype)
- **Setlist**: ordered list of songs (title, artist, album, length). Add, delete, reorder, jump to any song, previous/next buttons.
- **Chart view**: paste chords + lyrics in either style: chords on the line above the lyrics (chord-site style), or inline `[G]word`. Section labels (`[Intro]`, `[Chorus]`, `Verse 1`) are highlighted. `x2` and similar markers are allowed on chord lines. Hidden `[ch]` / `[tab]` tags from pasted text are stripped.
- **Pinned chord strip**: unique chords of the song in order of first appearance, each with a 2-octave piano diagram (root note red, other notes blue). Handles common qualities (maj, m, 7, maj7, m7, sus2/4, 7sus4, dim, aug, 6, 9, 11, 13, add9) and slash chords. Can be hidden with a button.
- **Keys notes box**: free text per song, shown above the chart.
- **Transpose** per song (half steps, ±6). Chords and diagrams update together.
- **Display**: font size up/down, dark and light theme, auto-scroll with speed slider, screen stays awake while performing, page-turner keys (Page Up/Down, arrows, space).
- **Pencil layer**: draw over the chart, colors, highlighter, eraser, undo, clear. "Pencil only" mode so fingers still scroll. Marks saved per song.
- **Storage**: everything saved on the device (localStorage). Backup button exports a JSON file; Restore imports it.
- **Offline / install**: service worker and manifest so it works offline and can be added to the iPad home screen.

### Should have (next)
- Pencil marks stay lined up when I change font size or transpose (today they stay at fixed positions and can drift).
- Reminder to export a backup after I edit a lot (iPad browsers can clear site data).
- Per-song "last used font size" so each song keeps its own.
- A readable setlist print/PDF view for a paper backup. (Done: **Print** in the setlist panel prints page 1 = setlist with key, BPM, length and total time, then one page per song with a chart or keys notes, transposed as set. Pencil marks are not printed. On iPad: Print → pinch out on the preview or Share → Save to Files for a PDF.)

### Later (only if I ask)
- Import a whole setlist from a text/CSV file.
- Simple "rehearsal" mode: loop a section marker, big BPM display.
- Optional sync between laptop and iPad.

## 6. Data model (stored as one JSON object)
```
{ songs: [ { id, title, artist, album, dur, key, bpm, keys, chart, tr, ink: [ { c, w, a, e, f, p: [[line, x, y], ...] } ] } ],
  cur: <index of current song>,
  set: { fs, theme, speed, chords, cw },
  bk: { at, n, first, snooze } }
```
Each song may also have `fs`, its own font size (set by A−/A+ on that song); songs without one use `set.fs`. `set.cw` is the chord diagram width in px. `bk` drives the backup reminder: `at` = last Backup/Restore time, `n` = changes since then (counted once per song and kind of change per session), `first` = time of the first of those changes, `snooze` = "Later" was tapped, no reminder before this time. The reminder banner shows on opening the app, on leaving Edit, or on putting the Pencil down (never during auto-scroll) when there are 5+ changes, or any change older than 7 days. The Backup button shows an orange dot while there are unsaved changes.
`chart` is the pasted text. `tr` is the transpose in half steps. `ink` holds pencil strokes. Each point is anchored to a chart line: `line` is the line's index (-1 = keys box), `x` is the distance from the chart's left edge and `y` the distance below that line's top, both in font-size units, so marks follow the text when font size, transpose or screen width change. `f` is the font size the stroke was drawn at (scales the pen width). Older backups with `[x(0-1), y(px)]` points are converted automatically when the song is first shown.

## 7. Tech and hosting
- Static files only: `index.html`, `app.js` (source), `sw.js`, `manifest.webmanifest`, icons.
- Prototype currently ships as one self-contained `index.html` with the script inlined (so it opens even from a zip). In the repo, split it back into `index.html` + `app.js` and keep that as the source of truth.
- Host on **GitHub Pages** from the `main` branch. Bump the cache name in `sw.js` on each release so the iPad picks up updates.
- Target: iPad Safari (latest iOS/iPadOS) and desktop Chrome.

## 8. Test checklist (before each gig)
1. Open from the home screen with Wi-Fi off. Setlist and charts load.
2. Paste a chart in each style. Chords line up over the lyrics. Pinned diagrams match the chords.
3. Transpose up and down. Chords, diagrams and key label all change.
4. Auto-scroll starts, pauses, and stops at the end. Screen does not dim.
5. Draw with the Pencil. A finger still scrolls. Undo and eraser work. Marks are still there after closing and reopening.
6. Backup, then Restore on another browser. Everything comes back.
7. Portrait and landscape both look right. Text is readable from arm's length.

## 9. Constraints and notes
- Lyrics and chords are copyrighted. The app ships with **no** lyrics. I paste my own for personal use.
- The 9 starter songs are title/artist/album/length only, except Daughters, which ships with a chord-only chart (sections and chords, no lyrics), key, BPM and a keys note.
- Known limit: data is per device and per browser. Use Backup/Restore to move it.

## 10. Open questions
- Which iPad model and iPadOS version? (Pencil and wake-lock behavior depend on it.)
- Do I want a hardware page-turner pedal? Which one?
