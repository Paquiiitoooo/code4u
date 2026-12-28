/* Pages web et logiciel : filtre des technologies par catégorie */
document.addEventListener('DOMContentLoaded', function () {
    'use strict';
    var items = document.querySelectorAll('.tech-stack .tech-item');
    var filters = document.querySelectorAll('.tech-filter-btn');

    filters.forEach(function (button) {
        button.addEventListener('click', function () {
            var category = button.getAttribute('data-filter');
            filters.forEach(function (other) {
                other.classList.toggle('active', other === button);
                other.setAttribute('aria-pressed', String(other === button));
            });
            items.forEach(function (item) {
                item.classList.toggle('hidden', category !== 'all' && item.getAttribute('data-category') !== category);
            });
        });
    });
});
