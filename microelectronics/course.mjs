import { marked } from './vendor/marked.mjs';
import DOMPurify from './vendor/purify.mjs';

export const SOURCE = 'https://github.com/guimarais/microelectronics';
export const FILES = ['README.md', 'COURSE.md', 'LAB.md', 'CAPSTONE.md', 'REFERENCES.md', 'PROGRESS.md', 'labs/01-dc-circuits.md', 'solutions/01-dc-circuits.md'];
const PHASES = ['Circuits & measurement', 'Devices & analog design', 'Digital & power', 'Acquisition & communications', 'PCB & instrument'];
const GUIDES = [
  ['overview', 'README.md', 'Course overview'],
  ['syllabus', 'COURSE.md', 'How to study'],
  ['equipment', 'LAB.md', 'Laboratory & equipment'],
  ['lab-01', 'labs/01-dc-circuits.md', 'Lab 01 — DC circuits'],
  ['solutions-01', 'solutions/01-dc-circuits.md', 'Lab 01 — Worked solutions'],
  ['capstone', 'CAPSTONE.md', 'Capstone instrument'],
  ['references', 'REFERENCES.md', 'Readings & references'],
  ['study-log', 'PROGRESS.md', 'Milestones & study record']
];

export function slug(value) {
  return value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').trim().replace(/\s+/g, '-');
}

