// Навигация на первом экране и закрепление пунктов в шапке при прокрутке
(function () {
  var root = document.documentElement;
  var header = document.querySelector('.header');
  var headerNav = document.querySelector('.header__nav');
  if (!header || !headerNav) return;

  var groups = Array.prototype.slice.call(document.querySelectorAll('.nav-group'));

  // Внутренние страницы: на планшете пункты разделов появляются в шапке после первого экрана
  if (!groups.length) {
    var hero = document.querySelector('.project-hero, .partners-hero, .world-hero');
    if (!hero) return;

    var innerTicking = false;
    function updateInner() {
      root.classList.toggle('is-docked', hero.getBoundingClientRect().bottom - header.offsetHeight <= 0);
    }
    function onInnerScroll() {
      if (innerTicking) return;
      innerTicking = true;
      requestAnimationFrame(function () {
        innerTicking = false;
        if (!root.classList.contains('menu-open')) updateInner();
      });
    }
    updateInner();
    window.addEventListener('scroll', onInnerScroll, { passive: true });
    window.addEventListener('resize', onInnerScroll);
    return;
  }

  function closeGroups() {
    groups.forEach(function (g) {
      g.classList.remove('is-open');
      var t = g.querySelector('.nav-group__title');
      if (t) t.setAttribute('aria-expanded', 'false');
    });
  }

  groups.forEach(function (group) {
    var title = group.querySelector('.nav-group__title');
    if (!title) return;
    title.addEventListener('click', function () {
      var open = !group.classList.contains('is-open');
      closeGroups();
      group.classList.toggle('is-open', open);
      title.setAttribute('aria-expanded', String(open));
    });
  });

  // Главная: когда ряд разделов доезжает до шапки, пункты
  // перелетают в её центр, при скролле обратно — возвращаются на место.
  var titles = Array.prototype.slice.call(document.querySelectorAll('.nav-group__title'));
  var items = Array.prototype.slice.call(headerNav.querySelectorAll('a'));
  var DUR = 500;
  var EASE = 'cubic-bezier(.22, .61, .36, 1)';
  var docked = false;
  var token = 0;

  function setNavAccessible(visible) {
    headerNav.setAttribute('aria-hidden', visible ? 'false' : 'true');
    items.forEach(function (a) {
      if (visible) a.removeAttribute('tabindex');
      else a.setAttribute('tabindex', '-1');
    });
  }

  // Положение самого текста (у правой группы кнопка шире текста)
  function textRect(el) {
    var r = document.createRange();
    r.selectNodeContents(el);
    return r.getBoundingClientRect();
  }

  function shouldDock() {
    if (getComputedStyle(headerNav).display === 'none') return false;
    return textRect(titles[0]).top < header.getBoundingClientRect().bottom;
  }

  function fly(back) {
    var tok = ++token;
    var wasDocked = root.classList.contains('is-docked');
    var ends = [];

    items.forEach(function (a, i) {
      var cur = wasDocked ? getComputedStyle(a).transform : null;
      a.style.transition = 'none';
      a.style.transform = '';
      var base = a.getBoundingClientRect();
      var t = textRect(titles[i]);
      var atTitle = 'translate(' + (t.left - base.left) + 'px, ' + (t.top - base.top) + 'px)';
      a.style.transform = cur === null ? atTitle : (cur === 'none' ? '' : cur);
      ends.push(back ? atTitle : '');
    });

    root.classList.add('is-docked');
    setNavAccessible(!back);
    closeGroups();
    void header.offsetWidth;

    items.forEach(function (a, i) {
      a.style.transition = 'transform ' + DUR + 'ms ' + EASE;
      a.style.transform = ends[i];
    });

    setTimeout(function () {
      if (tok !== token || !back) return;
      root.classList.remove('is-docked');
      items.forEach(function (a) {
        a.style.transition = 'none';
        a.style.transform = '';
      });
    }, DUR);
  }

  function update() {
    var want = shouldDock();
    if (want === docked) return;
    docked = want;
    fly(!want);
  }

  if (shouldDock()) {
    docked = true;
    root.classList.add('is-docked');
    setNavAccessible(true);
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      if (!root.classList.contains('menu-open')) update();
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);

  document.addEventListener('click', function (e) {
    if (!e.target.closest('.nav-group')) closeGroups();
  });
})();

