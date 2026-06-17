/**
 * AIDENPIERCE — Main Application Logic
 */
(function () {
  'use strict';

  const SENSITIVE_KEYS = ['password', 'pass', 'pwd', 'hash', 'secret', 'token'];

  let isAdminAuthenticated = false;
  let adminPage = 0;
  const ADMIN_PAGE_SIZE = 50;
  let footerClickCount = 0;
  let footerClickTimer = null;

  const adminFetch = (url, options = {}) =>
    fetch(url, { credentials: 'same-origin', ...options });

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  document.addEventListener('DOMContentLoaded', init);

  function init() {
    setupHeader();
    setupMobileNav();
    setupSearch();
    setupAdvancedToggle();
    setupScrollReveal();
    setupCursorGlow();
    setupAdmin();
    setupFooterDot();
  }

  /* ─── Header scroll ─── */
  function setupHeader() {
    const header = $('#header');
    const onScroll = () => {
      header.classList.toggle('header--scrolled', window.scrollY > 40);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ─── Mobile nav ─── */
  function setupMobileNav() {
    const btn = $('#menuBtn');
    const nav = $('#mobileNav');
    btn.addEventListener('click', () => {
      const open = nav.classList.toggle('mobile-nav--open');
      btn.setAttribute('aria-expanded', open);
      nav.setAttribute('aria-hidden', !open);
    });
    $$('.mobile-nav__link').forEach((link) => {
      link.addEventListener('click', () => {
        nav.classList.remove('mobile-nav--open');
        btn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ─── Search ─── */
  function setupSearch() {
    const form = $('#searchForm');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const query = $('#searchInput').value.trim();
      if (!query) return;

      const limit = parseInt($('#limitSelect').value, 10);
      const lang = $('#langSelect').value;

      await runSearch(query, limit, lang);
    });
  }

  async function runSearch(query, limit, lang) {
    const resultsSection = $('#results');
    const loading = $('#resultsLoading');
    const error = $('#resultsError');
    const empty = $('#resultsEmpty');
    const grid = $('#resultsGrid');
    const submitBtn = $('#searchSubmit');

    resultsSection.hidden = false;
    loading.hidden = false;
    error.hidden = true;
    empty.hidden = true;
    grid.hidden = true;
    submitBtn.disabled = true;

    if (window.AidenPierce3D) {
      window.AidenPierce3D.triggerSearchPulse();
      window.AidenPierce3D.setLoadingPulse(true);
    }

    resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });

    try {
      const res = await fetch('/api/osint-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, limit, lang }),
      });

      const data = await res.json();
      loading.hidden = true;

      if (!res.ok) {
        showError(data.error || 'The OSINT engine is currently unavailable. Please try again.');
        return;
      }

      const leakList = data.List || {};
      const databases = Object.entries(leakList).filter(([name]) => name !== 'No results found');

      if (databases.length === 0) {
        empty.hidden = false;
        return;
      }

      renderResults(databases, query);
      grid.hidden = false;
    } catch {
      loading.hidden = true;
      showError('The OSINT engine is currently unavailable. Please try again.');
    } finally {
      submitBtn.disabled = false;
      if (window.AidenPierce3D) window.AidenPierce3D.setLoadingPulse(false);
    }
  }

  function showError(message) {
    $('#resultsError').hidden = false;
    $('#errorMessage').textContent = message;
  }

  function renderResults(databases, query) {
    const totalItems = databases.reduce((sum, [, db]) => sum + (db.Data?.length || 0), 0);

    $('#resultsSummary').innerHTML = `
      <span class="results__chip results__chip--accent">${databases.length} databases</span>
      <span class="results__chip">${totalItems} entries discovered</span>
      <span class="results__chip results__chip--query" title="${escapeHtml(query)}">Query: ${escapeHtml(query)}</span>
    `;

    const sidebar = $('#resultsSidebar');
    sidebar.innerHTML = '';

    databases.forEach(([name, db], index) => {
      const btn = document.createElement('button');
      btn.className = `db-item${index === 0 ? ' db-item--active' : ''}`;
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', index === 0);
      btn.innerHTML = `
        <div class="db-item__name">${escapeHtml(name)}</div>
        <div class="db-item__info">${escapeHtml(db.InfoLeak || '')}</div>
        <div class="db-item__count">${db.Data?.length || 0} records</div>
      `;
      btn.addEventListener('click', () => selectDatabase(name, db, btn));
      sidebar.appendChild(btn);
    });

    if (databases.length > 0) {
      selectDatabase(databases[0][0], databases[0][1], sidebar.querySelector('.db-item'));
    }
  }

  const PREVIEW_KEYS = ['email', 'mail', 'login', 'username', 'user', 'name', 'phone', 'domain', 'ip'];

  function getHitPreview(hit) {
    const entries = Object.entries(hit);
    for (const key of PREVIEW_KEYS) {
      const match = entries.find(([k]) => k.toLowerCase().includes(key));
      if (match && String(match[1]).trim()) {
        const val = String(match[1]).trim();
        return val.length > 48 ? val.slice(0, 48) + '…' : val;
      }
    }
    const first = entries.find(([, v]) => String(v).trim());
    if (!first) return '';
    const val = String(first[1]).trim();
    return val.length > 48 ? val.slice(0, 48) + '…' : val;
  }

  function selectDatabase(name, db, activeBtn) {
    $$('.db-item').forEach((el) => {
      el.classList.remove('db-item--active');
      el.setAttribute('aria-selected', 'false');
    });
    activeBtn.classList.add('db-item--active');
    activeBtn.setAttribute('aria-selected', 'true');

    const detail = $('#resultsDetail');
    const hits = db.Data || [];

    const hitsHtml = hits.map((hit, i) => {
      const preview = escapeHtml(getHitPreview(hit));
      const fields = Object.entries(hit)
        .map(([key, value]) => {
          const isSensitive = SENSITIVE_KEYS.some((k) => key.toLowerCase().includes(k));
          const displayValue = isSensitive ? maskSensitive(String(value)) : escapeHtml(String(value));
          return `
            <div class="hit-field">
              <span class="hit-field__key">${escapeHtml(key)}</span>
              <span class="hit-field__value${isSensitive ? ' hit-field__value--sensitive' : ''}">${displayValue}</span>
            </div>
          `;
        })
        .join('');

      return `
        <div class="hit-card hit-card--open" data-index="${i}">
          <button type="button" class="hit-card__header" aria-expanded="true">
            <div class="hit-card__header-left">
              <span class="hit-card__label">Record #${i + 1}</span>
              ${preview ? `<span class="hit-card__preview">${preview}</span>` : ''}
            </div>
            <span class="hit-card__toggle">
              <span class="hit-card__toggle-text">Hide</span>
              <svg class="hit-card__chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="m6 9 6 6 6-6"/>
              </svg>
            </span>
          </button>
          <div class="hit-card__body">${fields}</div>
        </div>
      `;
    }).join('');

    detail.innerHTML = `
      <div class="results__detail-header">
        <div class="results__detail-top">
          <div>
            <h3 class="results__detail-title">${escapeHtml(name)}</h3>
            <p class="results__detail-desc">${escapeHtml(db.InfoLeak || '')}</p>
          </div>
          <span class="results__detail-badge">${hits.length} record${hits.length === 1 ? '' : 's'}</span>
        </div>
        ${hits.length > 1 ? `
          <div class="results__detail-toolbar">
            <button type="button" class="results__toolbar-btn" data-action="expand-all">Expand all</button>
            <button type="button" class="results__toolbar-btn" data-action="collapse-all">Collapse all</button>
          </div>
        ` : ''}
      </div>
      <div class="results__detail-records">
        ${hitsHtml || '<p class="results__detail-empty">No detailed records available.</p>'}
      </div>
    `;

    detail.querySelectorAll('.hit-card__header').forEach((header) => {
      header.addEventListener('click', toggleHitCard);
    });

    detail.querySelector('[data-action="expand-all"]')?.addEventListener('click', () => setAllHitCards(detail, true));
    detail.querySelector('[data-action="collapse-all"]')?.addEventListener('click', () => setAllHitCards(detail, false));

    detail.querySelector('.results__detail-records')?.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function setHitCardState(card, isOpen) {
    card.classList.toggle('hit-card--open', isOpen);
    const header = card.querySelector('.hit-card__header');
    const toggleText = card.querySelector('.hit-card__toggle-text');
    if (header) header.setAttribute('aria-expanded', String(isOpen));
    if (toggleText) toggleText.textContent = isOpen ? 'Hide' : 'Show';
  }

  function setAllHitCards(detail, isOpen) {
    detail.querySelectorAll('.hit-card').forEach((card) => setHitCardState(card, isOpen));
  }

  function toggleHitCard() {
    const card = this.closest('.hit-card');
    setHitCardState(card, !card.classList.contains('hit-card--open'));
  }

  function maskSensitive(value) {
    if (value.length <= 4) return '••••';
    return value.slice(0, 2) + '•'.repeat(Math.min(value.length - 4, 12)) + value.slice(-2);
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  /* ─── Advanced toggle ─── */
  function setupAdvancedToggle() {
    const toggle = $('#advancedToggle');
    const panel = $('#advancedPanel');
    toggle.addEventListener('click', () => {
      const expanded = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', !expanded);
      panel.hidden = expanded;
    });
  }

  /* ─── Scroll reveal ─── */
  function setupScrollReveal() {
    const elements = $$('.pipeline__step, .section-header, .about__grid, .removal__card');
    elements.forEach((el) => el.classList.add('reveal'));

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('reveal--visible');
          }
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
    );

    elements.forEach((el) => observer.observe(el));
  }

  /* ─── Cursor glow ─── */
  function setupCursorGlow() {
    const glow = $('#cursorGlow');
    if (!glow || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let raf;
    document.addEventListener('mousemove', (e) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        glow.style.left = e.clientX + 'px';
        glow.style.top = e.clientY + 'px';
      });
    });
  }

  /* ─── Admin panel (session-gated; search logs are never public) ─── */
  function setupAdmin() {
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.altKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        openAdminEntry();
      }
    });

    $('#adminForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const password = $('#adminPassword').value;
      setAdminError('');

      try {
        const res = await adminFetch('/api/admin/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password }),
        });
        const data = await res.json();

        if (res.ok && data.authenticated) {
          isAdminAuthenticated = true;
          closeAdminModal();
          openAdminPanel();
          return;
        }

        setAdminError(data.error || 'Invalid password');
      } catch {
        setAdminError('Could not reach the server. Restart the app after changing .env');
      }
    });

    $('#adminCancel').addEventListener('click', closeAdminModal);
    $('#adminClose').addEventListener('click', closeAdminPanel);
    $('#adminLogout').addEventListener('click', logoutAdmin);
    $('#adminRefresh').addEventListener('click', () => loadAdminLogs());
    $('#adminExport').addEventListener('click', exportAdminCSV);
    $('#adminPrev').addEventListener('click', () => {
      if (adminPage > 0) { adminPage--; loadAdminLogs(); }
    });
    $('#adminNext').addEventListener('click', () => {
      adminPage++;
      loadAdminLogs();
    });

    $('#adminKeyword').addEventListener('input', debounce(() => {
      adminPage = 0;
      loadAdminLogs();
    }, 300));

    $('#adminStatus').addEventListener('change', () => {
      adminPage = 0;
      loadAdminLogs();
    });
  }

  async function openAdminEntry() {
    const hasSession = await checkAdminSession();
    if (hasSession) {
      openAdminPanel();
    } else {
      openAdminModal();
    }
  }

  async function checkAdminSession() {
    try {
      const res = await adminFetch('/api/admin/session');
      const data = await res.json();
      isAdminAuthenticated = !!data.authenticated;
      return isAdminAuthenticated;
    } catch {
      isAdminAuthenticated = false;
      return false;
    }
  }

  function setAdminError(message) {
    const el = $('#adminError');
    if (!message) {
      el.hidden = true;
      el.textContent = '';
      return;
    }
    el.textContent = message;
    el.hidden = false;
  }

  function setupFooterDot() {
    $('#footerDot').addEventListener('click', () => {
      footerClickCount++;
      clearTimeout(footerClickTimer);
      footerClickTimer = setTimeout(() => { footerClickCount = 0; }, 2000);
      if (footerClickCount >= 3) {
        footerClickCount = 0;
        openAdminEntry();
      }
    });
  }

  function openAdminModal() {
    const modal = $('#adminModal');
    modal.hidden = false;
    $('#adminPassword').value = '';
    setAdminError('');
    $('#adminPassword').focus();
  }

  function closeAdminModal() {
    $('#adminModal').hidden = true;
  }

  function openAdminPanel() {
    $('#adminPanel').hidden = false;
    adminPage = 0;
    loadAdminLogs();
  }

  function closeAdminPanel() {
    $('#adminPanel').hidden = true;
  }

  async function logoutAdmin() {
    try {
      await adminFetch('/api/admin/logout', { method: 'POST' });
    } catch { /* ignore */ }
    isAdminAuthenticated = false;
    closeAdminPanel();
  }

  async function loadAdminLogs() {
    if (!isAdminAuthenticated) {
      const hasSession = await checkAdminSession();
      if (!hasSession) {
        closeAdminPanel();
        openAdminModal();
        setAdminError('Session expired. Log in again with your admin password.');
        return;
      }
    }

    try {
      const res = await adminFetch('/api/admin/logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          keyword: $('#adminKeyword').value,
          status: $('#adminStatus').value,
          limit: ADMIN_PAGE_SIZE,
          offset: adminPage * ADMIN_PAGE_SIZE,
        }),
      });

      if (res.status === 401) {
        isAdminAuthenticated = false;
        closeAdminPanel();
        openAdminModal();
        setAdminError('Admin session expired. Enter your password from .env again.');
        return;
      }

      if (!res.ok) {
        setAdminError('Could not load search logs.');
        return;
      }

      const data = await res.json();
      renderAdminTable(data.logs);
      $('#adminPageInfo').textContent = `Page ${adminPage + 1} · ${data.total} total`;
      $('#adminPrev').disabled = adminPage === 0;
      $('#adminNext').disabled = data.logs.length < ADMIN_PAGE_SIZE;
    } catch {
      setAdminError('Could not load search logs. Is the server running?');
    }
  }

  function renderAdminTable(logs) {
    const tbody = $('#adminTableBody');
    tbody.innerHTML = logs.map((log) => `
      <tr>
        <td>${formatTimestamp(log.timestamp)}</td>
        <td>${escapeHtml(log.query)}</td>
        <td>${log.query_type || '—'}</td>
        <td>${log.limit_val || '—'}</td>
        <td class="status--${log.status}">${log.status}</td>
        <td>${log.db_count}</td>
        <td>${log.item_count}</td>
      </tr>
    `).join('');
  }

  function formatTimestamp(iso) {
    try {
      return new Date(iso).toLocaleString();
    } catch {
      return iso;
    }
  }

  async function exportAdminCSV() {
    if (!isAdminAuthenticated && !(await checkAdminSession())) {
      openAdminModal();
      setAdminError('Log in as admin to export search logs.');
      return;
    }

    const res = await adminFetch('/api/admin/logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ limit: 500, offset: 0 }),
    });

    if (!res.ok) {
      setAdminError('Export failed — admin access required.');
      return;
    }

    const data = await res.json();
    const headers = ['timestamp', 'query', 'query_type', 'limit_val', 'lang', 'status', 'db_count', 'item_count'];
    const rows = data.logs.map((log) =>
      headers.map((h) => `"${String(log[h] ?? '').replace(/"/g, '""')}"`).join(',')
    );

    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aidenpierce-logs-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function debounce(fn, ms) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), ms);
    };
  }
})();