/* Cavago Studios — interactions and motion
   One orchestrated load, one pinned signature scene, the rest answers the user. */
(() => {
  const html = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  let motion = html.classList.contains('motion') && hasGsap;
  if (!motion) html.classList.remove('motion');

  const track = (name, detail = {}) => {
    (window.dataLayer = window.dataLayer || []).push({ event: name, ...detail });
  };

  /* ---------- smooth scroll (Lenis on GSAP's ticker) ---------- */
  let lenis = null;
  if (motion) {
    gsap.registerPlugin(ScrollTrigger);
    if (typeof window.Lenis !== 'undefined') {
      lenis = new Lenis({ duration: 1.15, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }
  }
  const headerH = () => $('.site-header').offsetHeight;
  const scrollToEl = (el) => {
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset: el.id === 'top' ? 0 : -headerH() + 1, duration: 1.4 });
    else window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - headerH(), behavior: 'smooth' });
  };

  /* ---------- anchor links + enquiry preselect ---------- */
  const typeSelect = $('#f-type');
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    const target = id === '#top' ? document.body : $(id);
    if (!target) return;
    e.preventDefault();
    if (a.dataset.enquiry && typeSelect) typeSelect.value = a.dataset.enquiry;
    if (a.dataset.track) track(a.dataset.track, { label: a.textContent.trim() });
    closeMenu();
    if (!$('#drawer').hidden) closeDrawer(true);
    scrollToEl(id === '#top' ? $('#top') : target);
    history.replaceState(null, '', id);
  });
  $$('a[data-track="outbound"]').forEach((a) => a.addEventListener('click', () => track('outbound', { href: a.href })));

  /* ---------- header: hide on scroll down, show on up ---------- */
  const header = $('.site-header');
  let lastY = scrollY;
  const onScroll = () => {
    const y = scrollY;
    header.classList.toggle('is-scrolled', y > 24);
    const menuOpen = $('.menu-toggle').getAttribute('aria-expanded') === 'true';
    if (!menuOpen) header.classList.toggle('is-hidden', y > lastY && y > 400);
    lastY = y;
  };
  if (lenis) lenis.on('scroll', onScroll); else addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- mobile menu ---------- */
  const toggle = $('.menu-toggle');
  const menu = $('#mobile-menu');
  function closeMenu() {
    if (toggle.getAttribute('aria-expanded') !== 'true') return;
    toggle.setAttribute('aria-expanded', 'false');
    menu.hidden = true;
    lenis && lenis.start();
  }
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    menu.hidden = !open;
    header.classList.remove('is-hidden');
    if (open) { lenis && lenis.stop(); $('a', menu).focus(); } else { lenis && lenis.start(); }
  });

  /* ---------- active nav link ---------- */
  const navLinks = $$('.primary-nav a[href^="#"]');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      navLinks.forEach((l) => l.classList.toggle('is-active', l.getAttribute('href') === '#' + en.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  ['story', 'productions', 'people', 'partnerships', 'contact'].forEach((id) => $('#' + id) && io.observe($('#' + id)));

  /* ---------- motion ---------- */
  if (motion) {
    const mm = gsap.matchMedia();
    const R = getComputedStyle(html).getPropertyValue('--radius-media').trim() || '14px';

    // 1. Load sequence: the one orchestrated entrance
    const intro = () => {
      gsap.set('.hero .line > span', { yPercent: 105, y: 0 });
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
      tl.to('.site-header', { opacity: 1, duration: 0.6, ease: 'power2.out' }, 0.3)
        .to('.hero-bg', { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1.8, ease: 'expo.inOut' }, 0)
        .from('.hero-bg img', { scale: 1.2, duration: 2.6, ease: 'expo.out' }, 0)
        .to('.hero .line > span', { y: 0, yPercent: 0, duration: 1.3, stagger: 0.12 }, 0.45)
        .to('.hero .reveal-fade', { opacity: 1, y: 0, duration: 1, stagger: 0.08, ease: 'power3.out' }, 0.85);
    };
    Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise((r) => setTimeout(r, 900))]).then(intro);

    // Hero leaves with depth: image drifts slower than the page, copy a touch faster
    const heroOut = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true };
    gsap.to('.hero-bg', { yPercent: 18, ease: 'none', scrollTrigger: heroOut });
    gsap.to('.hero-copy', { y: -80, opacity: 0.2, ease: 'none', scrollTrigger: { ...heroOut, start: 'top+=8% top' } });

    // 2. Signature scene: inspiration -> story (pinned, scrubbed)
    gsap.set('.m-line-2 span', { yPercent: 60, opacity: 0 });
    gsap.set('.m-img-2', { clipPath: `inset(0% 0% 0% 100% round ${R})` });
    const m = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: '.manifesto', start: 'top top', end: '+=160%', pin: '.manifesto-stage', scrub: 0.8, anticipatePin: 1 }
    });
    // hold line 1 -> line 1 leaves fully -> image wipes -> line 2 arrives -> hold
    m.from('.m-img-1', { scale: 1.15, duration: 1.2 }, 0)
     .to('.m-line-1 span', { yPercent: -50, opacity: 0, stagger: 0.05, duration: 0.2, ease: 'power2.inOut' }, 0.28)
     .to('.m-img-2', { clipPath: `inset(0% 0% 0% 0% round ${R})`, duration: 0.42, ease: 'power2.inOut' }, 0.42)
     .from('.m-img-2', { scale: 1.12, duration: 0.6 }, 0.42)
     .to('.m-line-2 span', { yPercent: 0, opacity: 1, stagger: 0.07, duration: 0.26, ease: 'power2.out' }, 0.7)
     .to({}, { duration: 0.3 }, 0.92);

    // 3. Signature: the cinematic aperture. Each framed image opens from a
    //    widescreen letterbox to its full frame as it enters, while the
    //    photograph drifts a little slower than the page inside it.
    mm.add({ desktop: '(min-width: 901px)', mobile: '(max-width: 900px)' }, (ctx) => {
      const { desktop } = ctx.conditions;
      const bar = desktop ? 11 : 7;      // letterbox depth, % per side
      const drift = desktop ? 6 : 3;     // parallax travel, % of image height
      $$('.flagship-media, .slate-img').forEach((frame) => {
        const img = $('img', frame);
        gsap.fromTo(frame,
          { clipPath: `inset(${bar}% 0% ${bar}% 0% round ${R})` },
          { clipPath: `inset(0% 0% 0% 0% round ${R})`, ease: 'none',
            scrollTrigger: { trigger: frame, start: 'top 98%', end: 'top 40%', scrub: 0.6 } });
        gsap.fromTo(img,
          { yPercent: -drift, scale: 1 + drift * 0.022 },
          { yPercent: drift, ease: 'none',
            scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: true } });
      });
      // full-bleed breaks: the aperture opens out to the full screen
      const ib = desktop ? 10 : 6, is = desktop ? 6 : 4;
      $$('.bleed').forEach((sec) => {
        const media = $('.bleed-media', sec);
        gsap.fromTo(media,
          { clipPath: `inset(${ib}% ${is}% ${ib}% ${is}% round ${R})` },
          { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none',
            scrollTrigger: { trigger: sec, start: 'top bottom', end: 'top 15%', scrub: 0.6 } });
        gsap.fromTo($('img', media), { yPercent: -8, scale: 1.18 }, {
          yPercent: 8, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true } });
        gsap.fromTo($('.bleed-copy', sec), { y: desktop ? 60 : 30 }, {
          y: 0, ease: 'none', scrollTrigger: { trigger: sec, start: 'top 80%', end: 'top 10%', scrub: true } });
      });

      // the large pull quote eases in against the scroll, barely
      gsap.fromTo('.pull', { y: desktop ? 40 : 16 }, {
        y: 0, ease: 'none', scrollTrigger: { trigger: '.pull', start: 'top bottom', end: 'center 55%', scrub: true }
      });

      // 4. Create -> Inspire -> Experience -> Connect: the line draws with scroll
      const steps = $$('.loop-steps li');
      const axis = desktop ? 'scaleX' : 'scaleY';
      let lit = -1;
      gsap.fromTo('.loop-fill', { [axis]: 0 }, {
        [axis]: 1, ease: 'none',
        scrollTrigger: {
          trigger: '.loop', start: desktop ? 'top 75%' : 'top 70%', end: desktop ? 'bottom 45%' : 'bottom 60%', scrub: 0.4,
          onUpdate: (self) => {
            const n = Math.floor(self.progress * (steps.length - 1) + 0.02);
            if (n !== lit) { lit = n; steps.forEach((li, i) => li.classList.toggle('is-on', i <= n)); }
          }
        }
      });
    });

    addEventListener('load', () => ScrollTrigger.refresh());
  } else {
    $$('.loop-steps li').forEach((li) => li.classList.add('is-on'));
  }

  /* ---------- theme flip per section (A24 colour-theme) ----------
     Created after the pinned scene so trigger positions include its pin spacing. */
  const themed = $$('main [data-theme], footer[data-theme]');
  if (motion) {
    themed.forEach((sec) => {
      ScrollTrigger.create({
        trigger: sec, start: 'top 55%', end: 'bottom 55%',
        onToggle: (self) => { if (self.isActive) html.dataset.theme = sec.dataset.theme; }
      });
    });
  } else {
    const tio = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) html.dataset.theme = en.target.dataset.theme; });
    }, { rootMargin: '-50% 0px -50% 0px' });
    themed.forEach((s) => tio.observe(s));
  }

  /* ---------- project drawer ---------- */
  const drawer = $('#drawer');
  const content = $('.drawer-content', drawer);
  const projects = window.CAVAGO_PROJECTS || {};
  let lastFocus = null;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function render(p) {
    return `
      <div class="d-img"><img src="${esc(p.image)}" alt=""></div>
      <div class="d-body">
        <p class="meta"><span class="status">${esc(p.status)}</span><span>${esc(p.format)}</span></p>
        <h2 class="h-project" id="drawer-title">${esc(p.title)}</h2>
        ${p.tagline ? `<p class="tagline">${esc(p.tagline)}</p>` : ''}
        ${p.body.map((b) => `<p>${esc(b)}</p>`).join('')}
        ${p.facets ? `<ul class="d-facets">${p.facets.map(([k, v]) => `<li><strong>${esc(k)}</strong><span>${esc(v)}</span></li>`).join('')}</ul>` : ''}
        ${p.steps ? `<p class="caption">Episode format</p><ol class="d-steps">${p.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}
        ${p.note || p.imageNote ? `<p class="caption">${esc([p.note, p.imageNote].filter(Boolean).join(' '))}</p>` : ''}
        <div class="btn-row">${p.ctas.map(([label, type], i) => `<a class="btn ${i ? 'btn-ghost' : 'btn-gold'}" href="#contact" data-enquiry="${esc(type)}">${esc(label)}</a>`).join('')}</div>
      </div>`;
  }
  function openDrawer(id) {
    const p = projects[id];
    if (!p) return;
    lastFocus = document.activeElement;
    content.innerHTML = render(p);
    drawer.hidden = false;
    $('.drawer-panel', drawer).scrollTop = 0;
    void drawer.offsetWidth; // commit the closed state so the slide-in transitions
    drawer.classList.add('is-open');
    lenis && lenis.stop();
    document.body.style.overflow = 'hidden';
    $('.drawer-close', drawer).focus({ preventScroll: true });
    track('project_view', { project: id });
  }
  function closeDrawer(instant) {
    drawer.classList.remove('is-open');
    document.body.style.overflow = '';
    lenis && lenis.start();
    const done = () => { drawer.hidden = true; content.innerHTML = ''; };
    if (instant) done(); else setTimeout(done, 320);
    if (!instant && lastFocus) lastFocus.focus({ preventScroll: true });
  }
  document.addEventListener('click', (e) => {
    const o = e.target.closest('[data-open]');
    if (o) { openDrawer(o.dataset.open); return; }
    if (e.target.closest('[data-close]')) closeDrawer();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (!drawer.hidden) closeDrawer(); else closeMenu(); }
    if (e.key === 'Tab' && !drawer.hidden) {
      const f = $$('a[href], button', drawer.querySelector('.drawer-panel'));
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------- enquiry form ---------- */
  const form = $('.enquiry');
  const status = $('.form-status', form);
  const fail = (el, msg) => {
    const wrap = el.closest('.field') || el.closest('.consent');
    wrap.classList.add('has-error');
    if (wrap.classList.contains('field') && !$('.err', wrap)) wrap.insertAdjacentHTML('beforeend', `<span class="err">${msg}</span>`);
  };
  form.addEventListener('input', (e) => {
    const wrap = e.target.closest('.field, .consent');
    if (wrap) { wrap.classList.remove('has-error'); $('.err', wrap)?.remove(); }
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    $$('.has-error', form).forEach((w) => w.classList.remove('has-error'));
    $$('.err', form).forEach((n) => n.remove());
    status.className = 'form-status'; status.textContent = '';
    const f = form.elements;
    let ok = true;
    if (!f.name.value.trim()) { fail(f.name, 'Enter your name.'); ok = false; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.value.trim())) { fail(f.email, 'Enter an email address like name@company.com.'); ok = false; }
    if (!f.type.value) { fail(f.type, 'Choose the type of enquiry.'); ok = false; }
    if (!f.message.value.trim()) { fail(f.message, 'Tell us a little about your enquiry.'); ok = false; }
    if (!f.consent.checked) { fail(f.consent, ''); ok = false; }
    if (!ok) {
      status.classList.add('bad');
      status.textContent = 'Some details are missing. Check the highlighted fields.';
      $('.has-error input, .has-error select, .has-error textarea', form)?.focus();
      return;
    }
    // TODO: connect to the approved inbox/CRM. Route "Strategic & financing partners" privately.
    const endpoint = form.dataset.endpoint;
    const btn = $('button[type="submit"]', form);
    btn.disabled = true;
    try {
      if (endpoint) {
        const res = await fetch(endpoint, { method: 'POST', body: new FormData(form) });
        if (!res.ok) throw new Error(res.status);
      }
      track('contact_submit', { type: f.type.value });
      form.reset();
      status.classList.add('ok');
      status.textContent = 'Enquiry sent. We’ll reply to the email you gave us.';
    } catch {
      status.classList.add('bad');
      status.textContent = 'Your enquiry didn’t send. Check your connection and try again.';
    } finally {
      btn.disabled = false;
    }
  });
})();
