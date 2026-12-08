// Галерея с листанием, встроенная чёрная форма, карта одного партнёра,
// раскрытие списков и кнопка «Поделиться».
(function () {
  var track = document.querySelector('[data-gallery-track]');
  if (!track) return;

  var prev = document.querySelector('[data-gallery="prev"]');
  var next = document.querySelector('[data-gallery="next"]');
  var counter = document.querySelector('[data-gallery="count"]');

  // Сколько фото помещается в кадр: шаг = ширина фото + зазор между ними
  function pageSize() {
    var items = track.children;
    if (!items.length) return { per: 1, step: track.clientWidth };
    var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    var step = items[0].getBoundingClientRect().width + gap;
    return { per: Math.max(1, Math.round(track.clientWidth / step)), step: step };
  }

  function pageCount() {
    return Math.max(1, Math.ceil(track.children.length / pageSize().per));
  }

  function pageCurrent() {
    var size = pageSize();
    return Math.min(pageCount(), Math.round(track.scrollLeft / (size.step * size.per)) + 1);
  }

  function render() {
    if (counter) counter.textContent = pageCurrent() + '/' + pageCount();
    var atStart = track.scrollLeft <= 1;
    var atEnd = track.scrollLeft >= track.scrollWidth - track.clientWidth - 1;
    if (prev) prev.disabled = atStart;
    if (next) next.disabled = atEnd;
  }

  function go(direction) {
    var size = pageSize();
    var max = track.scrollWidth - track.clientWidth;
    var left = Math.max(0, Math.min(max, track.scrollLeft + direction * size.step * size.per));
    track.scrollTo({ left: left, behavior: 'smooth' });
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      render();
    });
  }

  if (prev) prev.addEventListener('click', function () { go(-1); });
  if (next) next.addEventListener('click', function () { go(1); });
  track.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  render();
})();

(function () {
  var form = document.querySelector('.pform__card');
  if (!form) return;

  var status = form.querySelector('.pform__status');
  var file = form.querySelector('.pfile input');
  var fileLabel = form.querySelector('.pfile span');

  if (file && fileLabel) {
    file.addEventListener('change', function () {
      fileLabel.textContent = file.files && file.files[0] ? file.files[0].name : 'Прикрепите файл';
    });
  }

  Array.prototype.forEach.call(form.querySelectorAll('.pfield input, .pfield textarea'), function (control) {
    control.addEventListener('input', function () {
      var field = control.closest('.pfield');
      if (field) field.classList.remove('is-invalid');
    });
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var firstInvalid = null;
    Array.prototype.forEach.call(form.querySelectorAll('[required]'), function (control) {
      var bad = !control.value.trim() || !control.checkValidity();
      var field = control.closest('.pfield');
      if (field) field.classList.toggle('is-invalid', bad);
      if (bad && !firstInvalid) firstInvalid = control;
    });
    if (status) {
      status.textContent = firstInvalid
        ? (form.dataset.error || 'Заполните имя и телефон.')
        : (form.dataset.ok || 'Заявка отправлена. Мы свяжемся с вами в течение часа.');
    }
    if (firstInvalid) firstInvalid.focus();
  });
})();

// Страница партнёра: карта с одной меткой (серая, как карта партнёров на главной)
(function () {
  var el = document.getElementById('partner-map');
  if (!el || !window.L) return;
  var point = [parseFloat(el.getAttribute('data-lat')), parseFloat(el.getAttribute('data-lng'))];
  var map = L.map(el, { center: point, zoom: 14, scrollWheelZoom: false, zoomControl: false, attributionControl: false });
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  // Подпись OpenStreetMap не выводится (по просьбе заказчика)
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18 }).addTo(map);
  L.marker(point, {
    icon: L.icon({ iconUrl: 'assets/img/map/partner_icon-active.svg', iconSize: [40, 53], iconAnchor: [20, 46], className: 'partner-marker' })
  }).addTo(map);
})();

// Системы: «Смотреть все» раскрывает скрытые строки списка
(function () {
  document.querySelectorAll('[data-more]').forEach(function (btn) {
    var list = document.getElementById(btn.getAttribute('aria-controls'));
    if (!list) return;
    btn.addEventListener('click', function () {
      list.querySelectorAll('[hidden]').forEach(function (item) { item.hidden = false; });
      btn.setAttribute('aria-expanded', 'true');
      btn.hidden = true;
    });
  });
})();

// Статья: «Поделиться» — системное меню, если есть, иначе ссылка копируется в буфер
(function () {
  document.querySelectorAll('[data-share]').forEach(function (btn) {
    var label = btn.querySelector('.ashare__text');
    var initial = label ? label.textContent : '';
    btn.addEventListener('click', function () {
      var data = { title: document.title, url: location.href };
      if (navigator.share) {
        navigator.share(data).catch(function () {});
        return;
      }
      if (navigator.clipboard && label) {
        navigator.clipboard.writeText(location.href).then(function () {
          label.textContent = 'Ссылка скопирована';
          setTimeout(function () { label.textContent = initial; }, 2000);
        }).catch(function () {});
      }
    });
  });
})();
