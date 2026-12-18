{
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Headline: split into words that rise in one after another
  document.querySelectorAll('[data-split]').forEach(el => {
    let i = 0;
    const split = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part.trim()) { frag.append(part); return; }
            const w = document.createElement('span'); w.className = 'w';
            const s = document.createElement('span'); s.textContent = part;
            s.style.setProperty('--d', (0.08 + i++ * 0.06) + 's');
            w.append(s); frag.append(w);
          });
          n.replaceWith(frag);
        } else split(n);
      });
    };
    split(el);
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
  });

  // Reveal on scroll, with a small stagger for siblings that share a parent
  const revealObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      revealObs.unobserve(e.target);
    });
  }, { threshold: 0.14, rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('.rv').forEach(el => {
    if (!el.style.getPropertyValue('--d')) {
      const sibs = [...el.parentElement.children].filter(c => c.classList.contains('rv'));
      const idx = sibs.indexOf(el);
      if (sibs.length > 1 && idx > 0) el.style.setProperty('--d', Math.min(idx * 0.09, 0.5) + 's');
    }
    revealObs.observe(el);
  });

  // Count-up numbers
  const countObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      countObs.unobserve(e.target);
      const end = +e.target.dataset.count;
      if (reduce) { e.target.textContent = end; return; }
      const t0 = performance.now(), dur = 1600;
      const tick = t => {
        const k = Math.min((t - t0) / dur, 1);
        e.target.textContent = Math.round(end * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.6 });
  document.querySelectorAll('[data-count]').forEach(el => countObs.observe(el));

  // Scroll: progress bar, header state, process timeline fill
  const header = document.querySelector('.site-header');
  const steps = document.querySelector('[data-progress]');
  const stepItems = steps ? [...steps.children] : [];
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const max = root.scrollHeight - innerHeight;
    root.style.setProperty('--scroll', max > 0 ? scrollY / max : 0);
    header.classList.toggle('scrolled', scrollY > 24);
    if (steps) {
      const r = steps.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, (innerHeight * 0.78 - r.top) / (r.height + innerHeight * 0.18)));
      steps.style.setProperty('--p', p);
      stepItems.forEach((li, i) => li.classList.toggle('on', p >= i / stepItems.length + 0.04));
    }
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  // FAQ: one open at a time
  const faqs = [...document.querySelectorAll('.faq details')];
  faqs.forEach(d => d.addEventListener('toggle', () => { if (d.open) faqs.forEach(o => { if (o !== d) o.open = false; }); }));

  // Mobile menu
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.getElementById('nav');
  const setMenu = open => { nav.classList.toggle('open', open); toggle.setAttribute('aria-expanded', open); };
  toggle.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });

  // Application form
  const form = document.getElementById('apply-form');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    const err = form.querySelector('.form-error');
    if (!d.name.trim() || !/^\S+@\S+\.\S+$/.test(d.email)) { err.hidden = false; return; }
    err.hidden = true;
    const body = `Name: ${d.name}\nEmail: ${d.email}\nPhone: ${d.phone}\nCurrent role: ${d.role}\nTarget industry: ${d.industry}\n\n${d.message}`;
    const TO = 'clearapathtomedicalsales@gmail.com';
    const SUBJECT = 'New application - Clear Path';
    const mailto = () => { location.href = 'mailto:' + TO + '?subject=' + encodeURIComponent(SUBJECT) + '&body=' + encodeURIComponent(body); };
    const btn = form.querySelector('button[type="submit"], .btn');
    const note = form.querySelector('.fine');
    if (btn) btn.disabled = true;
    // Sends the application by email through FormSubmit. The subject line is what the Zapier text alert looks for.
    fetch('https://formsubmit.co/ajax/' + TO, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ _subject: SUBJECT, _template: 'table', _captcha: 'false', _cc: 'clearpathleads.s0z0ua@zapiermail.com', Name: d.name, Email: d.email, Phone: d.phone, 'Current role': d.role, 'Target industry': d.industry, Message: d.message })
    }).then(r => r.ok ? r.json() : Promise.reject(r.status)).then(j => {
      if (String(j.success) !== 'true') throw new Error('not sent');
      form.reset();
      if (note) note.textContent = 'Thank you. Your application was sent. Chris will reply personally.';
    }).catch(mailto).finally(() => { if (btn) btn.disabled = false; });
  });
}