export function plainText(markdown) {
  return markdown.replace(/<[^>]*>/g, ' ').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[#*_|]/g, '').replace(/\s+/g, ' ').trim();
}

export function buildPages(documents) {
  if (!FILES.every(function (file) { return typeof documents[file] === 'string'; })) throw new Error('Incomplete course edition');
  const course = documents['COURSE.md'];
  const pages = [];
  const sections = [];
  let preamble = '';
  for (const token of marked.lexer(course)) {
    if (token.type === 'heading' && token.depth === 2) sections.push({ title: token.text, markdown: token.raw });
    else if (sections.length) sections.at(-1).markdown += token.raw;
    else preamble += token.raw;
  }
  const firstChapter = sections.findIndex(function (section) { return /^00 — /.test(section.title); });
  if (firstChapter < 0) throw new Error('Course chapters not found');
  for (const [id, file, title] of GUIDES) {
    const markdown = id === 'syllabus' ? preamble + sections.slice(0, firstChapter).map(function (section) { return section.markdown; }).join('') : documents[file];
    pages.push({ id, file, title, markdown, group: id === 'overview' || id === 'syllabus' ? 'Start' : 'Handbook' });
  }
  for (const { title, markdown: block } of sections) {
    const chapter = title.match(/^(\d{2}) — (.+)/);
    const track = title.match(/^Advanced track ([ABC]) — (.+)/);
    let page;
    if (chapter) {
      const number = Number(chapter[1]);
      const phase = number <= 3 ? 0 : number <= 8 ? 1 : number <= 10 ? 2 : number <= 15 ? 3 : 4;
      const hours = Number((block.match(/\*\*(\d+) hours/) || [])[1]);
      if (!Number.isFinite(hours)) throw new Error('Missing chapter workload');
      page = { id: 'chapter-' + chapter[1], number: chapter[1], title: chapter[2], hours, group: PHASES[phase] };
    } else if (track) {
      page = { id: 'track-' + track[1].toLowerCase(), title: track[2], group: 'Advanced tracks' };
    } else if (title === 'Milestone reviews' || title === 'Working vocabulary') {
      page = { id: title === 'Milestone reviews' ? 'milestones' : 'glossary', title, group: 'Handbook' };
    }
    if (page) pages.push({ ...page, file: 'COURSE.md', markdown: block.replace(/^## /, '# ') });
  }
  for (let number = 0; number <= 18; number++) {
    if (!pages.some(function (page) { return page.id === 'chapter-' + String(number).padStart(2, '0'); })) throw new Error('Incomplete chapter sequence');
  }
  return pages.map(function (page) {
    return { ...page, text: plainText(page.markdown), summary: plainText((page.markdown.match(/\*\*(?:Learn and derive|Build and measure)\.\*\* ([\s\S]*?)(?:\n\n|$)/) || ['', ''])[1]) };
  });
}

export function parseRoute(hash) {
  const [id = 'overview', anchor = ''] = hash.replace(/^#/, '').split('/');
  try { return { id: id || 'overview', anchor: decodeURIComponent(anchor) }; }
  catch { return { id: 'overview', anchor: '' }; }
}

export function courseLink(href, file, pageId, pages) {
  let target;
  try { target = new URL(href, 'https://course.invalid/' + file); } catch { return SOURCE; }
  if (target.origin !== 'https://course.invalid') {
    return ['http:', 'https:', 'mailto:'].includes(target.protocol) ? href : SOURCE;
  }
  let path;
  try { path = decodeURIComponent(target.pathname.slice(1)); } catch { return SOURCE; }
  const anchor = target.hash.slice(1);
  let page;
  if (path === 'COURSE.md' && anchor) {
    page = pages.find(function (item) {
      return item.file === path && (item.markdown.includes('id="' + anchor + '"') || item.markdown.split('\n').some(function (line) { return /^#{1,6} /.test(line) && slug(line.replace(/^#+ /, '')) === anchor; }));
    });
  }
  if (!page && path === file && anchor) page = pages.find(function (item) { return item.id === pageId; });
  if (!page) page = pages.find(function (item) { return item.file === path && !item.number; });
  if (!page) return SOURCE + '/blob/main/' + path + target.hash;
  return '#' + page.id + (anchor ? '/' + encodeURIComponent(anchor) : '');
}

function validateEdition(data) {
  if (!data || !/^[a-f0-9]{40}$/.test(data.revision || '')) throw new Error('Invalid course edition');
  buildPages(data.documents);
  return data;
}

function html(value) {
  return String(value).replace(/[&<>"']/g, function (character) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]; });
}

async function start() {
  const get = function (id) { return document.getElementById(id); };
  const contentKey = 'microelectronics-content-v1';
  const progressKey = 'microelectronics-progress-v1';
  let edition, pages = [], completed = new Set(), storageAvailable = true;
  try {
    const saved = JSON.parse(localStorage.getItem(progressKey) || '[]');
    if (Array.isArray(saved)) completed = new Set(saved.filter(function (id) { return /^chapter-\d{2}$/.test(id); }));
  } catch { storageAvailable = false; }

  function renderProgress() {
    const chapters = pages.filter(function (page) { return page.number; });
    const done = chapters.filter(function (page) { return completed.has(page.id); }).length;
    get('progress-count').textContent = done + ' of ' + chapters.length;
    get('mobile-progress').textContent = String(done).padStart(2, '0') + ' / ' + chapters.length + ' complete';
    get('course-progress').max = chapters.length;
    get('course-progress').value = done;
    get('storage-note').textContent = storageAvailable ? 'Saved in this browser.' : 'Progress is saved for this session only.';
    for (const link of get('chapter-nav').querySelectorAll('[data-number]')) {
      const done = completed.has(link.dataset.page);
      link.querySelector('.nav-number').textContent = done ? '✓' : link.dataset.number;
      link.querySelector('.nav-number').classList.toggle('done', done);
      link.setAttribute('aria-label', 'Chapter ' + link.dataset.number + ': ' + link.dataset.title + (done ? ', completed' : ''));
    }
  }

  function renderNavigation() {
    let output = '';
    for (const group of ['Start', ...PHASES, 'Advanced tracks', 'Handbook']) {
      const members = pages.filter(function (page) { return page.group === group; });
      output += '<div class="nav-group"><h2>' + html(group) + '</h2>';
      output += members.map(function (page) {
        return '<a href="#' + page.id + '" data-page="' + page.id + '" data-title="' + html(page.title) + '"' + (page.number ? ' data-number="' + page.number + '"' : '') + '>' + (page.number ? '<span class="nav-number" aria-hidden="true">' + page.number + '</span>' : '') + '<span>' + html(page.title) + '</span></a>';
      }).join('');
      output += '</div>';
    }
    get('chapter-nav').innerHTML = output;
    renderProgress();
  }

  function renderMarkdown(page) {
    const article = get('reading');
    let markdown = page.markdown.replace(/^# .+\n/, '');
    article.innerHTML = DOMPurify.sanitize(marked.parse(markdown), { FORBID_TAGS: ['form', 'input', 'button', 'iframe', 'object', 'embed', 'style'], FORBID_ATTR: ['style'] });
    const usedIds = new Set(Array.from(article.querySelectorAll('[id]'), function (node) { return node.id; }));
    for (const heading of article.querySelectorAll('h1,h2,h3,h4')) {
      if (!heading.id) {
        const base = slug(heading.textContent);
        let id = base, suffix = 1;
        while (usedIds.has(id)) id = base + '-' + suffix++;
        heading.id = id;
        usedIds.add(id);
      }
      if (heading.textContent === 'External materials') heading.classList.add('materials-heading');
    }
    for (const link of article.querySelectorAll('a[href]')) {
      const href = courseLink(link.getAttribute('href'), page.file, page.id, pages);
      link.setAttribute('href', href);
      if (/^https?:/.test(href)) { link.target = '_blank'; link.rel = 'noopener noreferrer'; }
    }
    for (const table of article.querySelectorAll('table')) {
      const wrapper = document.createElement('div');
      wrapper.className = 'table-wrap';
      wrapper.tabIndex = 0;
      wrapper.setAttribute('role', 'region');
      wrapper.setAttribute('aria-label', 'Scrollable data table');
      table.before(wrapper);
      wrapper.append(table);
    }
    if (page.id === 'solutions-01') {
      const details = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = 'Reveal the worked solutions after attempting the lab';
      details.append(summary);
      while (article.firstChild) details.append(article.firstChild);
      article.append(details);
    }
    // Keep Mermaid source intact; the source-authored architecture gets an accessible visual companion.
    const diagram = article.querySelector('code.language-mermaid');
    if (diagram) {
      const figure = document.createElement('figure');
      figure.className = 'architecture';
      figure.innerHTML = '<div class="architecture-flow"><span>Photodiode</span><b aria-hidden="true">→</b><span>Analog front end</span><b aria-hidden="true">→</b><span>ADC</span><b aria-hidden="true">→</b><span>ESP32</span><b aria-hidden="true">→</b><span>Raspberry Pi</span></div><figcaption>A typical optical acquisition path: current → voltage → digital measurement. Read the full architecture from the course source below, including reference and calibration connections.</figcaption>';
      const details = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = 'Architecture diagram source';
      const pre = diagram.closest('pre');
      pre.before(figure, details);
      details.append(summary, pre);
    }
  }

  function overview() {
    const chapters = pages.filter(function (page) { return page.number; });
    const next = chapters.find(function (page) { return !completed.has(page.id); }) || chapters[0];
    const hours = chapters.reduce(function (sum, page) { return sum + page.hours; }, 0);
    get('page-intro').innerHTML = '<section class="course-hero"><h1>From first circuits<br>to <em>scientific instruments.</em></h1><p>A rigorous, hands-on path through microelectronics. Derive the physics, build the circuit, and find out what the measurement tells you.</p><div class="course-stats"><span><strong>' + chapters.length + '</strong>core chapters</span><span><strong>' + hours + ' h</strong>self-paced study</span><span><strong>3</strong>advanced tracks</span></div><div class="course-actions"><a class="primary-action" href="#' + next.id + '">' + (completed.size ? 'Continue learning' : 'Start with the basics') + ' <span aria-hidden="true">→</span></a><a href="#equipment">Plan your laboratory ↗</a></div><svg class="signal-art" viewBox="0 0 800 90" fill="none" aria-hidden="true"><path d="M0 45H100l12-15 18 30 18-30 18 30 18-30 12 15h82m0-27v54m10-54v54m0-27h70l35-35v70l-35-35m35 0h85c15 0 15-30 30-30s15 60 30 60 15-60 30-60 15 60 30 60 15-30 30-30h89" stroke="currentColor" stroke-width="1.2"/><circle cx="100" cy="45" r="3" fill="currentColor"/><circle cx="498" cy="45" r="3" fill="currentColor"/></svg></section><h2>The course at a glance.</h2><div class="chapter-grid">' + chapters.map(function (page) {
      const done = completed.has(page.id);
      return '<a class="chapter-card' + (done ? ' is-complete' : '') + '" href="#' + page.id + '"><div class="card-meta"><span>' + page.number + ' / ' + html(page.group) + '</span><span class="' + (done ? 'completed-label' : '') + '">' + (done ? '✓ Complete' : page.hours + ' hours') + '</span></div><h3>' + html(page.title) + '</h3><p>' + html(page.summary.slice(0, 145)) + (page.summary.length > 145 ? '…' : '') + '</p></a>';
    }).join('') + '</div><h2>How this course works.</h2>';
  }

  function showRoute(options = {}) {
    const route = parseRoute(location.hash);
    const page = pages.find(function (item) { return item.id === route.id; });
    get('search-panel').hidden = true;
    get('reader').hidden = false;
    get('course-search').value = '';
    get('course-menu').classList.remove('is-open');
    get('menu-toggle').setAttribute('aria-expanded', 'false');
    if (!page) {
      get('page-intro').innerHTML = '<h1>Page not found.</h1>';
      get('reading').innerHTML = '<p>Choose a chapter from the navigation or <a href="#overview">return to the course overview</a>.</p>';
      get('chapter-tools').hidden = true;
      get('chapter-pager').innerHTML = '';
      return;
    }
    document.title = (page.number ? 'Chapter ' + page.number + ' — ' : '') + page.title + ' · Microelectronics';
    get('page-kicker').textContent = page.number ? page.group + ' / Chapter ' + page.number + ' / ' + page.hours + ' hours' : 'Microelectronics / ' + page.group;
    get('page-intro').innerHTML = '<h1>' + html(page.title) + '</h1>';
    if (page.id === 'overview') overview();
    renderMarkdown(page);
    get('chapter-tools').hidden = !page.number;
    get('chapter-complete').checked = completed.has(page.id);
    get('chapter-complete').dataset.page = page.id;
    get('resources-jump').href = '#' + page.id + '/materials-' + page.number;
    const chapters = pages.filter(function (item) { return item.number; });
    const index = chapters.findIndex(function (item) { return item.id === page.id; });
    const previous = chapters[index - 1], next = chapters[index + 1];
    get('chapter-pager').innerHTML = index < 0 ? '' : (previous ? '<a href="#' + previous.id + '"><small>← Previous chapter</small>' + html(previous.title) + '</a>' : '<a href="#overview"><small>← Course overview</small>Back to the study path</a>') + (next ? '<a href="#' + next.id + '"><small>Next chapter →</small>' + html(next.title) + '</a>' : '<a href="#capstone"><small>Instrument acceptance →</small>Capstone requirements</a>');
    for (const link of get('chapter-nav').querySelectorAll('[data-page]')) {
      if (link.dataset.page === page.id) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    if (options.scroll !== false) {
      if (route.anchor) {
        const target = Array.from(get('reading').querySelectorAll('[id]')).find(function (node) { return node.id === route.anchor; });
        if (target) {
          const details = target.closest('details');
          if (details) details.open = true;
          target.scrollIntoView({ block: 'start', behavior: 'instant' });
        }
        else window.scrollTo({ top: 0, behavior: 'instant' });
      } else window.scrollTo({ top: 0, behavior: 'instant' });
      get('main').focus({ preventScroll: true });
    }
  }

  function search() {
    const query = get('course-search').value.trim();
    if (!query) { showRoute({ scroll: false }); return; }
    get('search-panel').hidden = false;
    get('reader').hidden = true;
    get('page-kicker').textContent = 'Microelectronics / Search';
    const terms = slug(query).split('-').filter(Boolean);
    const results = pages.filter(function (page) { const content = slug(page.title + ' ' + page.text); return terms.every(function (term) { return content.includes(term); }); });
    const score = function (page) { return (slug(page.title).includes(slug(query)) ? 5 : 0) + (page.number ? 1 : 0); };
    results.sort(function (a, b) { return score(b) - score(a); });
    get('search-status').textContent = results.length + (results.length === 1 ? ' page' : ' pages') + ' found for “' + query + '”.';
    get('search-results').replaceChildren();
    for (const page of results) {
      const link = document.createElement('a');
      link.className = 'search-result';
      link.href = '#' + page.id;
      const label = document.createElement('small');
      label.textContent = page.number ? 'Chapter ' + page.number + ' · ' + page.group : page.group;
      const title = document.createElement('h2');
      title.textContent = page.title;
      const description = document.createElement('p');
      const at = page.text.toLowerCase().indexOf(query.toLowerCase());
      const start = Math.max(0, at - 60);
      description.textContent = (start ? '…' : '') + page.text.slice(start, start + 220) + '…';
      link.append(label, title, description);
      get('search-results').append(link);
    }
  }

  function applyEdition(data, label) {
    edition = validateEdition(data);
    pages = buildPages(edition.documents);
    renderNavigation();
    showRoute({ scroll: false });
    get('edition-status').textContent = label + ' · ' + edition.revision.slice(0, 7);
  }

  async function checkForUpdates() {
    const button = get('refresh-content');
    button.disabled = true;
    try {
      const response = await fetch('https://api.github.com/repos/guimarais/microelectronics/commits/main', { cache: 'no-cache', signal: AbortSignal.timeout(12000) });
      if (!response.ok) throw new Error('Course source unavailable');
      const commit = await response.json();
      if (!/^[a-f0-9]{40}$/.test(commit.sha || '')) throw new Error('Invalid course revision');
      if (commit.sha !== edition.revision) {
        const entries = await Promise.all(FILES.map(async function (file) {
          const response = await fetch('https://raw.githubusercontent.com/guimarais/microelectronics/' + commit.sha + '/' + file, { signal: AbortSignal.timeout(12000) });
          if (!response.ok) throw new Error('Incomplete course update');
          return [file, await response.text()];
        }));
        const updated = validateEdition({ revision: commit.sha, documents: Object.fromEntries(entries) });
        try { localStorage.setItem(contentKey, JSON.stringify(updated)); } catch {}
        const query = get('course-search').value;
        applyEdition(updated, 'Latest published edition');
        if (query) { get('course-search').value = query; search(); }
      } else get('edition-status').textContent = 'Latest published edition · ' + edition.revision.slice(0, 7);
    } catch {
      get('edition-status').textContent = 'Saved edition · ' + edition.revision.slice(0, 7) + ' · Update check unavailable';
    } finally { button.disabled = false; }
  }

  get('menu-toggle').addEventListener('click', function () {
    const open = get('course-menu').classList.toggle('is-open');
    get('menu-toggle').setAttribute('aria-expanded', String(open));
    if (open) get('course-search').focus();
  });
  get('course-search').addEventListener('input', search);
  get('clear-search').addEventListener('click', function () { showRoute({ scroll: false }); });
  get('chapter-complete').addEventListener('change', function (event) {
    const id = event.target.dataset.page;
    if (event.target.checked) completed.add(id); else completed.delete(id);
    try { localStorage.setItem(progressKey, JSON.stringify([...completed])); } catch { storageAvailable = false; }
    renderProgress();
  });
  get('refresh-content').addEventListener('click', checkForUpdates);
  window.addEventListener('hashchange', function () { if (pages.length) showRoute(); });
  document.addEventListener('click', function (event) {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    if (link.hash === '#main') {
      event.preventDefault(); get('main').focus(); get('main').scrollIntoView();
    } else if (link.hash === location.hash) {
      event.preventDefault(); showRoute();
    }
  });
  document.addEventListener('keydown', function (event) {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      get('course-menu').classList.add('is-open');
      get('menu-toggle').setAttribute('aria-expanded', 'true');
      get('course-search').focus();
    }
    if (event.key === 'Escape' && !get('search-panel').hidden) showRoute({ scroll: false });
  });
  try {
    let cached;
    try { cached = validateEdition(JSON.parse(localStorage.getItem(contentKey))); } catch {}
    if (cached) applyEdition(cached, 'Saved edition');
    else {
      const response = await fetch('./content.json');
      if (!response.ok) throw new Error('Bundled edition unavailable');
      applyEdition(await response.json(), 'Saved edition');
    }
    if (parseRoute(location.hash).anchor) showRoute();
    void checkForUpdates();
  } catch {
    get('reading').innerHTML = '<p>The course could not be opened. <a href="' + SOURCE + '/blob/main/COURSE.md">Read the complete handbook on GitHub</a>, or reload this page to try again.</p>';
    get('edition-status').textContent = 'Course edition unavailable';
    get('refresh-content').hidden = true;
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else void start();
}
