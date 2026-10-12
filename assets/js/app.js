(function() {
  'use strict';

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  // Theme toggle
  function initTheme() {
    const toggle = $('.theme-toggle');
    const saved = localStorage.getItem('theme');
    // Default to dark mode if no preference saved
    document.documentElement.dataset.theme = saved || 'dark';

    toggle.addEventListener('click', () => {
      const current = document.documentElement.dataset.theme;
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      localStorage.setItem('theme', next);
    });
  }

  // Navigation
  function initNav() {
    const toggle = $('.nav-toggle');
    const nav = $('.nav');
    const links = $$('.nav-link');

    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', !open);
      nav.classList.toggle('open', !open);
    });

    links.forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        window.location.hash = link.dataset.section;
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });

    window.addEventListener('hashchange', handleHash);
    handleHash();
  }

  function handleHash() {
    const hash = window.location.hash.slice(1) || 'about';

    showSection(hash);
  }

  function showSection(id) {
    $$('.section').forEach(s => s.classList.remove('active'));
    const section = $(`#${id}`);
    if (section) section.classList.add('active');

    $$('.nav-link').forEach(l => {
      l.classList.toggle('active', l.dataset.section === id);
    });
  }

  // Publications
  async function loadPublications() {
    try {
      const res = await fetch('./content/publications.json');
      if (!res.ok) throw new Error('Failed');
      const data = await res.json();
      renderPublications(data.publications, data);
    } catch (e) {
      $('#publications-list').innerHTML = '<p class="muted">No publications yet.</p>';
    }
  }

  function computeHIndex(counts) {
    const sorted = [...counts].sort((a, b) => b - a);
    let h = 0;
    for (let i = 0; i < sorted.length; i++) {
      if (sorted[i] >= i + 1) h = i + 1;
      else break;
    }
    return h;
  }

  function renderPublications(pubs, meta) {
    if (!pubs.length) {
      $('#publications-list').innerHTML = '<p class="muted">No publications yet.</p>';
      return;
    }

    const counts = pubs.map(p => p.citations).filter(c => typeof c === 'number');
    const total = counts.reduce((a, b) => a + b, 0);
    const h = typeof meta.hIndex === 'number' ? meta.hIndex : computeHIndex(counts);
    const stats = `
      <div class="pub-stats">
        <div><span class="pub-stat-num">${pubs.length}</span><span class="pub-stat-label">publications</span></div>
        <div><span class="pub-stat-num">${total.toLocaleString()}</span><span class="pub-stat-label">total citations</span></div>
        <div><span class="pub-stat-num">${h}</span><span class="pub-stat-label">h-index</span></div>
      </div>
    `;

    const items = pubs.map(p => `
      <article class="pub-item">
        <div class="pub-title">${esc(p.title)}</div>
        <div class="pub-authors">${esc(p.authors).replace(/Fan J/g, '<strong class="author-highlight">Fan J</strong>')}</div>
        <div class="pub-venue">${esc(p.venue)}, ${p.year}</div>
        ${typeof p.citations === 'number' ? `<div class="pub-citations" title="Citations via Crossref">Cited ${p.citations}${p.citations === 1 ? ' time' : ' times'}</div>` : ''}
        ${p.links ? `<div class="pub-links">${Object.entries(p.links).map(([k,v]) => `<a href="${esc(v)}" target="_blank" rel="noopener">${esc(k)}</a>`).join('')}</div>` : ''}
      </article>
    `).join('');

    const footerParts = [];
    if (meta.lastUpdated) footerParts.push(`Citation counts via Crossref · last updated ${formatDate(meta.lastUpdated)}`);
    if (meta.googleScholar) footerParts.push(`<a href="${esc(meta.googleScholar)}" target="_blank" rel="noopener">View on Google Scholar →</a>`);
    const footer = footerParts.length ? `<p class="pub-updated">${footerParts.join(' · ')}</p>` : '';

    $('#publications-list').innerHTML = stats + items + footer;
  }

  // Projects
  async function loadProjects() {
    try {
      const res = await fetch('./content/projects.json');
      if (!res.ok) throw new Error('Failed');
      const projs = await res.json();
      renderProjects(projs);
    } catch (e) {
      $('#projects-list').innerHTML = '<p class="muted">No projects yet.</p>';
    }
  }

  function renderProjects(projs) {
    if (!projs.length) {
      $('#projects-list').innerHTML = '<p class="muted">No projects yet.</p>';
      return;
    }
    $('#projects-list').innerHTML = projs.map(p => `
      <article class="project-item">
        <div class="project-title">
          ${esc(p.title)}
          ${p.beta ? `<span class="badge-beta">beta</span>` : ''}
        </div>
        <div class="project-desc">${esc(p.description)}</div>
        ${p.tags ? `<div class="project-tags">${p.tags.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>` : ''}
        <div class="project-links">
          ${p.link ? projectLinkIcon(p.linkLabel || 'Link', p.link) : ''}
          ${p.github ? projectLinkIcon('GitHub', p.github) : ''}
          ${p.demo ? projectLinkIcon('Demo', p.demo) : ''}
        </div>
      </article>
    `).join('');
  }

  // Readings
  let allReadings = [];
  let activeTagFilter = null;

  async function loadReadings() {
    try {
      const res = await fetch('./content/readings.json');
      if (!res.ok) throw new Error('Failed');
      allReadings = (await res.json()).sort((a, b) => new Date(b.added) - new Date(a.added));
      renderReadings(allReadings);
    } catch (e) {
      $('#readings-list').innerHTML = '<p class="muted">More to come.</p>';
    }
  }

  function renderReadings(readings) {
    if (!allReadings.length) {
      $('#readings-list').innerHTML = '<p class="muted">More to come.</p>';
      return;
    }

    const filterHtml = activeTagFilter
      ? `<div class="reading-filter">Filtered by: <span class="tag active">${esc(activeTagFilter)}</span> <button class="clear-filter">Clear</button></div>`
      : '';

    const readingsHtml = readings.map(r => `
      <article class="reading-item">
        ${r.url ? `<a href="${esc(r.url)}" target="_blank" rel="noopener" class="reading-title">${esc(r.title)}</a>` : `<h3 class="reading-title">${esc(r.title)}</h3>`}
        <div class="reading-meta">by ${esc(r.author)}</div>
        ${r.tags ? `<div class="reading-tags">${r.tags.map(t => `<span class="tag${activeTagFilter === t ? ' active' : ''}" data-tag="${esc(t)}">${esc(t)}</span>`).join('')}</div>` : ''}
        ${r.note ? `<div class="reading-note">${esc(r.note)}</div>` : ''}
        ${r.image ? `<img class="reading-image" src="${esc(r.image)}" width="960" height="673" loading="lazy" alt="${esc(r.imageAlt)}">` : ''}
        ${r.links ? `<p class="reading-resource-links">${r.links.map(link => `<a href="${esc(link.url)}"${link.download ? ` download="${esc(link.download)}"` : ' target="_blank" rel="noopener"'}>${link.label === 'GitHub' ? `<span aria-hidden="true">${PROJECT_ICONS.GitHub}</span>` : ''}${esc(link.label)}</a>`).join(' · ')}</p>` : ''}
        <div class="reading-added">Added ${formatDate(r.added)}</div>
      </article>
    `).join('');

    $('#readings-list').innerHTML = filterHtml + readingsHtml;

    // Bind tag click events
    $$('#readings-list .tag[data-tag]').forEach(tag => {
      tag.addEventListener('click', () => filterByTag(tag.dataset.tag));
    });

    // Bind clear filter
    const clearBtn = $('#readings-list .clear-filter');
    if (clearBtn) {
      clearBtn.addEventListener('click', clearTagFilter);
    }
  }

  function filterByTag(tag) {
    activeTagFilter = tag;
    const filtered = allReadings.filter(r => r.tags && r.tags.includes(tag));
    renderReadings(filtered);
  }

  function clearTagFilter() {
    activeTagFilter = null;
    renderReadings(allReadings);
  }

  // Project link icons
  const PROJECT_ICONS = {
    'GitHub':              `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg>`,
    'VS Code Marketplace': `<svg width="16" height="16" viewBox="0 0 100 100" fill="currentColor"><path d="M74.9 5.4 51.7 27.2 21.8 3 5.4 14.6l25 21.6L5.4 57.7 21.8 69l30-24.1 23.1 21.7L94.6 55V16.5zm0 16.4V57L56.8 36.9z"/></svg>`,
    'Vercel':              `<svg width="16" height="16" viewBox="0 0 116 100" fill="currentColor"><path d="M57.5 0L115 100H0z"/></svg>`,
  };

  function projectLinkIcon(label, url, fallback) {
    const icon = PROJECT_ICONS[label] || PROJECT_ICONS[fallback] || null;
    return icon
      ? `<a href="${esc(url)}" target="_blank" rel="noopener" class="project-icon-link" title="${esc(label)}">${icon}</a>`
      : `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a>`;
  }

  // Utilities
  function parseFrontmatter(text) {
    const match = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    if (!match) return { meta: {}, content: text };
    const meta = {};
    match[1].split('\n').forEach(line => {
      const i = line.indexOf(':');
      if (i > 0) {
        let val = line.slice(i + 1).trim();
        if ((val[0] === '"' && val.slice(-1) === '"') || (val[0] === "'" && val.slice(-1) === "'")) {
          val = val.slice(1, -1);
        }
        meta[line.slice(0, i).trim()] = val;
      }
    });
    return { meta, content: match[2] };
  }

  function formatDate(str) {
    if (!str) return '';
    return new Date(str).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  }

  function esc(str) {
    if (!str) return '';
    const el = document.createElement('div');
    el.textContent = str;
    return el.innerHTML;
  }

  // GitHub Contribution Graph
  async function loadContribGraph() {
    const container = $('#contrib-graph');
    if (!container) return;
    try {
      const res = await fetch('https://github-contributions-api.jogruber.de/v4/zhemingfan');
      if (!res.ok) throw new Error('Failed');
      const data = await res.json();
      renderContribGraph(data.contributions);
    } catch (e) {
      container.style.display = 'none';
    }
  }

  function renderContribGraph(contributions) {
    const container = $('#contrib-graph');
    const CELL = 10, GAP = 2, WEEK_W = CELL + GAP;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const dataMap = {};
    contributions.forEach(c => { dataMap[c.date] = c; });

    // Align start to the Sunday 52 weeks back
    const start = new Date(today);
    start.setDate(start.getDate() - today.getDay() - 52 * 7);

    const weeks = [];
    const cursor = new Date(start);
    while (cursor <= today) {
      const week = [];
      for (let d = 0; d < 7; d++) {
        const dateStr = cursor.toISOString().slice(0, 10);
        const inRange = cursor <= today;
        week.push({
          date: dateStr,
          count: dataMap[dateStr]?.count ?? 0,
          level: inRange ? (dataMap[dateStr]?.level ?? 0) : 0,
          inRange,
        });
        cursor.setDate(cursor.getDate() + 1);
      }
      weeks.push(week);
    }

    const year = today.getFullYear();
    const total = contributions
      .filter(c => c.date.startsWith(year))
      .reduce((sum, c) => sum + c.count, 0);

    const monthLabels = weeks.map((week, i) => {
      const d = new Date(week[0].date);
      const isNew = i === 0 || new Date(weeks[i - 1][0].date).getMonth() !== d.getMonth();
      return `<span class="contrib-month" style="min-width:${WEEK_W}px">${isNew ? d.toLocaleString('default', { month: 'short' }) : ''}</span>`;
    }).join('');

    const cells = weeks.map(week =>
      week.map(day =>
        `<div class="contrib-cell" data-level="${day.level}" data-date="${day.date}" data-count="${day.count}"></div>`
      ).join('')
    ).join('');

    container.innerHTML = `
      <div class="contrib-header">
        <span class="contrib-label">Activity</span>
        <span class="contrib-total">${total.toLocaleString()} contributions in ${year}</span>
      </div>
      <div class="contrib-scroll">
        <div class="contrib-body">
          <div class="contrib-day-labels">
            <span></span><span>Mon</span><span></span><span>Wed</span><span></span><span>Fri</span><span></span>
          </div>
          <div class="contrib-right">
            <div class="contrib-months-row">${monthLabels}</div>
            <div class="contrib-grid">${cells}</div>
          </div>
        </div>
      </div>
      <div class="contrib-legend">
        <span class="contrib-legend-label">Less</span>
        <div class="contrib-cell" data-level="0"></div>
        <div class="contrib-cell" data-level="1"></div>
        <div class="contrib-cell" data-level="2"></div>
        <div class="contrib-cell" data-level="3"></div>
        <div class="contrib-cell" data-level="4"></div>
        <span class="contrib-legend-label">More</span>
      </div>
    `;

    const tooltipEl = document.createElement('div');
    tooltipEl.className = 'contrib-tooltip';
    document.body.appendChild(tooltipEl);

    $$('#contrib-graph .contrib-cell[data-date]').forEach(cell => {
      cell.addEventListener('mouseenter', () => {
        const n = cell.dataset.count;
        tooltipEl.textContent = `${n === '0' ? 'No contributions' : n + ' contribution' + (n === '1' ? '' : 's')} · ${cell.dataset.date}`;
        tooltipEl.style.display = 'block';
      });
      cell.addEventListener('mousemove', e => {
        tooltipEl.style.left = `${e.clientX + 12}px`;
        tooltipEl.style.top = `${e.clientY - 32}px`;
      });
      cell.addEventListener('mouseleave', () => {
        tooltipEl.style.display = 'none';
      });
    });
  }

  // Init
  function init() {
    initTheme();
    initNav();
    loadContribGraph();
    loadPublications();
    loadProjects();
    loadReadings();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
