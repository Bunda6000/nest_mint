# ADR-052: Bank import reads old Excel (.xls) files

**Status:** accepted

**Context:** The bank import accepted CSV and .xlsx only. Many bank exports are old .xls, and some banks save an HTML table or tab-separated text under an .xls name. An .xls file picked by mistake was read as text and failed with no useful message.

**Decision:** A new `readStatement.ts` recognises the file by its first bytes as well as its name. .xlsx still goes through `read-excel-file`; old Excel (and HTML or text saved as .xls) goes through SheetJS, loaded only when needed. CSV text falls back to Windows-1251 when it is not valid UTF-8. PDF, .ods, .numbers and similar are refused with a clear message ("save as CSV or Excel"). Only the first sheet is read. Everything stays in the browser.

**SheetJS source:** the npm copy of `xlsx` is stale (0.18.5, known security issues). We install 0.20.3 from SheetJS's own site (`https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz`), pinned in the lockfile. Builds need access to that host; the file is parsed in the user's own browser from their own file.

**Consequences:** About 160 kB gzip of extra code, loaded only for .xls. PDF statements are still not supported; that needs a reader built around a specific bank's layout.
