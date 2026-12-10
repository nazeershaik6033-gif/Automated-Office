# EPFO Desk – iPhone app + office PC, synced offline

<img src="docs/icons/icon-192.png" width="96" alt="EPFO Desk logo">

EPFO Desk (formerly Noting Desk) is the offline office tool for **member search across your Excel sheets**, **PDF tools** (merge, split, sign, stamp, convert …), notings, circulars and manuals, office orders, e-mails and replies, the work diary, the IBB calculator, history, sports calendar, Member ID and rejection reasons, and learned templates.

This repository turns it into:

| | What | Where |
|---|---|---|
| 📱 **iPhone app** | Installs from Safari to the Home Screen and then runs **fully offline**. Every module is included, with a phone layout: main tabs (Draft, Members, E-mails, Circulars, Diary), **More** for the full menu, dark mode and share-to-Files. | `docs/index.html`, served by GitHub Pages |
| 🖥️ **Office PC file** | The same `Noting_Desk.html` you use today (Noting Desk 8), plus **👥 Members · Excel** and **🔄 Sync iPhone ⇄ PC** in the side menu. The file name stays the same. | `docs/Noting_Desk.html` (or **Sync ▸ Save Noting_Desk.html** inside the iPhone app) |

The office PC needs **no internet**. Your data never goes to GitHub or any server; it stays in the PC's browser and on the iPhone. GitHub only hosts the app code.

---

## 1. Put the app online (one time, about 2 minutes)

1. On GitHub, open **Settings ▸ General** for this repository and make sure it is **Public**. GitHub Pages is free only for public repositories, and only the app code is in here, never your data.
2. Open **Settings ▸ Pages**. Under **Build and deployment**, set **Source = Deploy from a branch**. Set **Branch = `main`** (or the branch holding this code) and the folder to **`/docs`**, then press **Save**.
3. After about a minute the page shows your link, like `https://<your-user>.github.io/automated-office/`.

## 2. Install on the iPhone

1. Open the link **in Safari**. Other browsers on iPhone cannot install apps.
2. Tap **Share ⬆︎ ▸ Add to Home Screen ▸ Add**.
3. Open **EPFO Desk** from the Home Screen once while you're online. From then on it works with no internet at all.
4. To bring your existing data in, tap **More ▸ 🔄 Sync iPhone ⇄ PC ▸ Open sync / backup file** and pick a `NotingDesk_backup_*.json` or a sync file from Files or your pen drive.

Updates: when a new version is published, the app shows **"A new version is ready – Update now"** the next time it's opened online.

## 3. Update the office PC

1. In the **old** Noting Desk, make a backup first: **Automate ▸ Backup**.
2. Copy the new `Noting_Desk.html` onto the pen drive. You can get it from the iPhone app (**Sync ▸ Save Noting_Desk.html**) or download `docs/Noting_Desk.html` from this repository.
3. On the PC, replace the old `Noting_Desk.html` with the new one **in the same folder**, and open it in the **same browser** (Chrome or Edge) as before. Your data is kept by the browser, so it is all still there.
4. If anything is missing, use **Automate ▸ Restore** with the backup from step 1. Restoring only adds; it never deletes.

PoHW Desk (`PoHW_Desk.html`) stays as a separate file on the PC. Its cases still travel inside the sync file.

## 4. Members – search your Excel sheets

Open **👥 Members** (on the PC: side menu **Library ▸ 👥 Members · Excel**) and type a member number. It sits next to the Noting Desk's own **👤 Members & ledgers**, which reads EPFO ledger PDFs. **Ctrl K ▸ "excel"** opens it too.

| You type | It finds |
|---|---|
| `787` | `APHYD/4566/787`, using the default establishment, which you can change under *Excel files* |
| `4566/787`, `APHYD/4566/787`, `APHYD00045660000000787`, `AP/HYD/0004566/000/0000787` | the same member |
| a UAN or an ACK No | the member it belongs to |
| a name, e.g. `prabhakar` | a list of matching names |

