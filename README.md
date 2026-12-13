# DJ Library

A launch prototype for preparing DJ track batches: import tracks, prepare edits, preview the deck, manage a batch queue, and review exports.

## Run locally

On Windows:

1. Download the ZIP from GitHub and extract the folder completely.
2. Open the extracted folder.
3. Double-click `START-DJ-Library.bat`.
4. Chrome will open at `http://127.0.0.1:4173`.

Do not double-click `app.js`, `.pjs`, or any file containing source code. Open `index.html` or use the Windows launcher.

If `START-DJ-Library.bat` is blocked:

```bash
cd C:\path\to\dj-library-main
python3 -m http.server 4173
```

Then visit `http://localhost:4173`.
A focused launch prototype for preparing, auditioning, and exporting DJ track batches.
