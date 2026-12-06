CardSlinger Capture v1.20.0-local — EXPERIMENTAL
This is a separate local development build of v1.19.1-local. Do not upload to GitHub Pages.

WINDOWS START
1. Install Python 3.11 (64-bit) from https://www.python.org/downloads/ and Git from https://git-scm.com/download/win if not installed.
2. Extract the entire ZIP into its own folder. Double-click Start CardSlinger Local.bat. First setup needs internet and installs the scanner in a private virtual environment. Keep the console open. The app opens at http://127.0.0.1:8765/.
3. Before capturing, choose Non-Holo, Holo or Reverse Holo under Printing on the scanner screen. The choice locks once the first image is captured (including pending captures) and resets when you start a new batch. Manual review is the default for special or mixed finishes; choose it before scanning if needed. Capture cards normally. Open Gallery > Identify cards > Identify batch. Optional: enable automatic recognition of new captures. First recognition downloads models and the reference index from Hugging Face. This may be substantial. No card images leave the local server for recognition. Model speed and compatibility depend on your computer; CUDA acceleration requires a compatible PyTorch/CUDA installation.
4. A unique exact finish match is selected automatically even if the model suggests another finish. Multiple editions with the same finish require a selection. No exact matching finish means confirmation is blocked; check the other candidate card identities or use a separate Manual review batch for special finishes. Review the card match and condition for every image. Confirm each match. Export confirmed CSV. Missing marketplace IDs stay blank. Do not treat the CSV as a verified TCGplayer listing/import format; it is a review/export format for future CardPilot mapping. Export photos separately with the existing ZIP button. Export both before clearing the batch or reloading the page: batch photos and recognition results are in memory only.
5. Close the console or press Ctrl+C when done.

Manual setup (PowerShell, from this folder):
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install "cardcorpus-scanner @ git+https://github.com/cardcorpus/pokemon-card-scanner"
.\.venv\Scripts\python.exe local_server.py

Dataset: By default, the local server obtains only relevant set and marketplace metadata from CardCorpus and caches it in .cardcorpus-cache. For local metadata, download and extract https://github.com/cardcorpus/pokemon-card-dataset/releases/latest/download/cardcorpus-dataset.zip then run:
.\.venv\Scripts\python.exe local_server.py --dataset "C:\path\to\extracted\dataset"
The supplied path should contain v1/sets and v1/marketplaces (or sets and marketplaces). Missing files fall back to cached/online data. Delete .cardcorpus-cache to refresh the cached metadata when desired. The model and reference index are cached independently by Hugging Face. This is not a fully offline installation package.

The scanner identifies prints, not condition; many holo/reverse variants cannot be reliably distinguished from one image. No guessed marketplace IDs are assigned to unresolved variants. The model index may not cover newly released cards. Restrict the language for better accuracy. The local web origin has separate browser settings from the hosted site. This build intentionally does not register a service worker. Existing support and feedback links remain available but are unrelated to recognition.

Attribution: Card data and scanner by CardCorpus (https://www.cardcorpus.com/). Dataset and scanner index CC BY 4.0; scanner code Apache 2.0; matcher DINOv3 License, other models Apache 2.0. See https://www.cardcorpus.com/docs/scanner and https://www.cardcorpus.com/docs/download for license details. Pokémon imagery and text belong to their respective rights holders. No models or database snapshots are bundled here.

This prototype does not include persistent inventory management or direct TCGplayer submission. Actual model installation, hardware inference, and accuracy must be tested on your PC.

VERSION 1.20.0-local
Temporary capture and identification error messages dismiss after five seconds. Failed cards remain marked as errors with Identify again and Error details buttons. The launcher and server force UTF-8 mode to avoid Windows code-page decoding failures; the server prints a full traceback if identification still fails. If explicit native photo options are rejected, the app retries native capture without explicit size settings, then advises Continuous mode if that fails.
To update an existing local installation, stop the old server with Ctrl+C, export any existing batch first, and overwrite the app files in the same folder (keep .venv and caches). Relaunch the batch file and refresh the browser.

VERSION 1.20.0-local
Desktop workspace: automatically selected on non-mobile devices with a mouse/trackpad and a viewport at least 800 pixels wide. Mobile/narrow layout retains the previous interface. Camera and gallery share the main screen, with compact settings category popups and recognition review. No hardware sorting integration is included.