The top card shows the profile: name, both ID formats (tap to copy), UAN, ACK No, PPO, status, demand and DD details. A **⚠ differs** mark appears when two sheets disagree, e.g. a DD amount. Below the card is every matching row from every sheet. Sheets without a member column, such as **UO NOTE**, are linked through the UAN or ACK No.

**Excel stays the master.** The app only reads your files and never changes them.

- **Office PC (automatic):** connect your Noting Desk folder once (top bar **Connect folder**). Then put the `.xlsx` files in the **Excel Data** folder inside it, which is created for you. When you save a change in Excel, EPFO Desk re-reads that file within a minute, and whenever you switch back to it. Removing a file from the folder removes it from the app.
- **PC or iPhone (by hand):** **Members ▸ Excel files ▸ Add / refresh Excel**. Pick the file again after editing it.
- **To the iPhone:** the Excel data travels inside the sync file, the QR sync and the normal backup.

Your Excel files contain member data. Never put them in this GitHub repository; `.gitignore` blocks `*.xlsx`.

## 5. Reading letters and writing notings

**Reader (offline OCR, PC and iPhone).** Phone photos and scans are cleaned up before reading: small photos are upscaled properly, shadows are removed and tilted pages are straightened. Afterwards, PF / UAN / ACK / PPO numbers, dates and amounts are repaired, since letters such as O/0, I/1 and S/5 are confused but EPFO numbers have fixed shapes. Scanned PDF pages are read at about 300 dpi. Digital PDFs keep their own text, now in reading order.

| Tested on blurred, tilted, shadowed phone photos of letters | before | now |
|---|---|---|
| characters read wrong | 38% | 3% |
| PF, UAN, dates, IDs read exactly right | 50% | 86% |
| clean scans | 100% | 100% (unchanged) |

**iPhone photos (HEIC).** iPhones save photos as HEIC, which Chrome and Edge on Windows can't open. Every HEIC photo is now converted to JPEG offline the moment you pick or drop it (libheif, embedded). This works on the PC too, for example for a photo copied over by pen drive.

*Real test:* an employer letter photographed on an iPhone (HEIC, 12 MP), "rectification of erroneous EPS contribution". It was read and drafted in about 10 seconds on the PC as **OB adjustment through Appendix-E – EPS to ER share (member not eligible for EPS)**, with name, UAN, establishment, date of joining and the period February 2018 to August 2018 filled in.

**Choosing the right noting.** The keyword rules are now combined with *"which of your own past notings is this most like"*. This was trained on 159 of your notings across 40 types. Each noting was tested against a model that hadn't seen it:

| | before | now |
|---|---|---|
| right template first time | 51% | 85% |
| right template among the top three | 82% | 94% |
| member's own PF a/c number found | 70% | 88% |

**Filling it.** Several details are now picked up:
- The member's own PF a/c, preferred over transfer-in or previous accounts.
- The name after "in r/o" (including "Late …").
- The establishment and the member's own "from … to …" service.
- The reason for exit and the date of death.
- When the PF a/c or UAN is in your **Members** Excel data, the name, UAN, PPO, ACK No and DD no / date / amount are filled from there.

**It keeps learning.**
- Every noting you save becomes one more example for its type.
- **Learned ▸ 📚 Learn from Word notings** reads a batch of `.docx` files: each noting inside is recognised and remembered.
- These examples travel to the iPhone with the sync file.

The built-in model (`src/addon/nd-model.json`) holds **generic EPFO words only**. A word is kept only if it appears in the public EPFO manuals inside the app, is never part of a person's or company's name, has no digits, and occurs in at least two notings. Your notings themselves are never stored in this repository.

## 6. Backup, restore and sync: one place, one kind of data

Open **🔄 Sync iPhone ⇄ PC**. It's in the side menu under **Settings**, right after Noting Desk 8's own **💾 Pen drive & backup** (that panel also has a link to it), and in **Ctrl K**. On the iPhone it's under **More**. The panel is called **Sync, backup & restore**. It joins up every backup the app has:

