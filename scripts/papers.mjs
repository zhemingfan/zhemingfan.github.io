const esc = value => String(value).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const linkIcon = '<svg class="icon" aria-hidden="true"><use href="#up-right"/></svg>';

const published = paper => paper.published || String(paper.year);

function entry(p, i) {
  const authors = esc(p.authors).replace(/\bFan J\b/g, '<strong>Fan J</strong>');
  return `        <details class="paper" name="publication" id="publication-${i+1}" data-published="${esc(published(p))}" data-citations="${esc(p.citations ?? -1)}">
          <summary>
            <span class="journal">${esc(p.year)} <span>${esc(p.venue)}</span></span>
            <span class="title">${esc(p.title)}</span>
            <svg class="icon" aria-hidden="true"><use href="#plus"/></svg>
          </summary>
          <p>${authors}</p>${p.authorNote ? `
          <p>${esc(p.authorNote)}</p>` : ''}
          <div class="links">
            <a href="${esc(p.links.Paper)}">PubMed ${linkIcon}</a>
            <a href="${esc(p.links.DOI)}">DOI ${linkIcon}</a>${p.citations == null ? '' : `
            <span>${esc(p.citations)} citations</span>`}
          </div>
        </details>`;
}

export function renderPapers(data) {
  const papers = [...data.publications].sort((a,b) => published(b).localeCompare(published(a)));
  const total = papers.reduce((sum,p) => sum + (p.citations ?? 0),0);
  const date = new Date(data.lastUpdated).toLocaleDateString('en-US', {
    month:'long', day:'numeric', year:'numeric', timeZone:'UTC'
  });

  return `    <section id="publications" class="wrap block split" aria-labelledby="pub-title">
      <div class="pub-intro">
        <h1 tabindex="-1" id="pub-title">Publications</h1>
        <a class="outbound" href="${esc(data.googleScholar)}">Google Scholar ${linkIcon}</a>
        <div class="citation-map" role="group" aria-label="Select a paper by citation count" hidden>
${papers.map((p,i) => `          <button type="button" aria-controls="publication-${i+1}" aria-label="${esc(p.citations ?? 'Unknown')} citations. ${esc(p.title)}" title="${esc(p.title)}">${esc(p.citations ?? '–')}</button>`).join('\n')}
        </div>
        <p class="stats">${papers.length} papers <i>·</i> ${total} citations <i>·</i> h-index ${esc(data.hIndex)}</p>
        <p class="citation-source">Dots represent citations. Last updated ${esc(date)}.</p>
      </div>
      <div id="papers">
        <div class="paper-toolbar" hidden>
          <label class="paper-sort">
            <span>Sort by</span>
            <select id="paper-sort">
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="citations">Most cited</option>
              <option value="journal">Journal A–Z</option>
              <option value="title">Title A–Z</option>
            </select>
            <svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>
          </label>
          <div class="paper-pages">
            <span role="status"></span>
            <div role="group" aria-label="Publication pages"></div>
          </div>
        </div>
${papers.map(entry).join('\n')}
      </div>
    </section>`;
}
