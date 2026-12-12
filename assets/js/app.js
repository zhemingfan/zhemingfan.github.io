(() => {
  const clock = document.getElementById('clock');
  // Older browser time zone tables still roll Vancouver back in November.
  // BC uses UTC-7 year-round since March 2026. https://news.gov.bc.ca/20564
  const time = new Intl.DateTimeFormat('en-US', {timeZone: 'Etc/GMT+7', hour: 'numeric', minute: '2-digit'});
  function setTime() {
    const now = new Date();
    clock.dateTime = now.toISOString();
    clock.textContent = time.format(now);
    setTimeout(setTime, 60000 - now.getTime()%60000);
  }
  setTime();
})();

(() => {
  const menu = document.querySelector('.menu');
  const header = document.querySelector('.mast');
  function openMenu(open) {
    menu.setAttribute('aria-expanded',open);
    header.classList.toggle('expanded',open);
    if (open) document.querySelector('#nav a').focus({preventScroll:true});
  }
  menu.addEventListener('click', () => openMenu(!header.classList.contains('expanded')));
  document.addEventListener('click', e => {
    if (!menu.contains(e.target)) openMenu(false);
  });
  document.addEventListener('focusin', e => {
    if (!header.contains(e.target)) openMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && header.classList.contains('expanded')) {
      openMenu(false);
      menu.focus();
    }
  });
})();

// Illustrative rankings. The same passage can be returned by several retrievers.
const rankings = { vector:['C','A'], graph:['B','A'], keyword:['B','A'] };

(() => {
  const pages = [...document.querySelectorAll('main > section')];
  const links = document.querySelectorAll('.mast a[href^="#"]');
  const home = document.getElementById('home');
  const homeTitle = document.title;
  const dialog = document.querySelector('dialog');
  const detail = document.getElementById('detail');
  const templates = [...document.querySelectorAll('template')];
  let active;

  function showPage(page, target) {
    const changed = page !== active;
    active = page;
    for (const item of pages) item.hidden = item !== page;
    for (const link of links) {
      if (link.hash === '#'+page.id) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    }
    const heading = page.querySelector('h1');
    document.title = page === home ? homeTitle : heading.textContent+' — Jeremy Fan';
    if (target && target !== page && page.contains(target)) {
      target.scrollIntoView({block:'start'});
    } else if (changed) {
      window.scrollTo(0,0);
    }
    if (changed && location.hash) heading.focus({preventScroll:true});
  }

  function route() {
    const target = document.getElementById(location.hash.slice(1));
    const content = templates.includes(target) ? target : null;
    const origin = content ? document.querySelector('a[href="#'+content.id+'"]') : target;
    const page = origin?.closest('main > section') || home;
    showPage(page, target);
    if (!content) {
      if (dialog.open) dialog.close();
      return;
    }
    detail.replaceChildren(content.content.cloneNode(true));
    const title = detail.querySelector('h2');
    title.id = 'detail-title';
    document.title = title.textContent+' — Jeremy Fan';
    const sample = document.getElementById('sample-results');
    if (sample) {
      const lists = Object.values(rankings);
      const count = Math.max(...lists.map(list => list.length));
      for (let i=0;i<count;i++) {
        const row = sample.insertRow();
        for (const list of lists) row.insertCell().textContent = list[i] ? 'Passage '+list[i] : '—';
      }
    }
    dialog.showModal();
    dialog.scrollTop = 0;
  }

  document.querySelector('.skip').addEventListener('click', e => {
    e.preventDefault();
    window.scrollTo(0,0);
    document.getElementById('main-content').focus({preventScroll:true});
  });
  for (const link of links) {
    link.addEventListener('click', e => {
      if (link.hash !== location.hash || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      e.preventDefault();
      window.scrollTo(0,0);
      active.querySelector('h1').focus({preventScroll:true});
    });
  }
  for (const content of templates) {
    const link = document.querySelector('a[href="#'+content.id+'"]');
    link.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      e.preventDefault();
      history.pushState({detail:true},'',link.hash);
      route();
    });
  }
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (!templates.some(t => '#'+t.id === location.hash)) return;
    if (history.state?.detail) history.back();
    else {
      const parent = document.querySelector('a[href="'+location.hash+'"]');
      history.replaceState(null,'','#'+parent.closest('main > section').id);
      route();
      parent.focus({preventScroll:true});
      parent.scrollIntoView({block:'center',behavior:'instant'});
    }
  });
  // A direct fragment navigation can reset focus after showModal().
  window.addEventListener('load',()=>requestAnimationFrame(()=>{
    if (dialog.open && document.activeElement === document.body) dialog.querySelector('button').focus({preventScroll:true});
  }));
  window.addEventListener('hashchange', event => {
    route();
    const hash = new URL(event.oldURL).hash;
    if (!templates.includes(document.getElementById(hash.slice(1)))) return;
    const origin = document.querySelector('a[href="'+hash+'"]');
    requestAnimationFrame(()=>{
      if (!dialog.open && origin.getClientRects().length) origin.focus({preventScroll:true});
    });
  });
  route();
})();
