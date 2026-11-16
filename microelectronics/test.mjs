import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { marked } from './vendor/marked.mjs';
import { buildPages, courseLink, parseRoute, slug, SOURCE, FILES } from './course.mjs';

const snapshot = JSON.parse(readFileSync(new URL('./content.json', import.meta.url), 'utf8'));
assert.match(snapshot.revision, /^[a-f0-9]{40}$/);
assert.equal(Object.keys(snapshot.documents).length, FILES.length);
const pages = buildPages(snapshot.documents);
const chapters = pages.filter(page => page.number);
assert.equal(chapters.length, 19);
assert.equal(chapters.reduce((hours, page) => hours + page.hours, 0), 450);
assert.equal(new Set(pages.map(page => page.id)).size, pages.length);
assert.equal(pages.filter(page => page.id.startsWith('track-')).length, 3);
for (const page of chapters) {
  assert(page.markdown.includes('### External materials'), page.id);
  assert(page.summary.length > 20, page.id);
}
assert.equal(courseLink('../COURSE.md#materials-12', 'labs/01-dc-circuits.md', 'lab-01', pages), '#chapter-12/materials-12');
assert.equal(courseLink('REFERENCES.md#r14', 'COURSE.md', 'chapter-12', pages), '#references/r14');
assert.equal(courseLink('../solutions/01-dc-circuits.md', 'labs/01-dc-circuits.md', 'lab-01', pages), '#solutions-01');
assert.equal(courseLink('#materials-00', 'COURSE.md', 'syllabus', pages), '#chapter-00/materials-00');
assert.equal(courseLink('https://www.youtube.com/watch?v=j9yx8LOslng', 'COURSE.md', 'chapter-12', pages), 'https://www.youtube.com/watch?v=j9yx8LOslng');
assert.equal(courseLink('javascript:alert(1)', 'COURSE.md', 'chapter-12', pages), SOURCE);
assert.equal(courseLink('broken%.md', 'COURSE.md', 'chapter-12', pages), SOURCE);
assert.deepEqual(parseRoute('#chapter-12/materials-12'), { id: 'chapter-12', anchor: 'materials-12' });
assert.deepEqual(parseRoute('#references/%ZZ'), { id: 'overview', anchor: '' });
assert.equal(slug('I²C / Thévenin'), 'i2c-thevenin');

let internal = 0;
for (const page of pages) {
  marked.walkTokens(marked.lexer(page.markdown), token => {
    if (token.type !== 'link') return;
    const link = courseLink(token.href, page.file, page.id, pages);
    if (link.startsWith('#')) {
      assert(pages.some(target => target.id === parseRoute(link).id), page.id + ': ' + link);
      internal++;
    }
  });
}
// A Markdown code example must never be mistaken for a real chapter boundary.
const fenced = { ...snapshot.documents, 'COURSE.md': snapshot.documents['COURSE.md'].replace('## 01 —', '~~~text\n## 98 — Example only\n~~~\n\n## 01 —') };
assert.equal(buildPages(fenced).filter(page => page.number).length, 19);
assert.throws(() => buildPages({}), /Incomplete/);
console.log('Passed: 19 chapters / 450 hours, 3 tracks, ' + internal + ' internal links, routing and fenced-code boundaries.');
