# Scripts automation of working with text, pdf invoices for accounting

Google Apps Script project that collects PDF invoices from Gmail, extracts their text, parses billing dates, files the documents in Google Drive, and writes a row for each invoice into a spreadsheet used for accounting.

## What it does

The script `processEmailsAndSaveToSpreadsheet` runs against unread Gmail messages that have attachments and, for every PDF:

1. Builds a Drive folder path from the email received date: `{year}/{MM}/{Mon}` (for example `2025/03/Mar`).
2. Saves the PDF into that month folder.
3. Extracts plain text from the PDF through Google Drive conversion to a Google Doc (OCR-capable path for scanned invoices).
4. Parses a billing / invoice date from the extracted text.
5. Appends a row to the **Invoices sheet** with subject, received date, parsed date, and a link to the saved PDF.
6. Marks the email as read so the next run skips it.

If a date cannot be found, the spreadsheet still gets a row with `N/A`, and a snippet of the PDF text is logged to the **Unknown Dates** sheet for later review.

## Pipeline

```
Unread Gmail with attachments
        │
        ▼
  PDF attachments only
        │
        ├──► Drive: year / month folder  ──► saved PDF + URL
        │
        ├──► extractTextFromPdf()        ──► plain text
        │
        ├──► parseDatesFromPdf()         ──► billing date or N/A
        │         │
        │         └──► logUnknownDate()  ──► Unknown Dates sheet
        │
        └──► saveDataToSpreadsheet()     ──► Invoices sheet / Data
```

## Project files

| File | Role |
| --- | --- |
| `main.js` | Entry point. Searches Gmail, creates Drive folders, saves PDFs, extracts text, parses dates, writes spreadsheet rows, marks mail as read. |
| `vars.js` | Shared constants: Drive folder ID and spreadsheet name. |
| `extractTextFromPdf.js` | Converts a PDF blob to a temporary Google Doc, reads the body text, then removes the temporary files. |
| `parseDatesFromPdf.js` | Current date parser. Keyword check, invoice/effective-date special cases, multilingual regexes, Russian dates, unknown-date logging. |
| `parseDatesFromPdf_old.js` | Earlier parser kept as a reference. Not used by `main.js`. |
| `saveDataToSpreadsheet.js` | Opens or creates the invoices spreadsheet and appends one accounting row per PDF. |
| `getOrCreateSpreadsheet.js` | Finds `Invoices sheet` in the Drive folder or creates it with a `Data` sheet and bold headers. |
| `getOrCreateFolder.js` | Returns an existing child folder by name or creates it. |
| `getMonthAbbreviation.js` | Maps a month index `0–11` to `Jan` … `Dec`. |
| `files_structure/` | Screenshot of the intended Drive folder layout. |

## Drive layout

PDFs are stored under the folder ID from `GOOGLE_DRIVE_FOLDER_ID`:

```
<root invoices folder>
├── Invoices sheet
└── 2025
    └── 03/Mar
        ├── invoice-a.pdf
        └── invoice-b.pdf
```

The month folder name is built as `{zero-padded month}/{abbreviation}`, for example `03/Mar`. Year and month come from the **email received date**, not from the date printed on the invoice.

## Spreadsheet output

`getOrCreateSpreadsheet` creates **Invoices sheet** in the same Drive folder if it is missing. The first sheet is named `Data` with these columns:

| Subject | Date of received email | Billing date | Link |
| --- | --- | --- | --- |
| Email subject | `yyyy-MM-dd` in the script time zone | Date parsed from the PDF, or `N/A` | Drive URL of the saved PDF |

After each append, the used range is left-aligned.

When parsing fails, `logUnknownDate` writes to spreadsheet `UNKNOWN_DATES_LOG_ID`, sheet **Unknown Dates**:

| Timestamp | Subject | Snippet | Message ID |
| --- | --- | --- | --- |

## Date parsing

`parseDatesFromPdf` works on extracted PDF text and returns the matched date string as it appears in the document.

Processing order:

1. If the text has none of the keywords `date`, `dated`, `invoice`, `billing`, `payment`, `issue`, `effective`, `data`, `factuurdatum`, `credit memo`, return `N/A` and log the miss.
2. If `Invoice Date:` is present, search the next 200 characters for a value like `Apr 11, 2025`.
3. If `Effective Date` is present, search the next 300 characters for `MM/DD/YYYY`.
4. Try the shared `REGEX_PATTERNS` list (EU dotted dates, short slash dates, ISO due/issue dates, billing date, payment date, Dutch `Factuurdatum`, Polish `Data` / `Data płatności`, credit memo date, and several English invoice labels).
5. Try a Russian pattern such as `9 апреля 2025`.
6. If nothing matches, log the miss and return `N/A`.

Dates are stored in the original invoice format. The script does not normalize them to a single calendar format.

## Text extraction

`extractTextFromPdf` does not parse the PDF binary itself. It:

1. Creates a temporary Drive file from the attachment blob.
2. Copies that file as a Google Doc (`application/vnd.google-apps.document`), which makes Drive extract readable text.
3. Reads the document body with `DocumentApp`.
4. Trashes the temporary PDF and removes the temporary Doc.

This is the step that turns invoice PDFs, including scans, into text that the date parser can search.

## Configuration

Edit these values before running the script in another account or folder:

| Constant | File | Purpose |
| --- | --- | --- |
| `GOOGLE_DRIVE_FOLDER_ID` | `vars.js` | Root Drive folder for PDFs and **Invoices sheet**. |
| `GOOGLE_SHEET_NAME` | `vars.js` | Spreadsheet file name. Default: `Invoices sheet`. |
| `UNKNOWN_DATES_LOG_ID` | `parseDatesFromPdf.js` | Spreadsheet ID used to log PDFs whose date was not found. |

## Google Apps Script setup

1. Create an Apps Script project and add the `.js` files from this repository (Apps Script stores them as `.gs` files with the same function names).
2. Enable the **Drive API** advanced service. `extractTextFromPdf` calls `Drive.Files.copy` and `Drive.Files.remove`.
3. Grant Gmail, Drive, Docs, and Spreadsheets permissions on the first run.
4. Set `GOOGLE_DRIVE_FOLDER_ID` to the accounting folder that should hold invoices.
5. Set `UNKNOWN_DATES_LOG_ID` to a spreadsheet the script can open, or leave logging unused only if that ID is cleared.
6. Run `processEmailsAndSaveToSpreadsheet` manually, or attach it to a time-driven trigger.

The Gmail query is `is:unread has:attachment`. Only attachments with content type `application/pdf` are processed. Other attachments are skipped, and the message is still marked as read after the attachment loop.

## Accounting use

The spreadsheet is the working register for bookkeeping:

- **Subject** identifies the vendor email.
- **Date of received email** shows when the invoice arrived.
- **Billing date** is the date taken from the PDF text.
- **Link** opens the archived PDF in Drive.

Unknown dates stay visible as `N/A` in **Invoices sheet** and as text snippets in **Unknown Dates**, so missing invoice dates can be filled in by hand without searching Gmail again.
