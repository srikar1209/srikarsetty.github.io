(() => {
  const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- roles: one link per role, for example srikarsetty.us/?role=data-analyst ---------- */
  const ROLES = {
    'data-scientist': { as: 'a data scientist', fit: 'Why I fit a data scientist role', dots: 'forecast', order: ['effectcast', 'rides', 'sim2find', 'xray', 'clinical', 'medbot'] },
    'data-analyst': { as: 'a data analyst', fit: 'Why I fit a data analyst role', dots: 'sites', order: ['rides', 'effectcast', 'clinical', 'sim2find', 'xray', 'medbot'] },
    'ml-engineer': { as: 'an ML or AI engineer', fit: 'Why I fit an ML or AI engineer role', dots: 'scissors', order: ['xray', 'clinical', 'medbot', 'effectcast', 'rides', 'sim2find'] },
    'data-engineer': { as: 'a data engineer', fit: 'Why I fit a data engineer role', dots: 'records', order: ['clinical', 'rides', 'xray', 'effectcast', 'medbot', 'sim2find'] },
    'researcher': { as: 'a researcher', fit: 'Why I fit a research role', dots: 'walk', order: ['sim2find', 'effectcast', 'rides', 'xray', 'medbot', 'clinical'] }
  };
  const SHORT = { ds: 'data-scientist', da: 'data-analyst', analyst: 'data-analyst', ml: 'ml-engineer', ai: 'ml-engineer', 'ai-engineer': 'ml-engineer', de: 'data-engineer', research: 'researcher' };
  const asked = (new URLSearchParams(location.search).get('role') || '').toLowerCase();
  let role = ROLES[asked] ? asked : SHORT[asked] || 'data-scientist';

  function setRole(r, first) {
    role = r;
    const R = ROLES[r];
    $(`#roles input[value="${r}"]`).checked = true;
    $('#as').textContent = R.as;
    $('#order-for').textContent = r === 'researcher' ? 'a research' : R.as;
    $('#fit-title').textContent = R.fit;
    $$('.fit ul, #say > *').forEach(el => { el.hidden = el.dataset.for !== r; });
    const list = $('#list');
    R.order.forEach(id => list.append($('#p-' + id)));
    Dots.show(R.dots, r, first);
    if (!first) {
      const u = new URL(location.href);
      u.searchParams.set('role', r);
      history.replaceState(history.state, '', u);
    }
  }

  /* ---------- 400 dots that turn into real results ---------- */
  const Dots = (() => {
    const N = 400, W = 800, H = 600;
    const INK = [[15, 35, 64], [36, 104, 200], [236, 138, 28], [60, 154, 95], [158, 190, 228], [190, 203, 219]];
    const SIZE = { forecast: [5.5, 4.5, 4.5, 5, 5, 3], sites: [6, 6, 6.6, 6, 6, 2.2], scissors: [5, 4.6, 5, 5, 5, 3], records: [7.5, 7.5, 7.5, 7.5, 7.5, 3], walk: [5, 5, 4.6, 5, 5, 3] };
    const canvas = $('#dots'), ctx = canvas.getContext('2d'), stage = $('#stage'), clock = $('#clock');
    const now = Array.from({ length: N }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 4, c: INK[5] }));
    const late = now.map(() => Math.random() * .35);
    let shapes, walks, run = 0, k = 1;

    function paint() {
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'multiply';
      for (const d of now) {
        ctx.fillStyle = `rgb(${d.c[0] | 0},${d.c[1] | 0},${d.c[2] | 0})`;
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 6.2832); ctx.fill();
      }
    }
    new ResizeObserver(() => {
      const w = stage.clientWidth, dpr = Math.min(devicePixelRatio || 1, 2);
      if (!w) return;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(w * .75 * dpr); k = canvas.width / W;
      paint();
    }).observe(stage);

    const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const frames = (ms, step) => new Promise(done => {
      const id = run, t0 = performance.now();
      (function f(t) {
        if (id !== run) return;
        const p = Math.min(1, Math.max(0, (t - t0) / ms));
        step(p); paint();
        p < 1 ? requestAnimationFrame(f) : done();
      })(t0);
    });
    async function move(goal, ms) {
      const from = now.map(d => ({ ...d }));
      await frames(ms, p => now.forEach((d, i) => {
        const a = from[i], b = goal[i], e = ease(Math.min(1, Math.max(0, (p - late[i]) / .65)));
        d.x = a.x + (b.x - a.x) * e; d.y = a.y + (b.y - a.y) * e; d.r = a.r + (b.r - a.r) * e;
        d.c = a.c.map((v, j) => v + (b.c[j] - v) * e);
      }));
    }
    const at = (s, i) => ({ x: walks.xy[(i * walks.steps + s) * 2], y: walks.xy[(i * walks.steps + s) * 2 + 1] });
    function walkTo(p) {
      const f = p * (walks.steps - 1), s = Math.min(walks.steps - 2, f | 0), u = f - s;
      now.forEach((d, i) => { const a = at(s, i), b = at(s + 1, i); d.x = a.x + (b.x - a.x) * u; d.y = a.y + (b.y - a.y) * u; });
      clock.textContent = Math.round(p * walks.minutes) + ' minutes later'; $('#seen').style.opacity = p > .04 ? 0 : 1;
    }
    const get = url => fetch(url).then(r => { if (!r.ok) throw Error(url); return r.json(); });

    async function show(name, r, first) {
      const id = ++run;
      $$('.marks').forEach(m => m.classList.remove('show'));
      $$('.stage .back').forEach(b => b.classList.toggle('show', b.dataset.for === r));
      const back = $(`.stage .back[data-for="${r}"]`);
      if (back && !back.src) back.src = back.dataset.src;
      try {
        shapes = shapes || await get('assets/hero/dots.json?v=1');
        if (name === 'walk') walks = walks || await get('assets/hero/walks.json?v=1');
      } catch { return; }
      if (id !== run) return;
      const size = SIZE[name], marks = $(`.marks[data-for="${r}"]`);
      const goal = now.map((_, i) => {
        if (name === 'walk') return { ...at(0, i), r: size[2], c: INK[2] };
        const s = shapes[name], c = s[i * 3 + 2];
        return { x: s[i * 3], y: s[i * 3 + 1], r: size[c], c: INK[c] };
      });
      if (calm) {
        goal.forEach((g, i) => Object.assign(now[i], g));
        if (name === 'walk') walkTo(1);
        paint(); marks.classList.add('show');
        return;
      }
      await move(goal, first ? 1500 : 1150);
      if (id !== run) return;
      if (name === 'walk') walkTo(0);
      marks.classList.add('show');
      if (name === 'walk') { await new Promise(ok => setTimeout(ok, 900)); if (id === run) await frames(7000, walkTo); }
    }
    return { show };
  })();

  $('#roles').addEventListener('change', e => setRole(e.target.value));

  /* ---------- project clips: play once when they come into view ---------- */
  const seen = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (!e.isIntersecting) { v.pause(); return; }
    if (!v.ended && !calm) v.play().catch(() => {});
  }), { threshold: .6 });
  $$('.proj video').forEach(v => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'again'; b.textContent = calm ? 'Play' : 'Play again'; b.hidden = !calm;
    b.addEventListener('click', () => { v.currentTime = 0; v.play(); });
    v.closest('.clip').append(b);
    v.addEventListener('play', () => { b.hidden = true; });
    v.addEventListener('ended', () => { b.textContent = 'Play again'; b.hidden = false; });
    seen.observe(v);
  });

  /* ---------- would you stop this bag? real answers of the small model from the live demo ---------- */
  const BAGS = [
    { f: '4_clcxray', w: 838, h: 600, bad: 1, in: 'There is a big knife in it, next to a bottle and a spray can.', model: 'My model found all three. It raised the alarm and is 99% sure about the knife.', box: [['Liquid 98%', 321, 142, 622, 271, 'ok'], ['Knife 99%', 313, 288, 689, 425], ['Sprayer 69%', 388, 423, 691, 506, 'low']] },
    { f: '7_dvxray', w: 800, h: 600, bad: 0, in: 'Nothing dangerous inside.', model: 'My model let it go too.', box: [] },
    { f: '2_sixray', w: 640, h: 537, bad: 1, in: 'There are pliers on the right side.', model: 'My model was not sure (44% wrench, 42% pliers), so it sent the bag to a person.', box: [['Wrench 44%', 396, 256, 436, 369], ['Pliers 42%', 410, 268, 476, 410, 'low']] },
    { f: '6_hixray', w: 1272, h: 1040, bad: 0, in: 'Two phones, a laptop and a power bank.', model: 'My model named all four and let the bag go.', box: [['Phone 98%', 234, 450, 432, 621, 'ok side'], ['Phone 98%', 145, 502, 321, 702, 'ok low'], ['Laptop 96%', 751, 423, 1166, 726, 'ok'], ['Power bank 94%', 91, 436, 175, 546, 'ok']] },
    { f: '5_dvxray', w: 800, h: 600, bad: 1, in: 'There is a small knife near the bottom.', model: 'My model found it and is 96% sure.', box: [['Knife 96%', 502, 447, 528, 493]] },
    { f: '8_dvxray', w: 800, h: 600, bad: 1, in: 'There is a knife in the middle.', model: 'My model sent the bag to a person, but it thought the knife was a spray can. It makes mistakes too.', box: [['Sprayer 36%', 300, 381, 526, 484]] }
  ];
  const bag = $('#bag'), told = $('#told'), pick = $('#pick'), count = $('#count');
  let n = 0, right = 0;
  const button = (text, dark, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (dark ? ' dark' : ''); b.textContent = text; b.addEventListener('click', fn); return b; };
  function ask(focus) {
    const B = BAGS[n], wide = B.w / B.h > 4 / 3;
    bag.innerHTML = `<div style="${wide ? 'width:100%' : 'height:100%'};aspect-ratio:${B.w}/${B.h}"><img src="assets/bags/${B.f}.jpg" alt="X-ray of bag ${n + 1}" width="${B.w}" height="${B.h}"${n ? '' : ' loading="lazy"'}></div>`;
    count.textContent = `Bag ${n + 1} of ${BAGS.length}`;
    told.innerHTML = '';
    pick.replaceChildren(button('Stop it', true, () => answer(1)), button('Let it go', false, () => answer(0)));
    if (focus) pick.firstChild.focus({ preventScroll: true });
    if (BAGS[n + 1]) new Image().src = `assets/bags/${BAGS[n + 1].f}.jpg`;
  }
  function answer(stop) {
    const B = BAGS[n], good = stop === B.bad;
    if (good) right++;
    told.innerHTML = `<strong>${good ? (B.bad ? 'Good catch.' : 'Right, this one is fine.') : (B.bad ? 'You let one through.' : 'This one was fine.')}</strong>${B.in} ${B.model}`;
    bag.firstChild.insertAdjacentHTML('beforeend', B.box.map(([t, a, b, c, d, k = '']) => `<u class="${k}" style="left:${a / B.w * 100}%;top:${b / B.h * 100}%;width:${(c - a) / B.w * 100}%;height:${(d - b) / B.h * 100}%"><b>${t}</b></u>`).join(''));
    const next = n + 1 < BAGS.length ? button('Next bag', true, () => { n++; ask(true); }) : button('See your score', true, end);
    pick.replaceChildren(next); next.focus({ preventScroll: true });
  }
  function end() {
    count.textContent = 'All six bags checked';
    told.innerHTML = `<strong>You got ${right} of ${BAGS.length} right.</strong>My model flagged all four dangerous bags and let the two safe ones go, but it called one knife a spray can. In the full test it clears 0.9% of bags with a threat, and 18% of clean bags still need a person.`;
    const a = document.createElement('a'); a.className = 'btn dark'; a.href = 'https://srikar1209.github.io/xray-threat-detection/'; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Try the live demo';
    pick.replaceChildren(a, button('Play again', false, () => { n = right = 0; ask(true); }));
    a.focus({ preventScroll: true });
  }
  ask();

  /* ---------- case studies ---------- */
  const win = $('#case'), body = $('#case-body');
  let byClick = false, leaving = false;
  const study = h => h && h.startsWith('#proj-') ? document.getElementById(h.slice(1)) : null;
  function open(h) {
    const s = study(h);
    if (!s) return;
    body.innerHTML = s.innerHTML;
    $('#case-name').textContent = s.dataset.name;
    if (!win.open) win.showModal();
    document.documentElement.style.overflow = 'hidden';
    body.scrollTop = 0; body.focus({ preventScroll: true });
  }
  function shut() { leaving = true; win.close(); }
  win.addEventListener('close', () => {
    body.innerHTML = ''; document.documentElement.style.overflow = '';
    const fromHistory = leaving; leaving = false;
    if (fromHistory || !study(location.hash)) return;
    if (byClick) { byClick = false; history.back(); } else history.replaceState(null, '', location.pathname + location.search);
  });
  $('#case-close').addEventListener('click', () => win.close());
  win.addEventListener('click', e => { if (e.target === win) win.close(); });
  addEventListener('popstate', () => { if (study(location.hash)) open(location.hash); else { byClick = false; if (win.open) shut(); } });
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#proj-"]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || !study(a.hash)) return;
    e.preventDefault();
    history.pushState(null, '', a.hash); byClick = true; open(a.hash);
  });

  /* ---------- header, menu, email ---------- */
  const top = $('#top'), menu = $('.menu');
  const setMenu = o => { top.classList.toggle('open', o); menu.setAttribute('aria-expanded', o); };
  menu.addEventListener('click', () => setMenu(!top.classList.contains('open')));
  $$('.top nav a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('click', e => { if (!top.contains(e.target)) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  const links = $$('.top nav a:not(.btn)'), parts = links.map(a => $(a.hash));
  const mark = () => {
    top.classList.toggle('stuck', scrollY > 8);
    let on = -1;
    parts.forEach((p, i) => { if (p.getBoundingClientRect().top < innerHeight * .35) on = i; });
    links.forEach((a, i) => a.classList.toggle('on', i === on));
  };
  addEventListener('scroll', mark, { passive: true });
  $('#copy').addEventListener('click', async e => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText('srikarsetty003@gmail.com'); b.textContent = 'Copied'; } catch { b.textContent = 'Select the email to copy it'; }
    setTimeout(() => { b.textContent = 'Copy email'; }, 2000);
  });
  $('#year').textContent = new Date().getFullYear();

  setRole(role, true);
  mark();
  if (study(location.hash)) { $('#projects').scrollIntoView({ behavior: 'instant' }); open(location.hash); }
})();