| Made by | File | What it holds |
|---|---|---|
| **⬇ Sync file** (Sync panel) | `EPFODesk_sync_*.json` | everything |
| **⬇ Excel backup** (Sync panel or **🔄 Switch PC**) | `Noting_Desk_backup_*.xlsx`, readable in Excel | everything, plus readable sheets |
| **Backup everything** (Automate) | `NotingDesk_backup_*.json` | everything |

*Everything* means notings (History), work diary, e-mails with replies, office orders, circulars, member ledgers, today's plans, PoHW cases, sports, settings, learned wording, your **👥 Members** Excel sheets and learned notings. Tick **Include the PDFs and attachments** to add the files as well.

**Restore reads any of them.** **Restore / open a file** in the Sync panel, **Restore from Excel backup** in Switch PC or its banner, **Restore a backup** in Automate and History ▸ restore all open `.json` *and* `.xlsx`. Restoring never deletes: missing items are added and, for the same item, the newer edit wins. An Excel backup only adds what is missing.

### Pen drive: everything at once
| Step | Office PC | iPhone |
|---|---|---|
| PC ➜ iPhone | **Sync file** or **Excel backup**, saved on the OTG pen drive | Plug in the pen drive ▸ **Restore / open a file** ▸ pick it |
| iPhone ➜ PC | **Restore / open a file** (or Switch PC ▸ Restore) ▸ pick it from the pen drive | **Sync file** ▸ **Save to Files** ▸ choose the pen drive |
| PC ➜ PC | **🔄 Switch PC**: save to the connected pen-drive folder, or **Download Excel backup** | – |

- A sync file counts as a backup, so the **⚠ Not backed up** chip goes away after making one.
- On the iPhone the "pen-drive folder is not connected" banner is hidden; the Sync panel does that job there.

### QR quick sync: a few new entries, no cable
1. On the sending device choose what to send, such as *changes since last send* or *last 24 hours*, and tap **Show QR codes**.
2. On the receiving device tap **Scan QR codes** and hold the camera on the screen. The codes loop until every piece is caught, in any order.
3. When done, tap **Received on the other device** on the sender, so the next send only carries newer changes.

- PC ➜ iPhone works with the iPhone camera.
- iPhone ➜ PC needs a webcam on the PC. Without one, use the pen-drive file.
- PDFs are never sent by QR. For large amounts (more than about 100 codes) the pen-drive file is quicker.

## 7. PDF tools – all on this device

Open **📑 PDF tools**: side menu **Tools**; on the iPhone, **More**. It has 50 tools, and every one runs offline in the browser. Your files are never uploaded. Results are only downloaded (on the iPhone, shared to Files), never stored in the app. Type in the search box at the top to find a tool, or use **Ctrl K ▸ "pdf …"**.

| Group | Tools |
|---|---|
| **Organise pages** | Merge (PDFs *and* photos, page ranges per file) · Split (ranges, every page, every N pages, in two) · Page organiser (drag, rotate, duplicate, delete, several PDFs at once) · Reorder · Rotate · Delete pages (finds blank scans) · Remove pages by range · Extract pages · Duplicate · Reverse · Odd / even pages · Merge front & back scans · Pages per sheet (2/4/6/9/16-up) · Booklet maker · Crop (finds white space) · Resize to A4 / Letter / A3 / A5 / Legal · Add margins |
| **Convert** | Pictures (incl. iPhone HEIC) to PDF · PDF to JPG / PNG / WebP at any dpi · Screenshot of part of a page · Extract pictures · PDF to text · PDF to HTML · Word counter · Text / Markdown / HTML to PDF · Excel or CSV to PDF tables · Attachments in a PDF · Viewer with search · Presentation mode |
| **Stamp & sign** | Watermark · Page numbers · Header & footer (`{page}` `{pages}` `{file}` `{date}`) · Date stamp · Bates numbering across files · **Sign PDF** (draw, type or photo of your signature) · Flatten form |
| **Inspect** | Edit details (title, author …) · Remove details & XMP · Page counter (many PDFs) · Page size & direction · Version & security · Fonts · Structure · Colour spaces · Size analyser |
| **Next update** | Compress · Password protect / unlock / change / restrict · Redact · Compare · Annotate · Editor · PDF studio · Word to PDF |

