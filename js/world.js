// Мир Schüco: разделы-аккордеоны «О компании» / «Подход»,
// события истории и кнопка «Смотреть все» на узких экранах.
(function () {
  document.querySelectorAll('.wacc__toggle').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var item = btn.closest('.wacc__item');
      if (!item) return;
      var open = !item.classList.contains('is-open');
      item.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
    });
  });
})();

(function () {
  var section = document.querySelector('.whist');
  if (!section) return;
  // Клик по событию раскрывает его и сворачивает остальные; одно событие всегда раскрыто.
  // На десктопе большое фото слева меняется на фото раскрытого события.
  var events = section.querySelectorAll('.hevent');
  var bigBg = section.querySelector('.whist__photo .hphoto__bg');
  var bigImg = section.querySelector('.whist__photo .hphoto__img');
  function showPhoto(item) {
    var img = item.querySelector('.hevent__photo .hphoto__img');
    if (!img || !bigImg || !bigBg) return;
    var src = img.getAttribute('src');
    bigBg.src = src;
    bigImg.src = src;
    bigImg.alt = img.alt;
  }
  events.forEach(function (item) {
    var btn = item.querySelector('.hevent__row');
    if (!btn) return;
    btn.addEventListener('click', function () {
      events.forEach(function (other) {
        var open = other === item;
        other.classList.toggle('is-open', open);
        var b = other.querySelector('.hevent__row');
        if (b) b.setAttribute('aria-expanded', String(open));
      });
      showPhoto(item);
    });
  });

  var all = section.querySelector('.whist__all');
  if (all) {
    all.addEventListener('click', function () { section.classList.add('is-all'); });
  }
})();
