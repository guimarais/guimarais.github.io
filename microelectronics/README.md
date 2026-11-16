# Course reader maintenance

Published at https://guimarais.github.io/microelectronics/.

The authoritative content is https://github.com/guimarais/microelectronics.
The reader checks that public repository's latest main commit on opening,
then fetches all eight Markdown files from the same commit. A complete update
replaces the prior edition atomically; an incomplete update preserves the
saved edition. No access token, backend, build service or account is needed.

The content.json file is a generated fallback edition. Successful updates
are cached in this browser. If GitHub is unavailable or its public API rate
limit is reached, the bundled/cached edition remains readable. Use **Check
for updates** or reload after publishing changes to the course repository.

The browser stores chapter completion separately from the content cache.
Progress is local to that browser and does not sync between devices. It is
kept in memory for the session if storage is unavailable.

## Check and preview

From the portfolio repository, run:

    node microelectronics/test.mjs
    python3 -m http.server 8765

Visit http://localhost:8765/microelectronics/. There is no install/build step.

The tests cover source splitting, chapter/workload integrity, internal
Markdown links, route handling and fenced-code boundaries. Check reading,
search, progress, dark mode, mobile navigation and solution disclosure in a
browser when changing the reader.

## Refresh the fallback edition

From a clean, current local course checkout:

    python3 microelectronics/refresh_snapshot.py /path/to/microelectronics

Commit the resulting content.json file to the portfolio when intentionally
refreshing the fallback. This is optional for normal course edits: readers
automatically receive the latest complete published Markdown edition.

## Libraries

The reader uses pinned, locally served copies of Marked 18.2.0 (MIT) and
DOMPurify 3.4.18 (Apache-2.0 / MPL-2.0). Original licence files are in vendor/.
Marked parses Markdown; DOMPurify sanitises its HTML before rendering.
No remote JavaScript CDN is required. Update the pinned vendor copies only
after the reader checks and a browser smoke test.

The portfolio's shared style.css and theme.js supply the palette and theme
preference. Course-specific layout and interactions live in course.css and
course.mjs; the reader retains the existing theme-toggle markup.