// Попапы из макета: обсуждение проекта, подписка на обновления и вход.
(function () {
  var root = document.documentElement;
  var layers = Array.prototype.slice.call(document.querySelectorAll('[data-dialog]'));
  if (!layers.length) return;

  var active = null;
  var returnFocus = null;
  var hideTimers = new WeakMap();

  function focusable(layer) {
    return Array.prototype.slice.call(layer.querySelectorAll('button:not([disabled]), input:not([disabled]), textarea:not([disabled]), a[href]'))
      .filter(function (el) { return el.offsetParent !== null; });
  }

  function open(name, trigger) {
    var layer = document.querySelector('[data-dialog="' + name + '"]');
    if (!layer) return;
    clearTimeout(hideTimers.get(layer));
    if (active && active !== layer) close(false);
    active = layer;
    returnFocus = trigger || document.activeElement;
    layer.hidden = false;
    root.classList.add('dialog-open');
    requestAnimationFrame(function () {
      layer.classList.add('is-open');
      var first = layer.querySelector('input, textarea, [data-dialog-close]');
      if (first) first.focus({ preventScroll: true });
    });
  }

  function close(restore) {
    if (!active) return;
    var layer = active;
    active = null;
    layer.classList.remove('is-open');
    root.classList.remove('dialog-open');
    clearTimeout(hideTimers.get(layer));
    hideTimers.set(layer, setTimeout(function () { layer.hidden = true; }, 300));
    if (restore !== false && returnFocus && typeof returnFocus.focus === 'function') {
      returnFocus.focus({ preventScroll: true });
    }
  }

  document.addEventListener('click', function (e) {
    var trigger = e.target.closest('[data-dialog-open]');
    if (trigger) {
      var name = trigger.getAttribute('data-dialog-open');
      if (name) {
        e.preventDefault();
        open(name, trigger);
        return;
      }
    }
    if (active && e.target.closest('[data-dialog-close]')) {
      e.preventDefault();
      close(true);
    }
  });

  document.addEventListener('keydown', function (e) {
    if (!active) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      close(true);
      return;
    }
    if (e.key !== 'Tab') return;
    var items = focusable(active);
    if (!items.length) return;
    var first = items[0];
    var last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });

  layers.forEach(function (layer) {
    var fields = Array.prototype.slice.call(layer.querySelectorAll('.field input, .field textarea'));
    fields.forEach(function (control) {
      function sync() {
        var field = control.closest('.field');
        if (!field) return;
        field.classList.toggle('has-value', Boolean(control.value.trim()));
        field.classList.remove('is-invalid');
      }
      control.addEventListener('input', sync);
      sync();
    });

    var file = layer.querySelector('.file-field input');
    if (file) {
      file.addEventListener('change', function () {
        var label = file.closest('.file-field');
        var text = label && label.querySelector('span');
        if (!label || !text) return;
        var selected = file.files && file.files[0];
        label.classList.toggle('has-file', Boolean(selected));
        text.textContent = selected ? selected.name : 'Прикрепите файл';
      });
    }

    var form = layer.querySelector('form');
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var invalid = null;
      Array.prototype.slice.call(form.querySelectorAll('[required]')).forEach(function (control) {
        var field = control.closest('.field');
        var bad = !control.value.trim() || !control.checkValidity();
        if (field) field.classList.toggle('is-invalid', bad);
        if (bad && !invalid) invalid = control;
      });
      var status = form.querySelector('.dialog__status');
      if (invalid) {
        if (status) status.textContent = 'Проверьте обязательные поля.';
        invalid.focus();
        return;
      }
      if (layer.getAttribute('data-dialog') === 'login') {
        window.location.href = 'lk.html';
        return;
      }
      if (status) {
        status.textContent = 'Форма заполнена. Отправка будет подключена при интеграции с 1С-Битрикс.';
      }
    });
  });
})();

// Реализованные проекты: на десктопе наведение на строку меняет фото слева,
// на планшете и мобильном первый тап раскрывает фото под строкой, второй ведёт по ссылке
(function () {
  var list = document.querySelector('.projects__list');
  if (!list) return;
  var items = Array.prototype.slice.call(list.querySelectorAll('.project'));
  var slides = Array.prototype.slice.call(document.querySelectorAll('.projects__slide'));
  var wide = window.matchMedia('(min-width: 1200px)');

  function activate(item) {
    items.forEach(function (it) { it.classList.toggle('is-active', it === item); });
    var img = item.getAttribute('data-img');
    slides.forEach(function (s) { s.classList.toggle('is-active', s.getAttribute('data-img') === img); });
  }

  items.forEach(function (item) {
    var row = item.querySelector('.project__row');
    if (!row) return;
    row.addEventListener('mouseenter', function () { if (wide.matches) activate(item); });
    row.addEventListener('focus', function () { activate(item); });
    row.addEventListener('click', function (e) {
      if (!wide.matches && !item.classList.contains('is-active')) {
        e.preventDefault();
        activate(item);
      }
    });
  });
})();

