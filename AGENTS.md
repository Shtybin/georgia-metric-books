# Architecture rules
- Keep orchestration model IDs in a browser-safe shared module so the admin display and actual request selection agree; standalone legacy geocoding retains its separate default.
- Apply moderation through authenticated existing workflows or authenticated one-off scripts; preserve source snapshots before bulk changes for traceability.
- Paginate correction reads in both map and editor so approved rows beyond the Data API page cap remain visible.
- Data of archives other than the home (Georgian) one lives in the `archive_*` database tables and is read through row-level security, never from `public/data` or the bundle: visibility follows each archive's publication status and the source files stay out of the public repo.
- Archive places join the map as features carrying an `archive` property (shared shape in `src/lib/archives.ts`); features without it are the home archive, so a new archive needs rows, not map changes.
