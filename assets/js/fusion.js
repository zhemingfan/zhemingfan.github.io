// The illustrative ranked lists also populate the Compass technical note.
(() => {
  const lab = document.querySelector('.fusion-lab');
  if (!lab) return;
  const inputs = [...lab.querySelectorAll('.rf-inputs button')];
  const results = lab.querySelector('.rf-results');
  const rows = [...results.querySelectorAll('button')];
  const ids = rows.map(row => row.dataset.id);
  const streams = lab.querySelector('.rf-streams');
  const footer = lab.querySelector('.rf-foot');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const pressed = node => node.getAttribute('aria-pressed') === 'true';
  const links = [];
  let selected = null;
  let frame;
  let positions;

  // Rank zero contributes 1/60. A source can vote once for each passage.
  inputs.forEach((input, index) => {
    const method = input.dataset.method;
    rankings[method].forEach((id, rank) => {
      const ribbon = document.createElementNS('http://www.w3.org/2000/svg','path');
      ribbon.dataset.method = method;
      streams.append(ribbon);
      links.push({ input, method, index, id, divisor: 60 + rank, ribbon });
    });
  });

  function explain(id, votes, score) {
    const label = document.createElement('strong');
    label.textContent = 'Passage '+id;
    label.dataset.symbol = id;
    footer.replaceChildren(label);
    if (!votes.length) {
      footer.append(inputs.some(pressed) ? 'No matching results' : 'Turn on a search method');
      return;
    }
    votes.forEach(({method,divisor}, i) => {
      const term = document.createElement('span');
      term.dataset.method = method;
      term.textContent = '1/'+divisor;
      term.title = inputs.find(input => input.dataset.method === method).textContent.trim();
      term.setAttribute('aria-label', term.title+' contributes 1 divided by '+divisor);
      term.setAttribute('role','math');
      if (i) footer.append(' + ');
      footer.append(term);
    });
    const sum = document.createElement('b');
    sum.textContent = score.toFixed(4);
    footer.append(' = ',sum);
  }

  // The SVG has three 100-unit lanes. Buttons and ribbons share coordinates
  // so a new input can interrupt an ongoing reordering without a jump.
  function move(order, enabled) {
    const targets = {};
    for (const [index,id] of order.entries()) targets[id] = index * 100 + 50;
    for (const link of links) {
      const {index,id,ribbon} = link;
      const outgoing = links.filter(item => item.index === index)
        .sort((a,b) => order.indexOf(a.id) - order.indexOf(b.id));
      const incoming = enabled.filter(item => item.id === id);
      const offset = list => (list.indexOf(link) - (list.length-1)/2) * 16;
      targets[index+id+'-left'] = index * 100 + 50 + offset(outgoing);
      targets[index+id+'-right'] = targets[id] + (enabled.includes(link) ? offset(incoming) : 0);
      ribbon.classList.toggle('rf-muted', !enabled.includes(link));
    }
    cancelAnimationFrame(frame);
    const start = positions;
    const at = performance.now();
    function draw(now) {
      const t = !start || reducedMotion.matches ? 1 : Math.min(1,(now-at)/420);
      const ease = t*t*(3-2*t);
      positions = {};
      for (const key in targets) {
        positions[key] = t === 1 ? targets[key] : start[key]+(targets[key]-start[key])*ease;
      }
      for (const row of rows) {
        const id = row.dataset.id;
        const delta = (positions[id]-targets[id]) / 300;
        row.style.transform = delta ? 'translateY('+results.clientHeight*delta+'px)' : '';
      }
      for (const {index,id,ribbon} of links) {
        const y = positions[index+id+'-left'];
        const z = positions[index+id+'-right'];
        ribbon.setAttribute('d',
          'M1 '+(y-7)+' C89 '+(y-7)+' 111 '+(z-7)+' 199 '+(z-7)+
          ' v14 C111 '+(z+7)+' 89 '+(y+7)+' 1 '+(y+7)+'Z');
      }
      if (t < 1) frame = requestAnimationFrame(draw);
    }
    draw(at);
  }

  function refresh(reorder = true) {
    const enabled = links.filter(({input}) => pressed(input));
    const scores = Object.fromEntries(ids.map(id => [id, 0]));
    for (const link of enabled) scores[link.id] += 1/link.divisor;
    const order = [...ids].sort((a,b) => scores[b]-scores[a]);
    const inspect = selected || order[0];
    for (const row of rows) {
      const id = row.dataset.id;
      const value = scores[id].toFixed(4);
      row.querySelector('b').textContent = value;
      row.setAttribute('aria-pressed', id === inspect);
      row.setAttribute('aria-label', 'Passage '+id+' '+value);
    }
    for (const link of links) link.ribbon.classList.toggle('rf-picked',link.id === inspect);
    explain(inspect,enabled.filter(link => link.id === inspect),scores[inspect]);
    if (reorder) {
      results.append(...order.map(id => rows[ids.indexOf(id)]));
      move(order,enabled);
    }
  }

  for (const input of inputs) input.addEventListener('click', () => {
    input.setAttribute('aria-pressed', !pressed(input));
    refresh();
  });
  for (const row of rows) row.addEventListener('click', () => {
    selected = row.dataset.id;
    refresh(false);
  });
  lab.querySelector('.rf-reset').addEventListener('click', () => {
    inputs.forEach(input => input.setAttribute('aria-pressed', true));
    selected = null;
    refresh();
  });
  refresh();
})();