// Наши люди: переключение вкладок и перетаскивание ленты мышью
(function () {
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.people__tab'));
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      tabs.forEach(function (t) {
        t.classList.toggle('is-active', t === tab);
        t.setAttribute('aria-selected', String(t === tab));
      });
      tab.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    });
  });

  var track = document.querySelector('.people__track');
  if (!track) return;
  var startX = 0, startScroll = 0, down = false, moved = false;

  track.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    down = true;
    moved = false;
    startX = e.clientX;
    startScroll = track.scrollLeft;
  });
  window.addEventListener('pointermove', function (e) {
    if (!down) return;
    var dx = e.clientX - startX;
    if (!moved && Math.abs(dx) > 5) {
      moved = true;
      track.classList.add('is-dragging');
    }
    if (moved) track.scrollLeft = startScroll - dx;
  });
  window.addEventListener('pointerup', function () {
    if (!down) return;
    down = false;
    // снимаем флаг после click, чтобы перетаскивание не открыло карточку
    setTimeout(function () { track.classList.remove('is-dragging'); }, 0);
  });
  track.addEventListener('dragstart', function (e) { e.preventDefault(); });
})();

// Карта партнёров: живая карта (Leaflet + OpenStreetMap).
// Данные — выгрузка /include/contacts.php старого сайта (assets/data/partners.json).
// На десктопе карта занимает 2/3, справа 1/3 — легенда цветных меток с фильтром категорий или карточка выбранного по клику партнёра.
// На планшете карта переезжает внутрь раскрытого партнёра в списке (как в планшетном макете).
(function () {
  var list = document.querySelector('.pmap__list');
  var canvas = document.getElementById('partners-map');
  if (!list || !canvas) return;

  var section = canvas.closest('.pmap');
  var emptyBox = section && section.querySelector('.pmap__empty');
  var cardBox = section && section.querySelector('.pmap__card');
  var legendBox = section && section.querySelector('.pmap__legend');
  var summaryEl = section && section.querySelector('[data-pmap-summary]');

  var wide = window.matchMedia('(min-width: 1200px)');
  var home = canvas.parentElement;
  var MOSCOW = [55.75, 37.62];
  var map = null, items = [], current = null, activeCat = 'all', prevView = null;

  var CATEGORIES = [
    { id: 'fabricators', label: 'Производители', color: '#56A01A' },
    { id: 'architects',  label: 'Архитекторы',   color: '#111111' },
    { id: 'builders',    label: 'Строители',     color: '#2B5B84' },
    { id: 'contractors', label: 'Контракторы',   color: '#A65D3B' },
    { id: 'service',     label: 'Сервис-партнёры', color: '#6E7781' }
  ];
  var CAT_BY_ID = {};
  CATEGORIES.forEach(function (c) { CAT_BY_ID[c.id] = c; });
  // Демо-распределение не-сервисных партнёров по категориям до подключения категорий из 1С-Битрикс
  var DEMO_POOL = ['fabricators', 'fabricators', 'architects', 'fabricators', 'builders', 'contractors', 'architects'];

  function getCategory(p, index) {
    if (p.category && CAT_BY_ID[p.category]) return CAT_BY_ID[p.category];
    if (p.service) return CAT_BY_ID.service;
    return CAT_BY_ID[DEMO_POOL[index % DEMO_POOL.length]];
  }

  function esc(v) {
    return String(v).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function row(label, html) {
    return '<div><dt>' + label + '</dt><dd>' + html + '</dd></div>';
  }

  function contactsHtml(p) {
    var c = '';
    if (p.address) c += row('Адрес:', esc(p.address));
    if (p.work) c += row('Часы работы:', esc(p.work));
    if (p.phone) c += row('Телефон:', '<a href="' + esc(p.phoneHref || 'tel:' + p.phone.replace(/[^\d+]/g, '')) + '">' + esc(p.phone) + '</a>');
    if (p.email) c += row('Почта:', '<a href="mailto:' + esc(p.email) + '">' + esc(p.email) + '</a>');
    if (p.site) {
      var url = /^https?:/.test(p.site) ? p.site : 'https://' + p.site;
      c += row('Сайт:', '<a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(p.site.replace(/^https?:\/\//, '').replace(/\/$/, '')) + '</a>');
    }
    return c;
  }

  function render(p) {
    var li = document.createElement('li');
    li.className = 'partner';
    li.innerHTML =
      '<button class="partner__row" type="button" aria-expanded="false">' +
        '<span class="partner__name">' + esc(p.name) + '</span>' +
        '<span class="partner__desc">' + esc(p.text || p.address) + '</span>' +
      '</button>' +
      '<div class="partner__more"><div class="partner__more-in">' +
        '<dl class="partner__contacts">' + contactsHtml(p) + '</dl>' +
        '<div class="partner__map"></div>' +
      '</div></div>';
    return li;
  }

  function pinSvg(color, active) {
    var outer = active ? '<path opacity="0.45" fill="#000000" d="M23.33,0c12.82,0,23.109,10.51,23.109,23.32s-22.271,41.6-23.109,41.6S0,36.141,0,23.32C0,10.5,10.3,0,23.33,0z"/>'
      : '<path opacity="0.28" fill="#000000" d="M23.33,0c12.82,0,23.109,10.51,23.109,23.32s-22.271,41.6-23.109,41.6S0,36.141,0,23.32C0,10.5,10.3,0,23.33,0z"/>';
    var ring = active ? ' stroke="#FFFFFF" stroke-width="2.2"' : ' stroke="#FFFFFF" stroke-width="1.5"';
    return '<svg viewBox="-4 -4 54.6 73" aria-hidden="true">' +
      outer +
      '<path fill="' + color + '"' + ring + ' fill-rule="evenodd" d="m23.31,4.55c10.46,0 18.86,8.57 18.86,19.03s-18.18,33.94 -18.86,33.94s-19.03,-23.49 -19.03,-33.95s8.4,-19.02 19.03,-19.02z"/>' +
      '<path fill="#FFFFFF" fill-rule="evenodd" d="m30.43,27.63l1.8,-3.81l-3.43,0.22l-2.48,3.59m-0.68,0l-4.87,0l0,-3.81l4.87,0l0,3.81zm-5.58,0l-2.45,-3.59l-3.4,-0.22l1.8,3.81l4.05,0zm11.22,2.37l-16.15,0l0,-2.34l-7.32,-8.82l9.47,4l-2.83,-4.96l6.91,4.6l1.85,-6.1l1.82,6.1l6.89,-4.6l-2.78,4.96l9.48,-4l-7.35,8.82l0,2.34l0.01,0z"/>' +
    '</svg>';
  }

  function icon(cat, active) {
    return L.divIcon({
      html: pinSvg(cat.color, active),
      iconSize: [36, 48],
      iconAnchor: [18, 44],
      className: 'pmap-pin' + (active ? ' is-active' : '')
    });
  }

  function renderPanel(item) {
    if (!emptyBox || !cardBox) return;
    if (!item) {
      cardBox.hidden = true;
      cardBox.innerHTML = '';
      emptyBox.hidden = false;
      return;
    }
    var p = item.data;
    var cat = item.cat;
    var label = p.city ? esc(p.city) : 'Партнёр';
    var desc = p.text ? '<p class="pmap__card-desc">' + esc(p.text) + '</p>' : '';
    var c = contactsHtml(p);
    var contacts = c ? '<dl class="pmap__contacts">' + c + '</dl>' : '';
    cardBox.innerHTML =
      '<div class="pmap__panel-head">' +
        '<span class="pmap__panel-label">' + label + '</span>' +
        '<button class="pmap__close" type="button" aria-label="Сбросить выбор партнёра">' +
          '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M1 1L15 15M15 1L1 15" stroke="currentColor" stroke-width="1.5"/></svg>' +
        '</button>' +
      '</div>' +
      '<div class="pmap__card-body">' +
        '<h3 class="pmap__card-name">' + esc(p.name) + '</h3>' +
        '<span class="pmap__card-cat"><span class="pmap__dot" style="--cat-color:' + cat.color + '"></span>' + esc(cat.label) + '</span>' +
        desc +
        contacts +
      '</div>' +
      '<a class="pmap__card-link" href="partner.html">' +
        '<span>Подробнее о партнёре</span>' +
        '<svg viewBox="0 0 40 40" aria-hidden="true"><path fill="currentColor" transform="translate(9.375 9.375) scale(1.25)" d="M17 .5v13a.5.5 0 0 1-1 0V1.708L.854 16.854a.5.5 0 0 1-.708-.708L15.293 1H3.5a.5.5 0 0 1 0-1h13a.5.5 0 0 1 .5.5Z"/></svg>' +
      '</a>';
    emptyBox.hidden = true;
    cardBox.hidden = false;
    var closeBtn = cardBox.querySelector('.pmap__close');
    if (closeBtn) closeBtn.addEventListener('click', close);
  }

  function applyFilter(catId) {
    activeCat = catId;
    if (legendBox) {
      Array.prototype.slice.call(legendBox.querySelectorAll('.pmap__cat')).forEach(function (btn) {
        var on = btn.getAttribute('data-cat') === catId;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', String(on));
      });
    }
    if (current && catId !== 'all' && current.cat.id !== catId) close();
    if (map) {
      items.forEach(function (item) {
        if (!item.marker) return;
        var show = catId === 'all' || item.cat.id === catId;
        var onMap = map.hasLayer(item.marker);
        if (show && !onMap) item.marker.addTo(map);
        else if (!show && onMap) map.removeLayer(item.marker);
      });
    }
  }

  function buildLegend() {
    if (!legendBox) return;
    var counts = { all: items.length };
    CATEGORIES.forEach(function (c) { counts[c.id] = 0; });
    items.forEach(function (it) { counts[it.cat.id] = (counts[it.cat.id] || 0) + 1; });

    var html =
      '<button class="pmap__cat is-active" type="button" data-cat="all" aria-pressed="true">' +
        '<span class="pmap__cat-main"><span class="pmap__dot pmap__dot--all"></span><span>Все партнёры</span></span>' +
        '<span class="pmap__cat-count">' + counts.all + '</span>' +
      '</button>';
    CATEGORIES.forEach(function (c) {
      html +=
        '<button class="pmap__cat" type="button" data-cat="' + c.id + '" aria-pressed="false" style="--cat-color:' + c.color + '">' +
          '<span class="pmap__cat-main"><span class="pmap__dot" style="--cat-color:' + c.color + '"></span><span>' + esc(c.label) + '</span></span>' +
          '<span class="pmap__cat-count">' + counts[c.id] + '</span>' +
        '</button>';
    });
    legendBox.innerHTML = html;
    Array.prototype.slice.call(legendBox.querySelectorAll('.pmap__cat')).forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyFilter(btn.getAttribute('data-cat'));
      });
    });
  }

  // Карта живёт в одном контейнере: на десктопе — слева (2/3), на планшете — в раскрытом партнёре
  function placeCanvas() {
    var slot = !wide.matches && current ? current.el.querySelector('.partner__map') : home;
    if (canvas.parentElement !== slot) slot.appendChild(canvas);
    if (map) setTimeout(function () { map.invalidateSize(); }, 320);
  }

  function close() {
    items.forEach(function (it) {
      it.el.classList.remove('is-open');
      it.el.querySelector('.partner__row').setAttribute('aria-expanded', 'false');
      if (it.marker) it.marker.setIcon(icon(it.cat, false)).setZIndexOffset(0);
    });
    current = null;
    renderPanel(null);
    placeCanvas();
    if (map && wide.matches) {
      var target = prevView || { center: MOSCOW, zoom: 9 };
      prevView = null;
      map.flyTo(target.center, target.zoom, { duration: .8 });
    }
  }

  function open(item, opts) {
    opts = opts || {};
    var same = current === item;
    if (same && !opts.keep) { close(); return; }
    if (map && wide.matches && !current) {
      prevView = { center: map.getCenter(), zoom: map.getZoom() };
    }
    items.forEach(function (it) {
      it.el.classList.remove('is-open');
      it.el.querySelector('.partner__row').setAttribute('aria-expanded', 'false');
      if (it.marker) it.marker.setIcon(icon(it.cat, false)).setZIndexOffset(0);
    });
    current = item;
    item.el.classList.add('is-open');
    item.el.querySelector('.partner__row').setAttribute('aria-expanded', 'true');
    renderPanel(item);
    placeCanvas();
    if (map && item.marker) {
      item.marker.setIcon(icon(item.cat, true)).setZIndexOffset(1000);
      var go = function () {
        if (opts.instant) map.setView(item.latlng, 13);
        else map.flyTo(item.latlng, 13, { duration: .8 });
      };
      wide.matches ? go() : setTimeout(go, 330);
    }
  }

  fetch(list.getAttribute('data-src'))
    .then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    })
    .then(function (data) {
      var citySet = {};
      var nonServiceIdx = 0;
      data.forEach(function (p) {
        if (p.city && p.city.trim()) citySet[p.city.trim()] = true;
        var cat = getCategory(p, p.service ? 0 : nonServiceIdx++);
        var el = render(p);
        if (!p.service) list.appendChild(el);
        var item = { el: el, data: p, cat: cat, latlng: [p.lat, p.lng] };
        items.push(item);
        el.querySelector('.partner__row').addEventListener('click', function () { open(item); });
      });

      if (summaryEl) {
        var n = Object.keys(citySet).length;
        var mod10 = n % 10, mod100 = n % 100;
        var word = (mod10 === 1 && mod100 !== 11) ? 'город' : (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) ? 'города' : 'городов';
        summaryEl.textContent = n + ' ' + word;
      }
      buildLegend();

      if (window.L) {
        map = L.map(canvas, {
          center: MOSCOW,
          zoom: 9,
          scrollWheelZoom: false,
          zoomControl: false,
          attributionControl: false
        });
        L.control.zoom({ position: 'bottomright' }).addTo(map);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18 }).addTo(map);
        items.forEach(function (item) {
          item.marker = L.marker(item.latlng, { icon: icon(item.cat, false), title: item.data.name })
            .addTo(map)
            .bindTooltip(item.data.name + ' · ' + item.cat.label, { direction: 'top', offset: [0, -44], className: 'pmap-tooltip' })
            .on('click', function () { open(item); });
        });
      }

      if (!wide.matches && items.length) {
        var firstListItem = items.find(function (it) { return !it.data.service; }) || items[0];
        open(firstListItem, { instant: true });
      }
    })
    .catch(function () { /* данные партнёров недоступны */ });

  wide.addEventListener('change', function () {
    if (!wide.matches && !current && items.length) {
      var firstListItem = items.find(function (it) { return !it.data.service; }) || items[0];
      open(firstListItem, { instant: true });
    } else {
      placeCanvas();
    }
  });
})();

