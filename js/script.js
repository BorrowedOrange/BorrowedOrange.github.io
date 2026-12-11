/*
  Talak Patel, portfolio: interaction layer.
  Plain JavaScript, no dependencies, deliberately unminified.
  Everything here is an enhancement: the page reads fine without it.
*/
(() => {
  'use strict';

  const root = document.documentElement;
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const numberFormat = new Intl.NumberFormat('en-GB');

  // One polite live region, shared, for short confirmations.
  const liveRegion = document.createElement('p');
  liveRegion.className = 'sr-only';
  liveRegion.setAttribute('aria-live', 'polite');
  document.body.append(liveRegion);
  const announce = (message) => {
    liveRegion.textContent = '';
    window.setTimeout(() => { liveRegion.textContent = message; }, 50);
  };

  // getComputedStyle may report font-stretch as a keyword.
  const STRETCH_KEYWORDS = {
    'ultra-condensed': 50, 'extra-condensed': 62.5, condensed: 75, 'semi-condensed': 87.5,
    normal: 100, 'semi-expanded': 112.5, expanded: 125, 'extra-expanded': 150, 'ultra-expanded': 200
  };
  const stretchOf = (value) => (value in STRETCH_KEYWORDS ? STRETCH_KEYWORDS[value] : parseFloat(value) || 100);

  /* ------------------------------------------------------------
     1. Theme: Pencil (light) or Blueprint (dark)
     ------------------------------------------------------------ */
  function initTheme() {
    const toggles = $$('[data-theme-toggle]');
    const metas = $$('meta[name="theme-color"]');
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
    const stored = () => {
      try { return localStorage.getItem('theme'); } catch (error) { return null; }
    };

    const sync = () => {
      const dark = root.getAttribute('data-theme') === 'dark';
      toggles.forEach((button) => {
        button.hidden = false;
        button.setAttribute('aria-pressed', String(dark));
      });
      metas.forEach((meta) => meta.setAttribute('content', dark ? '#0D2A47' : '#F1F4F5'));
    };

    const apply = (theme) => {
      root.setAttribute('data-theme', theme);
      sync();
    };

    toggles.forEach((button) => {
      button.addEventListener('click', () => {
        const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        try { localStorage.setItem('theme', next); } catch (error) { /* private mode: still switch */ }
        if (document.startViewTransition && !reducedMotion.matches) {
          document.startViewTransition(() => apply(next));
        } else {
          apply(next);
        }
      });
    });

    systemDark.addEventListener('change', (event) => {
      if (!stored()) apply(event.matches ? 'dark' : 'light');
    });

    sync();
  }

  /* ------------------------------------------------------------
     2. Header: border on scroll, small-screen menu, current section
     ------------------------------------------------------------ */
  function initHeader() {
    const header = $('[data-header]');
    const button = $('[data-menu-button]');
    const menu = $('[data-menu]');
    if (!header || !button || !menu) return;

    const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    const setOpen = (open) => {
      button.setAttribute('aria-expanded', String(open));
      menu.classList.toggle('is-open', open);
    };
    button.addEventListener('click', () => setOpen(button.getAttribute('aria-expanded') !== 'true'));
    menu.addEventListener('click', (event) => {
      if (event.target.closest('a')) setOpen(false);
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menu.classList.contains('is-open')) {
        setOpen(false);
        button.focus();
      }
    });
    window.matchMedia('(min-width: 861px)').addEventListener('change', () => setOpen(false));
    document.addEventListener('menu:close', () => setOpen(false));

    // Mark the section currently in the middle of the screen.
    const links = new Map($$('.nav-list a').map((link) => [link.getAttribute('href').slice(1), link]));
    const watched = ['top', ...links.keys()].map((id) => document.getElementById(id)).filter(Boolean);
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((link) => link.removeAttribute('aria-current'));
        const link = links.get(entry.target.id);
        if (link) link.setAttribute('aria-current', 'location');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    watched.forEach((section) => observer.observe(section));
  }

  /* ------------------------------------------------------------
     3. Hero: the name is measured live, every frame it changes
     ------------------------------------------------------------ */
  function initHero() {
    const host = $('[data-hero]');
    const name = $('[data-hero-name]');
    const dim = $('[data-hero-dim]');
    const label = $('[data-hero-width]');
    const spec = $('[data-hero-spec]');
    if (!host || !name || !dim || !label) return;

    const update = () => {
      const box = name.getBoundingClientRect();
      const hostBox = host.getBoundingClientRect();
      dim.style.setProperty('--dim-w', `${box.width.toFixed(2)}px`);
      dim.style.setProperty('--dim-x', `${(box.left - hostBox.left).toFixed(2)}px`);
      label.textContent = `${numberFormat.format(Math.round(box.width))} px`;

      if (spec) {
        const style = getComputedStyle(name);
        const stretch = Math.round(stretchOf(style.fontStretch));
        const weight = Math.round(parseFloat(style.fontWeight) || 800);
        const size = Math.round(parseFloat(style.fontSize));
        spec.textContent = `Set in Archivo at ${stretch}% width, ${weight} weight, ${size} px`;
      }
    };

    // Fires on every size change: window resizes, the font arriving,
    // and each frame of the stretch animation.
    new ResizeObserver(update).observe(name);
    update();
  }

  /* ------------------------------------------------------------
     4. Local time in Nairobi, relative to the visitor
     ------------------------------------------------------------ */
  function initClock() {
    const outputs = $$('[data-local-time]');
    if (!outputs.length) return;
    const timeFormat = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Nairobi', hour: 'numeric', minute: '2-digit', hour12: true
    });

    const tick = () => {
      const now = new Date();
      const nairobi = timeFormat.format(now);
      const visitorOffset = -now.getTimezoneOffset() / 60;
      const difference = 3 - visitorOffset; // Nairobi is UTC+3 all year
      let relative = 'same time as you';
      if (Math.abs(difference) >= 0.01) {
        const hours = Math.abs(difference);
        const amount = Number.isInteger(hours) ? hours : hours.toFixed(1);
        relative = `${amount} h ${difference > 0 ? 'ahead of' : 'behind'} you`;
      }
      outputs.forEach((output) => { output.textContent = `${nairobi} local time, ${relative}`; });
    };

    tick();
    window.setInterval(tick, 30000);
  }

  /* ------------------------------------------------------------
     5. JengaQS walkthrough: tabs, with arrow-key support
     ------------------------------------------------------------ */
  function initTabs() {
    $$('[data-tabs]').forEach((widget) => {
      const tabs = $$('[role="tab"]', widget);
      const screen = $('[data-screen]', widget);

      const select = (tab, moveFocus) => {
        tabs.forEach((other) => {
          const selected = other === tab;
          other.setAttribute('aria-selected', String(selected));
          other.tabIndex = selected ? 0 : -1;
          const panel = document.getElementById(other.getAttribute('aria-controls'));
          if (panel) panel.hidden = !selected;
        });
        if (screen) screen.dataset.step = String(tabs.indexOf(tab) + 1);
        if (moveFocus) tab.focus();

        // On small screens the strip scrolls sideways: keep the chosen step in view.
        const strip = tab.parentElement;
        if (strip.scrollWidth > strip.clientWidth) {
          strip.scrollTo({
            left: tab.offsetLeft - 12,
            behavior: reducedMotion.matches ? 'auto' : 'smooth'
          });
        }
      };

      tabs.forEach((tab, index) => {
        tab.addEventListener('click', () => select(tab, false));
        tab.addEventListener('keydown', (event) => {
          const targets = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1 };
          if (!(event.key in targets)) return;
          event.preventDefault();
          const next = tabs[(targets[event.key] + tabs.length) % tabs.length];
          select(next, true);
        });
      });
    });
  }

  /* ------------------------------------------------------------
     6. Experience: a time scale drawn to scale
     ------------------------------------------------------------ */
  function initTimescale() {
    const figure = $('[data-timescale]');
    if (!figure) return;
    const axis = $('[data-ts-axis]', figure);
    const note = $('[data-scale-note]');
    const segments = $$('.ts-seg', figure);

    const monthIndex = (value) => {
      const [year, month] = value.split('-').map(Number);
      return year * 12 + (month - 1);
    };
    const now = new Date();
    const nowIndex = now.getFullYear() * 12 + now.getMonth() + (now.getDate() - 1) / 31;
    const nowWhole = now.getFullYear() * 12 + now.getMonth();
    const start = monthIndex(figure.dataset.start);
    const end = Math.max(nowIndex + 3, (now.getFullYear() + 1) * 12);
    const span = end - start;
    const at = (index) => (index - start) / span;

    const duration = (months) => {
      const years = Math.floor(months / 12);
      const rest = months % 12;
      if (!years) return `${rest} mo`;
      return rest ? `${years} yr ${rest} mo` : `${years} yr`;
    };

    segments.forEach((segment) => {
      const from = monthIndex(segment.dataset.from);
      const isNow = segment.dataset.to === 'now';
      const toWhole = isNow ? nowWhole : monthIndex(segment.dataset.to);
      const toEdge = isNow ? nowIndex : toWhole + 1;
      segment.style.setProperty('--s', at(from).toFixed(4));
      segment.style.setProperty('--e', at(toEdge).toFixed(4));
      const output = $('[data-duration]', segment);
      if (output && !segment.hasAttribute('data-keep-label')) {
        output.textContent = duration(toWhole - from + 1); // inclusive, as on a CV
      }
    });

    if (axis) {
      axis.textContent = '';
      for (let year = Math.ceil(start / 12); year * 12 <= end; year += 1) {
        const position = `${(at(year * 12) * 100).toFixed(3)}%`;
        const tick = document.createElement('span');
        tick.className = 'ts-tick';
        tick.style.left = position;
        const label = document.createElement('span');
        label.className = 'ts-year';
        label.style.left = position;
        label.textContent = year;
        axis.append(tick, label);
      }
      const marker = document.createElement('span');
      marker.className = 'ts-now';
      marker.style.left = `${(at(nowIndex) * 100).toFixed(3)}%`;
      marker.innerHTML = '<span>Now</span>';
      axis.append(marker);
    }

    if (note && axis) {
      const updateNote = () => {
        const perYear = (axis.clientWidth * 12) / span;
        note.textContent = `Drawn to scale: 1 year = ${Math.round(perYear)} px at this width`;
      };
      new ResizeObserver(updateNote).observe(axis);
      updateNote();
    }
  }

  /* ------------------------------------------------------------
     7. Measure mode: point at anything to see its box and spacing
     ------------------------------------------------------------ */
  function initMeasure() {
    const toggles = $$('[data-measure-toggle]');
    if (!toggles.length) return;

    const grid = document.createElement('div');
    grid.className = 'measure-grid';
    grid.hidden = true;
    grid.setAttribute('aria-hidden', 'true');
    grid.innerHTML = `<div class="wrap">${'<span></span>'.repeat(12)}</div>`;

    const layer = document.createElement('div');
    layer.className = 'measure-layer';
    layer.hidden = true;
    layer.setAttribute('aria-hidden', 'true');
    const parentBox = document.createElement('div');
    parentBox.className = 'm-parent';
    const box = document.createElement('div');
    box.className = 'm-box';
    const tag = document.createElement('div');
    tag.className = 'm-tag';
    layer.append(parentBox, box);
    const gaps = Array.from({ length: 4 }, () => {
      const line = document.createElement('div');
      line.className = 'm-gap';
      const label = document.createElement('div');
      label.className = 'm-gap-label';
      layer.append(line, label);
      return { line, label };
    });
    layer.append(tag);

    const hint = document.createElement('div');
    hint.className = 'measure-hint';
    hint.hidden = true;
    hint.setAttribute('data-measure-ui', '');
    hint.innerHTML = '<span>Point at or tap anything to see its size and spacing.</span><button type="button">Stop measuring</button>';

    document.body.append(grid, layer, hint);

    let active = false;
    let target = null;
    let frame = 0;

    const isControl = (element) => element.closest('[data-measure-ui], [data-measure-toggle], .header-controls, [data-menu-button]');

    const describe = (element) => {
      let text = element.tagName.toLowerCase();
      const classes = Array.from(element.classList).filter((name) => !name.startsWith('is-')).slice(0, 2);
      if (classes.length) text += `.${classes.join('.')}`;
      return text;
    };

    const typeInfo = (element) => {
      const holdsText = Array.from(element.childNodes).some((node) => node.nodeType === 3 && node.textContent.trim());
      if (!holdsText) return '';
      const style = getComputedStyle(element);
      const size = Math.round(parseFloat(style.fontSize));
      const leading = style.lineHeight === 'normal' ? 'normal' : Math.round(parseFloat(style.lineHeight));
      return `${size}/${leading} px, ${Math.round(stretchOf(style.fontStretch))}% width, ${Math.round(parseFloat(style.fontWeight))} weight`;
    };

    const place = (element, rect) => {
      element.style.left = `${rect.left}px`;
      element.style.top = `${rect.top}px`;
      element.style.width = `${rect.width}px`;
      element.style.height = `${rect.height}px`;
    };

    const hideMarks = () => {
      [parentBox, box, tag].forEach((element) => { element.hidden = true; });
      gaps.forEach(({ line, label }) => { line.hidden = true; label.hidden = true; });
    };

    const draw = () => {
      frame = 0;
      if (!active || !target || !target.isConnected) {
        hideMarks();
        return;
      }
      const rect = target.getBoundingClientRect();
      let parent = target.parentElement;
      while (parent && getComputedStyle(parent).display === 'contents') parent = parent.parentElement;
      const hasParent = parent && parent !== document.body && parent !== root;
      const outer = hasParent ? parent.getBoundingClientRect() : null;

      box.hidden = false;
      place(box, rect);
      parentBox.hidden = !hasParent;
      if (hasParent) place(parentBox, outer);

      const info = typeInfo(target);
      tag.hidden = false;
      tag.innerHTML = '';
      const size = document.createElement('b');
      size.textContent = `${numberFormat.format(Math.round(rect.width))} × ${numberFormat.format(Math.round(rect.height))}`;
      tag.append(size, ` ${describe(target)}`);
      if (info) {
        const extra = document.createElement('i');
        extra.textContent = info;
        tag.append(document.createElement('br'), extra);
      }
      const tagWidth = tag.offsetWidth;
      const tagHeight = tag.offsetHeight;
      let top = rect.top - tagHeight - 6;
      if (top < 4) top = rect.bottom + 6;
      if (top + tagHeight > window.innerHeight - 4) top = Math.max(4, rect.top + 6);
      const left = Math.min(Math.max(4, rect.left), window.innerWidth - tagWidth - 4);
      tag.style.left = `${left}px`;
      tag.style.top = `${top}px`;

      const spacing = hasParent ? [
        { size: rect.top - outer.top, vertical: true, at: rect.left + rect.width / 2, from: outer.top, to: rect.top },
        { size: outer.bottom - rect.bottom, vertical: true, at: rect.left + rect.width / 2, from: rect.bottom, to: outer.bottom },
        { size: rect.left - outer.left, vertical: false, at: rect.top + rect.height / 2, from: outer.left, to: rect.left },
        { size: outer.right - rect.right, vertical: false, at: rect.top + rect.height / 2, from: rect.right, to: outer.right }
      ] : [];

      gaps.forEach(({ line, label }, index) => {
        const gap = spacing[index];
        if (!gap || gap.size < 1) {
          line.hidden = true;
          label.hidden = true;
          return;
        }
        line.hidden = false;
        label.hidden = false;
        if (gap.vertical) {
          Object.assign(line.style, { left: `${gap.at}px`, top: `${gap.from}px`, width: '1px', height: `${gap.size}px` });
          Object.assign(label.style, { left: `${gap.at}px`, top: `${(gap.from + gap.to) / 2}px` });
        } else {
          Object.assign(line.style, { left: `${gap.from}px`, top: `${gap.at}px`, width: `${gap.size}px`, height: '1px' });
          Object.assign(label.style, { left: `${(gap.from + gap.to) / 2}px`, top: `${gap.at}px` });
        }
        label.textContent = numberFormat.format(Math.round(gap.size));
      });
    };

    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(draw);
    };

    const setTarget = (element) => {
      if (!element || element === root || element === document.body || element.closest('.measure-layer')) return;
      target = element;
      schedule();
    };

    const setActive = (on) => {
      active = on;
      if (on) document.dispatchEvent(new CustomEvent('menu:close'));
      root.classList.toggle('is-measuring', on);
      grid.hidden = !on;
      layer.hidden = !on;
      hint.hidden = !on;
      toggles.forEach((button) => button.setAttribute('aria-pressed', String(on)));
      if (!on) {
        target = null;
        hideMarks();
      }
      announce(on
        ? 'Measure mode is on. Point at, tap or tab to any element to see its size and spacing. Press Escape to stop.'
        : 'Measure mode is off.');
    };

    toggles.forEach((button) => {
      button.hidden = false;
      button.setAttribute('data-measure-ui', '');
      button.setAttribute('aria-pressed', 'false');
      button.addEventListener('click', () => setActive(!active));
    });
    $('button', hint).addEventListener('click', () => setActive(false));

    document.addEventListener('pointermove', (event) => {
      if (active && event.pointerType !== 'touch') setTarget(event.target);
    }, { passive: true });

    // While measuring, a click or tap measures instead of following links.
    document.addEventListener('click', (event) => {
      if (!active || isControl(event.target)) return;
      event.preventDefault();
      event.stopPropagation();
      setTarget(event.target);
    }, true);

    document.addEventListener('focusin', (event) => {
      if (active && !isControl(event.target)) setTarget(event.target);
    });
    document.addEventListener('keydown', (event) => {
      if (active && event.key === 'Escape') setActive(false);
    });
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    hideMarks();
  }

  /* ------------------------------------------------------------
     8. Copy the email address
     ------------------------------------------------------------ */
  function initCopy() {
    if (!navigator.clipboard) return;
    $$('[data-copy]').forEach((button) => {
      const original = button.textContent;
      button.hidden = false;
      button.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(button.dataset.copy);
          button.textContent = 'Copied';
          announce('Email address copied.');
        } catch (error) {
          button.textContent = 'Copy blocked, select the address instead';
        }
        window.setTimeout(() => { button.textContent = original; }, 2400);
      });
    });
  }

  /* ------------------------------------------------------------
     9. Contact form: inline validation, sent without leaving the page
     ------------------------------------------------------------ */
  function initForm() {
    const form = $('[data-contact-form]');
    if (!form) return;
    const status = $('[data-form-status]', form);
    const submit = $('[data-submit]', form);
    const honey = $('#cf-honey', form);

    const rules = [
      {
        field: $('#cf-name', form),
        valid: (value) => value.trim().length > 0,
        message: () => 'Enter your name.'
      },
      {
        field: $('#cf-email', form),
        valid: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim()),
        message: (value) => (value.trim() ? 'Enter an email address like name@example.com.' : 'Enter your email address.')
      },
      {
        field: $('#cf-message', form),
        valid: (value) => value.trim().length >= 10,
        message: (value) => (value.trim() ? 'Add a little more detail: at least 10 characters.' : "Tell me what you're building.")
      }
    ];

    const check = (rule) => {
      const value = rule.field.value;
      const ok = rule.valid(value);
      const error = $(`[data-error-for="${rule.field.id}"]`, form);
      rule.field.setAttribute('aria-invalid', String(!ok));
      if (error) error.textContent = ok ? '' : rule.message(value);
      return ok;
    };

    const setStatus = (message, tone) => {
      status.textContent = message;
      if (tone) status.dataset.tone = tone;
      else delete status.dataset.tone;
    };

    rules.forEach((rule) => {
      // Deferred: if this blur came from tapping "Send message", the tap must land
      // before an error message pushes the button down the page.
      rule.field.addEventListener('blur', () => {
        window.setTimeout(() => {
          if (rule.field.value.trim()) check(rule);
        }, 200);
      });
      rule.field.addEventListener('input', () => {
        if (rule.field.getAttribute('aria-invalid') === 'true') check(rule);
      });
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const firstInvalid = rules.find((rule) => !check(rule));
      rules.forEach(check);
      if (firstInvalid) {
        setStatus('', null);
        firstInvalid.field.focus();
        return;
      }
      if (honey && honey.value) return; // a bot filled the hidden field

      const email = rules[1].field.value.trim();
      const label = submit.textContent;
      submit.disabled = true;
      submit.textContent = 'Sending…';
      setStatus('', null);

      try {
        const response = await fetch('https://formsubmit.co/ajax/talakp39@gmail.com', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            name: rules[0].field.value.trim(),
            email,
            message: rules[2].field.value.trim(),
            _subject: 'New message from borrowedorange.github.io',
            _template: 'table'
          })
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok || String(data.success) === 'false') throw new Error(data.message || response.statusText);
        form.reset();
        rules.forEach((rule) => rule.field.removeAttribute('aria-invalid'));
        setStatus(`Message sent. I'll reply to ${email}.`, 'ok');
      } catch (error) {
        setStatus("Your message wasn't sent. Check your connection and try again, or email talakp39@gmail.com directly.", 'error');
      } finally {
        submit.disabled = false;
        submit.textContent = label;
      }
    });
  }

  /* ------------------------------------------------------------
     10. Bill of quantities for this page, measured by your browser
     ------------------------------------------------------------ */
  function initPageBill() {
    const details = $('[data-boq]');
    if (!details || !window.performance || !performance.getEntriesByType) return;
    const summary = $('[data-boq-summary]');
    const body = $('[data-boq-body]');
    const foot = $('[data-boq-foot]');

    const ORDER = ['Markup (HTML)', 'Styles (CSS)', 'Script (JavaScript)', 'Typeface', 'Images', 'Other'];
    const kindOf = (url) => {
      const path = url.split(/[?#]/)[0];
      if (/\.css$/i.test(path)) return 'Styles (CSS)';
      if (/\.m?js$/i.test(path)) return 'Script (JavaScript)';
      if (/\.(woff2?|ttf|otf)$/i.test(path)) return 'Typeface';
      if (/\.(avif|webp|jpe?g|png|gif|svg)$/i.test(path)) return 'Images';
      return 'Other';
    };
    const bytesOf = (entry) => entry.encodedBodySize || entry.decodedBodySize || entry.transferSize || 0;
    const kb = (bytes) => (bytes / 1024).toFixed(1);

    const measure = () => {
      const navigation = performance.getEntriesByType('navigation')[0];
      const totals = new Map(ORDER.map((name) => [name, { files: 0, bytes: 0 }]));
      if (navigation) totals.set('Markup (HTML)', { files: 1, bytes: bytesOf(navigation) });
      let thirdParty = 0;

      performance.getEntriesByType('resource').forEach((entry) => {
        let origin;
        try { origin = new URL(entry.name).origin; } catch (error) { return; }
        if (origin !== location.origin) {
          thirdParty += 1;
          return;
        }
        const bucket = totals.get(kindOf(entry.name));
        bucket.files += 1;
        bucket.bytes += bytesOf(entry);
      });

      let files = 0;
      let bytes = 0;
      body.textContent = '';
      totals.forEach((value, name) => {
        if (!value.files) return;
        files += value.files;
        bytes += value.bytes;
        const row = document.createElement('tr');
        row.innerHTML = '<th scope="row"></th><td class="num"></td><td class="num"></td>';
        row.children[0].textContent = name;
        row.children[1].textContent = value.files;
        row.children[2].textContent = kb(value.bytes);
        body.append(row);
      });
      foot.innerHTML = '<tr><th scope="row">Total</th><td class="num"></td><td class="num"></td></tr>';
      foot.querySelectorAll('td')[0].textContent = files;
      foot.querySelectorAll('td')[1].textContent = kb(bytes);

      const ready = navigation && navigation.domContentLoadedEventEnd
        ? `, ready in ${(navigation.domContentLoadedEventEnd / 1000).toFixed(2)} s`
        : '';
      const outside = thirdParty ? `${thirdParty} third-party request${thirdParty > 1 ? 's' : ''}` : 'no third-party requests';
      summary.textContent = `${kb(bytes)} KB in ${files} files, ${outside}${ready}`;
    };

    const later = () => window.setTimeout(measure, 0);
    if (document.readyState === 'complete') later();
    else window.addEventListener('load', later, { once: true });
    details.addEventListener('toggle', () => { if (details.open) measure(); });
  }

  /* ------------------------------------------------------------
     11. For anyone reading the console
     ------------------------------------------------------------ */
  function initConsoleNote() {
    // eslint-disable-next-line no-console
    console.log(
      '%cMeasuring things too?',
      'font: 700 15px Archivo, system-ui, sans-serif; color: #FF5A1F;',
      '\nThis site is hand-written and unminified on purpose: https://github.com/BorrowedOrange/BorrowedOrange.github.io\nSay hello: talakp39@gmail.com'
    );
  }

  [
    initTheme,
    initHeader,
    initHero,
    initClock,
    initTabs,
    initTimescale,
    initMeasure,
    initCopy,
    initForm,
    initPageBill,
    initConsoleNote
  ].forEach((init) => {
    try {
      init();
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error(error);
    }
  });
})();
