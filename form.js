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
    const btn = form.querySelector('button[type="submit"], .btn');
    if (btn) { btn.disabled = true; btn.dataset.label = btn.textContent; btn.textContent = 'Sending...'; }
    // Sends the application straight to Zapier, which texts and emails Chris. No email app opens.
    fetch('https://hooks.zapier.com/hooks/catch/29885513/4i29isy/', {
      method: 'POST',
      body: new URLSearchParams({ name: d.name, email: d.email, phone: d.phone || '', role: d.role || '', industry: d.industry || '', message: d.message || '', page: location.href })
    }).then(r => { if (!r.ok) throw new Error('not sent'); }).then(() => {
      const done = document.createElement('div');
      done.className = 'form form-thanks';
      done.setAttribute('role', 'status');
      done.innerHTML = '<h3>Thank you. Your application was sent.</h3><p>Chris will review it and reply to you personally, usually within one business day.</p>';
      form.replaceWith(done);
      done.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }).catch(() => {
      err.textContent = 'Sorry, that did not send. Please try again, or call 954-871-6262.';
      err.hidden = false;
      if (btn) { btn.disabled = false; btn.textContent = btn.dataset.label; }
    });
  });
}
