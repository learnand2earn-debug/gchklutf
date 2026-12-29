/* NiniAnimeNox client runtime — 100% self-contained */
(function () {
  'use strict';
  var A = window.ANIME || [];
  var BY = {};
  A.forEach(function (a) { BY[a.id] = a; });

  function $(s, c) { return (c || document).querySelector(s); }
  function $all(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function pageOf(a) { return 'anime.html?id=' + a.id; }

  /* ---------- Watchlist (localStorage) ---------- */
  var WL_KEY = 'ninianimenox_watchlist_v1';
  function getWL() {
    try { return JSON.parse(localStorage.getItem(WL_KEY) || '[]'); } catch (e) { return []; }
  }
  function saveWL(ids) {
    try { localStorage.setItem(WL_KEY, JSON.stringify(ids)); } catch (e) {}
    syncWLBadge();
    renderWLDrawer();
  }
  function isSaved(id) { return getWL().indexOf(id) !== -1; }
  function toggleWL(id) {
    var ids = getWL();
    var idx = ids.indexOf(id);
    if (idx === -1) ids.unshift(id); else ids.splice(idx, 1);
    saveWL(ids);
    return idx === -1;
  }
  function syncWLBadge() {
    var el = $('#wl-count');
    if (el) el.textContent = String(getWL().length);
  }
  function renderWLDrawer() {
    var box = $('#wl-list');
    if (!box) return;
    var ids = getWL();
    if (!ids.length) {
      box.innerHTML = '<div class="wl-empty">Your Watchlist is empty.<br>Open any anime and click <b>Save to Watchlist</b> to keep track of it here.</div>';
      return;
    }
    var html = '';
    ids.forEach(function (id) {
      var a = BY[id]; if (!a) return;
      html += '<div class="wl-item">' +
        '<a href="' + pageOf(a) + '"><img src="' + esc(a.poster) + '" alt="" onerror="this.onerror=null;this.src=\'assets/img/fallback.webp\'"></a>' +
        '<div class="wl-info">' +
          '<a class="wl-title clamp2" href="' + pageOf(a) + '">' + esc(a.nt) + '</a>' +
          '<div class="wl-meta">' + esc(a.status) + (a.watch ? ' &middot; Live Watch' : '') + (a.dlCount ? ' &middot; ' + a.dlCount + ' DL' : '') + '</div>' +
        '</div>' +
        '<button class="wl-rm" type="button" data-rm="' + a.id + '" title="Remove"><span class="mater-icons">close</span></button>' +
      '</div>';
    });
    box.innerHTML = html;
    $all('[data-rm]', box).forEach(function (btn) {
      btn.addEventListener('click', function () {
        toggleWL(parseInt(btn.getAttribute('data-rm'), 10));
      });
    });
  }
  syncWLBadge();
  renderWLDrawer();

  /* ---------- Drawers & Header Controls ---------- */
  var navDrawer = $('#drawer'), wlDrawer = $('#wl-drawer'), overlay = $('#drawer-overlay');
  function closeAllDrawers() {
    if (navDrawer) navDrawer.classList.remove('open');
    if (wlDrawer) wlDrawer.classList.remove('open');
    if (overlay) overlay.classList.remove('open');
  }
  var menuBtn = $('#menu-btn');
  if (menuBtn) menuBtn.addEventListener('click', function () {
    var open = navDrawer.classList.toggle('open');
    if (wlDrawer) wlDrawer.classList.remove('open');
    overlay.classList.toggle('open', open);
  });
  var wlBtn = $('#wl-open');
  if (wlBtn) wlBtn.addEventListener('click', function () {
    renderWLDrawer();
    var open = wlDrawer.classList.toggle('open');
    if (navDrawer) navDrawer.classList.remove('open');
    overlay.classList.toggle('open', open);
  });
  if (overlay) overlay.addEventListener('click', closeAllDrawers);
  $all('[data-close-drawer]').forEach(function (b) { b.addEventListener('click', closeAllDrawers); });

  var shuffle = $('#random-anime');
  if (shuffle) shuffle.addEventListener('click', function () {
    if (!A.length) return;
    location.href = pageOf(A[Math.floor(Math.random() * A.length)]);
  });

  /* ---------- Share SVG Helper ---------- */
  var SVG_SHARE = {
    tg: '<svg viewBox="0 0 496 512"><path d="M446.7 98.6l-67.6 318.8c-5.1 22.5-18.4 28.1-37.3 17.5l-103-75.9-49.7 47.8c-5.5 5.5-10.1 10.1-20.7 10.1l7.4-104.9 190.9-172.5c8.3-7.4-1.8-11.5-12.9-4.1L117.8 284 16.2 252.2c-22.1-6.9-22.5-22.1 4.6-32.7L418.2 66.4c18.4-6.9 34.5 4.1 28.5 32.2z"/></svg>',
    rd: '<svg viewBox="0 0 512 512"><path d="M201.5 305.5c-13.8 0-24.9-11.1-24.9-24.6 0-13.8 11.1-24.9 24.9-24.9 13.6 0 24.6 11.1 24.6 24.9 0 13.6-11.1 24.6-24.6 24.6zM504 256c0 137-111 248-248 248S8 393 8 256 119 8 256 8s248 111 248 248zm-132.3-41.2c-9.4 0-17.7 3.9-23.8 10-22.4-15.5-52.6-25.5-86.1-26.6l17.4-78.3 55.4 12.5c0 13.6 11.1 24.6 24.6 24.6 13.8 0 24.9-11.3 24.9-24.9s-11.1-24.9-24.9-24.9c-9.7 0-18 5.8-22.1 13.8l-61.2-13.6c-3-.8-6.1 1.4-6.9 4.4l-19.1 86.4c-33.2 1.4-63.1 11.3-85.5 26.8-6.1-6.4-14.7-10.2-24.1-10.2-34.9 0-46.3 46.9-14.4 62.8-1.1 5-1.7 10.2-1.7 15.5 0 52.6 59.2 95.2 132 95.2 73.1 0 132.3-42.6 132.3-95.2 0-5.3-.6-10.8-1.9-15.8 31.3-16 19.8-62.5-14.9-62.5zM302.8 331c-18.2 18.2-76.1 17.9-93.6 0-2.2-2.2-6.1-2.2-8.3 0-2.5 2.5-2.5 6.4 0 8.6 22.8 22.8 87.3 22.8 110.2 0 2.5-2.2 2.5-6.1 0-8.6-2.2-2.2-6.1-2.2-8.3 0zm7.7-75c-13.6 0-24.6 11.1-24.6 24.9 0 13.6 11.1 24.6 24.6 24.6 13.8 0 24.9-11.1 24.9-24.6 0-13.8-11-24.9-24.9-24.9z"/></svg>',
    fb: '<svg viewBox="0 0 512 512"><path d="M504 256C504 119 393 8 256 8S8 119 8 256c0 123.78 90.69 226.38 209.25 245V327.69h-63V256h63v-54.64c0-62.15 37-96.48 93.67-96.48 27.14 0 55.52 4.84 55.52 4.84v61h-31.28c-30.8 0-40.41 19.12-40.41 38.73V256h68.78l-11 71.69h-57.78V501C413.31 482.38 504 379.78 504 256z"/></svg>',
    wa: '<svg viewBox="0 0 448 512"><path d="M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.4 17.7 68.9 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.2 0-65.7-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-32.6-16.3-54-29.1-75.5-66-5.7-9.8 5.7-9.1 16.3-30.3 1.8-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 35.2 15.2 49 16.5 66.6 13.9 10.7-1.6 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z"/></svg>',
    x: '<svg viewBox="0 0 512 512"><path d="M389.2 48h70.6L305.6 224.2 487 464H345L233.7 318.6 106.5 464H35.8L200.7 275.5 26.8 48H172.4L272.9 180.9 389.2 48zM364.4 421.8h39.1L151.1 88h-42L364.4 421.8z"/></svg>'
  };
  function buildShareLinks(rawTitle) {
    var u = encodeURIComponent(location.href);
    var t = encodeURIComponent(rawTitle);
    return '<a class="sh-telegram" target="_blank" rel="noopener" href="https://t.me/share/url?url=' + u + '&text=' + t + '">' + SVG_SHARE.tg + '<span>Telegram</span></a>' +
      '<a class="sh-whatsapp" target="_blank" rel="noopener" href="https://api.whatsapp.com/send?text=' + t + '%20' + u + '">' + SVG_SHARE.wa + '<span>WhatsApp</span></a>' +
      '<a class="sh-reddit" target="_blank" rel="noopener" href="https://reddit.com/submit?url=' + u + '&title=' + t + '">' + SVG_SHARE.rd + '<span>Reddit</span></a>' +
      '<a class="sh-facebook" target="_blank" rel="noopener" href="https://www.facebook.com/sharer.php?u=' + u + '">' + SVG_SHARE.fb + '<span>Facebook</span></a>' +
      '<a class="sh-x" target="_blank" rel="noopener" href="https://x.com/intent/tweet?url=' + u + '&text=' + t + '">' + SVG_SHARE.x + '<span>X</span></a>';
  }

  /* ---------- Live Header Search ---------- */
  var searchInput = $('#search-input'), dropdown = $('#search-dropdown'), ddItems = $('#dd-items');
  function normSearch(a) {
    return (a.nt + ' ' + a.en + ' ' + a.slug.replace(/-/g, ' ') + ' ' + (a.genres || []).join(' ')).toLowerCase();
  }
  function runSearch() {
    if (!dropdown || !ddItems) return;
    var q = (searchInput.value || '').trim().toLowerCase();
    if (q.length < 2) { dropdown.classList.remove('open'); return; }
    var hits = A.filter(function (a) { return normSearch(a).indexOf(q) !== -1; }).slice(0, 8);
    var html = '';
    hits.forEach(function (a) {
      html += '<a class="sr-item" href="' + pageOf(a) + '">' +
        '<img loading="lazy" src="' + esc(a.poster) + '" alt="" onerror="this.onerror=null;this.src=\'assets/img/fallback.webp\'">' +
        '<div><div class="t clamp2">' + esc(a.nt) + '</div>' +
        '<div class="m"><span>' + esc(a.status) + '</span>' +
        (a.watch ? '<span class="sr-tag-live">Live Watch</span>' : '') +
        (a.dlCount ? '<span>' + a.dlCount + ' Downloads</span>' : '') +
        '</div></div></a>';
    });
    if (!hits.length) html = '<div class="sr-none">No matching anime found</div>';
    ddItems.innerHTML = html;
    var va = $('#dd-viewall');
    if (va) va.href = 'search.html?q=' + encodeURIComponent(searchInput.value || '');
    dropdown.classList.add('open');
  }
  var sTimer = null;
  if (searchInput) {
    searchInput.addEventListener('input', function () {
      clearTimeout(sTimer); sTimer = setTimeout(runSearch, 180);
    });
    searchInput.closest('form').addEventListener('submit', function (e) {
      e.preventDefault();
      location.href = 'search.html?q=' + encodeURIComponent(searchInput.value || '');
    });
    document.addEventListener('click', function (e) {
      if (!dropdown) return;
      if (!dropdown.contains(e.target) && e.target !== searchInput) dropdown.classList.remove('open');
    });
  }
  var mSearchBtn = $('#m-search-btn'), mSearch = $('#m-search');
  if (mSearchBtn && mSearch) mSearchBtn.addEventListener('click', function () {
    mSearch.classList.toggle('open');
    if (mSearch.classList.contains('open')) { var i = $('#m-search-input'); if (i) i.focus(); }
  });
  var mForm = $('#m-search-form');
  if (mForm) mForm.addEventListener('submit', function (e) {
    e.preventDefault();
    location.href = 'search.html?q=' + encodeURIComponent($('#m-search-input').value || '');
  });

  /* ---------- Card Renderer ---------- */
  function cardHTML(a) {
    var stCls = /ongoing/i.test(a.status) ? 'st-ongoing' : (/completed/i.test(a.status) ? 'st-completed' : '');
    return '<article class="anime-card">' +
      '<a class="thumb" href="' + pageOf(a) + '">' +
        '<img loading="lazy" src="' + esc(a.poster) + '" alt="' + esc(a.nt) + '" onerror="this.onerror=null;this.src=\'assets/img/fallback.webp\'">' +
        '<span class="grad"></span>' +
        '<div class="card-top-badges">' +
          (a.watch ? '<span class="b-live"><i></i>LIVE</span>' : '') +
          (a.dlCount ? '<span class="b-dl">' + a.dlCount + ' DL</span>' : '') +
        '</div>' +
        '<div class="card-bot-badges">' +
          '<span class="b-status ' + stCls + '">' + esc(a.status) + '</span>' +
          (a.dur ? '<span class="b-dur">' + esc(a.dur) + '</span>' : '') +
        '</div>' +
        '<span class="hover-play"><span><span class="mater-icons">play_arrow</span></span></span>' +
      '</a>' +
      '<div class="info">' +
        '<h3><a class="clamp2" href="' + pageOf(a) + '">' + esc(a.nt) + '</a></h3>' +
        '<div class="sub"><span class="clamp1">' + esc(a.type) + '</span>' +
        (a.score ? '<span style="color:#fbbf24;font-weight:600">&#9733; ' + esc(a.score) + '</span>' : '') +
        '</div>' +
      '</div></article>';
  }

  /* ---------- Home: Hero Spotlight ---------- */
  var spStage = $('#sp-stage');
  if (spStage) {
    var spotIds = window.SPOTLIGHT || [];
    var html = '';
    spotIds.forEach(function (id, i) {
      var a = BY[id]; if (!a) return;
      html += '<div class="sp-slide' + (i === 0 ? ' on' : '') + '" data-i="' + i + '">' +
        '<div class="sp-backdrop"><img src="' + esc(a.poster) + '" alt=""></div>' +
        '<div class="sp-scrim"></div>' +
        '<div class="sp-grid">' +
          '<div class="sp-left">' +
            '<div class="sp-eyebrow">Featured #' + String(i + 1).padStart(2, '0') + ' &middot; NiniAnimeNox</div>' +
            '<h2 class="sp-title"><a href="' + pageOf(a) + '">' + esc(a.nt) + '</a></h2>' +
            '<div class="sp-meta">' +
              (a.watch ? '<span class="sp-pill pill-live"><span class="live-dot"></span>Live Stream Available</span>' : '') +
              '<span class="sp-pill"><span class="mater-icons">movie</span>' + esc(a.type) + '</span>' +
              (a.dur ? '<span class="sp-pill"><span class="mater-icons">schedule</span>' + esc(a.dur) + '</span>' : '') +
              (a.score ? '<span class="sp-pill pill-score">&#9733; ' + esc(a.score) + '</span>' : '') +
              '<span class="sp-pill">' + esc(a.status) + '</span>' +
            '</div>' +
            '<p class="sp-syn">' + esc(a.synopsis) + '</p>' +
            '<div class="sp-actions">' +
              (a.watch
                ? '<a class="btn-primary" href="' + esc(a.watch) + '" target="_blank" rel="nofollow noopener noreferrer"><span class="mater-icons">play_circle</span>Watch Live Now</a>'
                : '') +
              '<a class="' + (a.watch ? 'btn-secondary' : 'btn-primary') + '" href="' + pageOf(a) + '#downloads-panel"><span class="mater-icons">download</span>Downloads (' + (a.dlCount || 0) + ')</a>' +
              '<a class="btn-secondary" href="' + pageOf(a) + '">Details <span class="mater-icons">arrow_forward</span></a>' +
            '</div>' +
          '</div>' +
          '<a class="sp-poster-card" href="' + pageOf(a) + '">' +
            '<img src="' + esc(a.poster) + '" alt="' + esc(a.nt) + '">' +
            '<div class="sp-poster-foot"><span>' + esc(a.aired || a.premiered || a.status) + '</span>' +
            '<span class="dl-lbl">' + (a.dlCount || 0) + ' Links</span></div>' +
          '</a>' +
        '</div></div>';
    });
    spStage.innerHTML = html;
    var slides = $all('.sp-slide', spStage), cur = 0, sTimerAuto = null;
    var dotsBox = $('#sp-dots');
    if (dotsBox) {
      dotsBox.innerHTML = slides.map(function (_, i) {
        return '<button type="button" aria-label="Slide ' + (i + 1) + '" data-i="' + i + '"' + (i === 0 ? ' class="on"' : '') + '></button>';
      }).join('');
      $all('button', dotsBox).forEach(function (d) {
        d.addEventListener('click', function () { go(parseInt(d.getAttribute('data-i'), 10)); });
      });
    }
    function go(n) {
      if (!slides.length) return;
      cur = (n + slides.length) % slides.length;
      slides.forEach(function (s, i) { s.classList.toggle('on', i === cur); });
      $all('#sp-dots button').forEach(function (d, i) { d.classList.toggle('on', i === cur); });
      clearInterval(sTimerAuto); sTimerAuto = setInterval(function () { go(cur + 1); }, 6500);
    }
    var prev = $('#sp-prev'), next = $('#sp-next');
    if (prev) prev.addEventListener('click', function () { go(cur - 1); });
    if (next) next.addEventListener('click', function () { go(cur + 1); });
    sTimerAuto = setInterval(function () { go(cur + 1); }, 6500);
  }

  /* ---------- Home: Trending Rail ---------- */
  var trendBox = $('#trend-strip');
  if (trendBox) {
    var th = '';
    (window.TRENDING || []).forEach(function (id, i) {
      var a = BY[id]; if (!a) return;
      th += '<a class="rank-card" href="' + pageOf(a) + '">' +
        '<div class="rank-thumb">' +
          '<img loading="lazy" src="' + esc(a.poster) + '" alt="' + esc(a.nt) + '" onerror="this.onerror=null;this.src=\'assets/img/fallback.webp\'">' +
          '<span class="rank-num">' + String(i + 1).padStart(2, '0') + '</span>' +
          (a.watch ? '<span class="b-live" style="position:absolute;top:8px;right:8px"><i></i>LIVE</span>' : '') +
        '</div>' +
        '<div class="rank-body">' +
          '<div class="rank-title clamp2">' + esc(a.nt) + '</div>' +
          '<div class="rank-meta"><span>' + esc(a.status) + '</span><span>' + (a.dlCount || 0) + ' DL</span></div>' +
        '</div></a>';
    });
    trendBox.innerHTML = th;
    var trPrev = $('#trend-prev'), trNext = $('#trend-next');
    if (trPrev) trPrev.addEventListener('click', function () { trendBox.scrollBy({ left: -440, behavior: 'smooth' }); });
    if (trNext) trNext.addEventListener('click', function () { trendBox.scrollBy({ left: 440, behavior: 'smooth' }); });
  }

  /* ---------- Home: Latest Releases ---------- */
  var latestBox = $('#latest-grid');
  if (latestBox) {
    var latestIds = window.LATEST || [];
    var latestList = latestIds.map(function (id) { return BY[id]; }).filter(Boolean);
    if (!latestList.length) {
      latestList = A.slice().sort(function (x, y) { return (y.date || '').localeCompare(x.date || ''); }).slice(0, 12);
    }
    latestBox.innerHTML = latestList.map(cardHTML).join('');
  }

  /* ---------- Home: Live Watch Online Showcase ---------- */
  var liveBox = $('#live-showcase');
  if (liveBox) {
    var liveList = A.filter(function (a) {
      if (!a.watch) return false;
      var bad = (a.genres || []).some(function (g) { return /^(Hentai|Adult)$/i.test(g); }) ||
        /hentai/i.test(a.status || '') || /18\+|rx/i.test((a.rating || '') + ' ' + (a.nt || ''));
      return !bad;
    }).sort(function (x, y) { return (y.viewsN || 0) - (x.viewsN || 0); })
      .slice(0, 6);
    liveBox.innerHTML = liveList.map(function (a) {
      return '<div class="live-row">' +
        '<a href="' + pageOf(a) + '"><img loading="lazy" src="' + esc(a.poster) + '" alt="' + esc(a.nt) + '" onerror="this.onerror=null;this.src=\'assets/img/fallback.webp\'"></a>' +
        '<div class="live-row-body">' +
          '<a class="live-row-title clamp2" href="' + pageOf(a) + '">' + esc(a.nt) + '</a>' +
          '<div class="live-row-meta">' + esc(a.status) + (a.dur ? ' &middot; ' + esc(a.dur) : '') + (a.views ? ' &middot; ' + esc(a.views) + ' views' : '') + '</div>' +
          '<div class="live-row-acts">' +
            '<a class="mini-watch" href="' + esc(a.watch) + '" target="_blank" rel="nofollow noopener noreferrer"><span class="mater-icons">play_arrow</span>Watch Live</a>' +
            '<a class="mini-dl" href="' + pageOf(a) + '#downloads-panel">' + (a.dlCount || 0) + ' Downloads</a>' +
          '</div>' +
        '</div></div>';
    }).join('');
  }

  /* ---------- Home: Share Strip ---------- */
  var homeShare = $('#share-buttons');
  if (homeShare) {
    homeShare.innerHTML = buildShareLinks('NiniAnimeNox — Watch Live & Download Hindi Dubbed Anime');
  }

  /* ---------- Home: Release Schedule Widget ---------- */
  var widget = $('#anime-widget');
  if (widget) {
    var data = window.SCHEDULE || {};
    var selectedDate = new Date().toLocaleDateString('en-CA');
    function formatDate(d) {
      var day = d.toLocaleDateString('en-US', { weekday: 'short' });
      var date = d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
      return day + '<br>' + date;
    }
    function renderList(date) {
      var list = data[date] || [];
      if (!list.length) return '<div class="no-eps">No episodes scheduled for this date.</div>';
      return '<div class="sched-note">Schedule times are estimates and may shift slightly on release day.</div>' +
        '<div class="anime-list">' + list.map(function (a) {
          return '<div class="anime-row"><div class="anime-title">' + esc(a.title) +
            '</div><span class="anime-btn">Episode ' + esc(a.episode) + '</span></div>';
        }).join('') + '</div>';
    }
    var today = new Date();
    var html = '<div class="sched-header"><button class="rail-btn" id="sched-left" aria-label="Previous dates"><span class="mater-icons">chevron_left</span></button>' +
      '<div class="sched-dates" id="sched-scroll">';
    for (var i = 0; i < 30; i++) {
      var d = new Date(); d.setDate(today.getDate() + i);
      var key = d.toLocaleDateString('en-CA');
      html += '<button type="button" class="date-item' + (key === selectedDate ? ' active' : '') +
        '" data-date="' + key + '">' + formatDate(d) + '</button>';
    }
    html += '</div><button class="rail-btn" id="sched-right" aria-label="Next dates"><span class="mater-icons">chevron_right</span></button></div>' +
      '<div id="anime-schedule">' + renderList(selectedDate) + '</div>';
    widget.innerHTML = html;
    var sc = $('#sched-scroll');
    $('#sched-left').onclick = function () { sc.scrollBy({ left: -240, behavior: 'smooth' }); };
    $('#sched-right').onclick = function () { sc.scrollBy({ left: 240, behavior: 'smooth' }); };
    $all('.date-item', widget).forEach(function (el) {
      el.onclick = function () {
        selectedDate = el.getAttribute('data-date');
        $all('.date-item', widget).forEach(function (item) {
          item.classList.toggle('active', item.getAttribute('data-date') === selectedDate);
        });
        $('#anime-schedule').innerHTML = renderList(selectedDate);
      };
    });
  }

  /* ---------- A-Z List Page ---------- */
  var azGrid = $('#az-grid');
  if (azGrid) {
    var params = new URLSearchParams(location.search);
    var letter = params.get('letter') || 'All';
    function letterOf(a) {
      var t = (a.en || a.nt || '').trim().toUpperCase();
      if (!t) return 'other';
      var c = t.charAt(0);
      if (c >= 'A' && c <= 'Z') return c;
      if (c >= '0' && c <= '9') return '0-9';
      return 'other';
    }
    var list = A.slice().sort(function (x, y) { return (x.en || x.nt).localeCompare(y.en || y.nt); });
    if (letter !== 'All') list = list.filter(function (a) { return letterOf(a) === letter; });
    azGrid.innerHTML = list.map(cardHTML).join('') || '<div class="no-results">No anime found for this letter.</div>';
    var info = $('#az-count');
    if (info) info.textContent = list.length + ' titles listed';
    $all('.letters a').forEach(function (aEl) {
      if (aEl.getAttribute('data-letter') === letter) {
        var sp = document.createElement('span'); sp.className = 'cur';
        sp.textContent = aEl.textContent; aEl.replaceWith(sp);
      }
    });
  }

  /* ---------- Advanced Search Page ---------- */
  var searchGrid = $('#search-grid');
  if (searchGrid) {
    var P = new URLSearchParams(location.search);
    function collect(field) {
      var s = {};
      A.forEach(function (a) { (a[field] || []).forEach(function (v) { s[v] = (s[v] || 0) + 1; }); });
      return s;
    }
    function fillSelect(sel, obj, allLabel) {
      if (!sel) return;
      var keys = Object.keys(obj).sort(function (x, y) { return x.localeCompare(y); });
      sel.innerHTML = '<option value="">' + allLabel + '</option>' + keys.map(function (k) {
        return '<option value="' + esc(k) + '">' + esc(k) + ' (' + obj[k] + ')</option>';
      }).join('');
    }
    fillSelect($('#f-genre'), collect('genres'), 'All Genres');
    fillSelect($('#f-studio'), collect('studios'), 'All Studios');
    var stMap = {}; A.forEach(function (a) { stMap[a.status] = (stMap[a.status] || 0) + 1; });
    fillSelect($('#f-status'), stMap, 'All Statuses');
    var tyMap = {}; A.forEach(function (a) { tyMap[a.type] = (tyMap[a.type] || 0) + 1; });
    fillSelect($('#f-type'), tyMap, 'All Types');
    var yMap = {};
    A.forEach(function (a) {
      var m = /(\d{4})/.exec(a.premiered || a.date || '');
      if (m) yMap[m[1]] = (yMap[m[1]] || 0) + 1;
    });
    var ySel = $('#f-year');
    if (ySel) ySel.innerHTML = '<option value="">All Years</option>' +
      Object.keys(yMap).sort().reverse().map(function (k) {
        return '<option value="' + k + '">' + k + ' (' + yMap[k] + ')</option>';
      }).join('');

    if (P.get('q')) $('#f-keyword').value = P.get('q');
    if (P.get('genre')) $('#f-genre').value = P.get('genre');
    if (P.get('status')) $('#f-status').value = P.get('status');
    if (P.get('type')) $('#f-type').value = P.get('type');
    if (P.get('studio')) $('#f-studio').value = P.get('studio');
    if (P.get('year')) $('#f-year').value = P.get('year');
    if (P.get('orderby')) $('#f-orderby').value = P.get('orderby');
    if (P.get('watch') === '1' && $('#f-watch')) $('#f-watch').checked = true;

    var PER = 24, page = parseInt(P.get('page') || '1', 10) || 1;
    function applyFilter() {
      var kq = ($('#f-keyword').value || '').trim().toLowerCase();
      var g = $('#f-genre').value, st = $('#f-status').value, ty = $('#f-type').value,
          stu = $('#f-studio').value, yr = $('#f-year').value, ob = $('#f-orderby').value,
          onlyWatch = $('#f-watch') && $('#f-watch').checked;
      var res = A.filter(function (a) {
        if (kq && normSearch(a).indexOf(kq) === -1) return false;
        if (g && (a.genres || []).indexOf(g) === -1) return false;
        if (st && a.status !== st && (a.statuses || []).indexOf(st) === -1) return false;
        if (ty && a.type !== ty) return false;
        if (stu && (a.studios || []).indexOf(stu) === -1) return false;
        if (yr && (a.premiered + ' ' + a.date).indexOf(yr) === -1) return false;
        if (onlyWatch && !a.watch) return false;
        return true;
      });
      if (ob === 'date') res.sort(function (x, y) { return (y.date || '').localeCompare(x.date || ''); });
      else if (ob === 'score') res.sort(function (x, y) { return (y.score || 0) - (x.score || 0); });
      else if (ob === 'az') res.sort(function (x, y) { return (x.en || x.nt).localeCompare(y.en || y.nt); });
      else if (ob === 'za') res.sort(function (x, y) { return (y.en || y.nt).localeCompare(x.en || x.nt); });
      else res.sort(function (x, y) { return (y.viewsN || 0) - (x.viewsN || 0); });
      return res;
    }
    var res = applyFilter();
    var pages = Math.max(1, Math.ceil(res.length / PER));
    if (page > pages) page = pages;
    var slice = res.slice((page - 1) * PER, page * PER);
    searchGrid.innerHTML = slice.map(cardHTML).join('') || '<div class="no-results">No anime matched your filters.</div>';
    var sInfo = $('#search-info');
    if (sInfo) sInfo.textContent = 'Showing ' + slice.length + ' of ' + res.length + ' anime (Page ' + page + ' of ' + pages + ')';
    var pg = $('#pagination');
    if (pg && pages > 1) {
      var ph = '';
      function pLink(n, label, isCur) {
        var u = new URLSearchParams(location.search); u.set('page', String(n));
        return '<li><' + (isCur ? 'span class="cur"' : 'a href="search.html?' + u.toString() + '"') + '>' + label + '</' + (isCur ? 'span' : 'a') + '></li>';
      }
      ph += pLink(1, '1', page === 1);
      if (page > 2) ph += '<li><span class="dots">&hellip;</span></li>';
      for (var i = Math.max(2, page - 1); i <= Math.min(pages - 1, page + 1); i++) ph += pLink(i, String(i), i === page);
      if (page < pages - 1) ph += '<li><span class="dots">&hellip;</span></li>';
      ph += pLink(pages, String(pages), page === pages);
      pg.innerHTML = ph;
    }
    var applyBtn = $('#f-apply');
    if (applyBtn) applyBtn.addEventListener('click', function () {
      var u = new URLSearchParams();
      if ($('#f-keyword').value) u.set('q', $('#f-keyword').value);
      if ($('#f-genre').value) u.set('genre', $('#f-genre').value);
      if ($('#f-status').value) u.set('status', $('#f-status').value);
      if ($('#f-type').value) u.set('type', $('#f-type').value);
      if ($('#f-studio').value) u.set('studio', $('#f-studio').value);
      if ($('#f-year').value) u.set('year', $('#f-year').value);
      if ($('#f-orderby').value) u.set('orderby', $('#f-orderby').value);
      if ($('#f-watch') && $('#f-watch').checked) u.set('watch', '1');
      location.href = 'search.html' + (u.toString() ? '?' + u.toString() : '');
    });
  }

  /* ---------- Anime Detail Page ---------- */
  if (document.getElementById('d-poster')) {
    var DP = new URLSearchParams(location.search);
    var id = parseInt(DP.get('id') || '0', 10);
    var a = BY[id] || A[0];
    if (a) {
      document.title = a.nt + ' — NiniAnimeNox';
      $('#d-poster').src = a.poster;
      $('#d-poster').alt = a.nt;
      $('#d-bg').src = a.poster;
      $('#d-h1').textContent = a.nt;
      $('#d-updated').textContent = a.modified ? ('Updated ' + a.modified) : '';

      var bad = '';
      if (a.rating) bad += '<li class="m-rating"><span>' + esc(a.rating) + '</span></li>';
      if (a.status) bad += '<li class="m-status"><span>' + esc(a.status) + '</span></li>';
      if (a.type) bad += '<li><a href="search.html?type=' + encodeURIComponent(a.type) + '">' + esc(a.type) + '</a></li>';
      if (a.dur) bad += '<li><span>' + esc(a.dur) + '</span></li>';
      if (a.score) bad += '<li class="m-rating"><span>&#9733; ' + esc(a.score) + '</span></li>';
      if (a.views) bad += '<li><span>' + esc(a.views) + ' views</span></li>';
      $('#d-badges').innerHTML = bad;

      /* Action buttons: Watch Live + Jump to Downloads + Working Watchlist Toggle */
      var actHtml = '';
      if (a.watch) {
        actHtml += '<a class="btn-primary" href="' + esc(a.watch) + '" target="_blank" rel="nofollow noopener noreferrer"><span class="mater-icons">play_circle</span>Watch Live Now</a>';
      }
      if (a.downloads && a.downloads.length) {
        actHtml += '<a class="' + (a.watch ? 'btn-secondary' : 'btn-primary') + '" href="#downloads-panel"><span class="mater-icons">download</span>Downloads (' + (a.dlCount || 0) + ')</a>';
      }
      actHtml += '<button class="btn-secondary btn-wl-toggle" id="d-wl-btn" type="button"></button>';
      $('#d-watch-box').innerHTML = actHtml;

      var wlToggle = $('#d-wl-btn');
      function paintWLBtn() {
        var saved = isSaved(a.id);
        wlToggle.classList.toggle('saved', saved);
        wlToggle.innerHTML = '<span class="mater-icons">' + (saved ? 'bookmark' : 'bookmark_border') + '</span>' + (saved ? 'Saved in Watchlist' : 'Save to Watchlist');
      }
      paintWLBtn();
      wlToggle.addEventListener('click', function () { toggleWL(a.id); paintWLBtn(); });

      /* Live Stream Banner */
      var sb = $('#d-stream-banner');
      if (sb) {
        if (a.watch) {
          sb.style.display = 'flex';
          $('#d-stream-go').href = a.watch;
        } else {
          sb.style.display = 'none';
        }
      }

      /* Synopsis */
      var synBox = $('#d-syn');
      synBox.innerHTML = '<div class="inner clamp3">' + esc(a.synopsis) + '</div>' +
        '<button class="showmore" id="d-showmore" type="button">Show more</button>';
      var sm = $('#d-showmore'), smIn = $('.inner', synBox);
      sm.addEventListener('click', function () {
        var collapsed = !smIn.classList.contains('clamp3');
        smIn.classList.toggle('clamp3', collapsed);
        sm.textContent = collapsed ? 'Show more' : 'Show less';
      });

      /* Share */
      $('#d-share').innerHTML = '<div class="share-button">' + buildShareLinks(a.nt + ' — NiniAnimeNox') + '</div>';

      /* Overview Sidebar */
      var ov = '';
      var PARAM = { 'Genre': 'genre', 'Studio': 'studio', 'Status': 'status', 'Type': 'type' };
      (a.overview || []).forEach(function (r) {
        var label = r.label, param = PARAM[label];
        if (param && r.links && r.links.length) {
          var links = r.links.filter(function (v) { return v !== 'Website'; });
          var items = label === 'Genre'
            ? links.map(function (g) { return '<a class="ov-chip" href="search.html?genre=' + encodeURIComponent(g) + '">' + esc(g) + '</a>'; }).join('')
            : links.map(function (v) { return '<a class="ov-link" href="search.html?' + param + '=' + encodeURIComponent(v) + '">' + esc(v) + '</a>'; }).join(', ');
          ov += '<li><b>' + esc(label) + ':</b> ' + items + '</li>';
        } else {
          ov += '<li><b>' + esc(label) + ':</b> ' + esc(r.value) + '</li>';
        }
      });
      $('#d-overview').innerHTML = ov;

      /* Downloads Center (with pack filter for large series) */
      var dlBox = $('#d-downloads'), dlCntEl = $('#d-dl-count'), dlFilter = $('#d-dl-filter');
      if (dlCntEl) dlCntEl.textContent = (a.dlCount || 0) + ' links';
      if (a.downloads && a.downloads.length) {
        function renderDownloads(q) {
          var needle = (q || '').trim().toLowerCase();
          var html = '';
          a.downloads.forEach(function (d) {
            if (needle && (d.label || '').toLowerCase().indexOf(needle) === -1) return;
            var links = '';
            (d.links || []).forEach(function (l) {
              if (!l.url) return;
              if (l.internal) {
                links += '<a class="dl-btn dl-internal" href="' + esc(l.url) + '"><span class="mater-icons">open_in_new</span>' + esc(l.text || 'Open') + '</a>';
              } else {
                links += '<a class="dl-btn" href="' + esc(l.url) + '" target="_blank" rel="nofollow noopener noreferrer"><span class="mater-icons">download</span>' + esc(l.text || 'Download') + '</a>';
              }
            });
            html += '<div class="dl-row">' +
              '<div class="dl-label">' + esc(d.label || 'Download Pack') + '</div>' +
              (links ? '<div class="dl-links">' + links + '</div>' : '') +
            '</div>';
          });
          dlBox.innerHTML = html || '<div class="no-results">No download pack matched your search.</div>';
        }
        renderDownloads('');
        if (dlFilter) {
          if (a.downloads.length > 5) {
            dlFilter.style.display = 'block';
            dlFilter.addEventListener('input', function () { renderDownloads(dlFilter.value); });
          } else {
            dlFilter.style.display = 'none';
          }
        }
      } else {
        $('#downloads-panel').style.display = 'none';
      }

      /* Characters & Voice Actors */
      var chBox = $('#d-chars'), chToggle = $('#d-chars-toggle');
      if (a.chars && a.chars.length) {
        var NO_IMG = 'assets/img/no_image.svg';
        chBox.innerHTML = a.chars.map(function (c, idx) {
          var cSrc = c.char_img || NO_IMG;
          var vSrc = c.va_img || NO_IMG;
          return '<div class="char-row' + (idx >= 8 ? ' char-extra' : '') + '">' +
            '<div class="char-l">' +
              '<div class="char-ava"><img loading="lazy" src="' + esc(cSrc) + '" alt="' + esc(c.name) + '" onerror="this.onerror=null;this.src=\'' + NO_IMG + '\'"></div>' +
              '<div style="min-width:0"><h4 class="char-name clamp1">' + esc(c.name) + '</h4><span class="char-role">' + esc(c.role || '') + '</span></div>' +
            '</div>' +
            '<div class="char-r">' +
              '<div style="min-width:0"><h4 class="char-name clamp1">' + esc(c.va || '-') + '</h4><span class="char-role">' + esc(c.lang || 'Japanese') + '</span></div>' +
              '<div class="char-ava"><img loading="lazy" src="' + esc(vSrc) + '" alt="' + esc(c.va || '') + '" onerror="this.onerror=null;this.src=\'' + NO_IMG + '\'"></div>' +
            '</div></div>';
        }).join('');
        if (chToggle && a.chars.length > 8) {
          chToggle.style.display = 'flex';
          chToggle.addEventListener('click', function () {
            var exp = chBox.classList.toggle('expanded');
            chToggle.innerHTML = exp
              ? '<span class="mater-icons">expand_less</span>Show less'
              : '<span class="mater-icons">expand_more</span>Show all ' + a.chars.length + ' characters';
          });
        }
      } else {
        $('#d-chars-wrap').style.display = 'none';
      }

      /* Related Anime Sidebar (same genre) */
      var relBox = $('#d-related');
      if (relBox) {
        var gSet = {};
        (a.genres || []).forEach(function (g) { gSet[g] = true; });
        var rel = A.filter(function (x) { return x.id !== a.id; }).map(function (x) {
          var score = (x.genres || []).reduce(function (acc, g) { return acc + (gSet[g] ? 1 : 0); }, 0);
          return { a: x, s: score };
        }).sort(function (x, y) { return y.s - x.s || (y.a.viewsN || 0) - (x.a.viewsN || 0); }).slice(0, 6);
        relBox.innerHTML = rel.map(function (item) {
          var x = item.a;
          return '<a class="rel-item" href="' + pageOf(x) + '">' +
            '<img loading="lazy" src="' + esc(x.poster) + '" alt="' + esc(x.nt) + '" onerror="this.onerror=null;this.src=\'assets/img/fallback.webp\'">' +
            '<div style="min-width:0"><div class="rt clamp2">' + esc(x.nt) + '</div>' +
            '<div class="rm">' + esc(x.status) + (x.watch ? ' &middot; Live' : '') + ' &middot; ' + (x.dlCount || 0) + ' DL</div></div></a>';
        }).join('');
      }

      /* Community Comments */
      var commBox = $('#d-comments-wrap');
      if (commBox) {
        var list = a.comments || [];
        function timeAgo(iso) {
          var t = Date.parse(iso);
          if (!t) return iso || '';
          var diff = Math.max(0, Date.now() - t) / 1000;
          var yrs = Math.floor(diff / 31536000);
          if (yrs >= 2) return yrs + ' years ago';
          var mos = Math.floor(diff / 2592000);
          if (mos >= 1) return mos + (mos === 1 ? ' month ago' : ' months ago');
          var days = Math.floor(diff / 86400);
          if (days >= 1) return days + (days === 1 ? ' day ago' : ' days ago');
          return 'recently';
        }
        if (list.length) {
          var byId = {}, roots = [], childrenOf = {};
          list.forEach(function (c) { byId[c.id] = c; });
          list.forEach(function (c) {
            if (c.parent && byId[c.parent]) (childrenOf[c.parent] = childrenOf[c.parent] || []).push(c);
            else roots.push(c);
          });
          function renderC(c, parentAuthor) {
            var kids = childrenOf[c.id] || [];
            var mention = parentAuthor ? '<span class="comment-mention">@' + esc(parentAuthor) + '</span>' : '';
            var html = '<li class="comment-item">' +
              '<div class="comment-card">' +
                '<img loading="lazy" src="assets/img/avatar-nox.svg" alt="">' +
                '<div class="comment-body">' +
                  '<div class="comment-meta-row"><strong>' + esc(c.author) + '</strong><span class="ago">' + esc(timeAgo(c.date)) + '</span></div>' +
                  '<div class="comment-text">' + mention + esc(c.text) + '</div>' +
                '</div>' +
              '</div>';
            if (kids.length) html += '<ol class="comment-children">' + kids.map(function (k) { return renderC(k, c.author); }).join('') + '</ol>';
            return html + '</li>';
          }
          commBox.innerHTML = '<div class="comments-count-bar"><span class="sec-bar"></span><h2>Community Comments (' + list.length + ')</h2></div>' +
            '<ol class="comment-list">' + roots.map(function (r) { return renderC(r, ''); }).join('') + '</ol>';
        } else {
          $('#comments-panel').style.display = 'none';
        }
      }
    }
  }
})();
