# Architecture rules
- Keep orchestration model IDs in a browser-safe shared module so the admin display and actual request selection agree; standalone legacy geocoding retains its separate default.
- Apply moderation through authenticated existing workflows or authenticated one-off scripts; preserve source snapshots before bulk changes for traceability.
- Paginate correction reads in both map and editor so approved rows beyond the Data API page cap remain visible.
- Data of archives other than the home (Georgian) one lives in the `archive_*` database tables and is read through row-level security, never from `public/data` or the bundle: visibility follows each archive's publication status and the source files stay out of the public repo.
- Archive places join the map as features carrying an `archive` property (shared shape in `src/lib/archives.ts`); features without it are the home archive, so a new archive needs rows, not map changes.
- Admin-area texts stay Russian in code and go through `tr()` from `src/lib/adminI18n.ts`, with EN/KA/HY dictionaries keyed by that Russian string in `public/data/admin-i18n/`: a new admin text needs an entry in all three, and module-level label tables are translated where they are rendered.
- Register-level descriptions of other archives live in `archive_records` (rules in `src/lib/archiveRecords.ts`, shared by the importer, the map card and `/catalog`); an archive whose `source_info.kind` is `"records"` uses them instead of `archive_registers`, so one code path decides years, events and duplicates everywhere.