- **Your signature** is remembered on the device. It travels with backups and the iPhone sync file, so it is on every device. **Forget saved signature** removes it everywhere at the next sync.
- **Shortcuts:**
  - A **📑 PDF tools** button sits next to *Open PDF / Open file* on circulars, office orders, e-mail timelines and member ledgers.
  - When any PDF opens in a tab, a *Use in PDF tools* chip appears.
  - The **📷 Read photos & PDFs** window has a **📑 PDF tools** button.
  - **➜ Use in another tool** chains results, e.g. merge, then number, then sign.
- **Any language:** text in Telugu, Hindi and other scripts is stamped as a sharp picture of the text. Text / Markdown / HTML / Excel in those scripts goes through the browser's *Save as PDF*.
- **Locked PDFs** (password or "no changes") can be viewed and inspected. Changing them needs **Unlock PDF**, which comes in the next update.

Feature list modelled on [jellykit.site](https://jellykit.site/pdf/). That site publishes no source code or licence, so none of its code is used. Every tool here was written for EPFO Desk on top of open-source libraries: pdf-lib (MIT), PDF.js (Apache-2.0) and jsPDF (MIT).

---

## For developers

```
src/Noting_Desk_base.html   the latest Noting Desk PC file, as you use it (unchanged)
src/addon/nd-members.js     👥 Excel members tab (view `mx`): Excel import, member-ID matching, profile, Excel Data folder watch
src/addon/nd-reader.js      offline reader: image clean-up, deskew, EPFO number repair, PDF reading order
src/addon/nd-heic.js        iPhone HEIC photos → JPEG (offline, libheif 1.19.8 LGPL-3.0 in src/vendor)
src/addon/nd-learn.js       template choice from your notings, PF/name/service extraction, Excel fill, learning
src/addon/nd-model.json     the learned model (generic EPFO words only; built by tools/build_model.py)
src/addon/nd-sync.js        Sync, backup & restore: links ndBackup / ndMerge so JSON, Excel and sync files carry the same data;
                            one restore for .json and .xlsx; pen-drive file + QR send/scan
src/addon/nd-pdf.js         📑 PDF tools core (view `pdf`): tool grid, files, page grid, drawing helpers, saved signature
src/addon/nd-pdf-*.js       the tools: -org (organise) -conv (convert, viewer) -stamp (stamp & sign) -info (inspect)
                            -sec (next-update cards) -links (📑 buttons elsewhere in the app); each calls NDPDF.add({...})
src/addon/nd-pdf.css        PDF tools layout
src/vendor/pdf-lib.js       pdf-lib 1.17.1 (MIT) – builds the new PDFs; PDF.js and jsPDF come from the base app
src/addon/nd-pwa.js         iPhone layer: service worker, share-sheet saving, More sheet, install hint
src/addon/nd-mobile.css     premium phone layout (safe areas, frosted bars, 16px inputs on iOS)
src/vendor/                 qrcode-generator 1.4.4 (MIT), jsQR 1.4.0 (Apache-2.0) – embedded for offline use
src/sw.template.js          offline cache (version stamped per build)
src/brand/logo_source.png   the EPFO Desk logo
tools/make_icons.py         makes the app icons from the logo
build.py                    builds docs/ (index.html, Noting_Desk.html, sw.js, manifest)
```

Build after any change, then commit `docs/`:

```bash
python3 build.py
```

To update the base app, replace `src/Noting_Desk_base.html` with the newer PC file and rebuild. The add-ons are injected before `</body>` and don't modify the original code.

The base is now **Noting Desk 8**, whose side menu (`#nxNav`) replaces the old left bar (`#rail`, still present but hidden). The add-ons add their entries to both, so they work with either shell: `nd-members.js` and `nd-sync.js` add menu items and Ctrl K actions (`ACTS`), and on phones `nd-pwa.js` adds a bottom tab bar (`#ndDock`) whose **More** opens the side menu.

The sync file uses the same format as the app's own full backup (`app: "NotingDesk", v: 4`) plus a `sync` block, so any Noting Desk version that can restore a backup can read it.
