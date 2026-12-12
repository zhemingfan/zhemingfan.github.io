// Keep the catalog in the page so papers are readable offline, including on file://.
import { renderPapers } from './papers.mjs';
import { readFile, writeFile } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const index = new URL('index.html', root);

const escape = s => String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');

const data = JSON.parse(await readFile(new URL('content/publications.json',root),'utf8'));
const html = await readFile(index,'utf8');
function project(p) {
  if (!p.detail) {
    return `          <a class="post-link" href="${escape(p.link)}">
            <div class="project-copy">
              <h2>${escape(p.title)}</h2>
              <p>${escape(p.description)}</p>
            </div>
            <span class="outbound">${escape(p.linkLabel)} <svg class="icon" aria-hidden="true"><use href="#up-right"/></svg></span>
          </a>`;
  }
  return `          <div class="project-copy">
            <h2>${escape(p.title)}${p.beta ? ' <span class="beta">Beta</span>' : ''}</h2>
            <p>${escape(p.description)}</p>
            <ul class="tech">${p.tags.map(tag => '<li>'+escape(tag)+'</li>').join('')}</ul>
            <div class="links">
              <a class="feature" href="#${escape(p.detail)}" aria-haspopup="dialog" aria-label="How it works — ${escape(p.title)}">How it works <svg class="icon" aria-hidden="true"><use href="#plus"/></svg></a>
              <a href="${escape(p.link)}">${escape(p.linkLabel)} <svg class="icon" aria-hidden="true"><use href="#up-right"/></svg></a>${p.github ? `
              <a href="${escape(p.github)}">GitHub <svg class="icon" aria-hidden="true"><use href="#up-right"/></svg></a>` : ''}
            </div>${p.conference ? `
            <div class="conference">
              <p>${escape(p.conference.note)}</p>
              <a class="outbound" href="${escape(p.conference.post)}">${escape(p.conference.label)} <svg class="icon" aria-hidden="true"><use href="#up-right"/></svg></a>
            </div>` : ''}
          </div>`;
}

// Keep the interactive figures separate from the catalog copy.
const projects = JSON.parse(await readFile(new URL('content/projects.json',root),'utf8'));
let page = html.replace(/<!-- publications:start -->[\s\S]*?<!-- publications:end -->/,
  () => '<!-- publications:start -->\n'+renderPapers(data)+'\n    <!-- publications:end -->');
for (const p of projects) {
  const slot = p.detail ?? p.id;
  const start = `<!-- ${slot}:start -->`;
  const end = `<!-- ${slot}:end -->`;
  if (!page.includes(start) || !page.includes(end)) throw new Error(`No project slot for ${p.title}`);
  const before = page.slice(0, page.indexOf(start)+start.length);
  const after = page.slice(page.indexOf(end));
  page = before+'\n'+project(p)+'\n          '+after;
}
for (const name of ['editor','fusion']) {
  const snippet = (await readFile(new URL('scripts/'+name+'.html',root),'utf8')).trimEnd();
  const start = '<!-- '+name+':start -->';
  const end = '<!-- '+name+':end -->';
  if (!page.includes(start) || !page.includes(end)) throw new Error('No slot for '+name);
  const pad = '          ';
  const markup = snippet.replace(/^./gm,c => pad+c);
  page = page.slice(0,page.indexOf(start)+start.length)+'\n'+markup+'\n'+pad+page.slice(page.indexOf(end));
}
if (page !== html) await writeFile(index,page);