// Меню под бургером
(function () {
  var root = document.documentElement;
  var burger = document.querySelector('.burger');
  var menu = document.getElementById('menu');
  var overlay = document.querySelector('.menu-overlay');
  if (!burger || !menu || !overlay) return;

  var hideTimer = null;

  function open() {
    clearTimeout(hideTimer);
    menu.hidden = false;
    overlay.hidden = false;
    menu.scrollTop = 0;
    // даём браузеру отрисовать скрытое состояние, чтобы сработала анимация
    void menu.offsetHeight;
    root.classList.add('menu-open');
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Закрыть меню');
  }

  function close() {
    if (!root.classList.contains('menu-open')) return;
    root.classList.remove('menu-open');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Открыть меню');
    hideTimer = setTimeout(function () {
      menu.hidden = true;
      overlay.hidden = true;
    }, 300);
  }

  burger.addEventListener('click', function () {
    root.classList.contains('menu-open') ? close() : open();
  });
  overlay.addEventListener('click', close);
  menu.addEventListener('click', function (e) {
    if (e.target.closest('a')) close();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && root.classList.contains('menu-open')) {
      close();
      burger.focus();
    }
  });
})();

// Плашка cookie: выбор хранится в localStorage, без него плашка показывается на каждой странице
(function () {
  var banner = document.querySelector('[data-cookie]');
  if (!banner) return;
  var KEY = 'shuko-cookie-choice';
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { /* хранилище недоступно */ }
  if (saved) return;

  banner.hidden = false;
  requestAnimationFrame(function () {
    requestAnimationFrame(function () { banner.classList.add('is-visible'); });
  });

  banner.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-cookie-choice]');
    if (!btn) return;
    try { localStorage.setItem(KEY, btn.getAttribute('data-cookie-choice')); } catch (err) { /* без сохранения */ }
    banner.classList.remove('is-visible');
    setTimeout(function () { banner.hidden = true; }, 300);
  });
})();
