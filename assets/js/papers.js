(() => {
  const root = document.getElementById('publications');
  const list = root.querySelector('#papers');
  const newest = [...list.querySelectorAll('.paper')];
  let papers = newest;
  const sort = list.querySelector('#paper-sort');
  const map = root.querySelector('.citation-map');
  const marks = [...map.querySelectorAll('button')];
  const byPaper = new Map(marks.map(mark => [mark.getAttribute('aria-controls'),mark]));
  const pager = root.querySelector('.paper-pages');
  const pages = pager.querySelector('[role="group"]');
  const compact = matchMedia('(max-width: 360px), (max-width: 880px) and (max-height: 780px)');
  let size;

  // A spiral of one dot per citation, with a clear space for the number.
  function draw(button) {
    const n = Number(button.textContent);
    if (n < 12) button.classList.add('sparse');
    const ring = document.createElementNS('http://www.w3.org/2000/svg','svg');
    ring.setAttribute('viewBox','-50 -50 100 100');
    ring.setAttribute('aria-hidden','true');
    const dots = document.createElementNS(ring.namespaceURI,'path');
    const inner = n > 40 ? 18 : 24;
    const weight = Math.min(10, 67/Math.sqrt(n));
    let path = '';
    for (let i=0; i<n; i++) {
      const angle = n < 12 ? i*2*Math.PI/n : i*Math.PI*(3-Math.sqrt(5));
      const r = n < 12 ? 42 : Math.sqrt(inner**2 + (i+.5)/n * ((50-weight*.5)**2 - inner**2));
      path += 'M'+(r*Math.sin(angle)).toFixed(2)+' '+(r*Math.cos(angle)).toFixed(2)+'h.01';
    }
    dots.setAttribute('d',path);
    dots.setAttribute('stroke-width',weight);
    ring.append(dots);
    button.append(ring);
  }

  function selectPage(page, selected) {
    const first = page * size;
    papers.forEach((paper,i) => {
      paper.hidden = i < first || i >= first + size;
      paper.open = i === selected;
      paper.classList.toggle('first-paper',i === first);
      byPaper.get(paper.id).classList.toggle('on-page',!paper.hidden);
    });
    [...pages.children].forEach((button,i) => {
      if (page === i) button.setAttribute('aria-current','page');
      else button.removeAttribute('aria-current');
    });
    pager.querySelector('[role="status"]').textContent =
      'Papers '+(first+1)+'–'+Math.min(first+size,papers.length)+' of '+papers.length;
  }

  papers.forEach(paper => {
    const mark = byPaper.get(paper.id);
    paper.addEventListener('toggle', () => {
      mark.setAttribute('aria-expanded',paper.open);
      if (!paper.open) return;
      for (const other of papers) if (other !== paper) other.open = false;
    });
    for (const event of ['pointerenter','pointerleave','focusin','focusout']) {
      const lit = event === 'pointerenter' || event === 'focusin';
      paper.addEventListener(event, () => mark.classList.toggle('lit',lit));
      mark.addEventListener(event, () => paper.classList.toggle('lit',lit));
    }
    mark.setAttribute('aria-expanded',false);
    mark.addEventListener('click', () => {
      const i = papers.indexOf(paper);
      selectPage(Math.floor(i/size), paper.open ? undefined : i);
      const summary = paper.querySelector('summary');
      summary.focus({preventScroll:true});
      paper.scrollIntoView({block:'nearest'});
    });
  });
  function paginate() {
    const opened = papers.findIndex(p => p.open);
    const selected = opened < 0 ? papers.findIndex(p => !p.hidden) : opened;
    size = compact.matches ? 2 : 3;
    pager.hidden = papers.length <= size;
    pages.replaceChildren();
    for (let page=0; page<Math.ceil(papers.length/size); page++) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = page+1;
      button.setAttribute('aria-label','Page '+(page+1));
      button.addEventListener('click', () => {
        selectPage(page);
        papers[page*size].querySelector('summary').focus({preventScroll:true});
        papers[page*size].scrollIntoView({block:'nearest'});
      });
      pages.append(button);
    }
    selectPage(Math.floor(selected/size),opened);
  }
  // The diagram fits eight papers. Pagination still works as the list grows.
  if (marks.length === 8) {
    [...marks].sort((a,b) => Number(b.textContent)-Number(a.textContent)).forEach((mark,i) => {
      mark.dataset.rank = i+1;
      draw(mark);
    });
    map.hidden = false;
  }
  const alphabetize = selector => (a,b) =>
    a.querySelector(selector).textContent.localeCompare(b.querySelector(selector).textContent,'en');
  const compare = {
    oldest: (a,b) => a.dataset.published.localeCompare(b.dataset.published),
    citations: (a,b) => b.dataset.citations - a.dataset.citations,
    journal: alphabetize('.journal span'),
    title: alphabetize('.title')
  };
  // Start from issue-date order each time so ties stay newest first.
  sort.value = 'newest';
  sort.addEventListener('change', () => {
    papers = sort.value === 'newest' ? newest : [...newest].sort(compare[sort.value]);
    list.append(...papers);
    selectPage(0);
  });
  list.querySelector('.paper-toolbar').hidden = false;
  compact.addEventListener('change',paginate);
  paginate();
})();
